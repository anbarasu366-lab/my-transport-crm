import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = 'http://localhost:4000';

async function req(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

test('My Transport CRM end-to-end multi-tenant SaaS & fleet workflows', async () => {
  // 1. Health check
  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.status, 'ok');

  // 2. Register a new Individual Owner tenant (Starter plan: 1-5 vehicles)
  const email = `e2e_${Date.now()}@testtransport.in`;
  const reg = await req('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'E2E Owner',
      email,
      password: 'password123',
      companyName: 'E2E Roadlines',
      businessType: 'individual',
      plan: 'starter',
    }),
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.tenant.max_vehicles, 5);
  const authHeader = { Authorization: `Bearer ${reg.body.token}` };

  // 3. Add 5 vehicles (Starter cap)
  const vehicleIds = [];
  for (let i = 1; i <= 5; i++) {
    const v = await req('/api/vehicles', {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify({
        registration_no: `MH-01-E2E-000${i}`,
        type: '10-Wheeler Truck',
        make_model: 'Tata Signa',
        capacity_tons: 20,
      }),
    });
    assert.equal(v.status, 201);
    vehicleIds.push(v.body.vehicle.id);
  }

  // 4. 6th vehicle must be rejected with 403 QUOTA_EXCEEDED
  const v6Blocked = await req('/api/vehicles', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      registration_no: 'MH-01-E2E-0006',
      type: '10-Wheeler Truck',
      make_model: 'Tata Signa',
    }),
  });
  assert.equal(v6Blocked.status, 403);
  assert.equal(v6Blocked.body.code, 'QUOTA_EXCEEDED');

  // 5. Upgrade SaaS plan to Growth (max 50 vehicles) and add 6th vehicle
  const upgrade = await req('/api/tenant', {
    method: 'PATCH',
    headers: authHeader,
    body: JSON.stringify({ plan: 'growth', business_type: 'company' }),
  });
  assert.equal(upgrade.status, 200);
  assert.equal(upgrade.body.tenant.max_vehicles, 50);

  const v6Allowed = await req('/api/vehicles', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      registration_no: 'MH-01-E2E-0006',
      type: '40ft Container',
      make_model: 'Volvo FH16',
    }),
  });
  assert.equal(v6Allowed.status, 201);

  // 6. Create Driver, Customer, and Dispatch Trip -> verify vehicle status transitions
  const drv = await req('/api/drivers', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ name: 'Test Driver', phone: '+91 98000 00001', license_no: 'MH-TEST-001' }),
  });
  assert.equal(drv.status, 201);

  const cust = await req('/api/customers', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ name: 'Client A', company: 'Client A Industries', phone: '+91 98000 00002', city: 'Pune' }),
  });
  assert.equal(cust.status, 201);

  const trip = await req('/api/trips', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      vehicle_id: vehicleIds[0],
      driver_id: drv.body.driver.id,
      customer_id: cust.body.customer.id,
      origin: 'Mumbai',
      destination: 'Pune',
      cargo_desc: 'Machinery',
      weight_tons: 15,
      freight_amount: 35000,
      advance_amount: 10000,
      status: 'dispatched',
      auto_invoice: true,
    }),
  });
  assert.equal(trip.status, 201);
  assert.equal(trip.body.invoice.total_amount, 36750);
  assert.equal(trip.body.invoice.status, 'partial');

  const delivered = await req(`/api/trips/${trip.body.trip.id}`, {
    method: 'PATCH',
    headers: authHeader,
    body: JSON.stringify({ status: 'delivered', pod_status: 'verified' }),
  });
  assert.equal(delivered.status, 200);
  assert.equal(delivered.body.trip.pod_status, 'verified');

  // 7. Log Expense & Generate GST Invoice + Mark Paid
  const exp = await req('/api/expenses', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ vehicle_id: vehicleIds[0], trip_id: trip.body.trip.id, category: 'Fuel', amount: 8500 }),
  });
  assert.equal(exp.status, 201);

  const inv = await req('/api/invoices', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ customer_id: cust.body.customer.id, trip_id: trip.body.trip.id, subtotal: 35000, gst_rate: 5 }),
  });
  assert.equal(inv.status, 201);
  assert.equal(inv.body.invoice.total_amount, 36750);

  // 8. Verify AI Fleet Intelligence & Copilot query
  const insights = await req('/api/ai/insights', { headers: authHeader });
  assert.equal(insights.status, 200);
  assert.ok(Array.isArray(insights.body.insights) && insights.body.insights.length > 0);

  const aiAsk = await req('/api/ai/ask', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ question: 'What is my net profit?' }),
  });
  assert.equal(aiAsk.status, 200);
  assert.ok(aiAsk.body.answer.includes('net operating profit'));

  // 9. Verify minimum 1 vehicle deletion guard on seeded single-vehicle tenant
  const ownerLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@singhtransport.in', password: 'demo1234' }),
  });
  assert.equal(ownerLogin.status, 200);
  const delGuard = await req('/api/vehicles/1', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${ownerLogin.body.token}` },
  });
  assert.equal(delGuard.status, 400);
});

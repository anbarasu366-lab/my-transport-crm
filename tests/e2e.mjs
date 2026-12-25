import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.TEST_BASE_URL || 'http://localhost:8080';

test('My Transport CRM Cloud server health and SPA serving', async () => {
  const healthRes = await fetch(`${BASE}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.status, 'ok');
  assert.equal(health.service, 'my-transport-crm-cloud');
  assert.equal(health.integrations.gpsWebhook, true);
  assert.equal(health.integrations.fastagReconcile, true);
  assert.ok(health.integrations.nicEwayConnector);

  const statusRes = await fetch(`${BASE}/api/integrations/status`);
  assert.equal(statusRes.status, 200);
  const statusData = await statusRes.json();
  assert.equal(statusData.ok, true);
  assert.ok(statusData.integrations.length >= 6);

  const htmlRes = await fetch(`${BASE}/`);
  assert.equal(htmlRes.status, 200);
  const html = await htmlRes.text();
  assert.ok(html.includes('RouteLedger'));
});

test('GPS webhook, FASTag reconcile, WhatsApp, NIC E-Way, UPI checkout, and Driver OCR APIs', async () => {
  const gpsPost = await fetch(`${BASE}/api/webhooks/gps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ vehicleNo: 'MH-12-TR-4401', speedKmph: 88, city: 'Pune NH-48' }),
  });
  assert.equal(gpsPost.status, 200);
  const gpsData = await gpsPost.json();
  assert.equal(gpsData.ok, true);
  assert.ok(gpsData.telemetry.alert.includes('Overspeed'));

  const fastagRes = await fetch(`${BASE}/api/integrations/fastag/reconcile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      csvText: 'VehicleNo,PlazaName,Amount,Date,TxnId\nMH-12-TR-4401,Khalapur Plaza,320,2026-12-24,FT-1',
      activeTrips: [{ id: 'tr1', registrationNo: 'MH-12-TR-4401', lrNumber: 'LR-BEL-401' }],
    }),
  });
  const fastagData = await fastagRes.json();
  assert.equal(fastagData.ok, true);
  assert.equal(fastagData.matchedCount, 1);
  assert.equal(fastagData.totalAmount, 320);

  const waRes = await fetch(`${BASE}/api/integrations/whatsapp/dispatch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '9820012345', type: 'lr', partyName: 'Reliance', referenceNo: 'LR-401' }),
  });
  const waData = await waRes.json();
  assert.equal(waData.ok, true);
  assert.ok(waData.whatsappUrl.includes('wa.me/919820012345'));

  const nicRes = await fetch(`${BASE}/api/integrations/nic/eway-sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lrNumber: 'LR-401', ewayBillNo: '181099887766', amount: 92000 }),
  });
  const nicData = await nicRes.json();
  assert.equal(nicData.ok, true);
  assert.equal(nicData.status, 'NIC_VERIFIED');
  assert.ok(nicData.irn.length === 64);

  const payRes = await fetch(`${BASE}/api/billing/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'subscription', planId: 'growth', amountInr: 2499 }),
  });
  const payData = await payRes.json();
  assert.equal(payData.ok, true);
  assert.ok(payData.upiUri.startsWith('upi://pay?'));

  const ocrRes = await fetch(`${BASE}/api/driver/ocr-receipt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rawText: 'HPCL Diesel 50 Ltrs Rs. 4750' }),
  });
  const ocrData = await ocrRes.json();
  assert.equal(ocrData.ok, true);
  assert.equal(ocrData.extracted.amount, 4750);
  assert.equal(ocrData.extracted.liters, 50);

  const aiRiderRes = await fetch(`${BASE}/api/ai/copilot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: 'What is my net ₹/km?',
      mode: 'rider',
      lang: 'ta',
      context: { riderNetProfit: 4200, riderTotalKm: 350, riderTopPlatform: 'Rapido', vehicleCount: 1 },
    }),
  });
  const aiRiderData = await aiRiderRes.json();
  assert.equal(aiRiderData.ok, true);
  assert.ok(aiRiderData.answer.length > 10);

  const aiFleetRes = await fetch(`${BASE}/api/ai/copilot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: 'Who owes me money?',
      mode: 'fleet',
      lang: 'en',
      context: { totalFreight: 192000, totalExpenses: 44200, receivable: 62000, readyCount: 1 },
    }),
  });
  const aiFleetData = await aiFleetRes.json();
  assert.equal(aiFleetData.ok, true);
  assert.ok(aiFleetData.answer.length > 10);
});

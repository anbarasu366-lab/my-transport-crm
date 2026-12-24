import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import fs from 'node:fs';
import { db, initDatabase, PLAN_LIMITS } from './db.js';
import { requireAuth, signToken, type AuthedRequest } from './auth.js';

initDatabase();

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'my-transport-crm-api', timestamp: new Date().toISOString() });
});

app.get('/api/plans', (_req, res) => {
  res.json({ plans: PLAN_LIMITS });
});

// Auth: Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const user = db.prepare(`
    SELECT u.*, t.name as tenant_name, t.business_type, t.plan, t.max_vehicles, t.currency
    FROM users u
    JOIN tenants t ON t.id = u.tenant_id
    WHERE lower(u.email) = lower(?)
  `).get(email.trim()) as Record<string, unknown> | undefined;

  if (!user || !bcrypt.compareSync(password, String(user.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const token = signToken({
    userId: Number(user.id),
    tenantId: Number(user.tenant_id),
    role: String(user.role),
    email: String(user.email),
  });

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      tenantId: user.tenant_id,
    },
    tenant: {
      id: user.tenant_id,
      name: user.tenant_name,
      business_type: user.business_type,
      plan: user.plan,
      max_vehicles: user.max_vehicles,
      currency: user.currency,
    },
  });
});

// Auth: Register new tenant (Individual Owner, Transport Company, or Enterprise SaaS)
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, companyName, businessType, plan, phone, gstNumber } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    companyName?: string;
    businessType?: string;
    plan?: string;
    phone?: string;
    gstNumber?: string;
  };

  if (!name || !email || !password || !companyName) {
    res.status(400).json({ error: 'Name, email, password, and company/fleet name are required' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email.trim());
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const chosenPlan = plan && PLAN_LIMITS[plan] ? plan : businessType === 'company' ? 'growth' : businessType === 'enterprise' ? 'enterprise' : 'starter';
  const maxVehicles = PLAN_LIMITS[chosenPlan].maxVehicles;
  const hash = bcrypt.hashSync(password, 10);

  const tRes = db.prepare(`
    INSERT INTO tenants (name, business_type, plan, max_vehicles, gst_number, phone, currency)
    VALUES (?, ?, ?, ?, ?, ?, 'INR')
  `).run(companyName.trim(), businessType || 'individual', chosenPlan, maxVehicles, gstNumber || '', phone || '');
  const tenantId = Number(tRes.lastInsertRowid);

  const uRes = db.prepare(`
    INSERT INTO users (tenant_id, name, email, password_hash, role, phone)
    VALUES (?, ?, ?, ?, 'owner', ?)
  `).run(tenantId, name.trim(), email.trim().toLowerCase(), hash, phone || '');
  const userId = Number(uRes.lastInsertRowid);

  const token = signToken({ userId, tenantId, role: 'owner', email: email.trim().toLowerCase() });

  res.status(201).json({
    token,
    user: { id: userId, name: name.trim(), email: email.trim().toLowerCase(), role: 'owner', phone: phone || '', tenantId },
    tenant: { id: tenantId, name: companyName.trim(), business_type: businessType || 'individual', plan: chosenPlan, max_vehicles: maxVehicles, currency: 'INR' },
  });
});

// Auth: Current user + tenant
app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const user = db.prepare('SELECT id, tenant_id, name, email, role, phone FROM users WHERE id = ?').get(req.auth!.userId);
  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.auth!.tenantId);
  res.json({ user, tenant, plans: PLAN_LIMITS });
});

// Tenant settings & SaaS plan upgrade
app.get('/api/tenant', requireAuth, (req: AuthedRequest, res) => {
  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.auth!.tenantId);
  const vehicleCount = (db.prepare('SELECT COUNT(*) as c FROM vehicles WHERE tenant_id = ?').get(req.auth!.tenantId) as { c: number }).c;
  const userCount = (db.prepare('SELECT COUNT(*) as c FROM users WHERE tenant_id = ?').get(req.auth!.tenantId) as { c: number }).c;
  res.json({ tenant, usage: { vehicles: vehicleCount, users: userCount }, plans: PLAN_LIMITS });
});

app.patch('/api/tenant', requireAuth, (req: AuthedRequest, res) => {
  const { name, business_type, plan, gst_number, address, phone, currency } = req.body as Record<string, string>;
  const current = db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.auth!.tenantId) as Record<string, unknown>;
  const nextPlan = plan && PLAN_LIMITS[plan] ? plan : String(current.plan);
  const nextMaxVehicles = PLAN_LIMITS[nextPlan].maxVehicles;

  const vehicleCount = (db.prepare('SELECT COUNT(*) as c FROM vehicles WHERE tenant_id = ?').get(req.auth!.tenantId) as { c: number }).c;
  if (vehicleCount > nextMaxVehicles) {
    res.status(400).json({ error: `Cannot downgrade to ${nextPlan} (${nextMaxVehicles} max vehicles) while you have ${vehicleCount} active vehicles.` });
    return;
  }

  db.prepare(`
    UPDATE tenants
    SET name = ?, business_type = ?, plan = ?, max_vehicles = ?, gst_number = ?, address = ?, phone = ?, currency = ?
    WHERE id = ?
  `).run(
    name ?? current.name,
    business_type ?? current.business_type,
    nextPlan,
    nextMaxVehicles,
    gst_number ?? current.gst_number,
    address ?? current.address,
    phone ?? current.phone,
    currency ?? current.currency,
    req.auth!.tenantId
  );

  const updated = db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.auth!.tenantId);
  res.json({ tenant: updated });
});

// Dashboard summary
app.get('/api/dashboard', requireAuth, (req: AuthedRequest, res) => {
  const tid = req.auth!.tenantId;
  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(tid) as Record<string, unknown>;

  const vehicleStats = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as available,
      SUM(CASE WHEN status = 'on_trip' THEN 1 ELSE 0 END) as on_trip,
      SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance
    FROM vehicles WHERE tenant_id = ?
  `).get(tid);

  const tripStats = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status IN ('planned', 'dispatched', 'in_transit') THEN 1 ELSE 0 END) as active_trips,
      SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered_trips,
      COALESCE(SUM(freight_amount), 0) as total_freight
    FROM trips WHERE tenant_id = ?
  `).get(tid);

  const expenseStats = db.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total_expenses
    FROM expenses WHERE tenant_id = ?
  `).get(tid) as { total_expenses: number };

  const invoiceStats = db.prepare(`
    SELECT
      COALESCE(SUM(total_amount), 0) as total_billed,
      COALESCE(SUM(paid_amount), 0) as total_collected,
      COALESCE(SUM(total_amount - paid_amount), 0) as total_receivable
    FROM invoices WHERE tenant_id = ?
  `).get(tid);

  const recentTrips = db.prepare(`
    SELECT t.*, v.registration_no, d.name as driver_name, c.company as customer_company
    FROM trips t
    LEFT JOIN vehicles v ON v.id = t.vehicle_id
    LEFT JOIN drivers d ON d.id = t.driver_id
    LEFT JOIN customers c ON c.id = t.customer_id
    WHERE t.tenant_id = ?
    ORDER BY t.id DESC LIMIT 6
  `).all(tid);

  const expensesByCategory = db.prepare(`
    SELECT category, COALESCE(SUM(amount), 0) as total
    FROM expenses WHERE tenant_id = ?
    GROUP BY category
    ORDER BY total DESC
  `).all(tid);

  const expiringDocs = db.prepare(`
    SELECT id, registration_no, insurance_expiry, permit_expiry, fitness_expiry
    FROM vehicles
    WHERE tenant_id = ?
      AND (insurance_expiry <= date('now', '+60 days')
        OR permit_expiry <= date('now', '+60 days')
        OR fitness_expiry <= date('now', '+60 days'))
  `).all(tid);

  res.json({
    tenant,
    vehicleStats,
    tripStats,
    expenseStats,
    invoiceStats,
    recentTrips,
    expensesByCategory,
    expiringDocs,
  });
});

// Vehicles CRUD (with SaaS max_vehicles quota enforcement, min 1 vehicle always allowed)
app.get('/api/vehicles', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare(`
    SELECT v.*, d.name as driver_name, d.phone as driver_phone
    FROM vehicles v
    LEFT JOIN drivers d ON d.id = v.assigned_driver_id
    WHERE v.tenant_id = ?
    ORDER BY v.id DESC
  `).all(req.auth!.tenantId);
  res.json({ vehicles: rows });
});

app.post('/api/vehicles', requireAuth, (req: AuthedRequest, res) => {
  const tid = req.auth!.tenantId;
  const tenant = db.prepare('SELECT max_vehicles, plan FROM tenants WHERE id = ?').get(tid) as { max_vehicles: number; plan: string };
  const count = (db.prepare('SELECT COUNT(*) as c FROM vehicles WHERE tenant_id = ?').get(tid) as { c: number }).c;

  if (count >= tenant.max_vehicles) {
    res.status(403).json({
      error: `Vehicle limit reached (${count}/${tenant.max_vehicles} on ${tenant.plan} plan). Upgrade your SaaS plan to add more vehicles.`,
      code: 'QUOTA_EXCEEDED',
    });
    return;
  }

  const { registration_no, type, make_model, capacity_tons, status, insurance_expiry, permit_expiry, fitness_expiry, odometer_km, assigned_driver_id } = req.body;
  if (!registration_no || !type || !make_model) {
    res.status(400).json({ error: 'Registration number, vehicle type, and make/model are required' });
    return;
  }

  const result = db.prepare(`
    INSERT INTO vehicles (tenant_id, registration_no, type, make_model, capacity_tons, status, insurance_expiry, permit_expiry, fitness_expiry, odometer_km, assigned_driver_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    tid,
    String(registration_no).toUpperCase().trim(),
    type,
    make_model,
    Number(capacity_tons || 10),
    status || 'active',
    insurance_expiry || '2027-12-31',
    permit_expiry || '2027-12-31',
    fitness_expiry || '2027-12-31',
    Number(odometer_km || 0),
    assigned_driver_id ? Number(assigned_driver_id) : null
  );

  const created = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ vehicle: created });
});

app.patch('/api/vehicles/:id', requireAuth, (req: AuthedRequest, res) => {
  const tid = req.auth!.tenantId;
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM vehicles WHERE id = ? AND tenant_id = ?').get(id, tid) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Vehicle not found' });
    return;
  }
  const b = req.body;
  db.prepare(`
    UPDATE vehicles
    SET registration_no = ?, type = ?, make_model = ?, capacity_tons = ?, status = ?,
        insurance_expiry = ?, permit_expiry = ?, fitness_expiry = ?, odometer_km = ?, assigned_driver_id = ?
    WHERE id = ? AND tenant_id = ?
  `).run(
    b.registration_no ?? existing.registration_no,
    b.type ?? existing.type,
    b.make_model ?? existing.make_model,
    b.capacity_tons !== undefined ? Number(b.capacity_tons) : existing.capacity_tons,
    b.status ?? existing.status,
    b.insurance_expiry ?? existing.insurance_expiry,
    b.permit_expiry ?? existing.permit_expiry,
    b.fitness_expiry ?? existing.fitness_expiry,
    b.odometer_km !== undefined ? Number(b.odometer_km) : existing.odometer_km,
    b.assigned_driver_id !== undefined ? (b.assigned_driver_id ? Number(b.assigned_driver_id) : null) : existing.assigned_driver_id,
    id,
    tid
  );
  const updated = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id);
  res.json({ vehicle: updated });
});

app.delete('/api/vehicles/:id', requireAuth, (req: AuthedRequest, res) => {
  const tid = req.auth!.tenantId;
  const id = Number(req.params.id);
  const count = (db.prepare('SELECT COUNT(*) as c FROM vehicles WHERE tenant_id = ?').get(tid) as { c: number }).c;
  if (count <= 1) {
    res.status(400).json({ error: 'Minimum 1 vehicle is required in your Transport CRM workspace.' });
    return;
  }
  db.prepare('DELETE FROM vehicles WHERE id = ? AND tenant_id = ?').run(id, tid);
  res.json({ deleted: true });
});

// Drivers CRUD
app.get('/api/drivers', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare('SELECT * FROM drivers WHERE tenant_id = ? ORDER BY id DESC').all(req.auth!.tenantId);
  res.json({ drivers: rows });
});

app.post('/api/drivers', requireAuth, (req: AuthedRequest, res) => {
  const { name, phone, license_no, license_expiry, status, salary_monthly, notes } = req.body;
  if (!name || !phone || !license_no) {
    res.status(400).json({ error: 'Driver name, phone, and license number are required' });
    return;
  }
  const result = db.prepare(`
    INSERT INTO drivers (tenant_id, name, phone, license_no, license_expiry, status, salary_monthly, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(req.auth!.tenantId, name, phone, license_no, license_expiry || '2028-12-31', status || 'available', Number(salary_monthly || 0), notes || '');
  const created = db.prepare('SELECT * FROM drivers WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ driver: created });
});

app.patch('/api/drivers/:id', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const tid = req.auth!.tenantId;
  const existing = db.prepare('SELECT * FROM drivers WHERE id = ? AND tenant_id = ?').get(id, tid) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Driver not found' });
    return;
  }
  const b = req.body;
  db.prepare(`
    UPDATE drivers SET name = ?, phone = ?, license_no = ?, license_expiry = ?, status = ?, salary_monthly = ?, notes = ?
    WHERE id = ? AND tenant_id = ?
  `).run(
    b.name ?? existing.name,
    b.phone ?? existing.phone,
    b.license_no ?? existing.license_no,
    b.license_expiry ?? existing.license_expiry,
    b.status ?? existing.status,
    b.salary_monthly !== undefined ? Number(b.salary_monthly) : existing.salary_monthly,
    b.notes ?? existing.notes,
    id,
    tid
  );
  res.json({ driver: db.prepare('SELECT * FROM drivers WHERE id = ?').get(id) });
});

app.delete('/api/drivers/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('DELETE FROM drivers WHERE id = ? AND tenant_id = ?').run(Number(req.params.id), req.auth!.tenantId);
  res.json({ deleted: true });
});

// Customers CRUD
app.get('/api/customers', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare(`
    SELECT c.*,
      COALESCE((SELECT SUM(total_amount - paid_amount) FROM invoices i WHERE i.customer_id = c.id AND i.tenant_id = c.tenant_id), 0) as outstanding_balance,
      (SELECT COUNT(*) FROM trips t WHERE t.customer_id = c.id AND t.tenant_id = c.tenant_id) as trip_count
    FROM customers c
    WHERE c.tenant_id = ?
    ORDER BY c.id DESC
  `).all(req.auth!.tenantId);
  res.json({ customers: rows });
});

app.post('/api/customers', requireAuth, (req: AuthedRequest, res) => {
  const { name, company, phone, email, gst_no, city, credit_limit } = req.body;
  if (!name || !company || !phone || !city) {
    res.status(400).json({ error: 'Contact name, company, phone, and city are required' });
    return;
  }
  const result = db.prepare(`
    INSERT INTO customers (tenant_id, name, company, phone, email, gst_no, city, credit_limit)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(req.auth!.tenantId, name, company, phone, email || '', gst_no || '', city, Number(credit_limit || 100000));
  res.status(201).json({ customer: db.prepare('SELECT * FROM customers WHERE id = ?').get(Number(result.lastInsertRowid)) });
});

app.delete('/api/customers/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('DELETE FROM customers WHERE id = ? AND tenant_id = ?').run(Number(req.params.id), req.auth!.tenantId);
  res.json({ deleted: true });
});

// Trips / Dispatch (LR) CRUD
app.get('/api/trips', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare(`
    SELECT t.*, v.registration_no, v.type as vehicle_type, d.name as driver_name, c.company as customer_company, c.name as customer_name
    FROM trips t
    LEFT JOIN vehicles v ON v.id = t.vehicle_id
    LEFT JOIN drivers d ON d.id = t.driver_id
    LEFT JOIN customers c ON c.id = t.customer_id
    WHERE t.tenant_id = ?
    ORDER BY t.id DESC
  `).all(req.auth!.tenantId);
  res.json({ trips: rows });
});

app.post('/api/trips', requireAuth, (req: AuthedRequest, res) => {
  const tid = req.auth!.tenantId;
  const { lr_number, vehicle_id, driver_id, customer_id, origin, destination, cargo_desc, weight_tons, freight_amount, advance_amount, status, dispatch_date, auto_invoice, gst_rate } = req.body;
  if (!vehicle_id || !customer_id || !origin || !destination || !cargo_desc) {
    res.status(400).json({ error: 'Vehicle, customer, origin, destination, and cargo description are required' });
    return;
  }
  const lr = lr_number || `LR-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
  const tripStatus = status || 'dispatched';
  const freight = Number(freight_amount || 0);
  const advance = Number(advance_amount || 0);

  const result = db.prepare(`
    INSERT INTO trips (tenant_id, lr_number, vehicle_id, driver_id, customer_id, origin, destination, cargo_desc, weight_tons, freight_amount, advance_amount, status, dispatch_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    tid,
    lr,
    Number(vehicle_id),
    driver_id ? Number(driver_id) : null,
    Number(customer_id),
    origin,
    destination,
    cargo_desc,
    Number(weight_tons || 0),
    freight,
    advance,
    tripStatus,
    dispatch_date || new Date().toISOString().slice(0, 10)
  );
  const tripId = Number(result.lastInsertRowid);

  if (tripStatus === 'dispatched' || tripStatus === 'in_transit') {
    db.prepare(`UPDATE vehicles SET status = 'on_trip' WHERE id = ? AND tenant_id = ?`).run(Number(vehicle_id), tid);
    if (driver_id) {
      db.prepare(`UPDATE drivers SET status = 'on_trip' WHERE id = ? AND tenant_id = ?`).run(Number(driver_id), tid);
    }
  }

  let autoCreatedInvoice = null;
  if (auto_invoice && freight > 0) {
    const rate = Number(gst_rate ?? 5);
    const gstAmt = Math.round((freight * rate) / 100);
    const totalAmt = freight + gstAmt;
    const invStatus = advance >= totalAmt ? 'paid' : advance > 0 ? 'partial' : 'sent';
    const invNo = `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const issued = dispatch_date || new Date().toISOString().slice(0, 10);
    const due = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);
    const invRes = db.prepare(`
      INSERT INTO invoices (tenant_id, invoice_no, customer_id, trip_id, subtotal, gst_rate, gst_amount, total_amount, paid_amount, status, due_date, issued_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(tid, invNo, Number(customer_id), tripId, freight, rate, gstAmt, totalAmt, advance, invStatus, due, issued);
    autoCreatedInvoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(Number(invRes.lastInsertRowid));
  }

  const created = db.prepare('SELECT * FROM trips WHERE id = ?').get(tripId);
  res.status(201).json({ trip: created, invoice: autoCreatedInvoice });
});

app.patch('/api/trips/:id', requireAuth, (req: AuthedRequest, res) => {
  const tid = req.auth!.tenantId;
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM trips WHERE id = ? AND tenant_id = ?').get(id, tid) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Trip not found' });
    return;
  }
  const { status, pod_status, delivery_date } = req.body;
  const nextStatus = status ?? existing.status;
  const nextPod = pod_status ?? existing.pod_status;
  const nextDelivery = delivery_date ?? (nextStatus === 'delivered' && !existing.delivery_date ? new Date().toISOString().slice(0, 10) : existing.delivery_date);

  db.prepare('UPDATE trips SET status = ?, pod_status = ?, delivery_date = ? WHERE id = ? AND tenant_id = ?')
    .run(nextStatus, nextPod, nextDelivery, id, tid);

  if (nextStatus === 'delivered' || nextStatus === 'cancelled') {
    db.prepare(`UPDATE vehicles SET status = 'active' WHERE id = ? AND tenant_id = ?`).run(Number(existing.vehicle_id), tid);
    if (existing.driver_id) {
      db.prepare(`UPDATE drivers SET status = 'available' WHERE id = ? AND tenant_id = ?`).run(Number(existing.driver_id), tid);
    }
  } else if (nextStatus === 'dispatched' || nextStatus === 'in_transit') {
    db.prepare(`UPDATE vehicles SET status = 'on_trip' WHERE id = ? AND tenant_id = ?`).run(Number(existing.vehicle_id), tid);
    if (existing.driver_id) {
      db.prepare(`UPDATE drivers SET status = 'on_trip' WHERE id = ? AND tenant_id = ?`).run(Number(existing.driver_id), tid);
    }
  }

  res.json({ trip: db.prepare('SELECT * FROM trips WHERE id = ?').get(id) });
});

app.delete('/api/trips/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('DELETE FROM trips WHERE id = ? AND tenant_id = ?').run(Number(req.params.id), req.auth!.tenantId);
  res.json({ deleted: true });
});

// Expenses CRUD
app.get('/api/expenses', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare(`
    SELECT e.*, v.registration_no, t.lr_number
    FROM expenses e
    LEFT JOIN vehicles v ON v.id = e.vehicle_id
    LEFT JOIN trips t ON t.id = e.trip_id
    WHERE e.tenant_id = ?
    ORDER BY e.expense_date DESC, e.id DESC
  `).all(req.auth!.tenantId);
  res.json({ expenses: rows });
});

app.post('/api/expenses', requireAuth, (req: AuthedRequest, res) => {
  const { vehicle_id, trip_id, category, amount, description, expense_date } = req.body;
  if (!category || !amount) {
    res.status(400).json({ error: 'Category and amount are required' });
    return;
  }
  const result = db.prepare(`
    INSERT INTO expenses (tenant_id, vehicle_id, trip_id, category, amount, description, expense_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.auth!.tenantId,
    vehicle_id ? Number(vehicle_id) : null,
    trip_id ? Number(trip_id) : null,
    category,
    Number(amount),
    description || '',
    expense_date || new Date().toISOString().slice(0, 10)
  );
  res.status(201).json({ expense: db.prepare('SELECT * FROM expenses WHERE id = ?').get(Number(result.lastInsertRowid)) });
});

app.delete('/api/expenses/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('DELETE FROM expenses WHERE id = ? AND tenant_id = ?').run(Number(req.params.id), req.auth!.tenantId);
  res.json({ deleted: true });
});

// Invoices CRUD
app.get('/api/invoices', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare(`
    SELECT i.*, c.company as customer_company, c.name as customer_name, c.gst_no as customer_gst, t.lr_number
    FROM invoices i
    LEFT JOIN customers c ON c.id = i.customer_id
    LEFT JOIN trips t ON t.id = i.trip_id
    WHERE i.tenant_id = ?
    ORDER BY i.id DESC
  `).all(req.auth!.tenantId);
  res.json({ invoices: rows });
});

app.post('/api/invoices', requireAuth, (req: AuthedRequest, res) => {
  const { invoice_no, customer_id, trip_id, subtotal, gst_rate, paid_amount, due_date, issued_date } = req.body;
  if (!customer_id || !subtotal) {
    res.status(400).json({ error: 'Customer and subtotal amount are required' });
    return;
  }
  const sub = Number(subtotal);
  const rate = Number(gst_rate ?? 5);
  const gst = Math.round((sub * rate) / 100);
  const total = sub + gst;
  const paid = Number(paid_amount || 0);
  const status = paid >= total ? 'paid' : paid > 0 ? 'partial' : 'sent';
  const invNo = invoice_no || `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

  const result = db.prepare(`
    INSERT INTO invoices (tenant_id, invoice_no, customer_id, trip_id, subtotal, gst_rate, gst_amount, total_amount, paid_amount, status, due_date, issued_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.auth!.tenantId,
    invNo,
    Number(customer_id),
    trip_id ? Number(trip_id) : null,
    sub,
    rate,
    gst,
    total,
    paid,
    status,
    due_date || new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    issued_date || new Date().toISOString().slice(0, 10)
  );
  res.status(201).json({ invoice: db.prepare('SELECT * FROM invoices WHERE id = ?').get(Number(result.lastInsertRowid)) });
});

app.patch('/api/invoices/:id', requireAuth, (req: AuthedRequest, res) => {
  const tid = req.auth!.tenantId;
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM invoices WHERE id = ? AND tenant_id = ?').get(id, tid) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }
  const paid = req.body.paid_amount !== undefined ? Number(req.body.paid_amount) : Number(existing.paid_amount);
  const total = Number(existing.total_amount);
  const status = req.body.status ?? (paid >= total ? 'paid' : paid > 0 ? 'partial' : String(existing.status));
  db.prepare('UPDATE invoices SET paid_amount = ?, status = ? WHERE id = ? AND tenant_id = ?').run(paid, status, id, tid);
  res.json({ invoice: db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) });
});

// Team / RBAC Users
app.get('/api/team', requireAuth, (req: AuthedRequest, res) => {
  const users = db.prepare('SELECT id, name, email, role, phone, created_at FROM users WHERE tenant_id = ? ORDER BY id ASC').all(req.auth!.tenantId);
  res.json({ users });
});

app.post('/api/team', requireAuth, (req: AuthedRequest, res) => {
  const tid = req.auth!.tenantId;
  const tenant = db.prepare('SELECT plan FROM tenants WHERE id = ?').get(tid) as { plan: string };
  const maxUsers = PLAN_LIMITS[tenant.plan]?.maxUsers ?? 2;
  const count = (db.prepare('SELECT COUNT(*) as c FROM users WHERE tenant_id = ?').get(tid) as { c: number }).c;
  if (count >= maxUsers) {
    res.status(403).json({ error: `Team member limit reached (${count}/${maxUsers}) on ${tenant.plan} plan.` });
    return;
  }
  const { name, email, password, role, phone } = req.body;
  if (!name || !email || !password) {
    res.status(400).json({ error: 'Name, email, and password are required' });
    return;
  }
  const existing = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email.trim());
  if (existing) {
    res.status(409).json({ error: 'Email already registered' });
    return;
  }
  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (tenant_id, name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?, ?)')
    .run(tid, name, email.trim().toLowerCase(), hash, role || 'dispatcher', phone || '');
  res.status(201).json({
    user: db.prepare('SELECT id, name, email, role, phone, created_at FROM users WHERE id = ?').get(Number(result.lastInsertRowid)),
  });
});

// AI Fleet Intelligence & Dispatch Recommendations
app.get('/api/ai/insights', requireAuth, (req: AuthedRequest, res) => {
  const tid = req.auth!.tenantId;
  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(tid) as { currency: string; plan: string; max_vehicles: number };
  const idleVehicles = db.prepare(`SELECT id, registration_no, type FROM vehicles WHERE tenant_id = ? AND status = 'active'`).all(tid) as Array<{ id: number; registration_no: string; type: string }>;
  const maintVehicles = db.prepare(`SELECT id, registration_no FROM vehicles WHERE tenant_id = ? AND status = 'maintenance'`).all(tid) as Array<{ id: number; registration_no: string }>;
  const pendingPods = db.prepare(`SELECT id, lr_number, origin, destination FROM trips WHERE tenant_id = ? AND status = 'delivered' AND pod_status != 'verified'`).all(tid) as Array<{ id: number; lr_number: string; origin: string; destination: string }>;
  const unpaidInvoices = db.prepare(`
    SELECT i.invoice_no, (i.total_amount - i.paid_amount) as balance, c.company
    FROM invoices i JOIN customers c ON c.id = i.customer_id
    WHERE i.tenant_id = ? AND i.status != 'paid' AND (i.total_amount - i.paid_amount) > 0
  `).all(tid) as Array<{ invoice_no: string; balance: number; company: string }>;
  const freightSum = (db.prepare(`SELECT COALESCE(SUM(freight_amount), 0) as s FROM trips WHERE tenant_id = ?`).get(tid) as { s: number }).s;
  const expSum = (db.prepare(`SELECT COALESCE(SUM(amount), 0) as s FROM expenses WHERE tenant_id = ?`).get(tid) as { s: number }).s;
  const marginPct = freightSum > 0 ? Math.round(((freightSum - expSum) / freightSum) * 100) : 0;

  const insights: Array<{ id: string; level: 'info' | 'warning' | 'success'; title: string; detail: string; actionLabel: string; actionTab: string }> = [];

  if (idleVehicles.length > 0) {
    insights.push({
      id: 'idle-fleet',
      level: 'info',
      title: `${idleVehicles.length} vehicle${idleVehicles.length > 1 ? 's' : ''} ready for dispatch`,
      detail: `${idleVehicles.map((v) => v.registration_no).slice(0, 3).join(', ')} idle. Assign a new LR to maximize daily utilization.`,
      actionLabel: 'Dispatch Now',
      actionTab: 'trips',
    });
  }
  if (unpaidInvoices.length > 0) {
    const totalDue = unpaidInvoices.reduce((acc, inv) => acc + Number(inv.balance), 0);
    insights.push({
      id: 'receivables',
      level: 'warning',
      title: `${unpaidInvoices.length} pending GST invoice${unpaidInvoices.length > 1 ? 's' : ''}`,
      detail: `Top receivable: ${unpaidInvoices[0].company} (${unpaidInvoices[0].invoice_no}). Total outstanding: ${tenant.currency === 'USD' ? '$' : '₹'}${totalDue.toLocaleString()}.`,
      actionLabel: 'Collect Payment',
      actionTab: 'finance',
    });
  }
  if (maintVehicles.length > 0) {
    insights.push({
      id: 'maintenance',
      level: 'warning',
      title: `${maintVehicles.length} vehicle in workshop`,
      detail: `${maintVehicles.map((v) => v.registration_no).join(', ')} currently marked Maintenance. Log repair costs or return to Ready.`,
      actionLabel: 'Check Fleet',
      actionTab: 'fleet',
    });
  }
  if (pendingPods.length > 0) {
    insights.push({
      id: 'pod-pending',
      level: 'warning',
      title: `${pendingPods.length} delivered trip missing POD`,
      detail: `${pendingPods[0].lr_number} (${pendingPods[0].origin} → ${pendingPods[0].destination}) needs POD verification before final settlement.`,
      actionLabel: 'Verify POD',
      actionTab: 'trips',
    });
  }
  insights.push({
    id: 'margin-health',
    level: marginPct >= 50 ? 'success' : 'info',
    title: `Operating margin at ${marginPct}%`,
    detail: `Total freight ${tenant.currency === 'USD' ? '$' : '₹'}${freightSum.toLocaleString()} vs expenses ${tenant.currency === 'USD' ? '$' : '₹'}${expSum.toLocaleString()}.`,
    actionLabel: 'View Ledger',
    actionTab: 'finance',
  });

  res.json({ insights, marginPct });
});

// AI Operations Copilot Query
app.post('/api/ai/ask', requireAuth, (req: AuthedRequest, res) => {
  const tid = req.auth!.tenantId;
  const question = String((req.body as { question?: string }).question || '').toLowerCase().trim();
  if (!question) {
    res.status(400).json({ error: 'Please enter a question for Transport AI.' });
    return;
  }

  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(tid) as { name: string; currency: string; plan: string; max_vehicles: number };
  const cur = tenant.currency === 'USD' ? '$' : '₹';

  if (question.includes('profit') || question.includes('margin') || question.includes('revenue') || question.includes('earn')) {
    const freight = (db.prepare(`SELECT COALESCE(SUM(freight_amount), 0) as s FROM trips WHERE tenant_id = ?`).get(tid) as { s: number }).s;
    const exp = (db.prepare(`SELECT COALESCE(SUM(amount), 0) as s FROM expenses WHERE tenant_id = ?`).get(tid) as { s: number }).s;
    const net = freight - exp;
    const pct = freight > 0 ? Math.round((net / freight) * 100) : 0;
    res.json({
      answer: `For ${tenant.name}, total freight revenue is ${cur}${freight.toLocaleString()} and operating expenses are ${cur}${exp.toLocaleString()}, giving a net operating profit of ${cur}${net.toLocaleString()} (${pct}% margin).`,
      suggestedTab: 'finance',
      suggestedLabel: 'Open Finance & GST',
    });
    return;
  }

  if (question.includes('available') || question.includes('idle') || question.includes('truck') || question.includes('vehicle') || question.includes('dispatch')) {
    const ready = db.prepare(`SELECT registration_no, type, capacity_tons FROM vehicles WHERE tenant_id = ? AND status = 'active'`).all(tid) as Array<{ registration_no: string; type: string; capacity_tons: number }>;
    const onTrip = db.prepare(`SELECT registration_no FROM vehicles WHERE tenant_id = ? AND status = 'on_trip'`).all(tid) as Array<{ registration_no: string }>;
    const total = (db.prepare(`SELECT COUNT(*) as c FROM vehicles WHERE tenant_id = ?`).get(tid) as { c: number }).c;
    const answer = ready.length > 0
      ? `You have ${ready.length} vehicle(s) ready for dispatch: ${ready.map((v) => `${v.registration_no} (${v.type}, ${v.capacity_tons}T)`).join(', ')}. Currently ${onTrip.length} on trip out of ${total}/${tenant.max_vehicles} plan capacity.`
      : `All ${total} vehicles are currently on trip or in maintenance (${onTrip.length} on trip).`;
    res.json({ answer, suggestedTab: 'trips', suggestedLabel: 'Create New Dispatch (LR)' });
    return;
  }

  if (question.includes('owe') || question.includes('due') || question.includes('invoice') || question.includes('payment') || question.includes('receivable')) {
    const dues = db.prepare(`
      SELECT c.company, i.invoice_no, (i.total_amount - i.paid_amount) as balance
      FROM invoices i JOIN customers c ON c.id = i.customer_id
      WHERE i.tenant_id = ? AND (i.total_amount - i.paid_amount) > 0
    `).all(tid) as Array<{ company: string; invoice_no: string; balance: number }>;
    const total = dues.reduce((s, d) => s + Number(d.balance), 0);
    const answer = dues.length > 0
      ? `Total receivables due: ${cur}${total.toLocaleString()} across ${dues.length} invoice(s): ${dues.map((d) => `${d.company} (${d.invoice_no}: ${cur}${Number(d.balance).toLocaleString()})`).join('; ')}.`
      : `All GST invoices are fully paid! Zero receivables pending.`;
    res.json({ answer, suggestedTab: 'finance', suggestedLabel: 'View GST Invoices' });
    return;
  }

  if (question.includes('expir') || question.includes('doc') || question.includes('insurance') || question.includes('fitness') || question.includes('permit')) {
    const docs = db.prepare(`SELECT registration_no, insurance_expiry, fitness_expiry FROM vehicles WHERE tenant_id = ? ORDER BY fitness_expiry ASC LIMIT 3`).all(tid) as Array<{ registration_no: string; insurance_expiry: string; fitness_expiry: string }>;
    const answer = docs.length > 0
      ? `Upcoming vehicle compliance dates: ${docs.map((d) => `${d.registration_no} (Ins: ${d.insurance_expiry}, Fit: ${d.fitness_expiry})`).join(' | ')}.`
      : `No vehicles found in this workspace.`;
    res.json({ answer, suggestedTab: 'fleet', suggestedLabel: 'Open Fleet & Compliance' });
    return;
  }

  const vCount = (db.prepare(`SELECT COUNT(*) as c FROM vehicles WHERE tenant_id = ?`).get(tid) as { c: number }).c;
  const activeTrips = (db.prepare(`SELECT COUNT(*) as c FROM trips WHERE tenant_id = ? AND status IN ('planned','dispatched','in_transit')`).get(tid) as { c: number }).c;
  res.json({
    answer: `${tenant.name} (${tenant.plan.toUpperCase()} plan) has ${vCount}/${tenant.max_vehicles} vehicles and ${activeTrips} active dispatch(es). Ask me about "profit", "available trucks", "receivables due", or "expiring documents".`,
    suggestedTab: 'dashboard',
    suggestedLabel: 'Back to Dashboard',
  });
});

// Serve production build if dist exists (useful for standalone / Electron / Docker)
const distDir = path.join(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

export function startServer(port = PORT) {
  return app.listen(port, () => {
    console.log(`My Transport CRM API listening on http://localhost:${port}`);
  });
}

if (process.env.NO_AUTO_START !== 'true') {
  startServer();
}

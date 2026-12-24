import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import bcrypt from 'bcryptjs';

const dataDir = process.env.TRANSPORT_CRM_DATA_DIR || path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'transport_crm.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export const PLAN_LIMITS: Record<string, { label: string; maxVehicles: number; maxUsers: number; maxBranches: number; priceInr: number }> = {
  starter: { label: 'Starter (Individual Owner)', maxVehicles: 5, maxUsers: 2, maxBranches: 1, priceInr: 499 },
  growth: { label: 'Growth (Transport Company)', maxVehicles: 50, maxUsers: 15, maxBranches: 5, priceInr: 2499 },
  enterprise: { label: 'Enterprise (SaaS Fleet)', maxVehicles: 500, maxUsers: 999, maxBranches: 999, priceInr: 7999 },
};

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tenants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      business_type TEXT NOT NULL DEFAULT 'individual',
      plan TEXT NOT NULL DEFAULT 'starter',
      max_vehicles INTEGER NOT NULL DEFAULT 5,
      gst_number TEXT DEFAULT '',
      address TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      currency TEXT NOT NULL DEFAULT 'INR',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'owner',
      phone TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS drivers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      license_no TEXT NOT NULL,
      license_expiry TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'available',
      salary_monthly REAL NOT NULL DEFAULT 0,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER NOT NULL,
      registration_no TEXT NOT NULL,
      type TEXT NOT NULL,
      make_model TEXT NOT NULL,
      capacity_tons REAL NOT NULL DEFAULT 10,
      status TEXT NOT NULL DEFAULT 'active',
      insurance_expiry TEXT NOT NULL,
      permit_expiry TEXT NOT NULL,
      fitness_expiry TEXT NOT NULL,
      odometer_km INTEGER NOT NULL DEFAULT 0,
      assigned_driver_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (assigned_driver_id) REFERENCES drivers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      company TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      gst_no TEXT DEFAULT '',
      city TEXT NOT NULL,
      credit_limit REAL NOT NULL DEFAULT 100000,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS trips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER NOT NULL,
      lr_number TEXT NOT NULL,
      vehicle_id INTEGER NOT NULL,
      driver_id INTEGER,
      customer_id INTEGER NOT NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      cargo_desc TEXT NOT NULL,
      weight_tons REAL NOT NULL DEFAULT 0,
      freight_amount REAL NOT NULL DEFAULT 0,
      advance_amount REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'planned',
      dispatch_date TEXT NOT NULL,
      delivery_date TEXT DEFAULT '',
      pod_status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
      FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER NOT NULL,
      vehicle_id INTEGER,
      trip_id INTEGER,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT DEFAULT '',
      expense_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
      FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER NOT NULL,
      invoice_no TEXT NOT NULL,
      customer_id INTEGER NOT NULL,
      trip_id INTEGER,
      subtotal REAL NOT NULL,
      gst_rate REAL NOT NULL DEFAULT 5,
      gst_amount REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      paid_amount REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'sent',
      due_date TEXT NOT NULL,
      issued_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
      FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE SET NULL
    );
  `);

  const tenantCount = db.prepare('SELECT COUNT(*) as count FROM tenants').get() as { count: number };
  if (tenantCount.count === 0) {
    seedDemoData();
  }
}

function seedDemoData() {
  const hash = bcrypt.hashSync('demo1234', 10);

  // 1. Individual Owner (Min 1 Vehicle - Starter Plan)
  const t1 = db.prepare(`
    INSERT INTO tenants (name, business_type, plan, max_vehicles, gst_number, address, phone, currency)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run('Singh Owner-Operator Transport', 'individual', 'starter', 5, '07AABCS1429B1Z5', 'Sanjay Gandhi Transport Nagar, Delhi', '+91 98110 44521', 'INR');
  const t1Id = Number(t1.lastInsertRowid);

  db.prepare(`INSERT INTO users (tenant_id, name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(t1Id, 'Harpreet Singh', 'owner@singhtransport.in', hash, 'owner', '+91 98110 44521');

  const d1 = db.prepare(`INSERT INTO drivers (tenant_id, name, phone, license_no, license_expiry, status, salary_monthly, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(t1Id, 'Harpreet Singh (Self)', '+91 98110 44521', 'DL-0420180049211', '2028-06-15', 'on_trip', 0, 'Owner-operator');

  const v1 = db.prepare(`INSERT INTO vehicles (tenant_id, registration_no, type, make_model, capacity_tons, status, insurance_expiry, permit_expiry, fitness_expiry, odometer_km, assigned_driver_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(t1Id, 'DL-01-GC-7842', '12-Wheeler Truck', 'Tata Prima 3530.K', 25, 'on_trip', '2027-03-18', '2027-08-10', '2027-01-25', 142800, Number(d1.lastInsertRowid));

  const c1 = db.prepare(`INSERT INTO customers (tenant_id, name, company, phone, email, gst_no, city, credit_limit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(t1Id, 'Rajesh Sharma', 'Apex Steel Traders', '+91 98201 11223', 'dispatch@apexsteel.in', '27AABCA9921M1Z2', 'Mumbai', 250000);

  const tr1 = db.prepare(`INSERT INTO trips (tenant_id, lr_number, vehicle_id, driver_id, customer_id, origin, destination, cargo_desc, weight_tons, freight_amount, advance_amount, status, dispatch_date, delivery_date, pod_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(t1Id, 'LR-2026-101', Number(v1.lastInsertRowid), Number(d1.lastInsertRowid), Number(c1.lastInsertRowid), 'Delhi NCR', 'Jaipur', 'TMT Steel Bars', 22.5, 48500, 20000, 'in_transit', '2026-12-22', '', 'pending');

  db.prepare(`INSERT INTO expenses (tenant_id, vehicle_id, trip_id, category, amount, description, expense_date) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(t1Id, Number(v1.lastInsertRowid), Number(tr1.lastInsertRowid), 'Fuel', 14200, 'HPCL Diesel 150L - NH48', '2026-12-22');
  db.prepare(`INSERT INTO expenses (tenant_id, vehicle_id, trip_id, category, amount, description, expense_date) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(t1Id, Number(v1.lastInsertRowid), Number(tr1.lastInsertRowid), 'Toll', 2150, 'FASTag NH48 Toll', '2026-12-22');

  db.prepare(`INSERT INTO invoices (tenant_id, invoice_no, customer_id, trip_id, subtotal, gst_rate, gst_amount, total_amount, paid_amount, status, due_date, issued_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(t1Id, 'INV-2026-001', Number(c1.lastInsertRowid), Number(tr1.lastInsertRowid), 48500, 5, 2425, 50925, 20000, 'partial', '2027-01-05', '2026-12-22');

  // 2. Transport Company (Growth Plan - Multi-Vehicle & Multi-Driver)
  const t2 = db.prepare(`
    INSERT INTO tenants (name, business_type, plan, max_vehicles, gst_number, address, phone, currency)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run('Bharat Express Logistics Pvt Ltd', 'company', 'growth', 50, '27AABCB8841K1Z9', 'Plot 42, Kalamboli Steel Market, Navi Mumbai', '+91 22 4902 8800', 'INR');
  const t2Id = Number(t2.lastInsertRowid);

  db.prepare(`INSERT INTO users (tenant_id, name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(t2Id, 'Vikram Deshmukh', 'ops@bharatlogistics.in', hash, 'owner', '+91 98200 77881');
  db.prepare(`INSERT INTO users (tenant_id, name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(t2Id, 'Neha Kulkarni', 'accounts@bharatlogistics.in', hash, 'accountant', '+91 98200 77882');

  const driversData = [
    ['Ramesh Yadav', '+91 97654 11001', 'MH-4320170081234', '2028-04-20', 'on_trip', 24000],
    ['Suresh Patil', '+91 97654 11002', 'MH-4320190045123', '2027-11-12', 'on_trip', 22000],
    ['Mahesh Chauhan', '+91 97654 11003', 'GJ-0520160099112', '2027-02-05', 'available', 23000],
    ['Imran Sheikh', '+91 97654 11004', 'MH-0420200012398', '2029-01-30', 'available', 21000],
  ];
  const dIds: number[] = [];
  for (const d of driversData) {
    const res = db.prepare(`INSERT INTO drivers (tenant_id, name, phone, license_no, license_expiry, status, salary_monthly) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(t2Id, ...d);
    dIds.push(Number(res.lastInsertRowid));
  }

  const vehiclesData = [
    ['MH-43-BP-9012', '40ft Container', 'Volvo FH16 540', 32, 'on_trip', '2027-05-14', '2027-09-20', '2027-04-10', 210450, dIds[0]],
    ['MH-43-BP-9018', 'Trailer 32ft', 'Ashok Leyland 4825', 28, 'on_trip', '2027-02-28', '2027-07-15', '2027-01-12', 184200, dIds[1]],
    ['MH-46-AF-3301', '10-Wheeler Truck', 'BharatBenz 2823R', 20, 'active', '2027-08-01', '2028-01-10', '2027-06-19', 96400, dIds[2]],
    ['MH-46-AF-3305', 'LCV 17ft', 'Eicher Pro 2095XP', 8, 'maintenance', '2027-04-11', '2027-10-05', '2027-03-22', 112300, dIds[3]],
    ['GJ-05-BX-4410', 'Tanker', 'Tata Signa 4018.S', 26, 'active', '2027-06-22', '2027-12-01', '2027-05-18', 155900, null],
  ];
  const vIds: number[] = [];
  for (const v of vehiclesData) {
    const res = db.prepare(`INSERT INTO vehicles (tenant_id, registration_no, type, make_model, capacity_tons, status, insurance_expiry, permit_expiry, fitness_expiry, odometer_km, assigned_driver_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(t2Id, ...v);
    vIds.push(Number(res.lastInsertRowid));
  }

  const customersData = [
    ['Anil Mehta', 'Reliance Polymers Ltd', '+91 98211 30041', 'logistics@relpoly.com', '27AAACR5055K1Z1', 'Mumbai', 1000000],
    ['Kavita Nair', 'Southern Pharma Coldchain', '+91 98450 22910', 'supply@southernpharma.in', '29AABCS7712L1Z4', 'Bengaluru', 750000],
    ['Deepak Agarwal', 'IndoAgro Exports', '+91 98290 66118', 'dispatch@indoagro.co.in', '08AAACI4410P1Z8', 'Ahmedabad', 500000],
  ];
  const cIds: number[] = [];
  for (const c of customersData) {
    const res = db.prepare(`INSERT INTO customers (tenant_id, name, company, phone, email, gst_no, city, credit_limit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(t2Id, ...c);
    cIds.push(Number(res.lastInsertRowid));
  }

  const tripsData = [
    ['LR-BEL-401', vIds[0], dIds[0], cIds[0], 'Nhava Sheva Port', 'Bengaluru Peenya', 'Industrial Polymer Granules', 29.0, 92000, 35000, 'in_transit', '2026-12-21', '', 'pending'],
    ['LR-BEL-402', vIds[1], dIds[1], cIds[1], 'Pune Chakan', 'Hyderabad Genome Valley', 'Medical Packaging Pallets', 18.5, 64000, 20000, 'dispatched', '2026-12-23', '', 'pending'],
    ['LR-BEL-398', vIds[2], dIds[2], cIds[2], 'Ahmedabad', 'Mumbai Bhiwandi', 'Packaged Basmati Rice', 19.0, 46000, 15000, 'delivered', '2026-12-16', '2026-12-18', 'verified'],
    ['LR-BEL-395', vIds[4], dIds[3], cIds[0], 'Hazira', 'Pune Ranjangaon', 'Liquid Chemical Base', 24.0, 78000, 25000, 'delivered', '2026-12-12', '2026-12-14', 'verified'],
  ];
  const trIds: number[] = [];
  for (const tr of tripsData) {
    const res = db.prepare(`INSERT INTO trips (tenant_id, lr_number, vehicle_id, driver_id, customer_id, origin, destination, cargo_desc, weight_tons, freight_amount, advance_amount, status, dispatch_date, delivery_date, pod_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(t2Id, ...tr);
    trIds.push(Number(res.lastInsertRowid));
  }

  const expData = [
    [vIds[0], trIds[0], 'Fuel', 28400, 'IOCL Diesel 300L - Pune Bypass', '2026-12-21'],
    [vIds[0], trIds[0], 'Toll', 4850, 'Mumbai-Bengaluru Corridor Tolls', '2026-12-22'],
    [vIds[3], null, 'Maintenance', 18900, 'Brake lining & clutch plate overhaul', '2026-12-20'],
    [vIds[2], trIds[2], 'Driver Allowance', 3500, 'Trip Bhatta - Ahmedabad to Mumbai', '2026-12-17'],
  ];
  for (const e of expData) {
    db.prepare(`INSERT INTO expenses (tenant_id, vehicle_id, trip_id, category, amount, description, expense_date) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(t2Id, ...e);
  }

  db.prepare(`INSERT INTO invoices (tenant_id, invoice_no, customer_id, trip_id, subtotal, gst_rate, gst_amount, total_amount, paid_amount, status, due_date, issued_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(t2Id, 'INV-BEL-2026-88', cIds[2], trIds[2], 46000, 5, 2300, 48300, 48300, 'paid', '2026-12-28', '2026-12-18');
  db.prepare(`INSERT INTO invoices (tenant_id, invoice_no, customer_id, trip_id, subtotal, gst_rate, gst_amount, total_amount, paid_amount, status, due_date, issued_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(t2Id, 'INV-BEL-2026-89', cIds[0], trIds[3], 78000, 5, 3900, 81900, 25000, 'partial', '2027-01-02', '2026-12-15');
  db.prepare(`INSERT INTO invoices (tenant_id, invoice_no, customer_id, trip_id, subtotal, gst_rate, gst_amount, total_amount, paid_amount, status, due_date, issued_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(t2Id, 'INV-BEL-2026-90', cIds[0], trIds[0], 92000, 5, 4600, 96600, 0, 'sent', '2027-01-10', '2026-12-22');

  // 3. Enterprise SaaS Fleet Tenant
  const t3 = db.prepare(`
    INSERT INTO tenants (name, business_type, plan, max_vehicles, gst_number, address, phone, currency)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run('FleetScale Enterprise Network', 'enterprise', 'enterprise', 500, '29AAACF1234E1Z0', 'Electronic City Phase 1, Bengaluru', '+91 80 4120 9900', 'INR');
  const t3Id = Number(t3.lastInsertRowid);

  db.prepare(`INSERT INTO users (tenant_id, name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(t3Id, 'Arjun Menon', 'admin@fleetscale.io', hash, 'owner', '+91 99001 55000');

  const d3 = db.prepare(`INSERT INTO drivers (tenant_id, name, phone, license_no, license_expiry, status, salary_monthly) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(t3Id, 'Karthik Rao', '+91 98451 99001', 'KA-0120180077211', '2028-09-10', 'available', 26000);
  db.prepare(`INSERT INTO vehicles (tenant_id, registration_no, type, make_model, capacity_tons, status, insurance_expiry, permit_expiry, fitness_expiry, odometer_km, assigned_driver_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(t3Id, 'KA-01-AG-5501', 'Reefer 32ft', 'Scania P410', 28, 'active', '2027-11-20', '2028-02-14', '2027-09-30', 64200, Number(d3.lastInsertRowid));
}

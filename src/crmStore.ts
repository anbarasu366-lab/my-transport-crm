import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export const PLAN_LIMITS: Record<string, { label: string; maxVehicles: number; maxUsers: number; maxBranches: number; priceInr: number }> = {
  personal: { label: 'Personal (1 Bike / Scooter)', maxVehicles: 1, maxUsers: 1, maxBranches: 1, priceInr: 99 },
  starter: { label: 'Starter (Individual Owner)', maxVehicles: 5, maxUsers: 2, maxBranches: 1, priceInr: 499 },
  growth: { label: 'Growth (Transport Company)', maxVehicles: 50, maxUsers: 15, maxBranches: 5, priceInr: 3499 },
  enterprise: { label: 'Enterprise (SaaS Fleet)', maxVehicles: 500, maxUsers: 999, maxBranches: 999, priceInr: 11999 },
};

export interface Workspace {
  id: string;
  ownerId: string;
  name: string;
  businessType: 'individual' | 'company' | 'enterprise';
  plan: 'personal' | 'starter' | 'growth' | 'enterprise';
  maxVehicles: number;
  gstNumber: string;
  address: string;
  phone: string;
  currency: string;
  bonusDays?: number;
  createdAt: string;
}

export interface MemberDoc {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: 'dispatcher' | 'accountant' | 'driver';
  createdAt: string;
}

export interface VehicleDoc {
  id: string;
  ownerId: string;
  registrationNo: string;
  type: string;
  makeModel: string;
  capacityTons: number;
  status: string;
  insuranceExpiry: string;
  permitExpiry: string;
  fitnessExpiry: string;
  odometerKm: number;
  assignedDriverId: string;
  driverName: string;
  createdAt: string;
}

export interface DriverDoc {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  licenseNo: string;
  licenseExpiry: string;
  licenseClass?: string;
  city?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  upiId?: string;
  insurerPolicy?: string;
  oilGrade?: string;
  dailyEmi?: string;
  status: string;
  salaryMonthly: number;
  createdAt: string;
}

export interface CustomerDoc {
  id: string;
  ownerId: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  gstNo: string;
  city: string;
  creditLimit: number;
  createdAt: string;
}

export interface TripDoc {
  id: string;
  ownerId: string;
  lrNumber: string;
  vehicleId: string;
  driverId: string;
  customerId: string;
  registrationNo: string;
  driverName: string;
  customerCompany: string;
  origin: string;
  destination: string;
  cargoDesc: string;
  weightTons: number;
  freightAmount: number;
  advanceAmount: number;
  status: string;
  dispatchDate: string;
  deliveryDate: string;
  podStatus: string;
  ewayBillNo?: string;
  ewayExpiry?: string;
  truckSource?: 'own' | 'market';
  brokerName?: string;
  lorryHireCost?: number;
  createdAt: string;
}

export interface ExpenseDoc {
  id: string;
  ownerId: string;
  vehicleId: string;
  tripId: string;
  registrationNo: string;
  lrNumber: string;
  category: string;
  amount: number;
  description: string;
  expenseDate: string;
  createdAt: string;
}

export interface InvoiceDoc {
  id: string;
  ownerId: string;
  invoiceNo: string;
  customerId: string;
  customerCompany: string;
  customerName: string;
  customerGst: string;
  tripId: string;
  lrNumber: string;
  subtotal: number;
  gstRate: number;
  gstAmount: number;
  totalAmount: number;
  paidAmount: number;
  status: string;
  dueDate: string;
  issuedDate: string;
  createdAt: string;
}

export function formatMoney(amount: number, currency = 'INR'): string {
  const val = Number(amount || 0);
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
  }
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
}

let demoActive = false;
let demoState: {
  workspace: Workspace;
  vehicles: VehicleDoc[];
  drivers: DriverDoc[];
  customers: CustomerDoc[];
  trips: TripDoc[];
  expenses: ExpenseDoc[];
  invoices: InvoiceDoc[];
} | null = null;

export function setDemoActive(active: boolean) {
  demoActive = active;
  if (active && !demoState) {
    demoState = JSON.parse(JSON.stringify(DEMO_SNAPSHOT));
  }
  if (!active) {
    demoState = null;
  }
}

export function getDemoData() {
  if (!demoState) {
    demoState = JSON.parse(JSON.stringify(DEMO_SNAPSHOT));
  }
  return {
    workspace: { ...demoState!.workspace },
    vehicles: [...demoState!.vehicles],
    drivers: [...demoState!.drivers],
    customers: [...demoState!.customers],
    trips: [...demoState!.trips],
    expenses: [...demoState!.expenses],
    invoices: [...demoState!.invoices],
  };
}

async function listOwned<T>(colName: string, uid: string): Promise<T[]> {
  try {
    const q = query(collection(db, colName), where('ownerId', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

export async function ensureWorkspace(
  uid: string,
  displayName: string,
  preferredBusinessType: 'individual' | 'company' | 'enterprise' = 'individual'
): Promise<Workspace> {
  const existing = await listOwned<Workspace>('workspaces', uid);
  if (existing.length > 0) return existing[0];

  const plan: 'starter' | 'growth' | 'enterprise' =
    preferredBusinessType === 'company' ? 'growth' : preferredBusinessType === 'enterprise' ? 'enterprise' : 'starter';
  const now = new Date().toISOString();
  const wsData = {
    ownerId: uid,
    name: displayName ? `${displayName} Transport` : 'My Transport Fleet',
    businessType: preferredBusinessType,
    plan,
    maxVehicles: PLAN_LIMITS[plan].maxVehicles,
    gstNumber: '',
    address: '',
    phone: '',
    currency: 'INR',
    createdAt: now,
  };

  try {
    const wsRef = await addDoc(collection(db, 'workspaces'), wsData);
    // Ensure minimum 1 vehicle on first launch
    await addDoc(collection(db, 'vehicles'), {
      ownerId: uid,
      registrationNo: 'MH-01-TR-1001',
      type: '12-Wheeler Truck',
      makeModel: 'Tata Prima 3530.K',
      capacityTons: 25,
      status: 'active',
      insuranceExpiry: '2027-06-30',
      permitExpiry: '2027-09-30',
      fitnessExpiry: '2027-05-15',
      odometerKm: 42500,
      assignedDriverId: '',
      driverName: '',
      createdAt: now,
    });
    return { id: wsRef.id, ...wsData };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'workspaces');
  }
}

export async function loadAllWorkspaceData(uid: string) {
  const [workspaces, vehicles, drivers, customers, trips, expenses, invoices] = await Promise.all([
    listOwned<Workspace>('workspaces', uid),
    listOwned<VehicleDoc>('vehicles', uid),
    listOwned<DriverDoc>('drivers', uid),
    listOwned<CustomerDoc>('customers', uid),
    listOwned<TripDoc>('trips', uid),
    listOwned<ExpenseDoc>('expenses', uid),
    listOwned<InvoiceDoc>('invoices', uid),
  ]);
  return {
    workspace: workspaces[0] ?? null,
    vehicles: vehicles.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    drivers: drivers.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    customers: customers.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    trips: trips.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    expenses: expenses.sort((a, b) => b.expenseDate.localeCompare(a.expenseDate)),
    invoices: invoices.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

export async function updateWorkspaceDoc(id: string, patch: Partial<Workspace>) {
  if (demoActive && demoState) {
    demoState.workspace = { ...demoState.workspace, ...patch };
    return;
  }
  try {
    await updateDoc(doc(db, 'workspaces', id), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `workspaces/${id}`);
  }
}

export async function addVehicleDoc(uid: string, workspace: Workspace, currentCount: number, input: Omit<VehicleDoc, 'id' | 'ownerId' | 'createdAt'>) {
  if (currentCount >= workspace.maxVehicles) {
    throw new Error(`Vehicle limit reached (${currentCount}/${workspace.maxVehicles} on ${workspace.plan} plan). Upgrade your SaaS plan to add more vehicles.`);
  }
  if (demoActive && demoState) {
    demoState.vehicles.unshift({
      ...input,
      id: `v-${Date.now()}`,
      ownerId: 'demo',
      registrationNo: input.registrationNo.toUpperCase().trim(),
      createdAt: new Date().toISOString(),
    });
    return;
  }
  try {
    await addDoc(collection(db, 'vehicles'), {
      ...input,
      ownerId: uid,
      registrationNo: input.registrationNo.toUpperCase().trim(),
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'vehicles');
  }
}

export async function updateVehicleStatusDoc(id: string, status: string) {
  if (demoActive && demoState) {
    demoState.vehicles = demoState.vehicles.map((v) => (v.id === id ? { ...v, status } : v));
    return;
  }
  try {
    await updateDoc(doc(db, 'vehicles', id), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `vehicles/${id}`);
  }
}

export async function updateVehicleDoc(id: string, patch: Partial<VehicleDoc>) {
  if (demoActive && demoState) {
    demoState.vehicles = demoState.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v));
    return;
  }
  try {
    await updateDoc(doc(db, 'vehicles', id), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `vehicles/${id}`);
  }
}

export async function deleteVehicleDoc(id: string, currentCount: number) {
  if (currentCount <= 1) {
    throw new Error('Minimum 1 vehicle is required in your Transport CRM workspace.');
  }
  if (demoActive && demoState) {
    demoState.vehicles = demoState.vehicles.filter((v) => v.id !== id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'vehicles', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `vehicles/${id}`);
  }
}

export async function addDriverDoc(uid: string, input: Omit<DriverDoc, 'id' | 'ownerId' | 'createdAt'>) {
  if (demoActive && demoState) {
    demoState.drivers.unshift({
      ...input,
      id: `d-${Date.now()}`,
      ownerId: 'demo',
      createdAt: new Date().toISOString(),
    });
    return;
  }
  try {
    await addDoc(collection(db, 'drivers'), {
      ...input,
      ownerId: uid,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'drivers');
  }
}

export async function updateDriverDoc(id: string, patch: Partial<DriverDoc>) {
  if (demoActive && demoState) {
    demoState.drivers = demoState.drivers.map((d) => (d.id === id ? { ...d, ...patch } : d));
    return;
  }
  try {
    await updateDoc(doc(db, 'drivers', id), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `drivers/${id}`);
  }
}

export async function deleteDriverDoc(id: string) {
  if (demoActive && demoState) {
    demoState.drivers = demoState.drivers.filter((d) => d.id !== id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'drivers', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `drivers/${id}`);
  }
}

export async function addCustomerDoc(uid: string, input: Omit<CustomerDoc, 'id' | 'ownerId' | 'createdAt'>) {
  if (demoActive && demoState) {
    demoState.customers.unshift({
      ...input,
      id: `c-${Date.now()}`,
      ownerId: 'demo',
      createdAt: new Date().toISOString(),
    });
    return;
  }
  try {
    await addDoc(collection(db, 'customers'), {
      ...input,
      ownerId: uid,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'customers');
  }
}

export async function addTripDoc(
  uid: string,
  input: Omit<TripDoc, 'id' | 'ownerId' | 'createdAt' | 'lrNumber' | 'deliveryDate' | 'podStatus'>,
  autoInvoice: boolean,
  customer?: CustomerDoc
) {
  const lrNumber = `LR-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
  const now = new Date().toISOString();
  if (demoActive && demoState) {
    const tripId = `tr-${Date.now()}`;
    demoState.trips.unshift({
      ...input,
      id: tripId,
      ownerId: 'demo',
      lrNumber,
      deliveryDate: '',
      podStatus: 'pending',
      createdAt: now,
    });
    if (input.status === 'dispatched' || input.status === 'in_transit') {
      demoState.vehicles = demoState.vehicles.map((v) => (v.id === input.vehicleId ? { ...v, status: 'on_trip' } : v));
      if (input.driverId) {
        demoState.drivers = demoState.drivers.map((d) => (d.id === input.driverId ? { ...d, status: 'on_trip' } : d));
      }
    }
    if (autoInvoice && input.freightAmount > 0 && customer) {
      const rate = 5;
      const gstAmount = Math.round((input.freightAmount * rate) / 100);
      const totalAmount = input.freightAmount + gstAmount;
      const paid = input.advanceAmount || 0;
      const invStatus = paid >= totalAmount ? 'paid' : paid > 0 ? 'partial' : 'sent';
      demoState.invoices.unshift({
        id: `inv-${Date.now()}`,
        ownerId: 'demo',
        invoiceNo: `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        customerId: customer.id,
        customerCompany: customer.company,
        customerName: customer.name,
        customerGst: customer.gstNo || '',
        tripId,
        lrNumber,
        subtotal: input.freightAmount,
        gstRate: rate,
        gstAmount,
        totalAmount,
        paidAmount: paid,
        status: invStatus,
        dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
        issuedDate: input.dispatchDate,
        createdAt: now,
      });
    }
    return;
  }
  try {
    const tripRef = await addDoc(collection(db, 'trips'), {
      ...input,
      ownerId: uid,
      lrNumber,
      deliveryDate: '',
      podStatus: 'pending',
      createdAt: now,
    });
    if (input.status === 'dispatched' || input.status === 'in_transit') {
      await updateDoc(doc(db, 'vehicles', input.vehicleId), { status: 'on_trip' });
      if (input.driverId) {
        await updateDoc(doc(db, 'drivers', input.driverId), { status: 'on_trip' });
      }
    }
    if (autoInvoice && input.freightAmount > 0 && customer) {
      const rate = 5;
      const gstAmount = Math.round((input.freightAmount * rate) / 100);
      const totalAmount = input.freightAmount + gstAmount;
      const paid = input.advanceAmount || 0;
      const invStatus = paid >= totalAmount ? 'paid' : paid > 0 ? 'partial' : 'sent';
      await addDoc(collection(db, 'invoices'), {
        ownerId: uid,
        invoiceNo: `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        customerId: customer.id,
        customerCompany: customer.company,
        customerName: customer.name,
        customerGst: customer.gstNo || '',
        tripId: tripRef.id,
        lrNumber,
        subtotal: input.freightAmount,
        gstRate: rate,
        gstAmount,
        totalAmount,
        paidAmount: paid,
        status: invStatus,
        dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
        issuedDate: input.dispatchDate,
        createdAt: now,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'trips');
  }
}

export async function updateTripStatusDoc(trip: TripDoc, status: string, podStatus?: string) {
  const nextDelivery = status === 'delivered' && !trip.deliveryDate ? new Date().toISOString().slice(0, 10) : trip.deliveryDate;
  if (demoActive && demoState) {
    demoState.trips = demoState.trips.map((t) =>
      t.id === trip.id ? { ...t, status, ...(podStatus ? { podStatus } : {}), deliveryDate: nextDelivery } : t
    );
    if (status === 'delivered' || status === 'cancelled') {
      demoState.vehicles = demoState.vehicles.map((v) => (v.id === trip.vehicleId ? { ...v, status: 'active' } : v));
      demoState.drivers = demoState.drivers.map((d) => (d.id === trip.driverId ? { ...d, status: 'available' } : d));
    } else if (status === 'dispatched' || status === 'in_transit') {
      demoState.vehicles = demoState.vehicles.map((v) => (v.id === trip.vehicleId ? { ...v, status: 'on_trip' } : v));
      demoState.drivers = demoState.drivers.map((d) => (d.id === trip.driverId ? { ...d, status: 'on_trip' } : d));
    }
    return;
  }
  try {
    await updateDoc(doc(db, 'trips', trip.id), {
      status,
      ...(podStatus ? { podStatus } : {}),
      deliveryDate: nextDelivery,
    });
    if (status === 'delivered' || status === 'cancelled') {
      if (trip.vehicleId) await updateDoc(doc(db, 'vehicles', trip.vehicleId), { status: 'active' });
      if (trip.driverId) await updateDoc(doc(db, 'drivers', trip.driverId), { status: 'available' });
    } else if (status === 'dispatched' || status === 'in_transit') {
      if (trip.vehicleId) await updateDoc(doc(db, 'vehicles', trip.vehicleId), { status: 'on_trip' });
      if (trip.driverId) await updateDoc(doc(db, 'drivers', trip.driverId), { status: 'on_trip' });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `trips/${trip.id}`);
  }
}

export async function addExpenseDoc(uid: string, input: Omit<ExpenseDoc, 'id' | 'ownerId' | 'createdAt'>) {
  if (demoActive && demoState) {
    demoState.expenses.unshift({
      ...input,
      id: `exp-${Date.now()}`,
      ownerId: 'demo',
      createdAt: new Date().toISOString(),
    });
    return;
  }
  try {
    await addDoc(collection(db, 'expenses'), {
      ...input,
      ownerId: uid,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'expenses');
  }
}

export async function deleteExpenseDoc(id: string) {
  if (demoActive && demoState) {
    demoState.expenses = demoState.expenses.filter((e) => e.id !== id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'expenses', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `expenses/${id}`);
  }
}

export async function addInvoiceDoc(uid: string, input: Omit<InvoiceDoc, 'id' | 'ownerId' | 'createdAt' | 'invoiceNo'>) {
  if (demoActive && demoState) {
    demoState.invoices.unshift({
      ...input,
      id: `inv-${Date.now()}`,
      ownerId: 'demo',
      invoiceNo: `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      createdAt: new Date().toISOString(),
    });
    return;
  }
  try {
    await addDoc(collection(db, 'invoices'), {
      ...input,
      ownerId: uid,
      invoiceNo: `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'invoices');
  }
}

export async function markInvoicePaidDoc(inv: InvoiceDoc) {
  if (demoActive && demoState) {
    demoState.invoices = demoState.invoices.map((i) =>
      i.id === inv.id ? { ...i, paidAmount: inv.totalAmount, status: 'paid' } : i
    );
    return;
  }
  try {
    await updateDoc(doc(db, 'invoices', inv.id), { paidAmount: inv.totalAmount, status: 'paid' });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `invoices/${inv.id}`);
  }
}

export function askTransportAi(
  question: string,
  workspace: Workspace,
  vehicles: VehicleDoc[],
  trips: TripDoc[],
  expenses: ExpenseDoc[],
  invoices: InvoiceDoc[]
) {
  const q = question.toLowerCase().trim();
  const cur = workspace.currency === 'USD' ? '$' : '₹';

  if (q.includes('profit') || q.includes('margin') || q.includes('revenue') || q.includes('earn')) {
    const freight = trips.reduce((s, t) => s + Number(t.freightAmount || 0), 0);
    const exp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const net = freight - exp;
    const pct = freight > 0 ? Math.round((net / freight) * 100) : 0;
    return {
      answer: `For ${workspace.name}, total freight revenue is ${cur}${freight.toLocaleString()} and operating expenses are ${cur}${exp.toLocaleString()}, giving a net operating profit of ${cur}${net.toLocaleString()} (${pct}% margin).`,
      suggestedTab: 'finance',
      suggestedLabel: 'Open Finance & GST',
    };
  }

  if (q.includes('available') || q.includes('idle') || q.includes('truck') || q.includes('vehicle') || q.includes('dispatch')) {
    const ready = vehicles.filter((v) => v.status === 'active');
    const onTrip = vehicles.filter((v) => v.status === 'on_trip');
    const answer = ready.length > 0
      ? `You have ${ready.length} vehicle(s) ready for dispatch: ${ready.map((v) => `${v.registrationNo} (${v.type}, ${v.capacityTons}T)`).join(', ')}. Currently ${onTrip.length} on trip out of ${vehicles.length}/${workspace.maxVehicles} plan capacity.`
      : `All ${vehicles.length} vehicles are currently on trip or in maintenance (${onTrip.length} on trip).`;
    return { answer, suggestedTab: 'trips', suggestedLabel: 'Create New Dispatch (LR)' };
  }

  if (q.includes('owe') || q.includes('due') || q.includes('invoice') || q.includes('payment') || q.includes('receivable')) {
    const dues = invoices.filter((i) => i.totalAmount - i.paidAmount > 0);
    const total = dues.reduce((s, d) => s + (d.totalAmount - d.paidAmount), 0);
    const answer = dues.length > 0
      ? `Total receivables due: ${cur}${total.toLocaleString()} across ${dues.length} invoice(s): ${dues.map((d) => `${d.customerCompany} (${d.invoiceNo}: ${cur}${(d.totalAmount - d.paidAmount).toLocaleString()})`).join('; ')}.`
      : `All GST invoices are fully paid! Zero receivables pending.`;
    return { answer, suggestedTab: 'finance', suggestedLabel: 'View GST Invoices' };
  }

  if (q.includes('expir') || q.includes('doc') || q.includes('insurance') || q.includes('fitness') || q.includes('permit')) {
    const docs = [...vehicles].sort((a, b) => a.fitnessExpiry.localeCompare(b.fitnessExpiry)).slice(0, 3);
    const answer = docs.length > 0
      ? `Upcoming vehicle compliance dates: ${docs.map((d) => `${d.registrationNo} (Ins: ${d.insuranceExpiry}, Fit: ${d.fitnessExpiry})`).join(' | ')}.`
      : `No vehicles found in this workspace.`;
    return { answer, suggestedTab: 'fleet', suggestedLabel: 'Open Fleet & Compliance' };
  }

  const activeTrips = trips.filter((t) => ['planned', 'dispatched', 'in_transit'].includes(t.status)).length;
  return {
    answer: `${workspace.name} (${workspace.plan.toUpperCase()} plan) has ${vehicles.length}/${workspace.maxVehicles} vehicles and ${activeTrips} active dispatch(es). Ask me about "profit", "available trucks", "receivables due", or "expiring documents".`,
    suggestedTab: 'dashboard',
    suggestedLabel: 'Back to Dashboard',
  };
}

export const DEMO_SNAPSHOT: {
  workspace: Workspace;
  vehicles: VehicleDoc[];
  drivers: DriverDoc[];
  customers: CustomerDoc[];
  trips: TripDoc[];
  expenses: ExpenseDoc[];
  invoices: InvoiceDoc[];
} = {
  workspace: {
    id: 'demo-ws',
    ownerId: 'demo',
    name: 'Bharat Express Logistics Pvt Ltd (Demo)',
    businessType: 'company',
    plan: 'growth',
    maxVehicles: 50,
    gstNumber: '27AABCB8841K1Z9',
    address: 'Plot 42, Kalamboli Steel Market, Navi Mumbai',
    phone: '+91 22 4902 8800',
    currency: 'INR',
    createdAt: '2026-12-01T00:00:00Z',
  },
  drivers: [
    { id: 'd1', ownerId: 'demo', name: 'Ramesh Yadav', phone: '+91 97654 11001', licenseNo: 'MH-4320170081234', licenseExpiry: '2028-04-20', status: 'on_trip', salaryMonthly: 24000, createdAt: '2026-12-01T00:00:00Z' },
    { id: 'd2', ownerId: 'demo', name: 'Suresh Patil', phone: '+91 97654 11002', licenseNo: 'MH-4320190045123', licenseExpiry: '2027-11-12', status: 'on_trip', salaryMonthly: 22000, createdAt: '2026-12-01T00:00:00Z' },
    { id: 'd3', ownerId: 'demo', name: 'Mahesh Chauhan', phone: '+91 97654 11003', licenseNo: 'GJ-0520160099112', licenseExpiry: '2027-02-05', status: 'available', salaryMonthly: 23000, createdAt: '2026-12-01T00:00:00Z' },
    { id: 'd4', ownerId: 'demo', name: 'Imran Shaikh (Taxi)', phone: '+91 98201 55412', licenseNo: 'MH-0120200011223', licenseExpiry: '2029-06-15', status: 'available', salaryMonthly: 18000, createdAt: '2026-12-01T00:00:00Z' },
  ],
  vehicles: [
    { id: 'v1', ownerId: 'demo', registrationNo: 'MH-43-BP-9012', type: '40ft Container', makeModel: 'Volvo FH16 540', capacityTons: 32, status: 'on_trip', insuranceExpiry: '2027-05-14', permitExpiry: '2027-09-20', fitnessExpiry: '2027-04-10', odometerKm: 210450, assignedDriverId: 'd1', driverName: 'Ramesh Yadav', createdAt: '2026-12-01T00:00:00Z' },
    { id: 'v2', ownerId: 'demo', registrationNo: 'MH-43-BP-9018', type: 'Trailer 32ft', makeModel: 'Ashok Leyland 4825', capacityTons: 28, status: 'on_trip', insuranceExpiry: '2027-02-28', permitExpiry: '2027-07-15', fitnessExpiry: '2027-01-12', odometerKm: 184200, assignedDriverId: 'd2', driverName: 'Suresh Patil', createdAt: '2026-12-01T00:00:00Z' },
    { id: 'v3', ownerId: 'demo', registrationNo: 'MH-46-AF-3301', type: '10-Wheeler Truck', makeModel: 'BharatBenz 2823R', capacityTons: 20, status: 'active', insuranceExpiry: '2027-08-01', permitExpiry: '2028-01-10', fitnessExpiry: '2027-06-19', odometerKm: 96400, assignedDriverId: 'd3', driverName: 'Mahesh Chauhan', createdAt: '2026-12-01T00:00:00Z' },
    { id: 'v4', ownerId: 'demo', registrationNo: 'MH-01-TX-7788', type: 'Taxi / Cab', makeModel: 'Maruti Dzire Tour S', capacityTons: 0.5, status: 'active', insuranceExpiry: '2027-04-11', permitExpiry: '2027-10-05', fitnessExpiry: '2027-03-22', odometerKm: 62300, assignedDriverId: 'd4', driverName: 'Imran Shaikh (Taxi)', createdAt: '2026-12-01T00:00:00Z' },
    { id: 'v5', ownerId: 'demo', registrationNo: 'MH-12-BK-2041', type: 'Bike / 2-Wheeler', makeModel: 'Bajaj Pulsar 150', capacityTons: 0.1, status: 'active', insuranceExpiry: '2027-06-22', permitExpiry: '2027-12-01', fitnessExpiry: '2027-05-18', odometerKm: 18900, assignedDriverId: '', driverName: 'Vikram Delivery', createdAt: '2026-12-01T00:00:00Z' },
  ],
  customers: [
    { id: 'c1', ownerId: 'demo', name: 'Anil Mehta', company: 'Reliance Polymers Ltd', phone: '+91 98211 30041', email: 'logistics@relpoly.com', gstNo: '27AAACR5055K1Z1', city: 'Mumbai', creditLimit: 1000000, createdAt: '2026-12-01T00:00:00Z' },
    { id: 'c2', ownerId: 'demo', name: 'Kavita Nair', company: 'Southern Pharma Coldchain', phone: '+91 98450 22910', email: 'supply@southernpharma.in', gstNo: '29AABCS7712L1Z4', city: 'Bengaluru', creditLimit: 750000, createdAt: '2026-12-01T00:00:00Z' },
    { id: 'c3', ownerId: 'demo', name: 'Deepak Agarwal', company: 'IndoAgro Exports', phone: '+91 98290 66118', email: 'dispatch@indoagro.co.in', gstNo: '08AAACI4410P1Z8', city: 'Ahmedabad', creditLimit: 500000, createdAt: '2026-12-01T00:00:00Z' },
  ],
  trips: [
    { id: 'tr1', ownerId: 'demo', lrNumber: 'LR-BEL-401', vehicleId: 'v1', driverId: 'd1', customerId: 'c1', registrationNo: 'MH-43-BP-9012', driverName: 'Ramesh Yadav', customerCompany: 'Reliance Polymers Ltd', origin: 'Nhava Sheva Port', destination: 'Bengaluru Peenya', cargoDesc: 'Industrial Polymer Granules', weightTons: 29, freightAmount: 92000, advanceAmount: 35000, status: 'in_transit', dispatchDate: '2026-12-21', deliveryDate: '', podStatus: 'pending', ewayBillNo: '181099887766', createdAt: '2026-12-21T00:00:00Z' },
    { id: 'tr2', ownerId: 'demo', lrNumber: 'LR-BEL-402', vehicleId: 'v2', driverId: 'd2', customerId: 'c2', registrationNo: 'MH-43-BP-9018', driverName: 'Suresh Patil', customerCompany: 'Southern Pharma Coldchain', origin: 'Pune Chakan', destination: 'Hyderabad Genome Valley', cargoDesc: 'Medical Packaging Pallets', weightTons: 18.5, freightAmount: 64000, advanceAmount: 20000, status: 'dispatched', dispatchDate: '2026-12-23', deliveryDate: '', podStatus: 'pending', truckSource: 'market', brokerName: 'Shree Sai Transport Brokers', lorryHireCost: 52000, createdAt: '2026-12-23T00:00:00Z' },
    { id: 'tr3', ownerId: 'demo', lrNumber: 'LR-BEL-398', vehicleId: 'v3', driverId: 'd3', customerId: 'c3', registrationNo: 'MH-46-AF-3301', driverName: 'Mahesh Chauhan', customerCompany: 'IndoAgro Exports', origin: 'Ahmedabad', destination: 'Mumbai Bhiwandi', cargoDesc: 'Packaged Basmati Rice', weightTons: 19, freightAmount: 46000, advanceAmount: 15000, status: 'delivered', dispatchDate: '2026-12-16', deliveryDate: '2026-12-18', podStatus: 'verified', createdAt: '2026-12-16T00:00:00Z' },
    { id: 'tr4', ownerId: 'demo', lrNumber: 'CAB-BEL-104', vehicleId: 'v4', driverId: 'd4', customerId: 'c1', registrationNo: 'MH-01-TX-7788', driverName: 'Imran Shaikh (Taxi)', customerCompany: 'Reliance Polymers Ltd', origin: 'Mumbai Airport T2', destination: 'Pune Hinjewadi', cargoDesc: 'Executive Taxi Drop', weightTons: 0.3, freightAmount: 4200, advanceAmount: 500, status: 'delivered', dispatchDate: '2026-12-24', deliveryDate: '2026-12-24', podStatus: 'verified', createdAt: '2026-12-24T00:00:00Z' },
    { id: 'tr5', ownerId: 'demo', lrNumber: 'BIKE-BEL-09', vehicleId: 'v5', driverId: '', customerId: 'c2', registrationNo: 'MH-12-BK-2041', driverName: 'Vikram Delivery', customerCompany: 'Southern Pharma Coldchain', origin: 'Andheri East', destination: 'BKC Mumbai', cargoDesc: 'Express Pharma Sample Box', weightTons: 0.02, freightAmount: 650, advanceAmount: 0, status: 'delivered', dispatchDate: '2026-12-24', deliveryDate: '2026-12-24', podStatus: 'verified', createdAt: '2026-12-24T00:00:00Z' },
  ],
  expenses: [
    { id: 'e1', ownerId: 'demo', vehicleId: 'v1', tripId: 'tr1', registrationNo: 'MH-43-BP-9012', lrNumber: 'LR-BEL-401', category: 'Fuel', amount: 28400, description: 'IOCL Diesel 300L - Pune Bypass', expenseDate: '2026-12-21', createdAt: '2026-12-21T00:00:00Z' },
    { id: 'e2', ownerId: 'demo', vehicleId: 'v1', tripId: 'tr1', registrationNo: 'MH-43-BP-9012', lrNumber: 'LR-BEL-401', category: 'Toll', amount: 4850, description: 'Mumbai-Bengaluru Corridor Tolls', expenseDate: '2026-12-22', createdAt: '2026-12-22T00:00:00Z' },
    { id: 'e3', ownerId: 'demo', vehicleId: 'v4', tripId: 'tr4', registrationNo: 'MH-01-TX-7788', lrNumber: 'CAB-BEL-104', category: 'Fuel', amount: 980, description: 'CNG + Expressway Toll - Airport Drop', expenseDate: '2026-12-24', createdAt: '2026-12-24T00:00:00Z' },
    { id: 'e4', ownerId: 'demo', vehicleId: 'v3', tripId: 'tr3', registrationNo: 'MH-46-AF-3301', lrNumber: 'LR-BEL-398', category: 'Driver Allowance', amount: 3500, description: 'Trip Bhatta - Ahmedabad to Mumbai', expenseDate: '2026-12-17', createdAt: '2026-12-17T00:00:00Z' },
    { id: 'e5', ownerId: 'demo', vehicleId: 'v5', tripId: 'tr5', registrationNo: 'MH-12-BK-2041', lrNumber: 'BIKE-BEL-09', category: 'Fuel', amount: 140, description: 'Petrol 1.3L - Bike Express', expenseDate: '2026-12-24', createdAt: '2026-12-24T00:00:00Z' },
  ],
  invoices: [
    { id: 'i1', ownerId: 'demo', invoiceNo: 'INV-BEL-2026-90', customerId: 'c1', customerCompany: 'Reliance Polymers Ltd', customerName: 'Anil Mehta', customerGst: '27AAACR5055K1Z1', tripId: 'tr1', lrNumber: 'LR-BEL-401', subtotal: 92000, gstRate: 5, gstAmount: 4600, totalAmount: 96600, paidAmount: 0, status: 'sent', dueDate: '2027-01-10', issuedDate: '2026-12-22', createdAt: '2026-12-22T00:00:00Z' },
    { id: 'i2', ownerId: 'demo', invoiceNo: 'INV-BEL-2026-88', customerId: 'c3', customerCompany: 'IndoAgro Exports', customerName: 'Deepak Agarwal', customerGst: '08AAACI4410P1Z8', tripId: 'tr3', lrNumber: 'LR-BEL-398', subtotal: 46000, gstRate: 5, gstAmount: 2300, totalAmount: 48300, paidAmount: 48300, status: 'paid', dueDate: '2026-12-28', issuedDate: '2026-12-18', createdAt: '2026-12-18T00:00:00Z' },
  ],
};

let demoMembers: MemberDoc[] = [
  { id: 'm1', uid: 'm1', email: 'dispatch@bharatlogistics.in', displayName: 'Sanjay Kulkarni', role: 'dispatcher', createdAt: '2026-12-02T00:00:00Z' },
  { id: 'm2', uid: 'm2', email: 'accounts@bharatlogistics.in', displayName: 'Neha Deshmukh', role: 'accountant', createdAt: '2026-12-03T00:00:00Z' },
];

export async function loadWorkspaceMembers(workspaceId: string): Promise<MemberDoc[]> {
  if (demoActive) return [...demoMembers];
  try {
    const snap = await getDocs(collection(db, 'workspaces', workspaceId, 'members'));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as MemberDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `workspaces/${workspaceId}/members`);
  }
}

export async function addWorkspaceMember(
  workspaceId: string,
  workspace: Workspace,
  currentCount: number,
  input: { uid: string; email: string; displayName: string; role: 'dispatcher' | 'accountant' | 'driver' }
) {
  const maxUsers = PLAN_LIMITS[workspace.plan]?.maxUsers ?? 2;
  if (currentCount + 1 >= maxUsers) {
    throw new Error(`Team member limit reached (${maxUsers} users on ${workspace.plan} plan). Upgrade your SaaS plan.`);
  }
  const cleanUid = input.uid.trim() || `user-${Date.now()}`;
  const memberData = {
    uid: cleanUid,
    email: input.email.trim().toLowerCase(),
    displayName: input.displayName.trim(),
    role: input.role,
    createdAt: new Date().toISOString(),
  };
  if (demoActive) {
    demoMembers.unshift({ id: cleanUid, ...memberData });
    return;
  }
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'members', cleanUid), memberData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `workspaces/${workspaceId}/members/${cleanUid}`);
  }
}

export async function removeWorkspaceMember(workspaceId: string, memberUid: string) {
  if (demoActive) {
    demoMembers = demoMembers.filter((m) => m.uid !== memberUid);
    return;
  }
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'members', memberUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `workspaces/${workspaceId}/members/${memberUid}`);
  }
}

export function exportToCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToTallyXml(
  filename: string,
  workspace: Workspace,
  invoices: InvoiceDoc[],
  expenses: ExpenseDoc[]
) {
  const escXml = (s: string | number) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const salesVouchers = invoices
    .map((inv) => {
      const dt = (inv.issuedDate || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
      return `      <TALLYMESSAGE xmlns:UDF="TallyUDF">
        <VOUCHER VCHTYPE="Sales" ACTION="Create">
          <DATE>${dt}</DATE>
          <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
          <VOUCHERNUMBER>${escXml(inv.invoiceNo)}</VOUCHERNUMBER>
          <PARTYLEDGERNAME>${escXml(inv.customerCompany)}</PARTYLEDGERNAME>
          <NARRATION>LR: ${escXml(inv.lrNumber)} | GSTIN: ${escXml(inv.customerGst || 'URP')}</NARRATION>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${escXml(inv.customerCompany)}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
            <AMOUNT>-${inv.totalAmount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>Freight &amp; Transport Income</LEDGERNAME>
            <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
            <AMOUNT>${inv.subtotal.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>Output IGST / CGST+SGST</LEDGERNAME>
            <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
            <AMOUNT>${inv.gstAmount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
        </VOUCHER>
      </TALLYMESSAGE>`;
    })
    .join('\n');

  const expenseVouchers = expenses
    .map((exp) => {
      const dt = (exp.expenseDate || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
      return `      <TALLYMESSAGE xmlns:UDF="TallyUDF">
        <VOUCHER VCHTYPE="Payment" ACTION="Create">
          <DATE>${dt}</DATE>
          <VOUCHERTYPENAME>Payment</VOUCHERTYPENAME>
          <NARRATION>${escXml(exp.category.toUpperCase())} | ${escXml(exp.registrationNo || 'Fleet')} | ${escXml(exp.description || '')}</NARRATION>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${escXml(exp.category.toUpperCase())} Expense</LEDGERNAME>
            <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
            <AMOUNT>-${exp.amount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>Cash / Bank Account</LEDGERNAME>
            <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
            <AMOUNT>${exp.amount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
        </VOUCHER>
      </TALLYMESSAGE>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>${escXml(workspace.name)}</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
${salesVouchers}
${expenseVouchers}
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;

  const blob = new Blob([xml], { type: 'application/xml;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function generateUpiPayUri(params: {
  vpa?: string;
  payeeName: string;
  amount: number;
  note: string;
}) {
  const vpa = params.vpa || 'mytransportcrm@upi';
  return `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(params.payeeName)}&am=${Math.max(
    1,
    params.amount
  ).toFixed(2)}&cu=INR&tn=${encodeURIComponent(params.note)}`;
}

export interface BikeLogDoc {
  id: string;
  ownerId: string;
  vehicleId: string;
  registrationNo: string;
  platform?: 'Rapido' | 'Uber' | 'Ola' | 'Personal' | 'Direct Client';
  earningsAmount?: number;
  ridesCount?: number;
  cashAmount?: number;
  onlineAmount?: number;
  commissionAmount?: number;
  emiShare?: number;
  logDate: string;
  dailyKm: number;
  fuelLiters: number;
  fuelAmount: number;
  repairAmount: number;
  repairNotes: string;
  createdAt: string;
}

const demoBikeLogs: BikeLogDoc[] = [
  { id: 'bl1', ownerId: 'demo', vehicleId: 'v5', registrationNo: 'MH-12-BK-2041', platform: 'Rapido', earningsAmount: 1180, ridesCount: 14, cashAmount: 680, onlineAmount: 500, commissionAmount: 140, emiShare: 150, logDate: '2026-12-24', dailyKm: 68, fuelLiters: 1.5, fuelAmount: 158, repairAmount: 0, repairNotes: '14 Rapido Bike rides + ₹80 tips', createdAt: '2026-12-24T09:00:00Z' },
  { id: 'bl2', ownerId: 'demo', vehicleId: 'v4', registrationNo: 'MH-01-TX-7788', platform: 'Uber', earningsAmount: 3450, ridesCount: 11, cashAmount: 1250, onlineAmount: 2200, commissionAmount: 620, emiShare: 400, logDate: '2026-12-23', dailyKm: 145, fuelLiters: 6.2, fuelAmount: 540, repairAmount: 0, repairNotes: 'Uber Premier + Airport drop', createdAt: '2026-12-23T09:00:00Z' },
  { id: 'bl3', ownerId: 'demo', vehicleId: 'v5', registrationNo: 'MH-12-BK-2041', platform: 'Rapido', earningsAmount: 960, ridesCount: 12, cashAmount: 510, onlineAmount: 450, commissionAmount: 115, emiShare: 150, logDate: '2026-12-22', dailyKm: 62, fuelLiters: 1.5, fuelAmount: 158, repairAmount: 850, repairNotes: 'Chain Sprocket & Brake Pad Service', createdAt: '2026-12-22T09:00:00Z' },
  { id: 'bl4', ownerId: 'demo', vehicleId: 'v5', registrationNo: 'MH-12-BK-2041', platform: 'Personal', earningsAmount: 0, ridesCount: 0, cashAmount: 0, onlineAmount: 0, commissionAmount: 0, emiShare: 150, logDate: '2026-12-18', dailyKm: 42, fuelLiters: 1.0, fuelAmount: 105, repairAmount: 0, repairNotes: 'Personal family commute', createdAt: '2026-12-18T09:00:00Z' },
  { id: 'bl5', ownerId: 'demo', vehicleId: 'v5', registrationNo: 'MH-12-BK-2041', platform: 'Ola', earningsAmount: 1050, ridesCount: 13, cashAmount: 450, onlineAmount: 600, commissionAmount: 150, emiShare: 150, logDate: '2026-11-28', dailyKm: 110, fuelLiters: 2.5, fuelAmount: 262, repairAmount: 420, repairNotes: 'Engine Oil Change (10W-30)', createdAt: '2026-11-28T09:00:00Z' },
];

export async function loadBikeLogs(uid: string): Promise<BikeLogDoc[]> {
  if (demoActive) return [...demoBikeLogs].sort((a, b) => b.logDate.localeCompare(a.logDate));
  try {
    const rows = await listOwned<BikeLogDoc>('bikeLogs', uid);
    return rows.sort((a, b) => b.logDate.localeCompare(a.logDate));
  } catch {
    return [];
  }
}

export async function addBikeLogDoc(uid: string, input: Omit<BikeLogDoc, 'id' | 'ownerId' | 'createdAt'>) {
  const row: BikeLogDoc = {
    ...input,
    id: `bl-${Date.now()}`,
    ownerId: uid,
    createdAt: new Date().toISOString(),
  };
  if (demoActive) {
    demoBikeLogs.unshift(row);
    return row;
  }
  try {
    await addDoc(collection(db, 'bikeLogs'), {
      ...input,
      ownerId: uid,
      createdAt: row.createdAt,
    });
    return row;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'bikeLogs');
  }
}

export interface MaintenanceLogDoc {
  id: string;
  ownerId: string;
  regNo: string;
  item: string;
  tyreSerial: string;
  serviceKm: number;
  nextKm: number;
  cost: number;
  date: string;
  createdAt: string;
}

const demoMaintenanceLogs: MaintenanceLogDoc[] = [
  { id: 'm1', ownerId: 'demo', regNo: 'MH-43-BP-9012', item: 'Front Radial Tyre Pair + Alignment', tyreSerial: 'MRF-295-80R-8821', serviceKm: 208000, nextKm: 248000, cost: 34500, date: '2026-12-15', createdAt: '2026-12-15T00:00:00Z' },
  { id: 'm2', ownerId: 'demo', regNo: 'MH-01-TX-7788', item: 'CNG Kit Service & Engine Oil', tyreSerial: 'CEAT-185-65R-104', serviceKm: 60000, nextKm: 70000, cost: 3200, date: '2026-12-19', createdAt: '2026-12-19T00:00:00Z' },
  { id: 'm3', ownerId: 'demo', regNo: 'MH-12-BK-2041', item: 'Chain Sprocket & Brake Pad', tyreSerial: 'TVS-90-90-17', serviceKm: 18500, nextKm: 23500, cost: 850, date: '2026-12-22', createdAt: '2026-12-22T00:00:00Z' },
];

export async function loadMaintenanceLogs(uid: string): Promise<MaintenanceLogDoc[]> {
  if (demoActive) return [...demoMaintenanceLogs];
  try {
    const rows = await listOwned<MaintenanceLogDoc>('maintenanceLogs', uid);
    return rows.sort((a, b) => b.date.localeCompare(a.date));
  } catch {
    return [];
  }
}

export async function addMaintenanceLogDoc(uid: string, input: Omit<MaintenanceLogDoc, 'id' | 'ownerId' | 'createdAt'>) {
  const row: MaintenanceLogDoc = {
    ...input,
    id: `maint-${Date.now()}`,
    ownerId: uid,
    createdAt: new Date().toISOString(),
  };
  if (demoActive) {
    demoMaintenanceLogs.unshift(row);
    return row;
  }
  try {
    await addDoc(collection(db, 'maintenanceLogs'), {
      ...input,
      ownerId: uid,
      createdAt: row.createdAt,
    });
    return row;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'maintenanceLogs');
  }
}


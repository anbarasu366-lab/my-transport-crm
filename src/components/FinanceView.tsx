import { useState } from 'react';
import { Plus, Receipt, Fuel, Building2, Printer, X, Trash2 } from 'lucide-react';
import { apiFetch, formatMoney, type Tenant } from '../api';
import type { Vehicle } from './FleetView';
import type { Customer, Trip } from './TripsView';

export interface Expense {
  id: number;
  vehicle_id: number | null;
  trip_id: number | null;
  category: string;
  amount: number;
  description: string;
  expense_date: string;
  registration_no?: string;
  lr_number?: string;
}

export interface Invoice {
  id: number;
  invoice_no: string;
  customer_id: number;
  trip_id: number | null;
  subtotal: number;
  gst_rate: number;
  gst_amount: number;
  total_amount: number;
  paid_amount: number;
  status: string;
  due_date: string;
  issued_date: string;
  customer_company?: string;
  customer_name?: string;
  customer_gst?: string;
  lr_number?: string;
}

interface FinanceViewProps {
  tenant: Tenant;
  invoices: Invoice[];
  expenses: Expense[];
  customers: Customer[];
  vehicles: Vehicle[];
  trips: Trip[];
  onRefresh: () => void;
}

export function FinanceView({ tenant, invoices, expenses, customers, vehicles, trips, onRefresh }: FinanceViewProps) {
  const [subTab, setSubTab] = useState<'invoices' | 'expenses' | 'customers'>('invoices');
  const [showModal, setShowModal] = useState<'invoice' | 'expense' | 'customer' | null>(null);
  const [printInv, setPrintInv] = useState<Invoice | null>(null);
  const [error, setError] = useState('');

  const [invForm, setInvForm] = useState(() => ({
    customer_id: customers[0]?.id ? String(customers[0].id) : '',
    trip_id: '',
    subtotal: '50000',
    gst_rate: '5',
    paid_amount: '0',
    due_date: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
  }));

  const [expForm, setExpForm] = useState(() => ({
    vehicle_id: vehicles[0]?.id ? String(vehicles[0].id) : '',
    trip_id: '',
    category: 'Fuel',
    amount: '5000',
    description: '',
    expense_date: new Date().toISOString().slice(0, 10),
  }));

  const [custForm, setCustForm] = useState({
    name: '',
    company: '',
    phone: '',
    email: '',
    gst_no: '',
    city: '',
    credit_limit: '250000',
  });

  function handleTripSelect(tripId: string) {
    const trip = trips.find((t) => String(t.id) === tripId);
    if (trip) {
      setInvForm((prev) => ({
        ...prev,
        trip_id: tripId,
        customer_id: String(trip.customer_id),
        subtotal: String(trip.freight_amount),
        paid_amount: String(trip.advance_amount || 0),
      }));
    } else {
      setInvForm((prev) => ({ ...prev, trip_id: '' }));
    }
  }

  async function createInvoice(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/invoices', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: Number(invForm.customer_id || customers[0]?.id),
          trip_id: invForm.trip_id ? Number(invForm.trip_id) : null,
          subtotal: Number(invForm.subtotal),
          gst_rate: Number(invForm.gst_rate),
          paid_amount: Number(invForm.paid_amount),
          due_date: invForm.due_date,
        }),
      });
      setShowModal(null);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invoice');
    }
  }

  async function markInvoicePaid(inv: Invoice) {
    try {
      await apiFetch(`/api/invoices/${inv.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ paid_amount: inv.total_amount, status: 'paid' }),
      });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update payment');
    }
  }

  async function createExpense(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/expenses', {
        method: 'POST',
        body: JSON.stringify({
          vehicle_id: expForm.vehicle_id ? Number(expForm.vehicle_id) : null,
          trip_id: expForm.trip_id ? Number(expForm.trip_id) : null,
          category: expForm.category,
          amount: Number(expForm.amount),
          description: expForm.description,
          expense_date: expForm.expense_date,
        }),
      });
      setShowModal(null);
      setExpForm({ ...expForm, description: '' });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log expense');
    }
  }

  async function deleteExpense(id: number) {
    await apiFetch(`/api/expenses/${id}`, { method: 'DELETE' });
    onRefresh();
  }

  async function createCustomer(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/customers', {
        method: 'POST',
        body: JSON.stringify({ ...custForm, credit_limit: Number(custForm.credit_limit) }),
      });
      setShowModal(null);
      setCustForm({ name: '', company: '', phone: '', email: '', gst_no: '', city: '', credit_limit: '250000' });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add customer');
    }
  }

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: 18, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            id="fin-tab-invoices"
            type="button"
            className={`btn ${subTab === 'invoices' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('invoices')}
          >
            <Receipt size={16} /> GST Invoices ({invoices.length})
          </button>
          <button
            id="fin-tab-expenses"
            type="button"
            className={`btn ${subTab === 'expenses' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('expenses')}
          >
            <Fuel size={16} /> Fuel &amp; Expenses ({expenses.length})
          </button>
          <button
            id="fin-tab-customers"
            type="button"
            className={`btn ${subTab === 'customers' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('customers')}
          >
            <Building2 size={16} /> Customers ({customers.length})
          </button>
        </div>

        <div>
          {subTab === 'invoices' && (
            <button id="add-invoice-btn" type="button" className="btn btn-primary" onClick={() => setShowModal('invoice')} disabled={customers.length === 0}>
              <Plus size={16} /> New Invoice
            </button>
          )}
          {subTab === 'expenses' && (
            <button id="add-expense-btn" type="button" className="btn btn-primary" onClick={() => setShowModal('expense')}>
              <Plus size={16} /> Log Expense
            </button>
          )}
          {subTab === 'customers' && (
            <button id="add-customer-btn" type="button" className="btn btn-primary" onClick={() => setShowModal('customer')}>
              <Plus size={16} /> Add Customer
            </button>
          )}
        </div>
      </div>

      {subTab === 'invoices' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Invoice No</th>
                  <th>Customer</th>
                  <th>Total (incl. GST)</th>
                  <th>Paid / Balance</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <div className="mono" style={{ fontWeight: 700 }}>{inv.invoice_no}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{inv.lr_number || 'Direct Billing'}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{inv.customer_company}</div>
                      <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{inv.customer_gst || 'Unregistered'}</div>
                    </td>
                    <td className="num" style={{ fontWeight: 700 }}>{formatMoney(inv.total_amount, tenant.currency)}</td>
                    <td className="num">
                      <div>Paid: {formatMoney(inv.paid_amount, tenant.currency)}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        Due: {formatMoney(inv.total_amount - inv.paid_amount, tenant.currency)}
                      </div>
                    </td>
                    <td>{inv.due_date}</td>
                    <td>
                      <span className={`badge ${inv.status === 'paid' ? 'badge-success' : inv.status === 'partial' ? 'badge-warning' : 'badge-info'}`}>
                        {inv.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {inv.status !== 'paid' && (
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => markInvoicePaid(inv)}>
                            Mark Paid
                          </button>
                        )}
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPrintInv(inv)}>
                          <Printer size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'expenses' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Vehicle / LR</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td>{ex.expense_date}</td>
                    <td><span className="badge badge-neutral">{ex.category}</span></td>
                    <td className="mono">{ex.registration_no || 'Fleet General'} {ex.lr_number ? `• ${ex.lr_number}` : ''}</td>
                    <td>{ex.description || '—'}</td>
                    <td className="num" style={{ fontWeight: 700 }}>{formatMoney(ex.amount, tenant.currency)}</td>
                    <td>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteExpense(ex.id)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'customers' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Contact</th>
                  <th>City &amp; GSTIN</th>
                  <th>Trips</th>
                  <th>Outstanding</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 700 }}>{c.company}</td>
                    <td>
                      <div>{c.name}</div>
                      <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{c.phone}</div>
                    </td>
                    <td>
                      <div>{c.city}</div>
                      <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{c.gst_no || 'N/A'}</div>
                    </td>
                    <td className="num">{c.trip_count ?? 0}</td>
                    <td className="num" style={{ fontWeight: 700 }}>{formatMoney(c.outstanding_balance ?? 0, tenant.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal === 'invoice' && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h3>Create GST Invoice</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={createInvoice}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="i-cust">Customer</label>
                  <select id="i-cust" className="select" value={invForm.customer_id} onChange={(e) => setInvForm({ ...invForm, customer_id: e.target.value })}>
                    {customers.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="i-trip">Link Trip / LR (Auto-fills Party &amp; Freight)</label>
                  <select id="i-trip" className="select" value={invForm.trip_id} onChange={(e) => handleTripSelect(e.target.value)}>
                    <option value="">-- Direct Invoice --</option>
                    {trips.map((t) => <option key={t.id} value={t.id}>{t.lr_number} ({t.origin} → {t.destination})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="i-sub">Freight Subtotal</label>
                  <input id="i-sub" type="number" className="input" required value={invForm.subtotal} onChange={(e) => setInvForm({ ...invForm, subtotal: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="i-gst">GST Rate (%)</label>
                  <select id="i-gst" className="select" value={invForm.gst_rate} onChange={(e) => setInvForm({ ...invForm, gst_rate: e.target.value })}>
                    <option value="0">0% (RCM / Exempt)</option>
                    <option value="5">5% (GTA Standard)</option>
                    <option value="12">12% (GTA Forward Charge)</option>
                    <option value="18">18%</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="i-paid">Advance / Paid Amount</label>
                  <input id="i-paid" type="number" className="input" value={invForm.paid_amount} onChange={(e) => setInvForm({ ...invForm, paid_amount: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="i-due">Due Date</label>
                  <input id="i-due" type="date" className="input" value={invForm.due_date} onChange={(e) => setInvForm({ ...invForm, due_date: e.target.value })} />
                </div>
              </div>
              <div className="alert alert-info" style={{ marginBottom: 14 }}>
                <span>
                  Auto-Calculated Total:{' '}
                  <strong>
                    {formatMoney(
                      Number(invForm.subtotal || 0) + Math.round((Number(invForm.subtotal || 0) * Number(invForm.gst_rate || 0)) / 100),
                      tenant.currency
                    )}
                  </strong>{' '}
                  (incl. {invForm.gst_rate}% GST)
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Generate Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showModal === 'expense' && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h3>Log Operating Expense</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={createExpense}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="e-cat">Category</label>
                  <select id="e-cat" className="select" value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
                    <option>Fuel</option>
                    <option>Toll</option>
                    <option>Maintenance</option>
                    <option>Driver Allowance</option>
                    <option>Tyre &amp; Spares</option>
                    <option>Permit / Tax</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="e-amt">Amount</label>
                  <input id="e-amt" type="number" className="input" required value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="e-veh">Vehicle</label>
                  <select id="e-veh" className="select" value={expForm.vehicle_id} onChange={(e) => setExpForm({ ...expForm, vehicle_id: e.target.value })}>
                    <option value="">-- Fleet General --</option>
                    {vehicles.map((v) => <option key={v.id} value={v.id}>{v.registration_no}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="e-date">Date</label>
                  <input id="e-date" type="date" className="input" value={expForm.expense_date} onChange={(e) => setExpForm({ ...expForm, expense_date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="e-desc">Notes / Pump / Station</label>
                <input id="e-desc" className="input" placeholder="e.g. IOCL Diesel 120L" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Expense</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showModal === 'customer' && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h3>Add Customer / Consignor</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={createCustomer}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="c-comp">Company Name</label>
                  <input id="c-comp" className="input" required value={custForm.company} onChange={(e) => setCustForm({ ...custForm, company: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="c-name">Contact Person</label>
                  <input id="c-name" className="input" required value={custForm.name} onChange={(e) => setCustForm({ ...custForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="c-phone">Phone</label>
                  <input id="c-phone" className="input" required value={custForm.phone} onChange={(e) => setCustForm({ ...custForm, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="c-city">City</label>
                  <input id="c-city" className="input" required value={custForm.city} onChange={(e) => setCustForm({ ...custForm, city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="c-gst">GSTIN</label>
                  <input id="c-gst" className="input mono" value={custForm.gst_no} onChange={(e) => setCustForm({ ...custForm, gst_no: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="c-cred">Credit Limit</label>
                  <input id="c-cred" type="number" className="input" value={custForm.credit_limit} onChange={(e) => setCustForm({ ...custForm, credit_limit: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {printInv && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head no-print">
              <h3>Tax Invoice Preview</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                  <Printer size={14} /> Print / PDF
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPrintInv(null)}><X size={16} /></button>
              </div>
            </div>
            <div style={{ border: '1px solid var(--border-strong)', borderRadius: 8, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12, marginBottom: 14 }}>
                <div>
                  <strong style={{ fontSize: '1.1rem' }}>{tenant.name}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{tenant.address}</div>
                  {tenant.gst_number && <div className="mono" style={{ fontSize: '0.78rem' }}>GSTIN: {tenant.gst_number}</div>}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="mono" style={{ fontWeight: 700, fontSize: '1.05rem' }}>{printInv.invoice_no}</div>
                  <div style={{ fontSize: '0.8rem' }}>Issued: {printInv.issued_date}</div>
                  <div style={{ fontSize: '0.8rem' }}>Due: {printInv.due_date}</div>
                </div>
              </div>
              <div style={{ marginBottom: 14, fontSize: '0.86rem' }}>
                <strong>Bill To:</strong> {printInv.customer_company} ({printInv.customer_name})
                {printInv.customer_gst && <div className="mono" style={{ fontSize: '0.78rem' }}>Customer GSTIN: {printInv.customer_gst}</div>}
              </div>
              <table style={{ marginBottom: 14 }}>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Freight &amp; Logistics Charges {printInv.lr_number ? `(LR: ${printInv.lr_number})` : ''}</td>
                    <td className="num" style={{ textAlign: 'right' }}>{formatMoney(printInv.subtotal, tenant.currency)}</td>
                  </tr>
                  <tr>
                    <td>GST ({printInv.gst_rate}%)</td>
                    <td className="num" style={{ textAlign: 'right' }}>{formatMoney(printInv.gst_amount, tenant.currency)}</td>
                  </tr>
                  <tr>
                    <td><strong>Grand Total</strong></td>
                    <td className="num" style={{ textAlign: 'right' }}><strong>{formatMoney(printInv.total_amount, tenant.currency)}</strong></td>
                  </tr>
                </tbody>
              </table>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <span>Paid: {formatMoney(printInv.paid_amount, tenant.currency)}</span>
                <span>Balance Due: {formatMoney(printInv.total_amount - printInv.paid_amount, tenant.currency)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

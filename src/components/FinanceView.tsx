import { useState } from 'react';
import { Plus, Receipt, Fuel, Building2, Printer, X, Trash2, Download, FileCode2, QrCode } from 'lucide-react';
import {
  addCustomerDoc,
  addExpenseDoc,
  addInvoiceDoc,
  deleteCustomerDoc,
  deleteExpenseDoc,
  deleteInvoiceDoc,
  exportToCsv,
  exportToTallyXml,
  formatMoney,
  generateUpiPayUri,
  markInvoicePaidDoc,
  type CustomerDoc,
  type ExpenseDoc,
  type InvoiceDoc,
  type TripDoc,
  type VehicleDoc,
  type Workspace,
} from '../crmStore';

interface FinanceViewProps {
  uid: string;
  workspace: Workspace;
  invoices: InvoiceDoc[];
  expenses: ExpenseDoc[];
  customers: CustomerDoc[];
  vehicles: VehicleDoc[];
  trips: TripDoc[];
  onRefresh: () => void;
}

export function FinanceView({ uid, workspace, invoices, expenses, customers, vehicles, trips, onRefresh }: FinanceViewProps) {
  const [subTab, setSubTab] = useState<'invoices' | 'expenses' | 'customers' | 'daily' | 'tds'>('invoices');
  const [showModal, setShowModal] = useState<'invoice' | 'expense' | 'customer' | null>(null);
  const [printInv, setPrintInv] = useState<InvoiceDoc | null>(null);
  const [error, setError] = useState('');

  const [invForm, setInvForm] = useState(() => ({
    customerId: customers[0]?.id || '',
    tripId: '',
    subtotal: '50000',
    gstRate: '5',
    paidAmount: '0',
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
  }));

  const [expForm, setExpForm] = useState(() => ({
    vehicleId: vehicles[0]?.id || '',
    tripId: '',
    category: 'Fuel',
    amount: '5000',
    description: '',
    expenseDate: new Date().toISOString().slice(0, 10),
  }));

  const [custForm, setCustForm] = useState({
    name: '',
    company: '',
    phone: '',
    email: '',
    gstNo: '',
    city: '',
    creditLimit: '250000',
  });

  function handleTripSelect(tripId: string) {
    const trip = trips.find((t) => t.id === tripId);
    if (trip) {
      setInvForm((prev) => ({
        ...prev,
        tripId,
        customerId: trip.customerId,
        subtotal: String(trip.freightAmount),
        paidAmount: String(trip.advanceAmount || 0),
      }));
    } else {
      setInvForm((prev) => ({ ...prev, tripId: '' }));
    }
  }

  async function createInvoice(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const cust = customers.find((c) => c.id === (invForm.customerId || customers[0]?.id));
      const trip = trips.find((t) => t.id === invForm.tripId);
      if (!cust) {
        setError('Please select a customer.');
        return;
      }
      const subtotal = Number(invForm.subtotal);
      const gstRate = Number(invForm.gstRate);
      const gstAmount = Math.round((subtotal * gstRate) / 100);
      const totalAmount = subtotal + gstAmount;
      const paidAmount = Number(invForm.paidAmount || 0);
      const status = paidAmount >= totalAmount ? 'paid' : paidAmount > 0 ? 'partial' : 'sent';
      await addInvoiceDoc(uid, {
        customerId: cust.id,
        customerCompany: cust.company,
        customerName: cust.name,
        customerGst: cust.gstNo || '',
        tripId: trip?.id || '',
        lrNumber: trip?.lrNumber || '',
        subtotal,
        gstRate,
        gstAmount,
        totalAmount,
        paidAmount,
        status,
        dueDate: invForm.dueDate,
        issuedDate: new Date().toISOString().slice(0, 10),
      });
      setShowModal(null);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invoice');
    }
  }

  async function markPaid(inv: InvoiceDoc) {
    try {
      await markInvoicePaidDoc(inv);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update payment');
    }
  }

  async function createExpense(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const veh = vehicles.find((v) => v.id === expForm.vehicleId);
      const trip = trips.find((t) => t.id === expForm.tripId);
      await addExpenseDoc(uid, {
        vehicleId: veh?.id || '',
        tripId: trip?.id || '',
        registrationNo: veh?.registrationNo || '',
        lrNumber: trip?.lrNumber || '',
        category: expForm.category,
        amount: Number(expForm.amount),
        description: expForm.description,
        expenseDate: expForm.expenseDate,
      });
      setShowModal(null);
      setExpForm((prev) => ({ ...prev, description: '' }));
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log expense');
    }
  }

  async function removeExpense(id: string) {
    await deleteExpenseDoc(id);
    onRefresh();
  }

  async function createCustomer(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await addCustomerDoc(uid, {
        name: custForm.name,
        company: custForm.company,
        phone: custForm.phone,
        email: custForm.email,
        gstNo: custForm.gstNo,
        city: custForm.city,
        creditLimit: Number(custForm.creditLimit),
      });
      setShowModal(null);
      setCustForm({ name: '', company: '', phone: '', email: '', gstNo: '', city: '', creditLimit: '250000' });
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
          <button id="fin-tab-invoices" type="button" className={`btn ${subTab === 'invoices' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSubTab('invoices')}>
            <Receipt size={16} /> GST Invoices ({invoices.length})
          </button>
          <button id="fin-tab-expenses" type="button" className={`btn ${subTab === 'expenses' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSubTab('expenses')}>
            <Fuel size={16} /> Fuel &amp; Expenses ({expenses.length})
          </button>
          <button id="fin-tab-customers" type="button" className={`btn ${subTab === 'customers' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSubTab('customers')}>
            <Building2 size={16} /> Customers ({customers.length})
          </button>
          <button id="fin-tab-daily" type="button" className={`btn ${subTab === 'daily' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSubTab('daily')}>
            Daily Profit &amp; Balance
          </button>
          <button id="fin-tab-tds" type="button" className={`btn ${subTab === 'tds' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSubTab('tds')}>
            TDS 194C &amp; Brokers
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {subTab === 'invoices' && (
            <>
              <button
                id="export-gstr1-csv-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={invoices.length === 0}
                onClick={() =>
                  exportToCsv(
                    `GSTR1-Invoices-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['Invoice No', 'Issued Date', 'Due Date', 'Customer', 'GSTIN', 'LR No', 'Subtotal', 'GST %', 'GST Amount', 'Total', 'Paid', 'Balance', 'Status'],
                    invoices.map((i) => [
                      i.invoiceNo,
                      i.issuedDate,
                      i.dueDate,
                      i.customerCompany,
                      i.customerGst,
                      i.lrNumber,
                      i.subtotal,
                      i.gstRate,
                      i.gstAmount,
                      i.totalAmount,
                      i.paidAmount,
                      i.totalAmount - i.paidAmount,
                      i.status,
                    ])
                  )
                }
              >
                <Download size={14} /> Export GSTR-1 CSV
              </button>
              <button
                id="export-tally-xml-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={invoices.length === 0 && expenses.length === 0}
                onClick={() =>
                  exportToTallyXml(
                    `TallyPrime-Vouchers-${new Date().toISOString().slice(0, 10)}.xml`,
                    workspace,
                    invoices,
                    expenses
                  )
                }
              >
                <FileCode2 size={14} /> Export Tally XML
              </button>
              <button id="add-invoice-btn" type="button" className="btn btn-primary" onClick={() => setShowModal('invoice')} disabled={customers.length === 0}>
                <Plus size={16} /> New Invoice
              </button>
            </>
          )}
          {subTab === 'expenses' && (
            <>
              <button
                id="export-expenses-csv-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={expenses.length === 0}
                onClick={() =>
                  exportToCsv(
                    `Expenses-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['Date', 'Category', 'Vehicle', 'LR No', 'Description', 'Amount'],
                    expenses.map((ex) => [ex.expenseDate, ex.category, ex.registrationNo || 'Fleet', ex.lrNumber || '', ex.description, ex.amount])
                  )
                }
              >
                <Download size={14} /> Export CSV
              </button>
              <button id="add-expense-btn" type="button" className="btn btn-primary" onClick={() => setShowModal('expense')}>
                <Plus size={16} /> Log Expense
              </button>
            </>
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
                {invoices.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No GST invoices created yet.</td></tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td>
                        <div className="mono" style={{ fontWeight: 700 }}>{inv.invoiceNo}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{inv.lrNumber || 'Direct Billing'}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{inv.customerCompany}</div>
                        <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{inv.customerGst || 'Unregistered'}</div>
                      </td>
                      <td className="num" style={{ fontWeight: 700 }}>{formatMoney(inv.totalAmount, workspace.currency)}</td>
                      <td className="num">
                        <div>Paid: {formatMoney(inv.paidAmount, workspace.currency)}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Due: {formatMoney(inv.totalAmount - inv.paidAmount, workspace.currency)}</div>
                      </td>
                      <td>{inv.dueDate}</td>
                      <td><span className={`badge ${inv.status === 'paid' ? 'badge-success' : inv.status === 'partial' ? 'badge-warning' : 'badge-info'}`}>{inv.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {inv.status !== 'paid' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => markPaid(inv)}>Mark Paid</button>}
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPrintInv(inv)}><Printer size={14} /></button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            title={`Delete invoice ${inv.invoiceNo}`}
                            aria-label={`Delete invoice ${inv.invoiceNo}`}
                            onClick={async () => {
                              await deleteInvoiceDoc(inv.id);
                              onRefresh();
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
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
                {expenses.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No operating expenses logged yet.</td></tr>
                ) : (
                  expenses.map((ex) => (
                    <tr key={ex.id}>
                      <td>{ex.expenseDate}</td>
                      <td><span className="badge badge-neutral">{ex.category}</span></td>
                      <td className="mono">{ex.registrationNo || 'Fleet General'} {ex.lrNumber ? `• ${ex.lrNumber}` : ''}</td>
                      <td>{ex.description || '—'}</td>
                      <td className="num" style={{ fontWeight: 700 }}>{formatMoney(ex.amount, workspace.currency)}</td>
                      <td><button type="button" className="btn btn-danger btn-sm" onClick={() => removeExpense(ex.id)}><Trash2 size={14} /></button></td>
                    </tr>
                  ))
                )}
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
                  <th>Credit Limit</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No customers added yet.</td></tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 700 }}>{c.company}</td>
                      <td>
                        <div>{c.name}</div>
                        <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{c.phone}</div>
                      </td>
                      <td>
                        <div>{c.city}</div>
                        <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{c.gstNo || 'N/A'}</div>
                      </td>
                      <td className="num">{formatMoney(c.creditLimit, workspace.currency)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          title={`Delete customer ${c.company}`}
                          aria-label={`Delete customer ${c.company}`}
                          onClick={async () => {
                            await deleteCustomerDoc(c.id);
                            onRefresh();
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'daily' && (() => {
        const allDates = Array.from(
          new Set([
            ...trips.map((t) => t.dispatchDate).filter(Boolean),
            ...expenses.map((e) => e.expenseDate).filter(Boolean),
          ])
        ).sort();
        let runningBalance = 0;
        const dailyRows = allDates.map((dt) => {
          const dayTrips = trips.filter((t) => t.dispatchDate === dt);
          const dayExpenses = expenses.filter((e) => e.expenseDate === dt);
          const revenue = dayTrips.reduce((s, t) => s + Number(t.freightAmount || 0), 0);
          const expTotal = dayExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
          const net = revenue - expTotal;
          runningBalance += net;
          return { date: dt, tripsCount: dayTrips.length, revenue, expTotal, net, runningBalance };
        });
        const receivables = invoices.reduce((s, i) => s + Math.max(0, Number(i.totalAmount || 0) - Number(i.paidAmount || 0)), 0);
        const brokerPayables = trips.filter((t) => t.truckSource === 'market').reduce((s, t) => s + Number(t.lorryHireCost || 0), 0);
        const netWorth = runningBalance + receivables - brokerPayables;

        return (
          <div style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <div className="card">
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Operating Cash Balance</div>
                <strong className="num" style={{ fontSize: '1.25rem', color: runningBalance >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                  {formatMoney(runningBalance, workspace.currency)}
                </strong>
              </div>
              <div className="card">
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Assets: Receivables Due</div>
                <strong className="num" style={{ fontSize: '1.25rem', color: 'var(--accent)' }}>
                  {formatMoney(receivables, workspace.currency)}
                </strong>
              </div>
              <div className="card">
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Liabilities: Broker Payables</div>
                <strong className="num" style={{ fontSize: '1.25rem', color: 'var(--warning)' }}>
                  {formatMoney(brokerPayables, workspace.currency)}
                </strong>
              </div>
              <div className="card">
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Net Worth / Closing Balance</div>
                <strong className="num" style={{ fontSize: '1.25rem' }}>{formatMoney(netWorth, workspace.currency)}</strong>
              </div>
            </div>

            <div className="card">
              <div className="section-head">
                <div>
                  <h2>All-Days Profit &amp; Balance Sheet (Trucks, Taxis &amp; Bikes)</h2>
                  <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Day-by-day revenue, fuel/toll expenses, net daily profit, and running cash balance.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={dailyRows.length === 0}
                  onClick={() =>
                    exportToCsv(
                      `Daily-Profit-Balance-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Date', 'Trips/Rides', 'Revenue', 'Expenses', 'Net Profit', 'Running Balance'],
                      dailyRows.map((r) => [r.date, r.tripsCount, r.revenue, r.expTotal, r.net, r.runningBalance])
                    )
                  }
                >
                  <Download size={14} /> Export Daily P&amp;L CSV
                </button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Trips / Rides</th>
                      <th style={{ textAlign: 'right' }}>Gross Revenue</th>
                      <th style={{ textAlign: 'right' }}>Fuel &amp; Expenses</th>
                      <th style={{ textAlign: 'right' }}>Net Daily Profit</th>
                      <th style={{ textAlign: 'right' }}>Running Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailyRows.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No daily trips or expenses logged yet.</td></tr>
                    ) : (
                      [...dailyRows].reverse().map((r) => (
                        <tr key={r.date}>
                          <td className="mono" style={{ fontWeight: 700 }}>{r.date}</td>
                          <td>{r.tripsCount}</td>
                          <td className="num">{formatMoney(r.revenue, workspace.currency)}</td>
                          <td className="num">{formatMoney(r.expTotal, workspace.currency)}</td>
                          <td className="num" style={{ fontWeight: 700, color: r.net >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                            {formatMoney(r.net, workspace.currency)}
                          </td>
                          <td className="num" style={{ fontWeight: 700 }}>{formatMoney(r.runningBalance, workspace.currency)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {subTab === 'tds' && (() => {
        const marketTrips = trips.filter((t) => t.truckSource === 'market' || (t.lorryHireCost && t.lorryHireCost > 0));
        return (
          <div className="card">
            <div className="section-head">
              <div>
                <h2>TDS Section 194C &amp; Broker Ledger Reconciliation</h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Automatic 1% Individual / 2% Company TDS 194C calculation on market truck lorry hire payments.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={marketTrips.length === 0}
                onClick={() =>
                  exportToCsv(
                    `TDS-194C-Brokers-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['LR No', 'Broker', 'Vehicle', 'Lorry Hire', 'TDS 194C (1%)', 'Net Payable'],
                    marketTrips.map((t) => {
                      const hire = Number(t.lorryHireCost || 0);
                      const tds = Math.round(hire * 0.01);
                      return [t.lrNumber, t.brokerName || 'Market Broker', t.registrationNo, hire, tds, hire - tds];
                    })
                  )
                }
              >
                <Download size={14} /> Export TDS 194C CSV
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>LR No</th>
                    <th>Broker / Partner</th>
                    <th>Vehicle</th>
                    <th style={{ textAlign: 'right' }}>Lorry Hire</th>
                    <th style={{ textAlign: 'right' }}>TDS 194C (1%)</th>
                    <th style={{ textAlign: 'right' }}>Net Payable</th>
                  </tr>
                </thead>
                <tbody>
                  {marketTrips.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No market truck hires recorded yet.</td></tr>
                  ) : (
                    marketTrips.map((t) => {
                      const hire = Number(t.lorryHireCost || 0);
                      const tds = Math.round(hire * 0.01);
                      return (
                        <tr key={t.id}>
                          <td className="mono" style={{ fontWeight: 700 }}>{t.lrNumber}</td>
                          <td>{t.brokerName || 'Market Broker'}</td>
                          <td className="mono">{t.registrationNo}</td>
                          <td className="num">{formatMoney(hire, workspace.currency)}</td>
                          <td className="num" style={{ color: 'var(--warning)' }}>{formatMoney(tds, workspace.currency)}</td>
                          <td className="num" style={{ fontWeight: 700 }}>{formatMoney(hire - tds, workspace.currency)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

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
                  <select id="i-cust" className="select" value={invForm.customerId} onChange={(e) => setInvForm({ ...invForm, customerId: e.target.value })}>
                    {customers.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="i-trip">Link Trip / LR (Auto-fills Party &amp; Freight)</label>
                  <select id="i-trip" className="select" value={invForm.tripId} onChange={(e) => handleTripSelect(e.target.value)}>
                    <option value="">-- Direct Invoice --</option>
                    {trips.map((t) => <option key={t.id} value={t.id}>{t.lrNumber} ({t.origin} → {t.destination})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="i-sub">Freight Subtotal</label>
                  <input id="i-sub" type="number" className="input" required value={invForm.subtotal} onChange={(e) => setInvForm({ ...invForm, subtotal: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="i-gst">GST Rate (%)</label>
                  <select id="i-gst" className="select" value={invForm.gstRate} onChange={(e) => setInvForm({ ...invForm, gstRate: e.target.value })}>
                    <option value="0">0% (RCM / Exempt)</option>
                    <option value="5">5% (GTA Standard)</option>
                    <option value="12">12% (GTA Forward Charge)</option>
                    <option value="18">18%</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="i-paid">Advance / Paid Amount</label>
                  <input id="i-paid" type="number" className="input" value={invForm.paidAmount} onChange={(e) => setInvForm({ ...invForm, paidAmount: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="i-due">Due Date</label>
                  <input id="i-due" type="date" className="input" value={invForm.dueDate} onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })} />
                </div>
              </div>
              <div className="alert alert-info" style={{ marginBottom: 14 }}>
                <span>
                  Auto-Calculated Total:{' '}
                  <strong>
                    {formatMoney(
                      Number(invForm.subtotal || 0) + Math.round((Number(invForm.subtotal || 0) * Number(invForm.gstRate || 0)) / 100),
                      workspace.currency
                    )}
                  </strong>{' '}
                  (incl. {invForm.gstRate}% GST)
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
                  <select id="e-veh" className="select" value={expForm.vehicleId} onChange={(e) => setExpForm({ ...expForm, vehicleId: e.target.value })}>
                    <option value="">-- Fleet General --</option>
                    {vehicles.map((v) => <option key={v.id} value={v.id}>{v.registrationNo}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="e-date">Date</label>
                  <input id="e-date" type="date" className="input" value={expForm.expenseDate} onChange={(e) => setExpForm({ ...expForm, expenseDate: e.target.value })} />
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
                  <input id="c-gst" className="input mono" value={custForm.gstNo} onChange={(e) => setCustForm({ ...custForm, gstNo: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="c-cred">Credit Limit</label>
                  <input id="c-cred" type="number" className="input" value={custForm.creditLimit} onChange={(e) => setCustForm({ ...custForm, creditLimit: e.target.value })} />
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
                <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}><Printer size={14} /> Print / PDF</button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPrintInv(null)}><X size={16} /></button>
              </div>
            </div>
            <div style={{ border: '1px solid var(--border-strong)', borderRadius: 8, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12, marginBottom: 14 }}>
                <div>
                  <strong style={{ fontSize: '1.1rem' }}>{workspace.name}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{workspace.address}</div>
                  {workspace.gstNumber && <div className="mono" style={{ fontSize: '0.78rem' }}>GSTIN: {workspace.gstNumber}</div>}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="mono" style={{ fontWeight: 700, fontSize: '1.05rem' }}>{printInv.invoiceNo}</div>
                  <div style={{ fontSize: '0.8rem' }}>Issued: {printInv.issuedDate}</div>
                  <div style={{ fontSize: '0.8rem' }}>Due: {printInv.dueDate}</div>
                </div>
              </div>
              <div style={{ marginBottom: 14, fontSize: '0.86rem' }}>
                <strong>Bill To:</strong> {printInv.customerCompany} ({printInv.customerName})
                {printInv.customerGst && <div className="mono" style={{ fontSize: '0.78rem' }}>Customer GSTIN: {printInv.customerGst}</div>}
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
                    <td>Freight &amp; Logistics Charges {printInv.lrNumber ? `(LR: ${printInv.lrNumber})` : ''}</td>
                    <td className="num" style={{ textAlign: 'right' }}>{formatMoney(printInv.subtotal, workspace.currency)}</td>
                  </tr>
                  <tr>
                    <td>GST ({printInv.gstRate}%)</td>
                    <td className="num" style={{ textAlign: 'right' }}>{formatMoney(printInv.gstAmount, workspace.currency)}</td>
                  </tr>
                  <tr>
                    <td><strong>Grand Total</strong></td>
                    <td className="num" style={{ textAlign: 'right' }}><strong>{formatMoney(printInv.totalAmount, workspace.currency)}</strong></td>
                  </tr>
                </tbody>
              </table>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <span>Paid: {formatMoney(printInv.paidAmount, workspace.currency)}</span>
                <span>Balance Due: {formatMoney(printInv.totalAmount - printInv.paidAmount, workspace.currency)}</span>
              </div>
              {printInv.status !== 'paid' && (
                <div style={{ marginTop: 14, padding: 12, borderRadius: 8, background: '#f0f9ff', border: '1px solid #bae6fd', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0369a1', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <QrCode size={15} /> Instant UPI Payment Link
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Pay balance of {formatMoney(printInv.totalAmount - printInv.paidAmount, workspace.currency)} via any UPI app (GPay / PhonePe / Paytm)
                    </div>
                  </div>
                  <a
                    href={generateUpiPayUri({
                      payeeName: workspace.name,
                      amount: Math.max(1, printInv.totalAmount - printInv.paidAmount),
                      note: `Invoice ${printInv.invoiceNo}`,
                    })}
                    className="btn btn-primary btn-sm"
                  >
                    Pay via UPI
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

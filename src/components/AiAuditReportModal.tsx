import { useState } from 'react';
import { Printer, Download, X, CheckCircle2, AlertTriangle, Info, Sparkles } from 'lucide-react';
import {
  formatMoney,
  type CustomerDoc,
  type DriverDoc,
  type ExpenseDoc,
  type InvoiceDoc,
  type TripDoc,
  type VehicleDoc,
  type Workspace,
} from '../crmStore';

interface AiAuditReportModalProps {
  open: boolean;
  onClose: () => void;
  workspace: Workspace;
  vehicles: VehicleDoc[];
  drivers: DriverDoc[];
  customers: CustomerDoc[];
  trips: TripDoc[];
  expenses: ExpenseDoc[];
  invoices: InvoiceDoc[];
}

export function AiAuditReportModal({
  open,
  onClose,
  workspace,
  vehicles,
  drivers,
  customers,
  trips,
  expenses,
  invoices,
}: AiAuditReportModalProps) {
  const [generatedAt] = useState(() => new Date().toLocaleString());
  const [sixtyDays] = useState(() => new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10));

  if (!open) return null;

  const cur = workspace.currency || 'INR';
  const totalFreight = trips.reduce((s, t) => s + Number(t.freightAmount || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netMargin = totalFreight - totalExpenses;
  const marginPct = totalFreight > 0 ? Math.round((netMargin / totalFreight) * 100) : 0;

  const collected = invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const receivable = invoices.reduce((s, i) => s + Math.max(0, Number(i.totalAmount || 0) - Number(i.paidAmount || 0)), 0);

  const onTripCount = vehicles.filter((v) => v.status === 'on_trip').length;
  const readyCount = vehicles.filter((v) => v.status === 'active').length;
  const maintCount = vehicles.filter((v) => v.status === 'maintenance').length;
  const pendingPods = trips.filter((t) => t.status === 'delivered' && t.podStatus !== 'verified');
  const expiringDocs = vehicles.filter(
    (v) => v.insuranceExpiry <= sixtyDays || v.permitExpiry <= sixtyDays || v.fitnessExpiry <= sixtyDays
  );

  const checks: Array<{ name: string; status: 'PASS' | 'WARN' | 'INFO'; finding: string; recommendation: string }> = [
    {
      name: '1. Fleet Capacity & Utilization Check',
      status: readyCount > 0 ? 'INFO' : 'PASS',
      finding: `${vehicles.length}/${workspace.maxVehicles} vehicles active (${onTripCount} on trip, ${readyCount} ready, ${maintCount} maintenance). ${drivers.length} drivers registered.`,
      recommendation:
        readyCount > 0
          ? `Assign ${vehicles.filter((v) => v.status === 'active').map((v) => v.registrationNo).slice(0, 3).join(', ')} to new dispatches to increase utilization.`
          : 'Fleet is fully utilized on active routes.',
    },
    {
      name: '2. Operating Margin & Expense Check',
      status: marginPct >= 40 || totalFreight === 0 ? 'PASS' : 'WARN',
      finding: `Freight revenue ${formatMoney(totalFreight, cur)} vs operating expenses ${formatMoney(totalExpenses, cur)} -> Net Margin ${formatMoney(netMargin, cur)} (${marginPct}%).`,
      recommendation:
        marginPct >= 40
          ? 'Healthy operating margin maintained across active routes.'
          : 'Review fuel and maintenance expenses per vehicle to improve route margin.',
    },
    {
      name: '3. GST Receivables & Cashflow Check',
      status: receivable > 0 ? 'WARN' : 'PASS',
      finding: `Total billed ${formatMoney(collected + receivable, cur)}; Collected ${formatMoney(collected, cur)}; Outstanding ${formatMoney(receivable, cur)}.`,
      recommendation:
        receivable > 0
          ? `Follow up on ${invoices.filter((i) => i.totalAmount > i.paidAmount).map((i) => i.invoiceNo).join(', ')} for settlement.`
          : 'All GST invoices are settled.',
    },
    {
      name: '4. POD & Trip Settlement Check',
      status: pendingPods.length > 0 ? 'WARN' : 'PASS',
      finding: `${trips.length} total LRs (${trips.filter((t) => t.status === 'delivered').length} delivered, ${pendingPods.length} missing POD verification).`,
      recommendation:
        pendingPods.length > 0
          ? `Verify POD for ${pendingPods.map((t) => t.lrNumber).join(', ')} before final billing.`
          : 'All delivered trips have verified PODs.',
    },
    {
      name: '5. Compliance & Renewal Check (60-Day Window)',
      status: expiringDocs.length > 0 ? 'WARN' : 'PASS',
      finding: `${expiringDocs.length} vehicle(s) with insurance, permit, or fitness expiring within 60 days.`,
      recommendation:
        expiringDocs.length > 0
          ? `Schedule renewal for ${expiringDocs.map((v) => `${v.registrationNo} (Fitness: ${v.fitnessExpiry})`).join(', ')}.`
          : 'All vehicle compliance documents are up to date.',
    },
  ];

  const warnCount = checks.filter((c) => c.status === 'WARN').length;
  const healthScore = Math.max(60, 100 - warnCount * 10);

  function downloadHtmlReport() {
    const el = document.getElementById('ai-audit-printable-sheet');
    if (!el) return;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${workspace.name} - AI Audit Report</title><style>body{font-family:system-ui,-apple-system,sans-serif;color:#182230;padding:32px;max-width:960px;margin:0 auto;line-height:1.5}table{width:100%;border-collapse:collapse;margin:12px 0 20px;font-size:13px}th,td{border:1px solid #d8dee6;padding:8px 10px;text-align:left}th{background:#f4f6f9;font-size:11px;text-transform:uppercase}.badge{display:inline-block;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:700;background:#eef3fb;color:#1463c9}</style></head><body>${el.innerHTML}</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AI-Audit-Report-${workspace.name.replace(/[^a-zA-Z0-9]+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 880 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} color="var(--accent)" />
            <h3>AI Agent Check Detail &amp; Fleet Audit Report</h3>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button id="audit-print-pdf-btn" type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Export / Save PDF
            </button>
            <button id="audit-download-html-btn" type="button" className="btn btn-secondary btn-sm" onClick={downloadHtmlReport}>
              <Download size={14} /> Download HTML
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close Report">
              <X size={16} />
            </button>
          </div>
        </div>

        <div id="ai-audit-printable-sheet" style={{ border: '1px solid var(--border-strong)', borderRadius: 10, padding: 24, background: '#fff' }}>
          {/* Report Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, borderBottom: '2px solid var(--text-primary)', paddingBottom: 14, marginBottom: 18 }}>
            <div>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent)', fontWeight: 700 }}>
                My Transport CRM • AI Operations Audit
              </div>
              <h2 style={{ margin: '4px 0', fontSize: '1.25rem' }}>{workspace.name}</h2>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Plan: <strong>{workspace.plan.toUpperCase()}</strong> ({vehicles.length}/{workspace.maxVehicles} Vehicles)
                {workspace.gstNumber ? ` • GSTIN: ${workspace.gstNumber}` : ''}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>AI Fleet Health Score</div>
              <div style={{ fontSize: '1.65rem', fontWeight: 700, color: healthScore >= 80 ? 'var(--success)' : 'var(--warning)' }}>
                {healthScore} / 100
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Generated: {generatedAt}</div>
            </div>
          </div>

          {/* Executive KPI Strip */}
          <div className="fp-preview-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginBottom: 18 }}>
            <div className="fp-preview-kpi">
              <span>Total Vehicles / Drivers</span>
              <strong>{vehicles.length} / {drivers.length}</strong>
            </div>
            <div className="fp-preview-kpi">
              <span>Freight Revenue</span>
              <strong>{formatMoney(totalFreight, cur)}</strong>
            </div>
            <div className="fp-preview-kpi">
              <span>Net Operating Margin</span>
              <strong style={{ color: netMargin >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                {formatMoney(netMargin, cur)} ({marginPct}%)
              </strong>
            </div>
            <div className="fp-preview-kpi">
              <span>Receivables / Customers</span>
              <strong>{formatMoney(receivable, cur)} ({customers.length})</strong>
            </div>
          </div>

          {/* AI Agent Check Details */}
          <h3 style={{ fontSize: '0.96rem', margin: '0 0 10px' }}>AI Agent Diagnostic Checks</h3>
          <div style={{ display: 'grid', gap: 10, marginBottom: 20 }}>
            {checks.map((c) => (
              <div key={c.name} style={{ border: '1px solid var(--border-subtle)', borderRadius: 8, padding: '10px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <strong style={{ fontSize: '0.86rem' }}>{c.name}</strong>
                  <span className={`badge ${c.status === 'PASS' ? 'badge-success' : c.status === 'WARN' ? 'badge-warning' : 'badge-info'}`}>
                    {c.status === 'PASS' ? <CheckCircle2 size={12} /> : c.status === 'WARN' ? <AlertTriangle size={12} /> : <Info size={12} />}
                    {c.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-primary)', marginBottom: 3 }}>{c.finding}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  <strong>AI Recommendation:</strong> {c.recommendation}
                </div>
              </div>
            ))}
          </div>

          {/* Fleet & Dispatches Detail Table */}
          <h3 style={{ fontSize: '0.96rem', margin: '0 0 8px' }}>Fleet Inventory ({vehicles.length})</h3>
          <div className="table-wrap" style={{ marginBottom: 18 }}>
            <table>
              <thead>
                <tr>
                  <th>Registration</th>
                  <th>Type &amp; Model</th>
                  <th>Driver</th>
                  <th>Status</th>
                  <th>Fitness Expiry</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.id}>
                    <td className="mono" style={{ fontWeight: 600 }}>{v.registrationNo}</td>
                    <td>{v.type} • {v.makeModel} ({v.capacityTons}T)</td>
                    <td>{v.driverName || 'Unassigned'}</td>
                    <td>{v.status.replace('_', ' ')}</td>
                    <td>{v.fitnessExpiry}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 style={{ fontSize: '0.96rem', margin: '0 0 8px' }}>Dispatches &amp; Lorry Receipts ({trips.length})</h3>
          <div className="table-wrap" style={{ marginBottom: 18 }}>
            <table>
              <thead>
                <tr>
                  <th>LR No</th>
                  <th>Route &amp; Party</th>
                  <th>Vehicle</th>
                  <th>Freight</th>
                  <th>Status / POD</th>
                </tr>
              </thead>
              <tbody>
                {trips.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No trips recorded.</td></tr>
                ) : (
                  trips.map((t) => (
                    <tr key={t.id}>
                      <td className="mono" style={{ fontWeight: 600 }}>{t.lrNumber}</td>
                      <td>{t.origin} → {t.destination} ({t.customerCompany})</td>
                      <td className="mono">{t.registrationNo}</td>
                      <td className="num">{formatMoney(t.freightAmount, cur)}</td>
                      <td>{t.status.replace('_', ' ')} / {t.podStatus}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <h3 style={{ fontSize: '0.96rem', margin: '0 0 8px' }}>Drivers Roster ({drivers.length})</h3>
          <div className="table-wrap" style={{ marginBottom: 18 }}>
            <table>
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Phone</th>
                  <th>License No</th>
                  <th>Expiry</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {drivers.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No drivers registered.</td></tr>
                ) : (
                  drivers.map((d) => (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 600 }}>{d.name}</td>
                      <td className="mono">{d.phone}</td>
                      <td className="mono">{d.licenseNo}</td>
                      <td>{d.licenseExpiry}</td>
                      <td>{d.status.replace('_', ' ')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <h3 style={{ fontSize: '0.96rem', margin: '0 0 8px' }}>Operating Expenses ({expenses.length})</h3>
          <div className="table-wrap" style={{ marginBottom: 18 }}>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Vehicle / LR</th>
                  <th>Description</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No expenses logged.</td></tr>
                ) : (
                  expenses.map((ex) => (
                    <tr key={ex.id}>
                      <td>{ex.expenseDate}</td>
                      <td>{ex.category}</td>
                      <td className="mono">{ex.registrationNo || 'Fleet'}</td>
                      <td>{ex.description || '—'}</td>
                      <td className="num">{formatMoney(ex.amount, cur)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <h3 style={{ fontSize: '0.96rem', margin: '0 0 8px' }}>GST Invoices ({invoices.length}) &amp; Customers ({customers.length})</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Invoice No</th>
                  <th>Customer</th>
                  <th>Total (incl. GST)</th>
                  <th>Paid / Balance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {invoices.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No invoices issued.</td></tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="mono" style={{ fontWeight: 600 }}>{inv.invoiceNo}</td>
                      <td>{inv.customerCompany}</td>
                      <td className="num">{formatMoney(inv.totalAmount, cur)}</td>
                      <td className="num">{formatMoney(inv.paidAmount, cur)} / {formatMoney(inv.totalAmount - inv.paidAmount, cur)}</td>
                      <td>{inv.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

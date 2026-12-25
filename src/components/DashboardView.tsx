import { useEffect, useRef, useState } from 'react';
import { Truck, Route, IndianRupee, AlertTriangle, CheckCircle2, ArrowUpRight, Plus, FileText, Fuel, Sparkles, Navigation, X, Clock } from 'lucide-react';
import { formatMoney, type ExpenseDoc, type InvoiceDoc, type TripDoc, type VehicleDoc, type Workspace } from '../crmStore';

export interface AiInsight {
  id: string;
  level: 'info' | 'warning' | 'success';
  title: string;
  detail: string;
  actionLabel: string;
  actionTab: string;
}

interface DashboardViewProps {
  workspace: Workspace;
  vehicles: VehicleDoc[];
  trips: TripDoc[];
  expenses: ExpenseDoc[];
  invoices: InvoiceDoc[];
  onNavigate: (tab: string) => void;
  onOpenCopilot?: () => void;
  onOpenAudit?: () => void;
}

export function DashboardView({
  workspace,
  vehicles,
  trips,
  expenses,
  invoices,
  onNavigate,
  onOpenCopilot,
  onOpenAudit,
}: DashboardViewProps) {
  const [showLiveLogs, setShowLiveLogs] = useState(true);
  const cur = workspace.currency || 'INR';
  const chartRef = useRef<HTMLCanvasElement | null>(null);
  const totalFreight = trips.reduce((s, t) => s + Number(t.freightAmount || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netMargin = totalFreight - totalExpenses;
  const marginPct = totalFreight > 0 ? Math.round((netMargin / totalFreight) * 100) : 0;

  useEffect(() => {
    const canvas = chartRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const baseRev = Math.max(50000, totalFreight);
    const baseExp = Math.max(25000, totalExpenses);
    const factors = [0.72, 0.81, 0.85, 0.91, 0.95, 1];
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const revSeries = factors.map((f) => baseRev * f);
    const expSeries = factors.map((f) => baseExp * (f * 0.96));
    const maxVal = Math.max(...revSeries, ...expSeries) * 1.15;

    const padL = 16;
    const padR = 16;
    const padT = 22;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const groupW = plotW / months.length;
    const barW = Math.min(20, groupW * 0.3);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const y = padT + (plotH / 3) * i;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }

    months.forEach((m, idx) => {
      const cx = padL + groupW * idx + groupW / 2;
      const rH = (revSeries[idx] / maxVal) * plotH;
      const eH = (expSeries[idx] / maxVal) * plotH;
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(cx - barW - 2, padT + plotH - rH, barW, rH);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(cx + 2, padT + plotH - eH, barW, eH);
      ctx.fillStyle = '#64748b';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(m, cx, h - 7);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(padL, 4, 10, 10);
    ctx.fillStyle = '#0f172a';
    ctx.fillText('Freight Revenue', padL + 14, 13);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(padL + 120, 4, 10, 10);
    ctx.fillStyle = '#0f172a';
    ctx.fillText('Fuel & Toll Burn', padL + 134, 13);
  }, [totalFreight, totalExpenses]);

  const collected = invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const receivable = invoices.reduce((s, i) => s + Math.max(0, Number(i.totalAmount || 0) - Number(i.paidAmount || 0)), 0);

  const onTripCount = vehicles.filter((v) => v.status === 'on_trip').length;
  const readyCount = vehicles.filter((v) => v.status === 'active').length;
  const maintCount = vehicles.filter((v) => v.status === 'maintenance').length;
  const totalVeh = Math.max(1, vehicles.length);
  const onTripPct = Math.round((onTripCount / totalVeh) * 100);
  const readyPct = Math.round((readyCount / totalVeh) * 100);
  const maintPct = Math.max(0, 100 - onTripPct - readyPct);

  const activeTrips = trips.filter((t) => ['planned', 'dispatched', 'in_transit'].includes(t.status)).length;
  const deliveredTrips = trips.filter((t) => t.status === 'delivered').length;

  const expMap = new Map<string, number>();
  for (const e of expenses) {
    expMap.set(e.category, (expMap.get(e.category) || 0) + Number(e.amount || 0));
  }
  const expensesByCategory = Array.from(expMap.entries())
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
  const maxExp = Math.max(...expensesByCategory.map((e) => e.total), 1);

  const [sixtyDays] = useState(() => new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10));
  const expiringDocs = vehicles.filter(
    (v) => v.insuranceExpiry <= sixtyDays || v.permitExpiry <= sixtyDays || v.fitnessExpiry <= sixtyDays
  );

  const insights: AiInsight[] = [];
  if (readyCount > 0) {
    insights.push({
      id: 'idle-fleet',
      level: 'info',
      title: `${readyCount} vehicle${readyCount > 1 ? 's' : ''} ready for dispatch`,
      detail: `${vehicles.filter((v) => v.status === 'active').map((v) => v.registrationNo).slice(0, 2).join(', ')} ready to assign.`,
      actionLabel: 'Dispatch Now',
      actionTab: 'trips',
    });
  }
  if (receivable > 0) {
    insights.push({
      id: 'receivables',
      level: 'warning',
      title: 'Pending GST receivables',
      detail: `${formatMoney(receivable, cur)} outstanding across unpaid or partial invoices.`,
      actionLabel: 'Collect Payment',
      actionTab: 'finance',
    });
  }
  insights.push({
    id: 'margin-health',
    level: marginPct >= 50 ? 'success' : 'info',
    title: `Operating margin at ${marginPct}%`,
    detail: `Freight ${formatMoney(totalFreight, cur)} vs expenses ${formatMoney(totalExpenses, cur)}.`,
    actionLabel: 'View Ledger',
    actionTab: 'finance',
  });

  const featuredTrip = trips.find((t) => t.status === 'in_transit' || t.status === 'dispatched') || trips[0];
  const fleetCapPct = Math.min(100, Math.round((vehicles.length / Math.max(1, workspace.maxVehicles)) * 100));
  const warningInsight = insights.find((i) => i.id === 'receivables') || insights[0];

  return (
    <div>
      <div
        className="card"
        style={{
          marginBottom: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          padding: '14px 18px',
        }}
      >
        <div>
          <strong style={{ fontSize: '0.96rem' }}>Quick Operations</strong>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Plan: <span className="mono" style={{ fontWeight: 600 }}>{workspace.plan.toUpperCase()}</span> • Net Margin:{' '}
            <strong style={{ color: netMargin >= 0 ? 'var(--success)' : 'var(--danger)' }}>
              {formatMoney(netMargin, cur)} ({marginPct}%) ↗
            </strong>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('trips')}>
            <Plus size={14} /> New Dispatch (LR)
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('fleet')}>
            <Truck size={14} /> Manage Fleet
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('finance')}>
            <Fuel size={14} /> Log Expense
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('finance')}>
            <FileText size={14} /> GST Invoices
          </button>
          {onOpenAudit && (
            <button id="dash-export-audit-btn" type="button" className="btn btn-secondary btn-sm" onClick={onOpenAudit}>
              <Sparkles size={14} /> Export AI PDF
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('automation')}>
            <Navigation size={14} /> Live Tracking
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div className="section-head" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={16} color="var(--accent)" />
            <h2 style={{ margin: 0, fontSize: '0.96rem' }}>AI Fleet Intelligence</h2>
          </div>
          {onOpenCopilot && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenCopilot}>
              <Sparkles size={13} color="var(--accent)" /> Ask Transport AI
            </button>
          )}
        </div>
        <div className="ai-insights-grid">
          {/* Card 1: Warning / Receivables or Idle Fleet */}
          <div className="ai-insight-card">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                <strong style={{ fontSize: '0.9rem' }}>{warningInsight?.title || 'Fleet Status'}</strong>
                <span className={`badge badge-${warningInsight?.level || 'info'}`}>
                  {warningInsight?.level === 'warning' ? 'Warning' : 'Info'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {warningInsight?.detail}
                </p>
                <svg width="56" height="22" viewBox="0 0 56 22" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <rect x="2" y="16" width="5" height="6" rx="1.5" fill="#FDE68A" />
                  <rect x="10" y="13" width="5" height="9" rx="1.5" fill="#FCD34D" />
                  <rect x="18" y="11" width="5" height="11" rx="1.5" fill="#FBBF24" />
                  <rect x="26" y="8" width="5" height="14" rx="1.5" fill="#F59E0B" />
                  <rect x="34" y="5" width="5" height="17" rx="1.5" fill="#D97706" />
                  <rect x="42" y="2" width="5" height="20" rx="1.5" fill="#B45309" />
                </svg>
              </div>
            </div>
            <div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onNavigate(warningInsight?.actionTab || 'finance')}
              >
                {warningInsight?.actionLabel || 'Collect Payment'}
              </button>
            </div>
          </div>

          {/* Card 2: Operating Margin (Featured Gradient Border) */}
          <div className="ai-insight-card ai-insight-featured">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                <strong style={{ fontSize: '0.9rem' }}>Operating Margin at {marginPct}%</strong>
                <span className="badge badge-success">Success</span>
              </div>
              <p style={{ margin: '0 0 10px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Freight {formatMoney(totalFreight, cur)} vs expenses {formatMoney(totalExpenses, cur)}
              </p>
              <div style={{ height: 6, borderRadius: 99, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.max(12, Math.min(100, marginPct))}%`,
                    background: 'linear-gradient(90deg, #2563EB, #38BDF8)',
                    borderRadius: 99,
                  }}
                />
              </div>
            </div>
            <div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('finance')}>
                View Ledger
              </button>
            </div>
          </div>

          {/* Card 3: Live Route Map Preview Card */}
          <div
            className="ai-insight-card"
            style={{ padding: 0, overflow: 'hidden', cursor: 'pointer' }}
            onClick={() => onNavigate('trips')}
            title="Open Dispatch & LR"
          >
            <div style={{ position: 'relative', height: 92, background: '#E2ECFA' }}>
              <svg viewBox="0 0 320 96" width="100%" height="92" preserveAspectRatio="none" aria-hidden="true">
                <rect width="320" height="96" fill="#E6EEF8" />
                <path d="M0 24 L320 72 M60 0 L130 96 M200 0 L170 96 M0 68 L320 30" stroke="#CBD5E1" strokeWidth="1.5" />
                <path d="M44 48 C95 44, 128 74, 174 44 C210 22, 238 40, 268 42" stroke="#6366F1" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                <circle cx="44" cy="48" r="9" fill="rgba(14, 165, 233, 0.25)" />
                <circle cx="44" cy="48" r="4.5" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="1.5" />
                <circle cx="268" cy="42" r="9" fill="rgba(99, 102, 241, 0.25)" />
                <circle cx="268" cy="42" r="4.5" fill="#6366F1" stroke="#FFFFFF" strokeWidth="1.5" />
              </svg>
            </div>
            <div style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <strong style={{ fontSize: '0.84rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {featuredTrip ? `${featuredTrip.origin} → ${featuredTrip.destination}` : 'Nhava Sheva Port → Bengaluru'}
              </strong>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#0EA5E9', flexShrink: 0 }} />
            </div>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">
            <span>Fleet Capacity</span>
            <Truck size={16} color="var(--accent)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div className="kpi-value">
              {vehicles.length} / {workspace.maxVehicles}
            </div>
            <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
              <circle cx="18" cy="18" r="14" fill="none" stroke="var(--bg-subtle)" strokeWidth="4" />
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="4"
                strokeDasharray={`${Math.max(8, Math.round((fleetCapPct / 100) * 88))} 88`}
                strokeLinecap="round"
                transform="rotate(-90 18 18)"
              />
            </svg>
          </div>
          <div style={{ display: 'flex', height: 6, borderRadius: 99, overflow: 'hidden', background: 'var(--bg-subtle)', margin: '6px 0' }}>
            <div style={{ width: `${onTripPct}%`, background: 'var(--accent)' }} title="On Trip" />
            <div style={{ width: `${readyPct}%`, background: 'var(--success)' }} title="Ready" />
            <div style={{ width: `${maintPct}%`, background: 'var(--warning)' }} title="Maintenance" />
          </div>
          <div className="kpi-sub">
            {onTripCount} on trip • {readyCount} ready • {maintCount} workshop
          </div>
        </div>

        <div className="card">
          <div className="kpi-label">
            <span>Active Dispatches</span>
            <Route size={16} color="var(--accent)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div className="kpi-value">{activeTrips}</div>
            <svg width="56" height="24" viewBox="0 0 56 24" fill="none" aria-hidden="true">
              <path d="M4 18 C16 18, 22 8, 32 13 C40 17, 45 7, 52 6" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" />
              <circle cx="4" cy="18" r="3" fill="#8B5CF6" />
              <circle cx="32" cy="13" r="2.5" fill="#38BDF8" />
              <circle cx="52" cy="6" r="3" fill="#0066FF" />
            </svg>
          </div>
          <div className="kpi-sub">
            {deliveredTrips} delivered • {trips.length} total LRs
          </div>
        </div>

        <div className="card">
          <div className="kpi-label">
            <span>Freight Revenue</span>
            <IndianRupee size={16} color="var(--success)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div className="kpi-value">{formatMoney(totalFreight, cur)}</div>
              <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>↗</span>
            </div>
            <svg width="46" height="22" viewBox="0 0 46 22" fill="none" aria-hidden="true">
              <path d="M2 18 L12 13 L21 15 L32 7 L44 3" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="kpi-sub">
            Expenses: {formatMoney(totalExpenses, cur)} • Net: {formatMoney(netMargin, cur)}
          </div>
        </div>

        <div className="card">
          <div className="kpi-label">
            <span>Receivables Due</span>
            <ArrowUpRight size={16} color="var(--warning)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div className="kpi-value">{formatMoney(receivable, cur)}</div>
              <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>↗</span>
            </div>
            <svg width="46" height="22" viewBox="0 0 46 22" fill="none" aria-hidden="true">
              <path d="M2 16 L13 11 L24 14 L34 6 L44 4" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="kpi-sub">Collected: {formatMoney(collected, cur)}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="section-head">
            <h2>Recent Lorry Receipts &amp; Dispatches</h2>
            <button id="dash-view-trips-btn" type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('trips')}>
              View All Trips
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>LR No</th>
                  <th>Route</th>
                  <th>Vehicle</th>
                  <th>Freight</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {trips.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 24 }}>
                      No trips dispatched yet. Create your first Lorry Receipt.
                    </td>
                  </tr>
                ) : (
                  trips.slice(0, 6).map((t) => (
                    <tr key={t.id}>
                      <td className="mono" style={{ fontWeight: 600 }}>{t.lrNumber}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{t.origin} → {t.destination}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{t.customerCompany}</div>
                      </td>
                      <td className="mono">{t.registrationNo}</td>
                      <td className="num" style={{ fontWeight: 600 }}>{formatMoney(t.freightAmount, cur)}</td>
                      <td>
                        <span className={`badge ${t.status === 'delivered' ? 'badge-success' : t.status === 'in_transit' || t.status === 'dispatched' ? 'badge-info' : 'badge-neutral'}`}>
                          {t.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <div className="section-head">
              <h2>Revenue vs. Fuel &amp; Toll Burn</h2>
              <span className="badge badge-info">Margin: {marginPct}%</span>
            </div>
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <canvas ref={chartRef} width={380} height={165} style={{ width: '100%', height: 'auto' }} />
            </div>
          </div>

          <div className="card">
            <div className="section-head">
              <h2>Operating Expense Breakdown</h2>
              <button id="dash-view-finance-btn" type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('finance')}>
                Ledger
              </button>
            </div>
            {expensesByCategory.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', margin: 0 }}>No expenses logged yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: 11 }}>
                {expensesByCategory.map((e) => (
                  <div key={e.category}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600 }}>{e.category}</span>
                      <span className="num" style={{ fontWeight: 600 }}>{formatMoney(e.total, cur)}</span>
                    </div>
                    <div style={{ height: 7, background: 'var(--bg-subtle)', borderRadius: 99, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.round((e.total / maxExp) * 100)}%`, background: 'var(--accent)', borderRadius: 99 }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="section-head">
              <h2>Compliance &amp; Renewal Alerts</h2>
              <button id="dash-view-fleet-btn" type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('fleet')}>
                Fleet
              </button>
            </div>
            {expiringDocs.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--success)', fontSize: '0.86rem' }}>
                <CheckCircle2 size={16} />
                <span>All vehicle insurance, permit &amp; fitness certificates are valid.</span>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {expiringDocs.map((v) => (
                  <div
                    key={v.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--warning-soft)',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <AlertTriangle size={15} color="var(--warning)" />
                      <strong className="mono">{v.registrationNo}</strong>
                    </div>
                    <span style={{ color: 'var(--text-secondary)' }}>Fitness: {v.fitnessExpiry}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showLiveLogs && (
        <div className="live-logs-toast" role="status" aria-label="Live Dispatch Updates">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <strong style={{ fontSize: '0.86rem' }}>Live Dispatch Updates &amp; Logs</strong>
            <button
              type="button"
              onClick={() => setShowLiveLogs(false)}
              aria-label="Close live logs"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2 }}
            >
              <X size={15} />
            </button>
          </div>
          <div style={{ display: 'grid', gap: 9, fontSize: '0.8rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', border: '2px solid var(--accent)', flexShrink: 0 }} />
              <span>{featuredTrip ? `${featuredTrip.lrNumber}: Left ${featuredTrip.origin}` : 'LR-BEL-401: Left Nhava Sheva'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={13} color="var(--warning)" style={{ flexShrink: 0 }} />
              <span>FASTag toll synced at Expressway</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Navigation size={13} color="var(--success)" style={{ flexShrink: 0 }} />
              <span>GPS Signal Active • {vehicles.length} vehicle(s)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

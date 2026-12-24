import { Truck, Route, IndianRupee, AlertTriangle, CheckCircle2, ArrowUpRight, Plus, FileText, Fuel, Sparkles } from 'lucide-react';
import { formatMoney, type Tenant } from '../api';

export interface AiInsight {
  id: string;
  level: 'info' | 'warning' | 'success';
  title: string;
  detail: string;
  actionLabel: string;
  actionTab: string;
}

export interface DashboardData {
  tenant: Tenant;
  vehicleStats: { total: number; available: number; on_trip: number; maintenance: number };
  tripStats: { total: number; active_trips: number; delivered_trips: number; total_freight: number };
  expenseStats: { total_expenses: number };
  invoiceStats: { total_billed: number; total_collected: number; total_receivable: number };
  recentTrips: Array<{
    id: number;
    lr_number: string;
    origin: string;
    destination: string;
    status: string;
    freight_amount: number;
    registration_no: string;
    driver_name: string;
    customer_company: string;
  }>;
  expensesByCategory: Array<{ category: string; total: number }>;
  expiringDocs: Array<{
    id: number;
    registration_no: string;
    insurance_expiry: string;
    permit_expiry: string;
    fitness_expiry: string;
  }>;
}

interface DashboardViewProps {
  data: DashboardData;
  insights?: AiInsight[];
  onNavigate: (tab: string) => void;
  onOpenCopilot?: () => void;
}

export function DashboardView({ data, insights = [], onNavigate, onOpenCopilot }: DashboardViewProps) {
  const cur = data.tenant.currency || 'INR';
  const totalFreight = Number(data.tripStats.total_freight || 0);
  const totalExpenses = Number(data.expenseStats.total_expenses || 0);
  const netMargin = totalFreight - totalExpenses;
  const marginPct = totalFreight > 0 ? Math.round((netMargin / totalFreight) * 100) : 0;
  const maxExp = Math.max(...data.expensesByCategory.map((e) => Number(e.total)), 1);

  const totalVeh = Math.max(1, Number(data.vehicleStats.total || 1));
  const onTripPct = Math.round((Number(data.vehicleStats.on_trip || 0) / totalVeh) * 100);
  const readyPct = Math.round((Number(data.vehicleStats.available || 0) / totalVeh) * 100);
  const maintPct = Math.max(0, 100 - onTripPct - readyPct);

  return (
    <div>
      {/* Quick Action Bar */}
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
            Plan: <span className="mono" style={{ fontWeight: 600 }}>{data.tenant.plan.toUpperCase()}</span> • Net Margin:{' '}
            <strong style={{ color: netMargin >= 0 ? 'var(--success)' : 'var(--danger)' }}>
              {formatMoney(netMargin, cur)} ({marginPct}%)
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
        </div>
      </div>

      {/* AI Fleet Intelligence Strip */}
      {insights.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div className="section-head" style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={16} color="var(--accent)" />
              <h2 style={{ margin: 0, fontSize: '0.95rem' }}>AI Fleet Intelligence</h2>
            </div>
            {onOpenCopilot && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenCopilot}>
                Ask Transport AI
              </button>
            )}
          </div>
          <div className="ai-insights-grid">
            {insights.slice(0, 3).map((ins) => (
              <div key={ins.id} className="ai-insight-card">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                    <strong style={{ fontSize: '0.88rem' }}>{ins.title}</strong>
                    <span className={`badge badge-${ins.level}`}>{ins.level}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{ins.detail}</p>
                </div>
                <div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate(ins.actionTab)}>
                    {ins.actionLabel}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Grid */}
      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">
            <span>Fleet Capacity</span>
            <Truck size={16} color="var(--accent)" />
          </div>
          <div className="kpi-value">
            {data.vehicleStats.total} / {data.tenant.max_vehicles}
          </div>
          <div style={{ display: 'flex', height: 6, borderRadius: 99, overflow: 'hidden', background: 'var(--bg-subtle)', margin: '8px 0 6px' }}>
            <div style={{ width: `${onTripPct}%`, background: 'var(--accent)' }} title="On Trip" />
            <div style={{ width: `${readyPct}%`, background: 'var(--success)' }} title="Ready" />
            <div style={{ width: `${maintPct}%`, background: 'var(--warning)' }} title="Maintenance" />
          </div>
          <div className="kpi-sub">
            {data.vehicleStats.on_trip} on trip • {data.vehicleStats.available} ready • {data.vehicleStats.maintenance} workshop
          </div>
        </div>

        <div className="card">
          <div className="kpi-label">
            <span>Active Dispatches</span>
            <Route size={16} color="var(--accent)" />
          </div>
          <div className="kpi-value">{data.tripStats.active_trips}</div>
          <div className="kpi-sub">
            {data.tripStats.delivered_trips} delivered • {data.tripStats.total} total LRs
          </div>
        </div>

        <div className="card">
          <div className="kpi-label">
            <span>Freight Revenue</span>
            <IndianRupee size={16} color="var(--success)" />
          </div>
          <div className="kpi-value">{formatMoney(totalFreight, cur)}</div>
          <div className="kpi-sub">
            Expenses: {formatMoney(totalExpenses, cur)} • Net: {formatMoney(netMargin, cur)}
          </div>
        </div>

        <div className="card">
          <div className="kpi-label">
            <span>Receivables Due</span>
            <ArrowUpRight size={16} color="var(--warning)" />
          </div>
          <div className="kpi-value">{formatMoney(data.invoiceStats.total_receivable, cur)}</div>
          <div className="kpi-sub">Collected: {formatMoney(data.invoiceStats.total_collected, cur)}</div>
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
                {data.recentTrips.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 24 }}>
                      No trips dispatched yet. Create your first Lorry Receipt.
                    </td>
                  </tr>
                ) : (
                  data.recentTrips.map((t) => (
                    <tr key={t.id}>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {t.lr_number}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {t.origin} → {t.destination}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{t.customer_company}</div>
                      </td>
                      <td className="mono">{t.registration_no}</td>
                      <td className="num" style={{ fontWeight: 600 }}>
                        {formatMoney(t.freight_amount, cur)}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            t.status === 'delivered'
                              ? 'badge-success'
                              : t.status === 'in_transit' || t.status === 'dispatched'
                              ? 'badge-info'
                              : 'badge-neutral'
                          }`}
                        >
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
              <h2>Operating Expense Breakdown</h2>
              <button id="dash-view-finance-btn" type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('finance')}>
                Ledger
              </button>
            </div>
            {data.expensesByCategory.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', margin: 0 }}>No expenses logged yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: 11 }}>
                {data.expensesByCategory.map((e) => (
                  <div key={e.category}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600 }}>{e.category}</span>
                      <span className="num" style={{ fontWeight: 600 }}>
                        {formatMoney(e.total, cur)}
                      </span>
                    </div>
                    <div style={{ height: 7, background: 'var(--bg-subtle)', borderRadius: 99, overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.round((Number(e.total) / maxExp) * 100)}%`,
                          background: 'var(--accent)',
                          borderRadius: 99,
                        }}
                      />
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
            {data.expiringDocs.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--success)', fontSize: '0.86rem' }}>
                <CheckCircle2 size={16} />
                <span>All vehicle insurance, permit &amp; fitness certificates are valid.</span>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {data.expiringDocs.map((v) => (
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
                      <strong className="mono">{v.registration_no}</strong>
                    </div>
                    <span style={{ color: 'var(--text-secondary)' }}>Fitness: {v.fitness_expiry}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

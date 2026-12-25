import { useState } from 'react';
import { Bell, X, AlertTriangle, Clock, CheckCircle2, ArrowRight, Wrench, Receipt, Route } from 'lucide-react';
import { type InvoiceDoc, type TripDoc, type VehicleDoc, type Workspace } from '../crmStore';
import { buildNotifications } from '../utils/notifications';
import { tExtra, type LangCode } from '../i18n';

interface Props {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: 'fleet' | 'trips' | 'finance' | 'bike') => void;
  workspace: Workspace;
  vehicles: VehicleDoc[];
  trips: TripDoc[];
  invoices: InvoiceDoc[];
  dismissedIds: string[];
  onDismiss: (id: string) => void;
  onDismissAll: (ids: string[]) => void;
  lang?: LangCode;
  mode?: 'rider' | 'fleet' | 'all';
}

export function NotificationsDrawer({
  open,
  onClose,
  onNavigate,
  workspace,
  vehicles,
  trips,
  invoices,
  dismissedIds,
  onDismiss,
  onDismissAll,
  lang = 'en',
  mode = 'all',
}: Props) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'compliance'>('all');
  if (!open) return null;

  const allItems = buildNotifications(workspace, vehicles, trips, invoices, mode).filter(
    (item) => !dismissedIds.includes(item.id)
  );
  const visibleItems =
    filter === 'all'
      ? allItems
      : filter === 'pending'
      ? allItems.filter((i) => i.kind === 'pending')
      : allItems.filter((i) => i.kind === 'compliance' || i.kind === 'service');

  const pendingCount = allItems.filter((i) => i.kind === 'pending').length;

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ justifyContent: 'flex-end', padding: 0 }}>
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 430,
          height: '100vh',
          borderRadius: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          overflowY: 'auto',
          padding: 20,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={18} color="var(--accent)" />
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{tExtra(lang, 'notificationsTitle')} ({allItems.length})</h3>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close notifications">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('all')}
            >
              {tExtra(lang, 'filterAll')} ({allItems.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filter === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('pending')}
            >
              {tExtra(lang, 'filterPending')} ({pendingCount})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filter === 'compliance' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('compliance')}
            >
              {tExtra(lang, 'filterAlerts')} ({allItems.length - pendingCount})
            </button>
          </div>
          {allItems.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onDismissAll(allItems.map((i) => i.id))}
            >
              Clear All
            </button>
          )}
        </div>

        {visibleItems.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)' }}>
            <CheckCircle2 size={28} color="var(--success)" style={{ marginBottom: 8 }} />
            <div style={{ fontWeight: 700 }}>All Caught Up!</div>
            <div style={{ fontSize: '0.82rem', marginTop: 4 }}>No pending deliveries, unpaid invoices, or expiring alerts.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {visibleItems.map((item) => (
              <div
                key={item.id}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-subtle)',
                  borderLeft: `4px solid ${
                    item.level === 'danger' ? 'var(--danger)' : item.level === 'warning' ? 'var(--warning)' : 'var(--accent)'
                  }`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem' }}>
                    {item.kind === 'pending' && item.targetTab === 'finance' && <Receipt size={14} color="var(--warning)" />}
                    {item.kind === 'pending' && item.targetTab === 'trips' && <Route size={14} color="var(--accent)" />}
                    {item.kind === 'compliance' && <AlertTriangle size={14} color="var(--danger)" />}
                    {item.kind === 'service' && <Wrench size={14} color="var(--warning)" />}
                    {!['finance', 'trips'].includes(item.targetTab) && item.kind === 'pending' && <Clock size={14} />}
                    <span>{item.title}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '2px 6px', fontSize: '0.72rem' }}
                    onClick={() => onDismiss(item.id)}
                    title="Dismiss notification"
                  >
                    ✕
                  </button>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>{item.detail}</div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: 8 }}
                  onClick={() => {
                    onNavigate(item.targetTab);
                    onClose();
                  }}
                >
                  Open Module <ArrowRight size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

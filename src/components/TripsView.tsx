import { useState } from 'react';
import { Plus, Printer, X, CheckCircle2 } from 'lucide-react';
import { apiFetch, formatMoney, type Tenant } from '../api';
import type { Vehicle, Driver } from './FleetView';

export interface Customer {
  id: number;
  name: string;
  company: string;
  phone: string;
  email: string;
  gst_no: string;
  city: string;
  credit_limit: number;
  outstanding_balance?: number;
  trip_count?: number;
}

export interface Trip {
  id: number;
  lr_number: string;
  vehicle_id: number;
  driver_id: number | null;
  customer_id: number;
  origin: string;
  destination: string;
  cargo_desc: string;
  weight_tons: number;
  freight_amount: number;
  advance_amount: number;
  status: string;
  dispatch_date: string;
  delivery_date: string;
  pod_status: string;
  registration_no?: string;
  vehicle_type?: string;
  driver_name?: string;
  customer_company?: string;
  customer_name?: string;
}

interface TripsViewProps {
  tenant: Tenant;
  trips: Trip[];
  vehicles: Vehicle[];
  drivers: Driver[];
  customers: Customer[];
  onRefresh: () => void;
}

export function TripsView({ tenant, trips, vehicles, drivers, customers, onRefresh }: TripsViewProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [printTrip, setPrintTrip] = useState<Trip | null>(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState(() => ({
    vehicle_id: vehicles[0]?.id ? String(vehicles[0].id) : '',
    driver_id: vehicles[0]?.assigned_driver_id ? String(vehicles[0].assigned_driver_id) : drivers[0]?.id ? String(drivers[0].id) : '',
    customer_id: customers[0]?.id ? String(customers[0].id) : '',
    origin: '',
    destination: '',
    cargo_desc: '',
    weight_tons: '18',
    freight_amount: '45000',
    advance_amount: '15000',
    dispatch_date: new Date().toISOString().slice(0, 10),
    auto_invoice: true,
  }));

  function handleVehicleChange(vehicleId: string) {
    const selected = vehicles.find((v) => String(v.id) === vehicleId);
    setForm((prev) => ({
      ...prev,
      vehicle_id: vehicleId,
      driver_id: selected?.assigned_driver_id ? String(selected.assigned_driver_id) : prev.driver_id,
    }));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/trips', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          vehicle_id: Number(form.vehicle_id || vehicles[0]?.id),
          driver_id: form.driver_id ? Number(form.driver_id) : null,
          customer_id: Number(form.customer_id || customers[0]?.id),
          weight_tons: Number(form.weight_tons),
          freight_amount: Number(form.freight_amount),
          advance_amount: Number(form.advance_amount),
          auto_invoice: form.auto_invoice,
        }),
      });
      setShowCreate(false);
      setForm((prev) => ({ ...prev, origin: '', destination: '', cargo_desc: '' }));
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create dispatch');
    }
  }

  async function updateTripStatus(id: number, status: string, pod_status?: string) {
    setError('');
    try {
      await apiFetch(`/api/trips/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, ...(pod_status ? { pod_status } : {}) }),
      });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update trip');
    }
  }

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.02rem' }}>Dispatch Board &amp; Lorry Receipts (LR)</h2>
          <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Track active loads, update transit status, verify PODs, and print Lorry Receipts.
          </p>
        </div>
        <button id="new-trip-btn" type="button" className="btn btn-primary" onClick={() => setShowCreate(true)} disabled={customers.length === 0}>
          <Plus size={16} /> New Dispatch (LR)
        </button>
      </div>

      {customers.length === 0 && (
        <div className="alert alert-info">Add at least one customer in the Finance &amp; Customers tab before dispatching a trip.</div>
      )}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>LR Number</th>
                <th>Route &amp; Customer</th>
                <th>Vehicle / Driver</th>
                <th>Cargo</th>
                <th>Freight / Adv</th>
                <th>Status &amp; POD</th>
                <th>Print LR</th>
              </tr>
            </thead>
            <tbody>
              {trips.map((t) => (
                <tr key={t.id}>
                  <td>
                    <div className="mono" style={{ fontWeight: 700 }}>
                      {t.lr_number}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{t.dispatch_date}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>
                      {t.origin} → {t.destination}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{t.customer_company}</div>
                  </td>
                  <td>
                    <div className="mono" style={{ fontWeight: 600 }}>
                      {t.registration_no}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{t.driver_name || 'Unassigned'}</div>
                  </td>
                  <td>
                    <div>{t.cargo_desc}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{t.weight_tons} Tons</div>
                  </td>
                  <td className="num">
                    <div style={{ fontWeight: 600 }}>{formatMoney(t.freight_amount, tenant.currency)}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Adv: {formatMoney(t.advance_amount, tenant.currency)}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <select
                        aria-label={`Trip status for ${t.lr_number}`}
                        className="select"
                        style={{ padding: '4px 8px', fontSize: '0.78rem', width: 'auto' }}
                        value={t.status}
                        onChange={(e) => updateTripStatus(t.id, e.target.value)}
                      >
                        <option value="planned">Planned</option>
                        <option value="dispatched">Dispatched</option>
                        <option value="in_transit">In Transit</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      {t.pod_status === 'verified' ? (
                        <span className="badge badge-success">
                          <CheckCircle2 size={12} /> POD Verified
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => updateTripStatus(t.id, 'delivered', 'verified')}
                        >
                          Verify POD
                        </button>
                      )}
                    </div>
                  </td>
                  <td>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPrintTrip(t)}>
                      <Printer size={14} /> LR
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h3>Create Lorry Receipt (LR) &amp; Dispatch</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCreate(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="t-veh">Vehicle (Auto-selects Driver)</label>
                  <select id="t-veh" className="select" value={form.vehicle_id} onChange={(e) => handleVehicleChange(e.target.value)}>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.registration_no} ({v.type})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="t-drv">Driver</label>
                  <select id="t-drv" className="select" value={form.driver_id} onChange={(e) => setForm({ ...form, driver_id: e.target.value })}>
                    <option value="">-- Unassigned --</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="t-cust">Customer / Consignor</label>
                  <select id="t-cust" className="select" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.company} ({c.city})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="t-date">Dispatch Date</label>
                  <input id="t-date" type="date" className="input" value={form.dispatch_date} onChange={(e) => setForm({ ...form, dispatch_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="t-orig">Origin City / Hub</label>
                  <input id="t-orig" className="input" required placeholder="e.g. Mumbai" value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="t-dest">Destination City / Hub</label>
                  <input id="t-dest" className="input" required placeholder="e.g. Pune" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="t-cargo">Cargo Description</label>
                  <input id="t-cargo" className="input" required placeholder="e.g. Steel Coils" value={form.cargo_desc} onChange={(e) => setForm({ ...form, cargo_desc: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="t-wt">Weight (Tons)</label>
                  <input id="t-wt" type="number" step="0.1" className="input" value={form.weight_tons} onChange={(e) => setForm({ ...form, weight_tons: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="t-fr">Freight Amount</label>
                  <input id="t-fr" type="number" className="input" value={form.freight_amount} onChange={(e) => setForm({ ...form, freight_amount: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="t-adv">Advance Paid</label>
                  <input id="t-adv" type="number" className="input" value={form.advance_amount} onChange={(e) => setForm({ ...form, advance_amount: e.target.value })} />
                </div>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', marginBottom: 14, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.auto_invoice}
                  onChange={(e) => setForm({ ...form, auto_invoice: e.target.checked })}
                />
                <span>Auto-generate 5% GST Invoice &amp; mark vehicle On Trip</span>
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>
                  Cancel
                </button>
                <button id="save-trip-btn" type="submit" className="btn btn-primary">
                  Dispatch Trip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {printTrip && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head no-print">
              <h3>Lorry Receipt (LR) Preview</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                  <Printer size={14} /> Print / Save PDF
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPrintTrip(null)}>
                  <X size={16} />
                </button>
              </div>
            </div>
            <div style={{ border: '1px solid var(--border-strong)', borderRadius: 8, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12, marginBottom: 14 }}>
                <div>
                  <strong style={{ fontSize: '1.1rem' }}>{tenant.name}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{tenant.address || 'Registered Transport Carrier'}</div>
                  {tenant.gst_number && <div className="mono" style={{ fontSize: '0.78rem' }}>GSTIN: {tenant.gst_number}</div>}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Consignment Note / LR</div>
                  <div className="mono" style={{ fontSize: '1.1rem', fontWeight: 700 }}>{printTrip.lr_number}</div>
                  <div style={{ fontSize: '0.8rem' }}>Date: {printTrip.dispatch_date}</div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: '0.86rem', marginBottom: 14 }}>
                <div>
                  <strong>Consignor:</strong> {printTrip.customer_company}
                </div>
                <div>
                  <strong>Vehicle:</strong> <span className="mono">{printTrip.registration_no}</span> ({printTrip.driver_name || 'N/A'})
                </div>
                <div>
                  <strong>From:</strong> {printTrip.origin}
                </div>
                <div>
                  <strong>To:</strong> {printTrip.destination}
                </div>
                <div>
                  <strong>Cargo:</strong> {printTrip.cargo_desc} ({printTrip.weight_tons} T)
                </div>
                <div>
                  <strong>Freight:</strong> {formatMoney(printTrip.freight_amount, tenant.currency)} (Adv: {formatMoney(printTrip.advance_amount, tenant.currency)})
                </div>
              </div>
              <div style={{ borderTop: '1px dashed var(--border-strong)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                <span>POD Status: {printTrip.pod_status.toUpperCase()}</span>
                <span>Authorized Signatory</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Plus, Printer, X, CheckCircle2, Download, Trash2 } from 'lucide-react';
import {
  addTripDoc,
  deleteTripDoc,
  exportToCsv,
  formatMoney,
  updateTripStatusDoc,
  type CustomerDoc,
  type DriverDoc,
  type TripDoc,
  type VehicleDoc,
  type Workspace,
} from '../crmStore';
import { apiUrl } from '../utils/api';

interface TripsViewProps {
  uid: string;
  workspace: Workspace;
  trips: TripDoc[];
  vehicles: VehicleDoc[];
  drivers: DriverDoc[];
  customers: CustomerDoc[];
  onRefresh: () => void;
}

export function TripsView({ uid, workspace, trips, vehicles, drivers, customers, onRefresh }: TripsViewProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [printTrip, setPrintTrip] = useState<TripDoc | null>(null);
  const [settleTrip, setSettleTrip] = useState<TripDoc | null>(null);
  const [copiedLr, setCopiedLr] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState(() => ({
    truckSource: 'own' as 'own' | 'market',
    vehicleId: vehicles[0]?.id || '',
    marketRegNo: '',
    brokerName: '',
    lorryHireCost: '0',
    driverId: vehicles[0]?.assignedDriverId || drivers[0]?.id || '',
    customerId: customers[0]?.id || '',
    origin: '',
    destination: '',
    cargoDesc: '',
    weightTons: '18',
    freightAmount: '45000',
    advanceAmount: '15000',
    ewayBillNo: '',
    ewayExpiry: '',
    dispatchDate: new Date().toISOString().slice(0, 10),
    autoInvoice: true,
  }));

  function handleVehicleChange(vehicleId: string) {
    const selected = vehicles.find((v) => v.id === vehicleId);
    setForm((prev) => ({
      ...prev,
      vehicleId,
      driverId: selected?.assignedDriverId || prev.driverId,
    }));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const isMarket = form.truckSource === 'market';
      const veh = vehicles.find((v) => v.id === (form.vehicleId || vehicles[0]?.id));
      const drv = drivers.find((d) => d.id === form.driverId);
      const cust = customers.find((c) => c.id === (form.customerId || customers[0]?.id));
      if ((!isMarket && !veh) || !cust) {
        setError('Please select a vehicle and customer.');
        return;
      }
      await addTripDoc(
        uid,
        {
          vehicleId: isMarket ? 'market' : veh!.id,
          driverId: isMarket ? '' : drv?.id || '',
          customerId: cust.id,
          registrationNo: isMarket ? form.marketRegNo.toUpperCase().trim() || 'MARKET-TRUCK' : veh!.registrationNo,
          driverName: isMarket ? form.brokerName || 'Market Broker' : drv?.name || '',
          customerCompany: cust.company,
          origin: form.origin,
          destination: form.destination,
          cargoDesc: form.cargoDesc,
          weightTons: Number(form.weightTons),
          freightAmount: Number(form.freightAmount),
          advanceAmount: Number(form.advanceAmount),
          status: 'dispatched',
          dispatchDate: form.dispatchDate,
          ewayBillNo: form.ewayBillNo.trim(),
          ewayExpiry: form.ewayExpiry,
          truckSource: form.truckSource,
          brokerName: isMarket ? form.brokerName.trim() : '',
          lorryHireCost: isMarket ? Number(form.lorryHireCost || 0) : 0,
        },
        form.autoInvoice,
        cust
      );
      setShowCreate(false);
      setForm((prev) => ({ ...prev, origin: '', destination: '', cargoDesc: '', ewayBillNo: '', marketRegNo: '', brokerName: '' }));
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create dispatch');
    }
  }

  async function updateStatus(trip: TripDoc, status: string, podStatus?: string) {
    setError('');
    try {
      await updateTripStatusDoc(trip, status, podStatus);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update trip');
    }
  }

  function handleExportCsv() {
    exportToCsv(
      `LR-Register-${new Date().toISOString().slice(0, 10)}.csv`,
      ['LR Number', 'Dispatch Date', 'Source', 'Vehicle', 'Driver/Broker', 'Customer', 'Origin', 'Destination', 'Cargo', 'Weight (T)', 'Freight', 'Advance', 'Lorry Hire', 'E-Way Bill', 'Status', 'POD'],
      trips.map((t) => [
        t.lrNumber,
        t.dispatchDate,
        t.truckSource || 'own',
        t.registrationNo,
        t.driverName,
        t.customerCompany,
        t.origin,
        t.destination,
        t.cargoDesc,
        t.weightTons,
        t.freightAmount,
        t.advanceAmount,
        t.lorryHireCost || 0,
        t.ewayBillNo || '',
        t.status,
        t.podStatus,
      ])
    );
  }

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.02rem' }}>Dispatch Board, E-Way Bills &amp; Lorry Receipts (LR)</h2>
          <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Dispatch Own Fleet or Market/Broker Trucks, track E-Way Bills, verify PODs, and export LR registers.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button id="export-trips-csv-btn" type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv} disabled={trips.length === 0}>
            <Download size={14} /> Export LR CSV
          </button>
          <button id="new-trip-btn" type="button" className="btn btn-primary" onClick={() => setShowCreate(true)} disabled={customers.length === 0}>
            <Plus size={16} /> New Dispatch (LR)
          </button>
        </div>
      </div>

      {customers.length === 0 && (
        <div className="alert alert-info">Add at least one customer in the Finance &amp; GST tab before dispatching a trip.</div>
      )}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>LR &amp; E-Way Bill</th>
                <th>Route &amp; Customer</th>
                <th>Vehicle / Source</th>
                <th>Cargo</th>
                <th>Freight / Margin</th>
                <th>Status &amp; POD</th>
                <th>Print LR</th>
              </tr>
            </thead>
            <tbody>
              {trips.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                    No trips dispatched yet.
                  </td>
                </tr>
              ) : (
                trips.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div className="mono" style={{ fontWeight: 700 }}>{t.lrNumber}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{t.dispatchDate}</div>
                      {t.ewayBillNo && <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--accent)' }}>EWB: {t.ewayBillNo}</div>}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{t.origin} → {t.destination}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{t.customerCompany}</div>
                    </td>
                    <td>
                      <div className="mono" style={{ fontWeight: 600 }}>
                        {t.registrationNo}{' '}
                        {t.truckSource === 'market' && <span className="badge badge-warning">Market</span>}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{t.driverName || 'Unassigned'}</div>
                    </td>
                    <td>
                      <div>{t.cargoDesc}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{t.weightTons} Tons</div>
                    </td>
                    <td className="num">
                      <div style={{ fontWeight: 600 }}>{formatMoney(t.freightAmount, workspace.currency)}</div>
                      {t.truckSource === 'market' && t.lorryHireCost ? (
                        <div style={{ fontSize: '0.75rem', color: 'var(--success)' }}>
                          Net: {formatMoney(t.freightAmount - t.lorryHireCost, workspace.currency)}
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Adv: {formatMoney(t.advanceAmount, workspace.currency)}</div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <select
                          aria-label={`Trip status for ${t.lrNumber}`}
                          className="select"
                          style={{ padding: '4px 8px', fontSize: '0.78rem', width: 'auto' }}
                          value={t.status}
                          onChange={(e) => updateStatus(t, e.target.value)}
                        >
                          <option value="planned">Planned</option>
                          <option value="dispatched">Dispatched</option>
                          <option value="in_transit">In Transit</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        {t.podStatus === 'verified' ? (
                          <span className="badge badge-success"><CheckCircle2 size={12} /> POD Verified</span>
                        ) : (
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => updateStatus(t, 'delivered', 'verified')}>
                            Verify POD
                          </button>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPrintTrip(t)}>
                          <Printer size={14} /> LR
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          title="Verify NIC E-Way Bill & Generate IRN"
                          onClick={async () => {
                            const res = await fetch(apiUrl('/api/integrations/nic/eway-sync'), {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                lrNumber: t.lrNumber,
                                ewayBillNo: t.ewayBillNo,
                                gstin: workspace.gstNumber,
                                amount: t.freightAmount,
                                vehicleNo: t.registrationNo,
                                origin: t.origin,
                                destination: t.destination,
                              }),
                            });
                            const data = await res.json();
                            if (data.ok) {
                              alert(`NIC E-Way Verified!\nEWB: ${data.ewayBillNo}\nValid Upto: ${data.validUpto}\nIRN: ${data.irn.slice(0, 20)}...`);
                            }
                          }}
                        >
                          NIC EWB
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          title="Send LR on WhatsApp"
                          onClick={async () => {
                            const cust = customers.find((c) => c.id === t.customerId);
                            const res = await fetch(apiUrl('/api/integrations/whatsapp/dispatch'), {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                phone: cust?.phone || '9820012345',
                                type: 'lr',
                                partyName: t.customerCompany,
                                referenceNo: t.lrNumber,
                                origin: t.origin,
                                destination: t.destination,
                              }),
                            });
                            const data = await res.json();
                            if (data.whatsappUrl) window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
                          }}
                        >
                          WA
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          title="Trip-Level P&L & Driver Settlement Slip"
                          onClick={() => setSettleTrip(t)}
                        >
                          Settle
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          title="Copy Public Customer Tracking Link"
                          onClick={() => {
                            const url = `${window.location.origin}/?track=${encodeURIComponent(t.lrNumber)}`;
                            navigator.clipboard?.writeText(url).catch(() => {});
                            setCopiedLr(t.lrNumber);
                            setTimeout(() => setCopiedLr(''), 2500);
                          }}
                        >
                          {copiedLr === t.lrNumber ? 'Copied!' : 'Track'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          title={`Delete trip ${t.lrNumber}`}
                          aria-label={`Delete trip ${t.lrNumber}`}
                          onClick={async () => {
                            await deleteTripDoc(t.id);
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
              <div className="form-group">
                <label htmlFor="t-src">Truck Source</label>
                <select id="t-src" className="select" value={form.truckSource} onChange={(e) => setForm({ ...form, truckSource: e.target.value as 'own' | 'market' })}>
                  <option value="own">Own Fleet Vehicle</option>
                  <option value="market">Market / Attached Broker Truck</option>
                </select>
              </div>
              <div className="form-grid">
                {form.truckSource === 'own' ? (
                  <>
                    <div className="form-group">
                      <label htmlFor="t-veh">Vehicle (Auto-selects Driver)</label>
                      <select id="t-veh" className="select" value={form.vehicleId} onChange={(e) => handleVehicleChange(e.target.value)}>
                        {vehicles.map((v) => (
                          <option key={v.id} value={v.id}>{v.registrationNo} ({v.type})</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="t-drv">Driver</label>
                      <select id="t-drv" className="select" value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}>
                        <option value="">-- Unassigned --</option>
                        {drivers.map((d) => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="form-group">
                      <label htmlFor="t-mreg">Market Truck No</label>
                      <input id="t-mreg" className="input mono" required placeholder="GJ-01-XX-9988" value={form.marketRegNo} onChange={(e) => setForm({ ...form, marketRegNo: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="t-brk">Broker / Fleet Owner Name</label>
                      <input id="t-brk" className="input" required placeholder="e.g. Patel Roadlines" value={form.brokerName} onChange={(e) => setForm({ ...form, brokerName: e.target.value })} />
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label htmlFor="t-cust">Customer / Consignor</label>
                  <select id="t-cust" className="select" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.company} ({c.city})</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="t-date">Dispatch Date</label>
                  <input id="t-date" type="date" className="input" value={form.dispatchDate} onChange={(e) => setForm({ ...form, dispatchDate: e.target.value })} />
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
                  <input id="t-cargo" className="input" required placeholder="e.g. Steel Coils" value={form.cargoDesc} onChange={(e) => setForm({ ...form, cargoDesc: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="t-wt">Weight (Tons)</label>
                  <input id="t-wt" type="number" step="0.1" className="input" value={form.weightTons} onChange={(e) => setForm({ ...form, weightTons: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="t-fr">Party Freight Amount</label>
                  <input id="t-fr" type="number" className="input" value={form.freightAmount} onChange={(e) => setForm({ ...form, freightAmount: e.target.value })} />
                </div>
                {form.truckSource === 'market' ? (
                  <div className="form-group">
                    <label htmlFor="t-hire">Lorry Hire Cost (Broker)</label>
                    <input id="t-hire" type="number" className="input" value={form.lorryHireCost} onChange={(e) => setForm({ ...form, lorryHireCost: e.target.value })} />
                  </div>
                ) : (
                  <div className="form-group">
                    <label htmlFor="t-adv">Advance Paid</label>
                    <input id="t-adv" type="number" className="input" value={form.advanceAmount} onChange={(e) => setForm({ ...form, advanceAmount: e.target.value })} />
                  </div>
                )}
                <div className="form-group">
                  <label htmlFor="t-ewb">E-Way Bill No (Optional)</label>
                  <input id="t-ewb" className="input mono" placeholder="12-digit EWB" value={form.ewayBillNo} onChange={(e) => setForm({ ...form, ewayBillNo: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="t-ewbe">E-Way Bill Expiry</label>
                  <input id="t-ewbe" type="date" className="input" value={form.ewayExpiry} onChange={(e) => setForm({ ...form, ewayExpiry: e.target.value })} />
                </div>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', marginBottom: 14, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.autoInvoice} onChange={(e) => setForm({ ...form, autoInvoice: e.target.checked })} />
                <span>Auto-generate 5% GST Invoice</span>
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button id="save-trip-btn" type="submit" className="btn btn-primary">Dispatch Trip</button>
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
                  <strong style={{ fontSize: '1.1rem' }}>{workspace.name}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{workspace.address || 'Registered Transport Carrier'}</div>
                  {workspace.gstNumber && <div className="mono" style={{ fontSize: '0.78rem' }}>GSTIN: {workspace.gstNumber}</div>}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Consignment Note / LR</div>
                  <div className="mono" style={{ fontSize: '1.1rem', fontWeight: 700 }}>{printTrip.lrNumber}</div>
                  <div style={{ fontSize: '0.8rem' }}>Date: {printTrip.dispatchDate}</div>
                  {printTrip.ewayBillNo && <div className="mono" style={{ fontSize: '0.76rem' }}>EWB: {printTrip.ewayBillNo}</div>}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: '0.86rem', marginBottom: 14 }}>
                <div><strong>Consignor:</strong> {printTrip.customerCompany}</div>
                <div><strong>Vehicle:</strong> <span className="mono">{printTrip.registrationNo}</span> ({printTrip.driverName || 'N/A'})</div>
                <div><strong>From:</strong> {printTrip.origin}</div>
                <div><strong>To:</strong> {printTrip.destination}</div>
                <div><strong>Cargo:</strong> {printTrip.cargoDesc} ({printTrip.weightTons} T)</div>
                <div><strong>Freight:</strong> {formatMoney(printTrip.freightAmount, workspace.currency)} (Adv: {formatMoney(printTrip.advanceAmount, workspace.currency)})</div>
              </div>
              <div style={{ borderTop: '1px dashed var(--border-strong)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                <span>POD Status: {printTrip.podStatus.toUpperCase()}</span>
                <span>Authorized Signatory</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {settleTrip && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 620 }}>
            <div className="modal-head no-print">
              <h3>Trip-Level P&amp;L &amp; Driver Settlement Slip</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                  <Printer size={14} /> Print / PDF
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSettleTrip(null)}>
                  <X size={16} />
                </button>
              </div>
            </div>
            {(() => {
              const batta = Math.round(settleTrip.freightAmount * 0.08);
              const hireOrAdv = settleTrip.truckSource === 'market' ? (settleTrip.lorryHireCost || 0) : settleTrip.advanceAmount;
              const estNet = settleTrip.freightAmount - hireOrAdv - batta;
              return (
                <div style={{ border: '1px solid var(--border-strong)', borderRadius: 8, padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div>
                      <strong>{workspace.name}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Settlement for {settleTrip.lrNumber} • {settleTrip.origin} → {settleTrip.destination}</div>
                    </div>
                    <span className="badge badge-info">{settleTrip.registrationNo}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.86rem', marginBottom: 14 }}>
                    <div><strong>Party Freight / Fare:</strong> {formatMoney(settleTrip.freightAmount, workspace.currency)}</div>
                    <div><strong>Driver:</strong> {settleTrip.driverName || 'Assigned Driver'}</div>
                    <div><strong>{settleTrip.truckSource === 'market' ? 'Broker Lorry Hire:' : 'Advance Paid:'}</strong> {formatMoney(hireOrAdv, workspace.currency)}</div>
                    <div><strong>Est. Driver Batta (8%):</strong> {formatMoney(batta, workspace.currency)}</div>
                    <div><strong>Net Trip Profit:</strong> <strong style={{ color: estNet >= 0 ? 'var(--success)' : 'var(--danger)' }}>{formatMoney(estNet, workspace.currency)}</strong></div>
                    <div><strong>POD Status:</strong> {settleTrip.podStatus.toUpperCase()}</div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

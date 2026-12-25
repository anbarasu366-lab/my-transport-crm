import { useEffect, useState } from 'react';
import { Plus, Trash2, Truck, Users, X, Wallet, Printer, Upload } from 'lucide-react';
import {
  addDriverDoc,
  addMaintenanceLogDoc,
  addVehicleDoc,
  deleteDriverDoc,
  deleteVehicleDoc,
  formatMoney,
  loadMaintenanceLogs,
  updateVehicleStatusDoc,
  type DriverDoc,
  type MaintenanceLogDoc,
  type TripDoc,
  type VehicleDoc,
  type Workspace,
} from '../crmStore';

interface FleetViewProps {
  uid: string;
  workspace: Workspace;
  vehicles: VehicleDoc[];
  drivers: DriverDoc[];
  trips: TripDoc[];
  onRefresh: () => void;
  onNavigatePlans: () => void;
}

export function FleetView({ uid, workspace, vehicles, drivers, trips, onRefresh, onNavigatePlans }: FleetViewProps) {
  const [subTab, setSubTab] = useState<'vehicles' | 'drivers' | 'khata' | 'maintenance'>('vehicles');
  const [maintLogs, setMaintLogs] = useState<MaintenanceLogDoc[]>([]);
  const [maintForm, setMaintForm] = useState({ regNo: vehicles[0]?.registrationNo || 'MH-43-BP-9012', item: '', tyreSerial: '', serviceKm: '50000', nextKm: '60000', cost: '2500' });

  useEffect(() => {
    let active = true;
    loadMaintenanceLogs(uid).then((rows) => {
      if (active) setMaintLogs(rows);
    });
    return () => {
      active = false;
    };
  }, [uid]);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkCsvText, setBulkCsvText] = useState('MH-12-TR-9901,12-Wheeler Truck,Tata Prima 5530,28\nKA-01-BK-4420,Bike / 2-Wheeler,Honda Activa 6G,0.1');
  const [bulkMsg, setBulkMsg] = useState('');
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [slipDriver, setSlipDriver] = useState<DriverDoc | null>(null);
  const [error, setError] = useState('');

  const [vForm, setVForm] = useState({
    registrationNo: '',
    type: '12-Wheeler Truck',
    makeModel: '',
    capacityTons: '20',
    insuranceExpiry: '2027-12-31',
    permitExpiry: '2027-12-31',
    fitnessExpiry: '2027-12-31',
    odometerKm: '0',
    assignedDriverId: '',
  });

  const [dForm, setDForm] = useState({
    name: '',
    phone: '',
    licenseNo: '',
    licenseExpiry: '2028-12-31',
    salaryMonthly: '22000',
  });

  const atLimit = vehicles.length >= workspace.maxVehicles;

  async function handleAddVehicle(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const driver = drivers.find((d) => d.id === vForm.assignedDriverId);
      await addVehicleDoc(uid, workspace, vehicles.length, {
        registrationNo: vForm.registrationNo,
        type: vForm.type,
        makeModel: vForm.makeModel,
        capacityTons: Number(vForm.capacityTons),
        status: 'active',
        insuranceExpiry: vForm.insuranceExpiry,
        permitExpiry: vForm.permitExpiry,
        fitnessExpiry: vForm.fitnessExpiry,
        odometerKm: Number(vForm.odometerKm),
        assignedDriverId: driver?.id || '',
        driverName: driver?.name || '',
      });
      setShowVehicleModal(false);
      setVForm({
        registrationNo: '',
        type: '12-Wheeler Truck',
        makeModel: '',
        capacityTons: '20',
        insuranceExpiry: '2027-12-31',
        permitExpiry: '2027-12-31',
        fitnessExpiry: '2027-12-31',
        odometerKm: '0',
        assignedDriverId: '',
      });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add vehicle');
    }
  }

  async function handleVehicleStatus(id: string, status: string) {
    setError('');
    try {
      await updateVehicleStatusDoc(id, status);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  }

  async function handleDeleteVehicle(id: string) {
    setError('');
    try {
      await deleteVehicleDoc(id, vehicles.length);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot delete vehicle');
    }
  }

  async function handleAddDriver(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await addDriverDoc(uid, {
        name: dForm.name,
        phone: dForm.phone,
        licenseNo: dForm.licenseNo,
        licenseExpiry: dForm.licenseExpiry,
        status: 'available',
        salaryMonthly: Number(dForm.salaryMonthly),
      });
      setShowDriverModal(false);
      setDForm({ name: '', phone: '', licenseNo: '', licenseExpiry: '2028-12-31', salaryMonthly: '22000' });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add driver');
    }
  }

  async function handleDeleteDriver(id: string) {
    setError('');
    try {
      await deleteDriverDoc(id);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete driver');
    }
  }

  return (
    <div>
      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setError('')}>
            Dismiss
          </button>
        </div>
      )}

      <div className="card" style={{ marginBottom: 18, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            id="fleet-tab-vehicles"
            type="button"
            className={`btn ${subTab === 'vehicles' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('vehicles')}
          >
            <Truck size={16} /> Vehicles ({vehicles.length} / {workspace.maxVehicles})
          </button>
          <button
            id="fleet-tab-drivers"
            type="button"
            className={`btn ${subTab === 'drivers' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('drivers')}
          >
            <Users size={16} /> Drivers ({drivers.length})
          </button>
          <button
            id="fleet-tab-khata"
            type="button"
            className={`btn ${subTab === 'khata' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('khata')}
          >
            <Wallet size={16} /> Driver Khata
          </button>
          <button
            id="fleet-tab-maintenance"
            type="button"
            className={`btn ${subTab === 'maintenance' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubTab('maintenance')}
          >
            Tyres &amp; Service
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {atLimit && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onNavigatePlans}>
              Upgrade Plan Limit
            </button>
          )}
          {subTab === 'vehicles' ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button id="bulk-import-vehicles-btn" type="button" className="btn btn-secondary" onClick={() => { setBulkMsg(''); setShowBulkModal(true); }}>
                <Upload size={16} /> Bulk CSV Import
              </button>
              <button id="add-vehicle-btn" type="button" className="btn btn-primary" onClick={() => setShowVehicleModal(true)}>
                <Plus size={16} /> Add Vehicle
              </button>
            </div>
          ) : subTab === 'drivers' ? (
            <button id="add-driver-btn" type="button" className="btn btn-primary" onClick={() => setShowDriverModal(true)}>
              <Plus size={16} /> Add Driver
            </button>
          ) : null}
        </div>
      </div>

      {subTab === 'vehicles' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Registration</th>
                  <th>Vehicle &amp; Capacity</th>
                  <th>Assigned Driver</th>
                  <th>Insurance / Fitness</th>
                  <th>Odometer</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{v.registrationNo}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{v.makeModel}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{v.type} • {v.capacityTons} Tons</div>
                    </td>
                    <td>{v.driverName || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                    <td style={{ fontSize: '0.8rem' }}>
                      <div>Ins: {v.insuranceExpiry}</div>
                      <div style={{ color: 'var(--text-secondary)' }}>Fit: {v.fitnessExpiry}</div>
                    </td>
                    <td className="mono">{Number(v.odometerKm).toLocaleString()} km</td>
                    <td>
                      <select
                        aria-label={`Status for ${v.registrationNo}`}
                        className="select"
                        style={{ padding: '4px 8px', fontSize: '0.8rem', width: 'auto' }}
                        value={v.status}
                        onChange={(e) => handleVehicleStatus(v.id, e.target.value)}
                      >
                        <option value="active">Ready</option>
                        <option value="on_trip">On Trip</option>
                        <option value="maintenance">Maintenance</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        title={vehicles.length <= 1 ? 'Minimum 1 vehicle required' : 'Remove vehicle'}
                        onClick={() => handleDeleteVehicle(v.id)}
                      >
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

      {subTab === 'drivers' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Driver Name</th>
                  <th>Phone</th>
                  <th>License No</th>
                  <th>License Expiry</th>
                  <th>Monthly Salary</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {drivers.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                      No drivers added yet. Click "Add Driver" above.
                    </td>
                  </tr>
                ) : (
                  drivers.map((d) => (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 600 }}>{d.name}</td>
                      <td className="mono">{d.phone}</td>
                      <td className="mono">{d.licenseNo}</td>
                      <td>{d.licenseExpiry}</td>
                      <td className="num">{formatMoney(d.salaryMonthly, workspace.currency)}</td>
                      <td>
                        <span className={`badge ${d.status === 'available' ? 'badge-success' : d.status === 'on_trip' ? 'badge-info' : 'badge-neutral'}`}>
                          {d.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteDriver(d.id)}>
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

      {subTab === 'khata' && (
        <div className="card">
          <div className="section-head">
            <h2>Driver Settlement &amp; Trip Khata</h2>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Monthly Salary</th>
                  <th>Trips Handled</th>
                  <th>Freight Value</th>
                  <th>Advances Paid</th>
                  <th>Settlement Slip</th>
                </tr>
              </thead>
              <tbody>
                {drivers.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No drivers registered.</td></tr>
                ) : (
                  drivers.map((d) => {
                    const dTrips = trips.filter((t) => t.driverId === d.id || t.driverName === d.name);
                    const totalFr = dTrips.reduce((s, t) => s + Number(t.freightAmount || 0), 0);
                    const totalAdv = dTrips.reduce((s, t) => s + Number(t.advanceAmount || 0), 0);
                    return (
                      <tr key={d.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{d.name}</div>
                          <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{d.phone}</div>
                        </td>
                        <td className="num">{formatMoney(d.salaryMonthly, workspace.currency)}</td>
                        <td className="num">{dTrips.length}</td>
                        <td className="num">{formatMoney(totalFr, workspace.currency)}</td>
                        <td className="num">{formatMoney(totalAdv, workspace.currency)}</td>
                        <td>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSlipDriver(d)}>
                            <Printer size={14} /> Slip
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'maintenance' && (
        <div className="card">
          <div className="section-head">
            <div>
              <h2>Tyres &amp; Workshop Maintenance Log</h2>
              <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Track tyre serial numbers, retreading cycles, oil changes, and km-based service reminders across Trucks, Taxis &amp; Bikes.
              </p>
            </div>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!maintForm.item.trim()) return;
              await addMaintenanceLogDoc(uid, {
                regNo: maintForm.regNo,
                item: maintForm.item.trim(),
                tyreSerial: maintForm.tyreSerial.trim() || 'N/A',
                serviceKm: Number(maintForm.serviceKm || 0),
                nextKm: Number(maintForm.nextKm || 0),
                cost: Number(maintForm.cost || 0),
                date: new Date().toISOString().slice(0, 10),
              });
              const updated = await loadMaintenanceLogs(uid);
              setMaintLogs(updated);
              setMaintForm((f) => ({ ...f, item: '', tyreSerial: '' }));
            }}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8, marginBottom: 14 }}
          >
            <select className="select" value={maintForm.regNo} onChange={(e) => setMaintForm({ ...maintForm, regNo: e.target.value })}>
              {vehicles.map((v) => (
                <option key={v.id} value={v.registrationNo}>{v.registrationNo} ({v.type})</option>
              ))}
            </select>
            <input className="input" required placeholder="Service / Tyre work" value={maintForm.item} onChange={(e) => setMaintForm({ ...maintForm, item: e.target.value })} />
            <input className="input mono" placeholder="Tyre Serial (optional)" value={maintForm.tyreSerial} onChange={(e) => setMaintForm({ ...maintForm, tyreSerial: e.target.value })} />
            <input className="input" type="number" placeholder="Service km" value={maintForm.serviceKm} onChange={(e) => setMaintForm({ ...maintForm, serviceKm: e.target.value })} />
            <input className="input" type="number" placeholder="Next Due km" value={maintForm.nextKm} onChange={(e) => setMaintForm({ ...maintForm, nextKm: e.target.value })} />
            <input className="input" type="number" placeholder="Cost (₹)" value={maintForm.cost} onChange={(e) => setMaintForm({ ...maintForm, cost: e.target.value })} />
            <button type="submit" className="btn btn-primary btn-sm">Log Service</button>
          </form>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Service / Tyre Work</th>
                  <th>Tyre Serial</th>
                  <th>Service / Next Km</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Cost</th>
                </tr>
              </thead>
              <tbody>
                {maintLogs.map((m) => (
                  <tr key={m.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{m.regNo}</td>
                    <td>{m.item}</td>
                    <td className="mono">{m.tyreSerial}</td>
                    <td className="mono">{m.serviceKm.toLocaleString('en-IN')} / {m.nextKm.toLocaleString('en-IN')} km</td>
                    <td>{m.date}</td>
                    <td className="num" style={{ fontWeight: 700 }}>{formatMoney(m.cost, workspace.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {slipDriver && (
        <div className="modal-backdrop" onClick={() => setSlipDriver(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head no-print">
              <h3>Driver Settlement Slip</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                  <Printer size={14} /> Print / PDF
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSlipDriver(null)}>
                  <X size={16} />
                </button>
              </div>
            </div>
            <div style={{ border: '1px solid var(--border-strong)', borderRadius: 8, padding: 20 }}>
              <strong style={{ fontSize: '1.05rem' }}>{workspace.name} — Driver Khata</strong>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                Driver: <strong>{slipDriver.name}</strong> • License: <span className="mono">{slipDriver.licenseNo}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.86rem', marginBottom: 14 }}>
                <div><strong>Base Salary:</strong> {formatMoney(slipDriver.salaryMonthly, workspace.currency)}</div>
                <div><strong>Trips Assigned:</strong> {trips.filter((t) => t.driverId === slipDriver.id || t.driverName === slipDriver.name).length}</div>
              </div>
              <div style={{ borderTop: '1px dashed var(--border-strong)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                <span>Driver Signature</span>
                <span>Authorized Signatory</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {showVehicleModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h3>Add Vehicle to Fleet</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowVehicleModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddVehicle}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="v-reg">Registration No</label>
                  <input id="v-reg" className="input mono" required placeholder="MH-43-BP-1122" value={vForm.registrationNo} onChange={(e) => setVForm({ ...vForm, registrationNo: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="v-type">Vehicle Type</label>
                  <select id="v-type" className="select" value={vForm.type} onChange={(e) => setVForm({ ...vForm, type: e.target.value })}>
                    <option>12-Wheeler Truck</option>
                    <option>10-Wheeler Truck</option>
                    <option>40ft Container</option>
                    <option>Trailer 32ft</option>
                    <option>Tanker</option>
                    <option>Reefer 32ft</option>
                    <option>LCV 17ft</option>
                    <option>Pickup / Tempo</option>
                    <option>Taxi / Cab</option>
                    <option>Auto / 3-Wheeler</option>
                    <option>Bike / 2-Wheeler</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="v-make">Make &amp; Model</label>
                  <input id="v-make" className="input" required placeholder="Tata Prima 3530.K" value={vForm.makeModel} onChange={(e) => setVForm({ ...vForm, makeModel: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="v-cap">Capacity (Tons)</label>
                  <input id="v-cap" type="number" step="0.5" className="input" value={vForm.capacityTons} onChange={(e) => setVForm({ ...vForm, capacityTons: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="v-ins">Insurance Expiry</label>
                  <input id="v-ins" type="date" className="input" value={vForm.insuranceExpiry} onChange={(e) => setVForm({ ...vForm, insuranceExpiry: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="v-fit">Fitness Expiry</label>
                  <input id="v-fit" type="date" className="input" value={vForm.fitnessExpiry} onChange={(e) => setVForm({ ...vForm, fitnessExpiry: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="v-driver">Assign Driver (Optional)</label>
                <select id="v-driver" className="select" value={vForm.assignedDriverId} onChange={(e) => setVForm({ ...vForm, assignedDriverId: e.target.value })}>
                  <option value="">-- Unassigned --</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} ({d.phone})</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowVehicleModal(false)}>Cancel</button>
                <button id="save-vehicle-btn" type="submit" className="btn btn-primary">Save Vehicle</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDriverModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h3>Add Driver</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowDriverModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddDriver}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="d-name">Full Name</label>
                  <input id="d-name" className="input" required value={dForm.name} onChange={(e) => setDForm({ ...dForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="d-phone">Phone Number</label>
                  <input id="d-phone" className="input" required value={dForm.phone} onChange={(e) => setDForm({ ...dForm, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="d-lic">Driving License No</label>
                  <input id="d-lic" className="input mono" required value={dForm.licenseNo} onChange={(e) => setDForm({ ...dForm, licenseNo: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="d-exp">License Expiry</label>
                  <input id="d-exp" type="date" className="input" value={dForm.licenseExpiry} onChange={(e) => setDForm({ ...dForm, licenseExpiry: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="d-sal">Monthly Salary / Retainer</label>
                <input id="d-sal" type="number" className="input" value={dForm.salaryMonthly} onChange={(e) => setDForm({ ...dForm, salaryMonthly: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowDriverModal(false)}>Cancel</button>
                <button id="save-driver-btn" type="submit" className="btn btn-primary">Save Driver</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBulkModal && (
        <div className="modal-backdrop" onClick={() => setShowBulkModal(false)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560, width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Bulk Import Vehicles (CSV)</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowBulkModal(false)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Format: <span className="mono">RegistrationNo, Type, MakeModel, CapacityTons</span> (one per line). Remaining plan slots: <strong>{Math.max(0, workspace.maxVehicles - vehicles.length)}</strong>.
            </p>
            {bulkMsg && <div className="alert alert-info" style={{ marginBottom: 10 }}>{bulkMsg}</div>}
            <textarea
              className="input mono"
              rows={6}
              value={bulkCsvText}
              onChange={(e) => setBulkCsvText(e.target.value)}
              style={{ width: '100%', fontSize: '0.82rem', marginBottom: 12 }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>Close</button>
              <button
                id="run-bulk-import-btn"
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  const lines = bulkCsvText
                    .split(/\r?\n/)
                    .map((l) => l.trim())
                    .filter(Boolean);
                  let added = 0;
                  let skipped = 0;
                  for (const line of lines) {
                    if (vehicles.length + added >= workspace.maxVehicles) {
                      skipped += 1;
                      continue;
                    }
                    const [reg, vType, makeModel, cap] = line.split(',').map((s) => s.trim());
                    if (!reg) continue;
                    await addVehicleDoc(uid, workspace, vehicles.length + added, {
                      registrationNo: reg.toUpperCase(),
                      type: vType || '12-Wheeler Truck',
                      makeModel: makeModel || 'Standard Fleet',
                      capacityTons: Number(cap || 10),
                      insuranceExpiry: '2027-12-31',
                      permitExpiry: '2027-12-31',
                      fitnessExpiry: '2027-12-31',
                      odometerKm: 0,
                      status: 'active',
                      assignedDriverId: '',
                      driverName: '',
                    });
                    added += 1;
                  }
                  onRefresh();
                  setBulkMsg(`Imported ${added} vehicles${skipped > 0 ? ` (${skipped} skipped — plan limit reached)` : ''}.`);
                }}
              >
                Import {bulkCsvText.split(/\r?\n/).filter((l) => l.trim()).length} Rows
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

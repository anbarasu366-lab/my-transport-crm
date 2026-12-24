import { useState } from 'react';
import { Plus, Trash2, Truck, Users, X } from 'lucide-react';
import {
  addDriverDoc,
  addVehicleDoc,
  deleteDriverDoc,
  deleteVehicleDoc,
  formatMoney,
  updateVehicleStatusDoc,
  type DriverDoc,
  type VehicleDoc,
  type Workspace,
} from '../crmStore';

interface FleetViewProps {
  uid: string;
  workspace: Workspace;
  vehicles: VehicleDoc[];
  drivers: DriverDoc[];
  onRefresh: () => void;
  onNavigatePlans: () => void;
}

export function FleetView({ uid, workspace, vehicles, drivers, onRefresh, onNavigatePlans }: FleetViewProps) {
  const [subTab, setSubTab] = useState<'vehicles' | 'drivers'>('vehicles');
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showDriverModal, setShowDriverModal] = useState(false);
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
        <div style={{ display: 'flex', gap: 8 }}>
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
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {atLimit && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onNavigatePlans}>
              Upgrade Plan Limit
            </button>
          )}
          {subTab === 'vehicles' ? (
            <button id="add-vehicle-btn" type="button" className="btn btn-primary" onClick={() => setShowVehicleModal(true)}>
              <Plus size={16} /> Add Vehicle
            </button>
          ) : (
            <button id="add-driver-btn" type="button" className="btn btn-primary" onClick={() => setShowDriverModal(true)}>
              <Plus size={16} /> Add Driver
            </button>
          )}
        </div>
      </div>

      {subTab === 'vehicles' ? (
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
      ) : (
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
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Bike, Fuel, Wrench, Calendar, Download, Printer, Plus } from 'lucide-react';
import {
  addBikeLogDoc,
  exportToCsv,
  formatMoney,
  loadBikeLogs,
  type BikeLogDoc,
  type VehicleDoc,
  type Workspace,
} from '../crmStore';

interface Props {
  uid: string;
  workspace: Workspace;
  vehicles: VehicleDoc[];
}

function getWeekStart(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return dateStr;
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().slice(0, 10);
}

export function PersonalBikeView({ uid, workspace, vehicles }: Props) {
  const bikes = vehicles.filter((v) => /bike|2-wheeler|scooter|auto|taxi/i.test(v.type));
  const vehicleOptions = bikes.length > 0 ? bikes : vehicles;

  const [logs, setLogs] = useState<BikeLogDoc[]>([]);
  const [reportMode, setReportMode] = useState<'weekly' | 'monthly'>('weekly');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    vehicleId: vehicleOptions[0]?.id || '',
    logDate: new Date().toISOString().slice(0, 10),
    dailyKm: '45',
    fuelLiters: '1.1',
    fuelAmount: '115',
    repairAmount: '0',
    repairNotes: '',
  });

  useEffect(() => {
    let active = true;
    loadBikeLogs(uid).then((rows) => {
      if (active) setLogs(rows);
    });
    return () => {
      active = false;
    };
  }, [uid]);

  async function handleAddLog(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const veh = vehicleOptions.find((v) => v.id === form.vehicleId) || vehicleOptions[0];
    await addBikeLogDoc(uid, {
      vehicleId: veh?.id || 'personal-bike',
      registrationNo: veh?.registrationNo || 'MY-BIKE-01',
      logDate: form.logDate,
      dailyKm: Number(form.dailyKm || 0),
      fuelLiters: Number(form.fuelLiters || 0),
      fuelAmount: Number(form.fuelAmount || 0),
      repairAmount: Number(form.repairAmount || 0),
      repairNotes: form.repairNotes.trim() || 'Daily Ride & Fuel',
    });
    const updated = await loadBikeLogs(uid);
    setLogs(updated);
    setForm((f) => ({ ...f, repairAmount: '0', repairNotes: '' }));
    setMsg('Daily bike KM, fuel & maintenance log saved.');
  }

  const totalKm = logs.reduce((s, l) => s + l.dailyKm, 0);
  const totalLiters = logs.reduce((s, l) => s + l.fuelLiters, 0);
  const totalFuel = logs.reduce((s, l) => s + l.fuelAmount, 0);
  const totalRepair = logs.reduce((s, l) => s + l.repairAmount, 0);
  const totalCost = totalFuel + totalRepair;
  const avgMileage = totalLiters > 0 ? (totalKm / totalLiters).toFixed(1) : '0.0';
  const costPerKm = totalKm > 0 ? (totalCost / totalKm).toFixed(2) : '0.00';

  const groupedMap = new Map<
    string,
    { period: string; days: number; km: number; liters: number; fuel: number; repair: number }
  >();
  for (const l of logs) {
    const key = reportMode === 'weekly' ? `Week of ${getWeekStart(l.logDate)}` : l.logDate.slice(0, 7);
    const cur = groupedMap.get(key) || { period: key, days: 0, km: 0, liters: 0, fuel: 0, repair: 0 };
    cur.days += 1;
    cur.km += l.dailyKm;
    cur.liters += l.fuelLiters;
    cur.fuel += l.fuelAmount;
    cur.repair += l.repairAmount;
    groupedMap.set(key, cur);
  }
  const periodRows = Array.from(groupedMap.values()).sort((a, b) => b.period.localeCompare(a.period));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bike size={20} color="var(--accent)" /> Personal Bike: Daily KM, Fuel &amp; Maintenance
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Log daily kilometers, petrol fills, and repair/maintenance expenses with automatic Weekly &amp; Monthly reports (Personal Plan: ₹99/mo).
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            id="bike-report-weekly"
            type="button"
            className={`btn btn-sm ${reportMode === 'weekly' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setReportMode('weekly')}
          >
            <Calendar size={14} /> Weekly Report
          </button>
          <button
            id="bike-report-monthly"
            type="button"
            className={`btn btn-sm ${reportMode === 'monthly' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setReportMode('monthly')}
          >
            <Calendar size={14} /> Monthly Report
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              exportToCsv(
                `Personal-Bike-${reportMode}-Report-${new Date().toISOString().slice(0, 10)}.csv`,
                ['Period', 'Days Logged', 'Total KM', 'Fuel (L)', 'Fuel Cost', 'Repair & Maint', 'Total Cost', 'Mileage (km/L)'],
                periodRows.map((r) => [
                  r.period,
                  r.days,
                  r.km,
                  r.liters.toFixed(1),
                  r.fuel,
                  r.repair,
                  r.fuel + r.repair,
                  r.liters > 0 ? (r.km / r.liters).toFixed(1) : '0',
                ])
              )
            }
          >
            <Download size={14} /> Export CSV
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
            <Printer size={14} /> Print / PDF
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Total Distance</div>
          <strong className="num" style={{ fontSize: '1.25rem' }}>{totalKm.toLocaleString('en-IN')} km</strong>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Avg Mileage</div>
          <strong className="num" style={{ fontSize: '1.25rem', color: 'var(--success)' }}>{avgMileage} km/L</strong>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Fuel Spend ({totalLiters.toFixed(1)} L)</div>
          <strong className="num" style={{ fontSize: '1.25rem', color: 'var(--accent)' }}>{formatMoney(totalFuel, workspace.currency)}</strong>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Repair &amp; Maintenance</div>
          <strong className="num" style={{ fontSize: '1.25rem', color: 'var(--warning)' }}>{formatMoney(totalRepair, workspace.currency)}</strong>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Running Cost / KM</div>
          <strong className="num" style={{ fontSize: '1.25rem' }}>₹{costPerKm} / km</strong>
        </div>
      </div>

      {/* Daily Entry Form */}
      <div className="card">
        <h3 style={{ margin: '0 0 10px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={16} /> Log Today&apos;s Bike KM, Fuel &amp; Repair
        </h3>
        {msg && <div className="alert alert-info" style={{ marginBottom: 10 }}>{msg}</div>}
        <form onSubmit={handleAddLog} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          <label className="field">
            <span>Bike / Vehicle</span>
            <select className="select" value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
              {vehicleOptions.map((v) => (
                <option key={v.id} value={v.id}>{v.registrationNo} ({v.type})</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Date</span>
            <input type="date" className="input" value={form.logDate} onChange={(e) => setForm({ ...form, logDate: e.target.value })} />
          </label>
          <label className="field">
            <span>Daily KM</span>
            <input type="number" className="input" required value={form.dailyKm} onChange={(e) => setForm({ ...form, dailyKm: e.target.value })} />
          </label>
          <label className="field">
            <span>Fuel (Liters)</span>
            <input type="number" step="0.1" className="input" value={form.fuelLiters} onChange={(e) => setForm({ ...form, fuelLiters: e.target.value })} />
          </label>
          <label className="field">
            <span>Fuel Cost (₹)</span>
            <input type="number" className="input" value={form.fuelAmount} onChange={(e) => setForm({ ...form, fuelAmount: e.target.value })} />
          </label>
          <label className="field">
            <span>Repair / Maint (₹)</span>
            <input type="number" className="input" value={form.repairAmount} onChange={(e) => setForm({ ...form, repairAmount: e.target.value })} />
          </label>
          <label className="field">
            <span>Repair / Ride Note</span>
            <input type="text" className="input" placeholder="Oil change, tyre, commute" value={form.repairNotes} onChange={(e) => setForm({ ...form, repairNotes: e.target.value })} />
          </label>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button id="save-bike-log-btn" type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              <Fuel size={15} /> Save Daily Log
            </button>
          </div>
        </form>
      </div>

      {/* Weekly / Monthly Summary Table */}
      <div className="card">
        <div className="section-head">
          <h3 style={{ margin: 0, fontSize: '1rem' }}>
            {reportMode === 'weekly' ? 'Weekly Bike Summary Report' : 'Monthly Bike Summary Report'}
          </h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{reportMode === 'weekly' ? 'Week Starting' : 'Month'}</th>
                <th>Days</th>
                <th style={{ textAlign: 'right' }}>Total KM</th>
                <th style={{ textAlign: 'right' }}>Fuel (L)</th>
                <th style={{ textAlign: 'right' }}>Mileage</th>
                <th style={{ textAlign: 'right' }}>Fuel Cost</th>
                <th style={{ textAlign: 'right' }}>Repair &amp; Maint</th>
                <th style={{ textAlign: 'right' }}>Total Spend</th>
              </tr>
            </thead>
            <tbody>
              {periodRows.map((r) => (
                <tr key={r.period}>
                  <td className="mono" style={{ fontWeight: 700 }}>{r.period}</td>
                  <td>{r.days}</td>
                  <td className="num">{r.km.toLocaleString('en-IN')} km</td>
                  <td className="num">{r.liters.toFixed(1)} L</td>
                  <td className="num" style={{ color: 'var(--success)', fontWeight: 600 }}>
                    {r.liters > 0 ? `${(r.km / r.liters).toFixed(1)} km/L` : '—'}
                  </td>
                  <td className="num">{formatMoney(r.fuel, workspace.currency)}</td>
                  <td className="num" style={{ color: 'var(--warning)' }}>{formatMoney(r.repair, workspace.currency)}</td>
                  <td className="num" style={{ fontWeight: 700 }}>{formatMoney(r.fuel + r.repair, workspace.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daily History */}
      <div className="card">
        <h3 style={{ margin: '0 0 10px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Wrench size={16} /> Daily Bike Log History ({logs.length})
        </h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Bike</th>
                <th style={{ textAlign: 'right' }}>KM</th>
                <th style={{ textAlign: 'right' }}>Fuel</th>
                <th style={{ textAlign: 'right' }}>Repair / Maint</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="mono" style={{ fontWeight: 600 }}>{l.logDate}</td>
                  <td className="mono">{l.registrationNo}</td>
                  <td className="num">{l.dailyKm} km</td>
                  <td className="num">{l.fuelLiters} L ({formatMoney(l.fuelAmount, workspace.currency)})</td>
                  <td className="num" style={{ color: l.repairAmount > 0 ? 'var(--warning)' : 'var(--text-muted)' }}>
                    {formatMoney(l.repairAmount, workspace.currency)}
                  </td>
                  <td>{l.repairNotes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

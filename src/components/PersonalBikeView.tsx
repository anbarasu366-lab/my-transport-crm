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

const PLATFORMS = ['Rapido', 'Uber', 'Ola', 'Personal', 'Direct Client'] as const;

export function PersonalBikeView({ uid, workspace, vehicles }: Props) {
  const bikes = vehicles.filter((v) => /bike|2-wheeler|scooter|auto|taxi/i.test(v.type));
  const vehicleOptions = bikes.length > 0 ? bikes : vehicles;

  const [logs, setLogs] = useState<BikeLogDoc[]>([]);
  const [reportMode, setReportMode] = useState<'weekly' | 'monthly'>('weekly');
  const [platformFilter, setPlatformFilter] = useState<string>('All');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState(() => ({
    vehicleId: vehicleOptions[0]?.id || '',
    platform: 'Rapido' as BikeLogDoc['platform'],
    earningsAmount: '1100',
    logDate: new Date().toISOString().slice(0, 10),
    dailyKm: '55',
    fuelLiters: '1.3',
    fuelAmount: '135',
    repairAmount: '0',
    repairNotes: '',
  }));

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
      platform: form.platform || 'Personal',
      earningsAmount: Number(form.earningsAmount || 0),
      logDate: form.logDate,
      dailyKm: Number(form.dailyKm || 0),
      fuelLiters: Number(form.fuelLiters || 0),
      fuelAmount: Number(form.fuelAmount || 0),
      repairAmount: Number(form.repairAmount || 0),
      repairNotes: form.repairNotes.trim() || `${form.platform || 'Personal'} Ride & Fuel`,
    });
    const updated = await loadBikeLogs(uid);
    setLogs(updated);
    setForm((f) => ({ ...f, repairAmount: '0', repairNotes: '' }));
    setMsg(`Saved ${form.platform || 'Personal'} daily earnings, KM, fuel & repair log.`);
  }

  const filteredLogs = platformFilter === 'All' ? logs : logs.filter((l) => (l.platform || 'Personal') === platformFilter);

  const totalEarnings = filteredLogs.reduce((s, l) => s + Number(l.earningsAmount || 0), 0);
  const totalKm = filteredLogs.reduce((s, l) => s + l.dailyKm, 0);
  const totalLiters = filteredLogs.reduce((s, l) => s + l.fuelLiters, 0);
  const totalFuel = filteredLogs.reduce((s, l) => s + l.fuelAmount, 0);
  const totalRepair = filteredLogs.reduce((s, l) => s + l.repairAmount, 0);
  const totalCost = totalFuel + totalRepair;
  const netProfit = totalEarnings - totalCost;
  const avgMileage = totalLiters > 0 ? (totalKm / totalLiters).toFixed(1) : '0.0';

  const groupedMap = new Map<
    string,
    { period: string; days: number; earnings: number; km: number; liters: number; fuel: number; repair: number }
  >();
  for (const l of filteredLogs) {
    const key = reportMode === 'weekly' ? `Week of ${getWeekStart(l.logDate)}` : l.logDate.slice(0, 7);
    const cur = groupedMap.get(key) || { period: key, days: 0, earnings: 0, km: 0, liters: 0, fuel: 0, repair: 0 };
    cur.days += 1;
    cur.earnings += Number(l.earningsAmount || 0);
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
            <Bike size={20} color="var(--accent)" /> Rapido, Uber, Ola &amp; Personal Rider Log
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Track daily Rapido/Uber/Ola ride earnings, personal KM, petrol/CNG fills, and repairs with Weekly &amp; Monthly Net Profit reports (₹99/mo).
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            aria-label="Filter by Client Platform"
            className="select"
            style={{ padding: '5px 10px', fontSize: '0.8rem', width: 'auto' }}
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
          >
            <option value="All">All Clients (Rapido/Uber/Personal)</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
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
                `Rider-${reportMode}-Report-${new Date().toISOString().slice(0, 10)}.csv`,
                ['Period', 'Days', 'Earnings', 'Total KM', 'Fuel (L)', 'Fuel Cost', 'Repair', 'Net Take-Home'],
                periodRows.map((r) => [
                  r.period,
                  r.days,
                  r.earnings,
                  r.km,
                  r.liters.toFixed(1),
                  r.fuel,
                  r.repair,
                  r.earnings - r.fuel - r.repair,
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
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Gross Ride Earnings</div>
          <strong className="num" style={{ fontSize: '1.25rem', color: 'var(--accent)' }}>{formatMoney(totalEarnings, workspace.currency)}</strong>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Net Take-Home Profit</div>
          <strong className="num" style={{ fontSize: '1.25rem', color: netProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {formatMoney(netProfit, workspace.currency)}
          </strong>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Distance &amp; Mileage</div>
          <strong className="num" style={{ fontSize: '1.25rem' }}>{totalKm.toLocaleString('en-IN')} km ({avgMileage} km/L)</strong>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Fuel Spend ({totalLiters.toFixed(1)} L)</div>
          <strong className="num" style={{ fontSize: '1.25rem' }}>{formatMoney(totalFuel, workspace.currency)}</strong>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Repair &amp; Maintenance</div>
          <strong className="num" style={{ fontSize: '1.25rem', color: 'var(--warning)' }}>{formatMoney(totalRepair, workspace.currency)}</strong>
        </div>
      </div>

      {/* Daily Entry Form */}
      <div className="card">
        <h3 style={{ margin: '0 0 10px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={16} /> Log Daily Rapido / Uber / Personal Ride, Fuel &amp; Repair
        </h3>
        {msg && <div className="alert alert-info" style={{ marginBottom: 10 }}>{msg}</div>}
        <form onSubmit={handleAddLog} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}>
          <label className="field">
            <span>Client / Platform</span>
            <select
              className="select"
              value={form.platform}
              onChange={(e) => setForm({ ...form, platform: e.target.value as BikeLogDoc['platform'] })}
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Bike / Taxi / Vehicle</span>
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
            <span>Earnings (₹)</span>
            <input type="number" className="input" value={form.earningsAmount} onChange={(e) => setForm({ ...form, earningsAmount: e.target.value })} />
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
            <span>Ride / Repair Note</span>
            <input type="text" className="input" placeholder="14 rides, oil change..." value={form.repairNotes} onChange={(e) => setForm({ ...form, repairNotes: e.target.value })} />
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
            {reportMode === 'weekly' ? 'Weekly Rider Earnings & Expense Report' : 'Monthly Rider Earnings & Expense Report'}
          </h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{reportMode === 'weekly' ? 'Week Starting' : 'Month'}</th>
                <th>Days</th>
                <th style={{ textAlign: 'right' }}>Gross Earnings</th>
                <th style={{ textAlign: 'right' }}>Total KM</th>
                <th style={{ textAlign: 'right' }}>Fuel Cost</th>
                <th style={{ textAlign: 'right' }}>Repair &amp; Maint</th>
                <th style={{ textAlign: 'right' }}>Net Take-Home</th>
              </tr>
            </thead>
            <tbody>
              {periodRows.map((r) => {
                const net = r.earnings - r.fuel - r.repair;
                return (
                  <tr key={r.period}>
                    <td className="mono" style={{ fontWeight: 700 }}>{r.period}</td>
                    <td>{r.days}</td>
                    <td className="num">{formatMoney(r.earnings, workspace.currency)}</td>
                    <td className="num">{r.km.toLocaleString('en-IN')} km</td>
                    <td className="num">{formatMoney(r.fuel, workspace.currency)}</td>
                    <td className="num" style={{ color: 'var(--warning)' }}>{formatMoney(r.repair, workspace.currency)}</td>
                    <td className="num" style={{ fontWeight: 700, color: net >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                      {formatMoney(net, workspace.currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daily History */}
      <div className="card">
        <h3 style={{ margin: 0, marginBottom: 10, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Wrench size={16} /> Daily Rapido / Uber / Personal History ({filteredLogs.length})
        </h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Client / Platform</th>
                <th>Vehicle</th>
                <th style={{ textAlign: 'right' }}>Earnings</th>
                <th style={{ textAlign: 'right' }}>KM</th>
                <th style={{ textAlign: 'right' }}>Fuel &amp; Repair</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((l) => (
                <tr key={l.id}>
                  <td className="mono" style={{ fontWeight: 600 }}>{l.logDate}</td>
                  <td><span className="badge badge-info">{l.platform || 'Personal'}</span></td>
                  <td className="mono">{l.registrationNo}</td>
                  <td className="num" style={{ fontWeight: 700, color: 'var(--success)' }}>
                    {formatMoney(Number(l.earningsAmount || 0), workspace.currency)}
                  </td>
                  <td className="num">{l.dailyKm} km</td>
                  <td className="num">{formatMoney(l.fuelAmount + l.repairAmount, workspace.currency)}</td>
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

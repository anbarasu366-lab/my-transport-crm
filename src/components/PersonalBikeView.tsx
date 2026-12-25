import { useEffect, useState } from 'react';
import { Bike, Fuel, Wrench, Calendar, Download, Printer, Plus, AlertTriangle } from 'lucide-react';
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
    ridesCount: '14',
    cashAmount: '650',
    onlineAmount: '450',
    commissionAmount: '130',
    emiShare: '150',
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
    const cash = Number(form.cashAmount || 0);
    const online = Number(form.onlineAmount || 0);
    const gross = cash + online;
    await addBikeLogDoc(uid, {
      vehicleId: veh?.id || 'personal-bike',
      registrationNo: veh?.registrationNo || 'MY-BIKE-01',
      platform: form.platform || 'Personal',
      earningsAmount: gross,
      ridesCount: Number(form.ridesCount || 0),
      cashAmount: cash,
      onlineAmount: online,
      commissionAmount: Number(form.commissionAmount || 0),
      emiShare: Number(form.emiShare || 0),
      logDate: form.logDate,
      dailyKm: Number(form.dailyKm || 0),
      fuelLiters: Number(form.fuelLiters || 0),
      fuelAmount: Number(form.fuelAmount || 0),
      repairAmount: Number(form.repairAmount || 0),
      repairNotes: form.repairNotes.trim() || `${form.platform || 'Personal'} (${form.ridesCount} rides)`,
    });
    const updated = await loadBikeLogs(uid);
    setLogs(updated);
    setForm((f) => ({ ...f, repairAmount: '0', repairNotes: '' }));
    setMsg(`Saved ${form.platform || 'Personal'} log: Gross ₹${gross.toLocaleString('en-IN')} (Cash ₹${cash} + Wallet ₹${online}).`);
  }

  const filteredLogs = platformFilter === 'All' ? logs : logs.filter((l) => (l.platform || 'Personal') === platformFilter);

  const totalEarnings = filteredLogs.reduce((s, l) => s + Number(l.earningsAmount || 0), 0);
  const totalRides = filteredLogs.reduce((s, l) => s + Number(l.ridesCount || 0), 0);
  const totalCash = filteredLogs.reduce((s, l) => s + Number(l.cashAmount || 0), 0);
  const totalOnline = filteredLogs.reduce((s, l) => s + Number(l.onlineAmount || 0), 0);
  const totalCommission = filteredLogs.reduce((s, l) => s + Number(l.commissionAmount || 0), 0);
  const totalEmi = filteredLogs.reduce((s, l) => s + Number(l.emiShare || 0), 0);
  const totalKm = filteredLogs.reduce((s, l) => s + l.dailyKm, 0);
  const totalLiters = filteredLogs.reduce((s, l) => s + l.fuelLiters, 0);
  const totalFuel = filteredLogs.reduce((s, l) => s + l.fuelAmount, 0);
  const totalRepair = filteredLogs.reduce((s, l) => s + l.repairAmount, 0);
  const trueNetProfit = totalEarnings - totalCommission - totalFuel - totalRepair - totalEmi;
  const netPerKm = totalKm > 0 ? (trueNetProfit / totalKm).toFixed(2) : '0.00';
  const avgMileage = totalLiters > 0 ? (totalKm / totalLiters).toFixed(1) : '0.0';

  const serviceIntervalKm = 2500;
  const kmSinceService = totalKm % serviceIntervalKm;
  const kmToNextService = Math.max(0, serviceIntervalKm - kmSinceService);

  const groupedMap = new Map<
    string,
    { period: string; days: number; rides: number; earnings: number; km: number; deductions: number }
  >();
  for (const l of filteredLogs) {
    const key = reportMode === 'weekly' ? `Week of ${getWeekStart(l.logDate)}` : l.logDate.slice(0, 7);
    const cur = groupedMap.get(key) || { period: key, days: 0, rides: 0, earnings: 0, km: 0, deductions: 0 };
    cur.days += 1;
    cur.rides += Number(l.ridesCount || 0);
    cur.earnings += Number(l.earningsAmount || 0);
    cur.km += l.dailyKm;
    cur.deductions += l.fuelAmount + l.repairAmount + Number(l.commissionAmount || 0) + Number(l.emiShare || 0);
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
            Track Cash vs. App Wallet, Commission/Pass, Rides, Net ₹/km, EMI &amp; Service Countdown (₹99/mo • ₹3.30/day).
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
                ['Period', 'Days', 'Rides', 'Gross Earnings', 'Total KM', 'Fuel+Comm+EMI+Repair', 'True Net Profit'],
                periodRows.map((r) => [r.period, r.days, r.rides, r.earnings, r.km, r.deductions, r.earnings - r.deductions])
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

      {/* Next Service KM Countdown Banner */}
      <div className="alert alert-info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertTriangle size={16} color="var(--warning)" />
          <span>
            <strong>Next Service Countdown:</strong> Engine Oil &amp; General Service due in <strong>{kmToNextService.toLocaleString('en-IN')} km</strong> (every {serviceIntervalKm.toLocaleString('en-IN')} km).
          </span>
        </div>
        <span className="badge badge-info mono">Avg Mileage: {avgMileage} km/L</span>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>True Net Profit (After EMI &amp; Fuel)</div>
          <strong className="num" style={{ fontSize: '1.25rem', color: trueNetProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {formatMoney(trueNetProfit, workspace.currency)}
          </strong>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>Net ₹{netPerKm} / km</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Cash vs. App Wallet</div>
          <strong className="num" style={{ fontSize: '1.1rem', color: 'var(--accent)' }}>
            {formatMoney(totalCash, workspace.currency)} / {formatMoney(totalOnline, workspace.currency)}
          </strong>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>Gross: {formatMoney(totalEarnings, workspace.currency)}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Rides &amp; Distance</div>
          <strong className="num" style={{ fontSize: '1.2rem' }}>{totalRides} Rides • {totalKm.toLocaleString('en-IN')} km</strong>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Commission &amp; EMI Share</div>
          <strong className="num" style={{ fontSize: '1.15rem', color: 'var(--warning)' }}>
            {formatMoney(totalCommission + totalEmi, workspace.currency)}
          </strong>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>Comm: {formatMoney(totalCommission, workspace.currency)} • EMI: {formatMoney(totalEmi, workspace.currency)}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Fuel &amp; Repairs</div>
          <strong className="num" style={{ fontSize: '1.15rem' }}>{formatMoney(totalFuel + totalRepair, workspace.currency)}</strong>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>Fuel: {formatMoney(totalFuel, workspace.currency)} • Repair: {formatMoney(totalRepair, workspace.currency)}</div>
        </div>
      </div>

      {/* Daily Entry Form */}
      <div className="card">
        <h3 style={{ margin: '0 0 10px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Plus size={16} /> Log Daily Rides, Cash/Wallet, Commission, EMI, Fuel &amp; Repair
        </h3>
        {msg && <div className="alert alert-info" style={{ marginBottom: 10 }}>{msg}</div>}
        <form onSubmit={handleAddLog} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 10 }}>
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
            <span>Vehicle</span>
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
            <span>Rides Count</span>
            <input type="number" className="input" value={form.ridesCount} onChange={(e) => setForm({ ...form, ridesCount: e.target.value })} />
          </label>
          <label className="field">
            <span>Cash Collected (₹)</span>
            <input type="number" className="input" value={form.cashAmount} onChange={(e) => setForm({ ...form, cashAmount: e.target.value })} />
          </label>
          <label className="field">
            <span>App Wallet (₹)</span>
            <input type="number" className="input" value={form.onlineAmount} onChange={(e) => setForm({ ...form, onlineAmount: e.target.value })} />
          </label>
          <label className="field">
            <span>Commission / Pass (₹)</span>
            <input type="number" className="input" value={form.commissionAmount} onChange={(e) => setForm({ ...form, commissionAmount: e.target.value })} />
          </label>
          <label className="field">
            <span>Daily EMI Share (₹)</span>
            <input type="number" className="input" value={form.emiShare} onChange={(e) => setForm({ ...form, emiShare: e.target.value })} />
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
            <span>Repair / Challan (₹)</span>
            <input type="number" className="input" value={form.repairAmount} onChange={(e) => setForm({ ...form, repairAmount: e.target.value })} />
          </label>
          <label className="field">
            <span>Notes</span>
            <input type="text" className="input" placeholder="Tips, oil, challan..." value={form.repairNotes} onChange={(e) => setForm({ ...form, repairNotes: e.target.value })} />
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
            {reportMode === 'weekly' ? 'Weekly True Profit Report (After Fuel, Comm & EMI)' : 'Monthly True Profit Report (After Fuel, Comm & EMI)'}
          </h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{reportMode === 'weekly' ? 'Week Starting' : 'Month'}</th>
                <th>Days</th>
                <th>Rides</th>
                <th style={{ textAlign: 'right' }}>Gross Earnings</th>
                <th style={{ textAlign: 'right' }}>Total KM</th>
                <th style={{ textAlign: 'right' }}>Fuel+Comm+EMI+Repair</th>
                <th style={{ textAlign: 'right' }}>True Net Profit</th>
              </tr>
            </thead>
            <tbody>
              {periodRows.map((r) => {
                const net = r.earnings - r.deductions;
                return (
                  <tr key={r.period}>
                    <td className="mono" style={{ fontWeight: 700 }}>{r.period}</td>
                    <td>{r.days}</td>
                    <td>{r.rides}</td>
                    <td className="num">{formatMoney(r.earnings, workspace.currency)}</td>
                    <td className="num">{r.km.toLocaleString('en-IN')} km</td>
                    <td className="num" style={{ color: 'var(--warning)' }}>{formatMoney(r.deductions, workspace.currency)}</td>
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
                <th>Client</th>
                <th>Rides &amp; KM</th>
                <th style={{ textAlign: 'right' }}>Cash / Wallet</th>
                <th style={{ textAlign: 'right' }}>Comm + EMI</th>
                <th style={{ textAlign: 'right' }}>Fuel &amp; Repair</th>
                <th style={{ textAlign: 'right' }}>True Net</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((l) => {
                const gross = Number(l.earningsAmount || 0);
                const commEmi = Number(l.commissionAmount || 0) + Number(l.emiShare || 0);
                const fuelRep = l.fuelAmount + l.repairAmount;
                const net = gross - commEmi - fuelRep;
                return (
                  <tr key={l.id}>
                    <td className="mono" style={{ fontWeight: 600 }}>{l.logDate}</td>
                    <td><span className="badge badge-info">{l.platform || 'Personal'}</span></td>
                    <td>{l.ridesCount || 0} rides • {l.dailyKm} km</td>
                    <td className="num">{formatMoney(Number(l.cashAmount || 0), workspace.currency)} / {formatMoney(Number(l.onlineAmount || 0), workspace.currency)}</td>
                    <td className="num" style={{ color: 'var(--warning)' }}>{formatMoney(commEmi, workspace.currency)}</td>
                    <td className="num">{formatMoney(fuelRep, workspace.currency)}</td>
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
    </div>
  );
}

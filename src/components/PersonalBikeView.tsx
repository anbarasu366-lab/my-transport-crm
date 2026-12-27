import { useEffect, useState } from 'react';
import { Bike, Fuel, Wrench, Calendar, Download, Printer, Plus, AlertTriangle, Share2, WifiOff, Zap, ShieldCheck, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  addBikeLogDoc,
  addDriverDoc,
  addVehicleDoc,
  deleteBikeLogDoc,
  exportToCsv,
  formatMoney,
  loadBikeLogs,
  updateDriverDoc,
  updateVehicleDoc,
  type BikeLogDoc,
  type DriverDoc,
  type VehicleDoc,
  type Workspace,
} from '../crmStore';
import { enqueueOfflineWrite, readOfflineQueue, removeOfflineQueueItem } from '../utils/offlineQueue';
import { TRANSLATIONS, tExtra, type LangCode } from '../i18n';

interface Props {
  uid: string;
  workspace: Workspace;
  vehicles: VehicleDoc[];
  drivers?: DriverDoc[];
  onRefresh?: () => void | Promise<void>;
  lang?: LangCode;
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

function expiryStatus(dateStr: string): { label: string; cls: string } {
  if (!dateStr) return { label: 'Not Set', cls: 'badge-warning' };
  const days = Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
  if (days < 0) return { label: 'Expired', cls: 'badge-danger' };
  if (days <= 60) return { label: `${days}d left`, cls: 'badge-warning' };
  return { label: 'Valid', cls: 'badge-success' };
}

export function PersonalBikeView({ uid, workspace, vehicles, drivers = [], onRefresh, lang = 'en' }: Props) {
  const bikes = vehicles.filter((v) => /bike|2-wheeler|scooter|auto|taxi|cab/i.test(v.type));
  const vehicleOptions = bikes.length > 0 ? bikes : vehicles;
  const primaryVeh = vehicleOptions[0];
  const primaryDriver = drivers[0];

  const [logs, setLogs] = useState<BikeLogDoc[]>([]);
  const [reportMode, setReportMode] = useState<'weekly' | 'monthly'>('weekly');
  const [platformFilter, setPlatformFilter] = useState<string>('All');
  const [msg, setMsg] = useState('');
  const [showDocsCard, setShowDocsCard] = useState(false);
  const [docsMode, setDocsMode] = useState<'edit' | 'new'>('edit');
  const [docsMsg, setDocsMsg] = useState('');
  const [docsForm, setDocsForm] = useState(() => {
    let saved: Record<string, string> = {};
    try {
      const raw = localStorage.getItem('mtc_rider_personal_profile_v1');
      if (raw) saved = JSON.parse(raw) as Record<string, string>;
    } catch {
      // ignore
    }
    return {
      vehicleId: primaryVeh?.id || '',
      registrationNo: primaryVeh?.registrationNo || 'TN-09-AB-1234',
      type: primaryVeh?.type || 'Bike / 2-Wheeler',
      makeModel: primaryVeh?.makeModel || 'Bajaj Pulsar 150',
      odometerKm: String(primaryVeh?.odometerKm ?? 14500),
      insuranceExpiry: primaryVeh?.insuranceExpiry || '2027-06-30',
      permitExpiry: primaryVeh?.permitExpiry || '2027-03-31',
      fitnessExpiry: primaryVeh?.fitnessExpiry || '2028-01-15',
      driverName: primaryDriver?.name || primaryVeh?.driverName || 'Rider Owner',
      driverPhone: primaryDriver?.phone || '9876543210',
      licenseNo: primaryDriver?.licenseNo || 'TN09-20210045123',
      licenseExpiry: primaryDriver?.licenseExpiry || '2032-08-20',
      licenseClass: primaryDriver?.licenseClass || saved.licenseClass || 'MCWG (Gear Bike)',
      city: primaryDriver?.city || saved.city || 'Chennai',
      bloodGroup: primaryDriver?.bloodGroup || saved.bloodGroup || 'O+',
      emergencyContact: primaryDriver?.emergencyContact || saved.emergencyContact || 'Family • 9876500001',
      upiId: primaryDriver?.upiId || saved.upiId || 'rider@ybl',
      insurerPolicy: primaryDriver?.insurerPolicy || saved.insurerPolicy || 'ACKO • POL-882190',
      oilGrade: primaryDriver?.oilGrade || saved.oilGrade || '10W-30 / 2500 km',
      dailyEmi: primaryDriver?.dailyEmi || saved.dailyEmi || '150',
    };
  });
  const [offlinePending, setOfflinePending] = useState(() => readOfflineQueue().filter((q) => q.kind === 'bike_log').length);
  const [showAllMobileLogs, setShowAllMobileLogs] = useState(false);

  useEffect(() => {
    const onOpenAdd = () => {
      const el = document.getElementById('rider-daily-entry-card');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    window.addEventListener('rl-open-rider-add', onOpenAdd);
    return () => window.removeEventListener('rl-open-rider-add', onOpenAdd);
  }, []);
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
    async function syncAndLoad() {
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        const queued = readOfflineQueue().filter((q) => q.kind === 'bike_log');
        for (const item of queued) {
          try {
            await addBikeLogDoc(item.workspaceId, item.payload as Omit<BikeLogDoc, 'id' | 'ownerId' | 'createdAt'>);
            removeOfflineQueueItem(item.id);
          } catch {
            // keep in queue
          }
        }
        if (active) setOfflinePending(readOfflineQueue().filter((q) => q.kind === 'bike_log').length);
      }
      const rows = await loadBikeLogs(uid);
      if (active) setLogs(rows);
    }
    syncAndLoad();
    window.addEventListener('online', syncAndLoad);
    return () => {
      active = false;
      window.removeEventListener('online', syncAndLoad);
    };
  }, [uid]);

  async function handleAddLog(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const veh = vehicleOptions.find((v) => v.id === form.vehicleId) || vehicleOptions[0];
    const cash = Number(form.cashAmount || 0);
    const online = Number(form.onlineAmount || 0);
    const gross = cash + online;
    const payload: Omit<BikeLogDoc, 'id' | 'ownerId' | 'createdAt'> = {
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
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      enqueueOfflineWrite({ kind: 'bike_log', workspaceId: uid, payload });
      setOfflinePending(readOfflineQueue().filter((q) => q.kind === 'bike_log').length);
      setLogs((prev) => [{ ...payload, id: `offline-${Date.now()}`, ownerId: uid, createdAt: new Date().toISOString() }, ...prev]);
      setForm((f) => ({ ...f, repairAmount: '0', repairNotes: '' }));
      setMsg(`Offline Mode: Queued ${form.platform || 'Personal'} log (₹${gross.toLocaleString('en-IN')}). Will auto-sync when online.`);
      return;
    }

    await addBikeLogDoc(uid, payload);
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
  const fuelPerKm = totalKm > 0 ? (totalFuel / totalKm).toFixed(2) : '0.00';
  const platformColors: Record<string, { bg: string; fg: string; badge: string }> = {
    Rapido: { bg: '#FACC15', fg: '#0F172A', badge: 'R' },
    Uber: { bg: '#0F172A', fg: '#FFFFFF', badge: 'Uber' },
    Ola: { bg: '#A3E635', fg: '#0F172A', badge: 'Ola' },
    Personal: { bg: '#38BDF8', fg: '#0F172A', badge: 'P' },
  };
  const platformStats = (['Rapido', 'Uber', 'Ola', 'Personal'] as const)
    .map((p) => {
      const rows = logs.filter((l) => (l.platform || 'Rapido') === p);
      return {
        name: p,
        rides: rows.reduce((s, r) => s + Number(r.ridesCount || 0), 0),
        earnings: rows.reduce((s, r) => s + Number(r.earningsAmount || 0), 0),
      };
    })
    .filter((p) => p.earnings > 0 || p.rides > 0 || p.name !== 'Personal');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Mobile-First Dark-Emerald Rider Cockpit (<= 960px) */}
      <div className="rider-mobile-only rider-mobile-shell">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <strong style={{ fontSize: '1.08rem', color: '#FFFFFF', display: 'block' }}>RouteLedger Pro</strong>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
              Good Day, {docsForm.driverName} • {docsForm.registrationNo}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowDocsCard((v) => !v)}
            aria-label="Vehicle & Driver Profile"
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'rgba(56, 189, 248, 0.2)',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              color: '#7DD3FC',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            {docsForm.driverName.slice(0, 1).toUpperCase()}
          </button>
        </div>

        {/* Date / Period Switcher Pill */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              background: 'rgba(30, 41, 59, 0.85)',
              border: '1px solid rgba(148, 163, 184, 0.22)',
              borderRadius: 999,
              padding: '5px 14px',
              fontSize: '0.8rem',
              color: '#E2E8F0',
              fontWeight: 600,
            }}
          >
            <button
              type="button"
              aria-label="Previous period"
              onClick={() => setReportMode(reportMode === 'weekly' ? 'monthly' : 'weekly')}
              style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 0, display: 'flex' }}
            >
              <ChevronLeft size={15} />
            </button>
            <Calendar size={14} color="#34D399" />
            <span>{reportMode === 'weekly' ? 'This Week' : 'This Month'}</span>
            <button
              type="button"
              aria-label="Next period"
              onClick={() => setReportMode(reportMode === 'weekly' ? 'monthly' : 'weekly')}
              style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 0, display: 'flex' }}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        {/* Emerald Hero Net Profit Card */}
        <div className="rider-profit-hero">
          <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em', color: '#A7F3D0', textTransform: 'uppercase' }}>
            NET PROFIT ({reportMode === 'weekly' ? 'WEEKLY' : 'MONTHLY'})
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '6px 0 10px', flexWrap: 'wrap' }}>
            <strong className="num" style={{ fontSize: '1.85rem', color: '#FFFFFF', lineHeight: 1.1 }}>
              {formatMoney(trueNetProfit, workspace.currency)}
            </strong>
            <span
              style={{
                background: 'rgba(16, 185, 129, 0.2)',
                border: '1px solid rgba(52, 211, 153, 0.4)',
                color: '#6EE7B7',
                fontSize: '0.74rem',
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: 999,
              }}
            >
              +₹{netPerKm}/km
            </span>
          </div>
          <div style={{ height: 6, borderRadius: 99, background: 'rgba(15, 23, 42, 0.7)', overflow: 'hidden', marginBottom: 8 }}>
            <div
              style={{
                height: '100%',
                width: `${totalEarnings > 0 ? Math.max(12, Math.min(100, Math.round((trueNetProfit / totalEarnings) * 100))) : 60}%`,
                background: 'linear-gradient(90deg, #10B981, #34D399)',
                borderRadius: 99,
              }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#CBD5E1', flexWrap: 'wrap', gap: 6 }}>
            <span>● Total Earnings: <strong style={{ color: '#FFFFFF' }}>{formatMoney(totalEarnings, workspace.currency)}</strong></span>
            <span>● Fuel + Deductions: <strong style={{ color: '#FCA5A5' }}>{formatMoney(totalFuel + totalCommission + totalEmi + totalRepair, workspace.currency)}</strong></span>
          </div>
        </div>

        {/* Daily Earnings & Rides Platform Grid */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ fontSize: '0.88rem', color: '#FFFFFF' }}>Daily Earnings &amp; Rides</strong>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600 }}>
              {totalRides} Rides • {formatMoney(totalEarnings, workspace.currency)}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            {platformStats.map((ps) => {
              const style = platformColors[ps.name] || platformColors.Personal;
              const isSelected = platformFilter === ps.name;
              return (
                <button
                  key={ps.name}
                  type="button"
                  onClick={() => setPlatformFilter(isSelected ? 'All' : ps.name)}
                  className="rider-mobile-card"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    borderColor: isSelected ? '#FACC15' : 'rgba(148, 163, 184, 0.16)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        background: style.bg,
                        color: style.fg,
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 800,
                        fontSize: '0.68rem',
                        flexShrink: 0,
                      }}
                    >
                      {style.badge}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#FFFFFF' }}>{ps.name}</div>
                      <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>{ps.rides} Rides</div>
                    </div>
                  </div>
                  <strong className="num" style={{ color: '#34D399', fontSize: '0.88rem' }}>
                    {formatMoney(ps.earnings, workspace.currency)}
                  </strong>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fuel Expenses (Petrol & CNG) Card */}
        <div className="rider-mobile-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ fontSize: '0.86rem', color: '#FFFFFF' }}>Fuel Expenses (Petrol &amp; CNG)</strong>
            <strong className="num" style={{ fontSize: '0.9rem', color: '#FFFFFF' }}>{formatMoney(totalFuel, workspace.currency)}</strong>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
            <div style={{ background: 'rgba(15, 23, 42, 0.72)', borderRadius: 10, padding: '8px 10px', border: '1px solid rgba(148, 163, 184, 0.14)' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#FFFFFF' }}>Petrol / Fuel</div>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8', margin: '2px 0 6px' }}>
                {formatMoney(totalFuel, workspace.currency)} • {totalLiters.toFixed(1)} L
              </div>
              <div style={{ height: 4, borderRadius: 99, background: '#1E293B', overflow: 'hidden' }}>
                <div style={{ width: '68%', height: '100%', background: '#10B981' }} />
              </div>
            </div>
            <div style={{ background: 'rgba(15, 23, 42, 0.72)', borderRadius: 10, padding: '8px 10px', border: '1px solid rgba(148, 163, 184, 0.14)' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#FFFFFF' }}>Mileage &amp; Repair</div>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8', margin: '2px 0 6px' }}>
                {avgMileage} km/L • {formatMoney(totalRepair, workspace.currency)}
              </div>
              <div style={{ height: 4, borderRadius: 99, background: '#1E293B', overflow: 'hidden' }}>
                <div style={{ width: '48%', height: '100%', background: '#38BDF8' }} />
              </div>
            </div>
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
            Total Distance: {totalKm.toLocaleString('en-IN')} km • Avg Fuel Cost: ₹{fuelPerKm}/km
          </div>
        </div>

        {/* Recent Trips & Fuel Logs */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ fontSize: '0.88rem', color: '#FFFFFF' }}>Recent Trips &amp; Fuel Logs</strong>
            <button
              type="button"
              onClick={() => setShowAllMobileLogs((v) => !v)}
              style={{ background: 'none', border: 'none', color: '#34D399', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
            >
              {showAllMobileLogs ? 'Show Less' : 'See All'}
            </button>
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            {(showAllMobileLogs ? filteredLogs : filteredLogs.slice(0, 4)).map((l) => {
              const pColor = platformColors[l.platform || 'Rapido'] || platformColors.Personal;
              return (
                <div
                  key={l.id}
                  className="rider-mobile-card"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        background: pColor.bg,
                        color: pColor.fg,
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 800,
                        fontSize: '0.68rem',
                        flexShrink: 0,
                      }}
                    >
                      {pColor.badge}
                    </span>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#FFFFFF' }}>
                        {l.platform || 'Rapido'} • {l.ridesCount || 0} Rides
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
                        {l.logDate} • {l.dailyKm} km • Fuel {formatMoney(l.fuelAmount, workspace.currency)}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="num" style={{ fontSize: '0.84rem', fontWeight: 800, color: '#34D399' }}>
                      +{formatMoney(l.earningsAmount || 0, workspace.currency)}
                    </div>
                    {l.fuelAmount > 0 && (
                      <div className="num" style={{ fontSize: '0.72rem', color: '#F87171' }}>
                        -{formatMoney(l.fuelAmount || 0, workspace.currency)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop Header & Action Toolbar (> 960px) */}
      <div className="card rider-desktop-only" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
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
            <Calendar size={14} /> {TRANSLATIONS[lang].weeklyReport}
          </button>
          <button
            id="bike-report-monthly"
            type="button"
            className={`btn btn-sm ${reportMode === 'monthly' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setReportMode('monthly')}
          >
            <Calendar size={14} /> {TRANSLATIONS[lang].monthlyReport}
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
            <Download size={14} /> {tExtra(lang, 'exportCsv')}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
            <Printer size={14} /> {tExtra(lang, 'printPdf')}
          </button>
          <button
            id="toggle-rider-docs-btn"
            type="button"
            className={`btn btn-sm ${showDocsCard ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setDocsMsg('');
              setShowDocsCard((s) => !s);
            }}
          >
            <ShieldCheck size={14} /> Vehicle, License &amp; Insurance
          </button>
          <button
            id="share-rider-profit-wa"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              const text = [
                `🏍️ *RouteLedger — Rider Profit Summary*`,
                `Client Filter: ${platformFilter}`,
                `Rides: ${totalRides} • Distance: ${totalKm.toLocaleString('en-IN')} km`,
                `Gross: ₹${totalEarnings.toLocaleString('en-IN')} (Cash ₹${totalCash.toLocaleString('en-IN')} + Wallet ₹${totalOnline.toLocaleString('en-IN')})`,
                `Fuel + Repair + Comm + EMI: ₹${(totalFuel + totalRepair + totalCommission + totalEmi).toLocaleString('en-IN')}`,
                `✅ *True Net Profit: ₹${trueNetProfit.toLocaleString('en-IN')}* (₹${netPerKm}/km)`,
              ].join('\n');
              window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
            }}
          >
            <Share2 size={14} /> {tExtra(lang, 'shareProfitWa')}
          </button>
          {offlinePending > 0 && (
            <span className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <WifiOff size={12} /> {offlinePending} Queued Offline
            </span>
          )}
        </div>
      </div>

      {/* Next Service KM Countdown & Compliance Status Banner */}
      <div
        className="rider-desktop-only"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          padding: '11px 16px',
          borderRadius: 12,
          background: '#FFFBEB',
          border: '1px solid #FDE68A',
          color: '#92400E',
          fontSize: '0.84rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <AlertTriangle size={16} color="#D97706" />
          <span>
            <strong>Next Service:</strong> Due in <strong>{kmToNextService.toLocaleString('en-IN')} km</strong> •{' '}
            <strong className="mono">{docsForm.registrationNo}</strong>
          </span>
          <span className={`badge ${expiryStatus(docsForm.insuranceExpiry).cls}`}>
            ✓ Insurance: {expiryStatus(docsForm.insuranceExpiry).label}
          </span>
          <span className={`badge ${expiryStatus(docsForm.licenseExpiry).cls}`}>
            ✓ DL: {expiryStatus(docsForm.licenseExpiry).label}
          </span>
          <span className={`badge ${expiryStatus(docsForm.permitExpiry).cls}`}>
            ✓ PUC/Permit: {expiryStatus(docsForm.permitExpiry).label}
          </span>
        </div>
        <span style={{ fontWeight: 700, color: '#92400E', display: 'inline-flex', alignItems: 'center', gap: 5 }} className="mono">
          <Fuel size={14} color="#D97706" /> Avg Mileage: {avgMileage} Km/L
        </span>
      </div>

      {/* My Bike / Auto / Cab, License & Insurance Editor */}
      {showDocsCard && (
        <div className="card" style={{ borderTop: '4px solid var(--accent)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: '1.02rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={18} color="var(--accent)" /> My Bike / Auto / Cab Number, License &amp; Insurance
            </h3>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${docsMode === 'edit' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setDocsMode('edit');
                  const v = vehicleOptions.find((x) => x.id === docsForm.vehicleId) || primaryVeh;
                  if (v) {
                    setDocsForm((f) => ({
                      ...f,
                      vehicleId: v.id,
                      registrationNo: v.registrationNo,
                      type: v.type,
                      makeModel: v.makeModel,
                      odometerKm: String(v.odometerKm),
                      insuranceExpiry: v.insuranceExpiry,
                      permitExpiry: v.permitExpiry,
                      fitnessExpiry: v.fitnessExpiry,
                    }));
                  }
                }}
              >
                Update Existing
              </button>
              <button
                id="add-new-rider-vehicle-btn"
                type="button"
                className={`btn btn-sm ${docsMode === 'new' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setDocsMode('new');
                  setDocsForm((f) => ({
                    ...f,
                    registrationNo: '',
                    type: 'Auto / 3-Wheeler',
                    makeModel: '',
                    odometerKm: '0',
                  }));
                }}
              >
                + Add New Bike / Auto / Cab
              </button>
            </div>
          </div>

          {docsMsg && <div className="alert alert-info" style={{ marginBottom: 10 }}>{docsMsg}</div>}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setDocsMsg('');
              try {
                const reg = docsForm.registrationNo.trim().toUpperCase();
                if (!reg) {
                  setDocsMsg('Please enter Bike / Auto / Cab Registration Number.');
                  return;
                }
                if (docsMode === 'new') {
                  await addVehicleDoc(uid, workspace, vehicles.length, {
                    registrationNo: reg,
                    type: docsForm.type,
                    makeModel: docsForm.makeModel.trim() || 'Standard Model',
                    capacityTons: 0.2,
                    status: 'active',
                    insuranceExpiry: docsForm.insuranceExpiry,
                    permitExpiry: docsForm.permitExpiry,
                    fitnessExpiry: docsForm.fitnessExpiry,
                    odometerKm: Number(docsForm.odometerKm || 0),
                    assignedDriverId: primaryDriver?.id || '',
                    driverName: docsForm.driverName.trim() || 'Rider Owner',
                  });
                } else if (docsForm.vehicleId) {
                  await updateVehicleDoc(docsForm.vehicleId, {
                    registrationNo: reg,
                    type: docsForm.type,
                    makeModel: docsForm.makeModel.trim() || 'Standard Model',
                    odometerKm: Number(docsForm.odometerKm || 0),
                    insuranceExpiry: docsForm.insuranceExpiry,
                    permitExpiry: docsForm.permitExpiry,
                    fitnessExpiry: docsForm.fitnessExpiry,
                    driverName: docsForm.driverName.trim() || 'Rider Owner',
                  });
                }

                if (primaryDriver) {
                  await updateDriverDoc(primaryDriver.id, {
                    name: docsForm.driverName.trim() || primaryDriver.name,
                    phone: docsForm.driverPhone.trim() || primaryDriver.phone,
                    licenseNo: docsForm.licenseNo.trim().toUpperCase(),
                    licenseExpiry: docsForm.licenseExpiry,
                    licenseClass: docsForm.licenseClass,
                    city: docsForm.city,
                    bloodGroup: docsForm.bloodGroup,
                    emergencyContact: docsForm.emergencyContact,
                    upiId: docsForm.upiId,
                    insurerPolicy: docsForm.insurerPolicy,
                    oilGrade: docsForm.oilGrade,
                    dailyEmi: docsForm.dailyEmi,
                  });
                } else {
                  await addDriverDoc(uid, {
                    name: docsForm.driverName.trim() || 'Rider Owner',
                    phone: docsForm.driverPhone.trim() || '9876543210',
                    licenseNo: docsForm.licenseNo.trim().toUpperCase() || 'DL-PENDING',
                    licenseExpiry: docsForm.licenseExpiry,
                    licenseClass: docsForm.licenseClass,
                    city: docsForm.city,
                    bloodGroup: docsForm.bloodGroup,
                    emergencyContact: docsForm.emergencyContact,
                    upiId: docsForm.upiId,
                    insurerPolicy: docsForm.insurerPolicy,
                    oilGrade: docsForm.oilGrade,
                    dailyEmi: docsForm.dailyEmi,
                    status: 'active',
                    salaryMonthly: 0,
                  });
                }

                try {
                  localStorage.setItem(
                    'mtc_rider_personal_profile_v1',
                    JSON.stringify({
                      licenseClass: docsForm.licenseClass,
                      city: docsForm.city,
                      bloodGroup: docsForm.bloodGroup,
                      emergencyContact: docsForm.emergencyContact,
                      upiId: docsForm.upiId,
                      insurerPolicy: docsForm.insurerPolicy,
                      oilGrade: docsForm.oilGrade,
                      dailyEmi: docsForm.dailyEmi,
                    })
                  );
                } catch {
                  // ignore
                }
                setForm((f) => ({ ...f, emiShare: docsForm.dailyEmi || f.emiShare }));

                if (onRefresh) await onRefresh();
                setDocsMode('edit');
                setDocsMsg(`Saved ${reg} (${docsForm.type}), DL (${docsForm.licenseNo.toUpperCase()} • ${docsForm.licenseClass}), Personal KYC & Insurance!`);
              } catch (err) {
                setDocsMsg(err instanceof Error ? err.message : 'Failed to save vehicle & license details.');
              }
            }}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 10 }}
          >
            {docsMode === 'edit' && vehicleOptions.length > 0 && (
              <label className="field">
                <span>Select Vehicle</span>
                <select
                  className="select"
                  value={docsForm.vehicleId}
                  onChange={(e) => {
                    const v = vehicleOptions.find((x) => x.id === e.target.value);
                    if (v) {
                      setDocsForm((f) => ({
                        ...f,
                        vehicleId: v.id,
                        registrationNo: v.registrationNo,
                        type: v.type,
                        makeModel: v.makeModel,
                        odometerKm: String(v.odometerKm),
                        insuranceExpiry: v.insuranceExpiry,
                        permitExpiry: v.permitExpiry,
                        fitnessExpiry: v.fitnessExpiry,
                      }));
                    }
                  }}
                >
                  {vehicleOptions.map((v) => (
                    <option key={v.id} value={v.id}>{v.registrationNo} ({v.type})</option>
                  ))}
                </select>
              </label>
            )}
            <label className="field">
              <span>Vehicle Number (Reg No)</span>
              <input
                id="rider-reg-input"
                className="input mono"
                required
                placeholder="TN-09-AB-1234"
                value={docsForm.registrationNo}
                onChange={(e) => setDocsForm({ ...docsForm, registrationNo: e.target.value.toUpperCase() })}
              />
            </label>
            <label className="field">
              <span>Vehicle Type</span>
              <select className="select" value={docsForm.type} onChange={(e) => setDocsForm({ ...docsForm, type: e.target.value })}>
                <option value="Bike / 2-Wheeler">Bike / 2-Wheeler</option>
                <option value="Scooter / EV">Scooter / EV</option>
                <option value="Auto / 3-Wheeler">Auto / 3-Wheeler</option>
                <option value="Taxi / Cab">Taxi / Cab</option>
              </select>
            </label>
            <label className="field">
              <span>Make &amp; Model</span>
              <input
                className="input"
                placeholder="e.g. Bajaj RE Auto / Dzire"
                value={docsForm.makeModel}
                onChange={(e) => setDocsForm({ ...docsForm, makeModel: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Current Odometer (KM)</span>
              <input
                type="number"
                className="input mono"
                value={docsForm.odometerKm}
                onChange={(e) => setDocsForm({ ...docsForm, odometerKm: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Driver / Owner Name</span>
              <input
                className="input"
                value={docsForm.driverName}
                onChange={(e) => setDocsForm({ ...docsForm, driverName: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Mobile Number</span>
              <input
                className="input mono"
                value={docsForm.driverPhone}
                onChange={(e) => setDocsForm({ ...docsForm, driverPhone: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Driving License No</span>
              <input
                id="rider-dl-input"
                className="input mono"
                placeholder="TN09-20210045123"
                value={docsForm.licenseNo}
                onChange={(e) => setDocsForm({ ...docsForm, licenseNo: e.target.value.toUpperCase() })}
              />
            </label>
            <label className="field">
              <span>License Expiry Date</span>
              <input
                type="date"
                className="input"
                value={docsForm.licenseExpiry}
                onChange={(e) => setDocsForm({ ...docsForm, licenseExpiry: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Insurance Expiry Date</span>
              <input
                id="rider-ins-input"
                type="date"
                className="input"
                value={docsForm.insuranceExpiry}
                onChange={(e) => setDocsForm({ ...docsForm, insuranceExpiry: e.target.value })}
              />
            </label>
            <label className="field">
              <span>PUC / Permit Expiry</span>
              <input
                type="date"
                className="input"
                value={docsForm.permitExpiry}
                onChange={(e) => setDocsForm({ ...docsForm, permitExpiry: e.target.value })}
              />
            </label>
            <label className="field">
              <span>DL Class / Badge</span>
              <select className="select" value={docsForm.licenseClass} onChange={(e) => setDocsForm({ ...docsForm, licenseClass: e.target.value })}>
                <option value="MCWG (Gear Bike)">MCWG (Gear Bike)</option>
                <option value="MCWOG (Scooter)">MCWOG (Scooter)</option>
                <option value="3W-NT / Auto">3W-NT / Auto</option>
                <option value="LMV (Taxi / Cab)">LMV (Taxi / Cab)</option>
                <option value="LMV-TR (Transport Badge)">LMV-TR (Transport Badge)</option>
              </select>
            </label>
            <label className="field">
              <span>City / Base Hub</span>
              <input className="input" value={docsForm.city} onChange={(e) => setDocsForm({ ...docsForm, city: e.target.value })} />
            </label>
            <label className="field">
              <span>Blood Group</span>
              <select className="select" value={docsForm.bloodGroup} onChange={(e) => setDocsForm({ ...docsForm, bloodGroup: e.target.value })}>
                {['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Emergency Contact</span>
              <input className="input" value={docsForm.emergencyContact} onChange={(e) => setDocsForm({ ...docsForm, emergencyContact: e.target.value })} />
            </label>
            <label className="field">
              <span>Payout UPI ID</span>
              <input className="input mono" value={docsForm.upiId} onChange={(e) => setDocsForm({ ...docsForm, upiId: e.target.value })} />
            </label>
            <label className="field">
              <span>Insurer &amp; Policy No</span>
              <input className="input mono" value={docsForm.insurerPolicy} onChange={(e) => setDocsForm({ ...docsForm, insurerPolicy: e.target.value })} />
            </label>
            <label className="field">
              <span>Oil Grade &amp; Service</span>
              <input className="input" value={docsForm.oilGrade} onChange={(e) => setDocsForm({ ...docsForm, oilGrade: e.target.value })} />
            </label>
            <label className="field">
              <span>Daily Vehicle EMI (₹)</span>
              <input type="number" className="input mono" value={docsForm.dailyEmi} onChange={(e) => setDocsForm({ ...docsForm, dailyEmi: e.target.value })} />
            </label>
            <label className="field">
              <span>RC / Fitness Expiry</span>
              <input
                type="date"
                className="input"
                value={docsForm.fitnessExpiry}
                onChange={(e) => setDocsForm({ ...docsForm, fitnessExpiry: e.target.value })}
              />
            </label>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6 }}>
              <button id="save-rider-docs-btn" type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                Save All Details
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => window.print()} title="Print Rider & Bike ID Card">
                <Printer size={15} />
              </button>
            </div>
          </form>

          <div
            style={{
              marginTop: 12,
              padding: '10px 12px',
              borderRadius: 8,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              fontSize: '0.8rem',
            }}
          >
            <span>
              <strong>Digital Rider Card:</strong> {docsForm.driverName} ({docsForm.bloodGroup}) • {docsForm.city} • Emergency: {docsForm.emergencyContact}
            </span>
            <span className="mono">
              {docsForm.registrationNo} • DL: {docsForm.licenseNo} ({docsForm.licenseClass}) • Policy: {docsForm.insurerPolicy}
            </span>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="rider-desktop-only" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 12 }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tExtra(lang, 'trueNetProfit')}</div>
          <strong className="num" style={{ fontSize: '1.35rem', color: trueNetProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {formatMoney(trueNetProfit, workspace.currency)}
          </strong>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span className="badge badge-success" style={{ fontSize: '0.72rem' }}>+ Net ₹{netPerKm} / km</span>
            <svg width="44" height="20" viewBox="0 0 44 20" fill="none" aria-hidden="true">
              <path d="M2 16 L12 12 L22 14 L32 7 L42 3" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tExtra(lang, 'cashVsWallet')}</div>
          <strong className="num" style={{ fontSize: '1.15rem', color: 'var(--accent)' }}>
            {formatMoney(totalCash, workspace.currency)} / {formatMoney(totalOnline, workspace.currency)}
          </strong>
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: 5 }}>
              Gross: {formatMoney(totalEarnings, workspace.currency)}
            </div>
            <div style={{ height: 5, borderRadius: 99, background: 'var(--bg-subtle)', overflow: 'hidden', display: 'flex' }}>
              <div style={{ width: `${totalEarnings > 0 ? Math.round((totalCash / totalEarnings) * 100) : 50}%`, background: '#3B82F6' }} />
            </div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tExtra(lang, 'ridesDistance')}</div>
          <strong className="num" style={{ fontSize: '1.2rem' }}>{totalRides} Rides • {totalKm.toLocaleString('en-IN')} km</strong>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
            Ride counting &nbsp;|&nbsp; Distance
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Commission &amp; EMI Share</div>
          <strong className="num" style={{ fontSize: '1.2rem', color: 'var(--warning)' }}>
            {formatMoney(totalCommission + totalEmi, workspace.currency)}
          </strong>
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: 5 }}>
              Comm: {formatMoney(totalCommission, workspace.currency)} • EMI: {formatMoney(totalEmi, workspace.currency)}
            </div>
            <div style={{ height: 5, borderRadius: 99, background: 'var(--bg-subtle)', overflow: 'hidden', display: 'flex' }}>
              <div style={{ width: `${totalCommission + totalEmi > 0 ? Math.round((totalCommission / (totalCommission + totalEmi)) * 100) : 50}%`, background: '#0EA5E9' }} />
              <div style={{ flex: 1, background: '#F59E0B' }} />
            </div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{tExtra(lang, 'fuelRepairs')}</div>
          <strong className="num" style={{ fontSize: '1.2rem' }}>{formatMoney(totalFuel + totalRepair, workspace.currency)}</strong>
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: 5 }}>
              Fuel: {formatMoney(totalFuel, workspace.currency)} • Repair: {formatMoney(totalRepair, workspace.currency)}
            </div>
            <div style={{ height: 5, borderRadius: 99, background: 'var(--bg-subtle)', overflow: 'hidden', display: 'flex' }}>
              <div style={{ width: `${totalFuel + totalRepair > 0 ? Math.round((totalFuel / (totalFuel + totalRepair)) * 100) : 65}%`, background: '#64748B' }} />
              <div style={{ flex: 1, background: '#EF4444' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Daily Entry Form */}
      <div id="rider-daily-entry-card" className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={16} /> Log Daily Rides, Cash/Wallet, Commission, EMI, Fuel &amp; Repair
          </h3>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Zap size={12} color="var(--accent)" /> 1-Tap Presets:
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setForm((f) => ({ ...f, platform: 'Rapido', ridesCount: '16', cashAmount: '650', onlineAmount: '520', commissionAmount: '140', dailyKm: '64', fuelLiters: '1.5', fuelAmount: '155' }))}
            >
              Rapido Shift
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setForm((f) => ({ ...f, platform: 'Uber', ridesCount: '14', cashAmount: '800', onlineAmount: '650', commissionAmount: '210', dailyKm: '72', fuelLiters: '1.8', fuelAmount: '185' }))}
            >
              Uber Shift
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setForm((f) => ({ ...f, fuelLiters: '2.9', fuelAmount: '300' }))}
            >
              Full Tank ₹300
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setForm((f) => ({ ...f, repairAmount: '450', repairNotes: 'Engine Oil Change' }))}
            >
              Oil Change ₹450
            </button>
          </div>
        </div>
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
                <th></th>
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
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        title={`Delete log ${l.logDate}`}
                        aria-label={`Delete log ${l.logDate}`}
                        onClick={async () => {
                          await deleteBikeLogDoc(l.id);
                          setLogs((prev) => prev.filter((item) => item.id !== l.id));
                          setMsg(`Deleted log for ${l.logDate}.`);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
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

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User as FirebaseUser } from 'firebase/auth';
import { LayoutDashboard, Truck, Route, Wallet, Settings, LogOut, Sparkles, ExternalLink, Radio, Smartphone, Palette, Bike, Languages, Bell, Menu, X, Plus } from 'lucide-react';
import { auth, googleProvider } from './firebase';
import { LANG_LABELS, TRANSLATIONS, type LangCode } from './i18n';
import {
  ensureWorkspace,
  getDemoData,
  loadAllWorkspaceData,
  setDemoActive,
  type CustomerDoc,
  type DriverDoc,
  type ExpenseDoc,
  type InvoiceDoc,
  type TripDoc,
  type VehicleDoc,
  type Workspace,
} from './crmStore';
import { BrandLogo3D } from './components/BrandLogo3D';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { AiCopilotDrawer } from './components/AiCopilotDrawer';
import { buildNotifications } from './utils/notifications';

const LandingPage = lazy(() => import('./components/LandingPage').then((m) => ({ default: m.LandingPage })));
const DashboardView = lazy(() => import('./components/DashboardView').then((m) => ({ default: m.DashboardView })));
const FleetView = lazy(() => import('./components/FleetView').then((m) => ({ default: m.FleetView })));
const TripsView = lazy(() => import('./components/TripsView').then((m) => ({ default: m.TripsView })));
const FinanceView = lazy(() => import('./components/FinanceView').then((m) => ({ default: m.FinanceView })));
const SaasSettingsView = lazy(() => import('./components/SaasSettingsView').then((m) => ({ default: m.SaasSettingsView })));
const AutomationHubView = lazy(() => import('./components/AutomationHubView').then((m) => ({ default: m.AutomationHubView })));
const DriverModeView = lazy(() => import('./components/DriverModeView').then((m) => ({ default: m.DriverModeView })));
const PersonalBikeView = lazy(() => import('./components/PersonalBikeView').then((m) => ({ default: m.PersonalBikeView })));
const AiAuditReportModal = lazy(() => import('./components/AiAuditReportModal').then((m) => ({ default: m.AiAuditReportModal })));

type TabKey = 'dashboard' | 'fleet' | 'trips' | 'finance' | 'bike' | 'rider-driver' | 'rider-settings' | 'automation' | 'driver' | 'settings';
type ThemeKey = 'light' | 'midnight' | 'ocean';
export type AppMode = 'rider' | 'fleet';

export function App() {
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [booting, setBooting] = useState(true);
  const [, setAppMode] = useState<AppMode>(() => {
    const param = new URLSearchParams(window.location.search).get('mode');
    if (param === 'rider' || param === 'fleet') return param;
    const saved = localStorage.getItem('mtcrm_app_mode');
    return saved === 'rider' ? 'rider' : 'fleet';
  });
  const [tab, setTab] = useState<TabKey>(() => {
    const param = new URLSearchParams(window.location.search).get('mode');
    if (param === 'rider') return 'bike';
    if (param === 'fleet') return 'dashboard';
    return localStorage.getItem('mtcrm_app_mode') === 'rider' ? 'bike' : 'dashboard';
  });
  const [branchFilter, setBranchFilter] = useState('All Branches');
  const [lang, setLang] = useState<LangCode>(() => {
    const saved = localStorage.getItem('mtcrm_lang') as LangCode | null;
    return saved && saved in LANG_LABELS ? saved : 'en';
  });
  const [theme, setTheme] = useState<ThemeKey>(() => {
    const saved = localStorage.getItem('mtcrm_theme');
    return saved === 'midnight' || saved === 'ocean' ? saved : 'light';
  });
  const [aiOpen, setAiOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [dismissedNotifs, setDismissedNotifs] = useState<string[]>([]);
  const [auditOpen, setAuditOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const preferredTypeRef = useRef<'individual' | 'company' | 'enterprise'>('individual');

  function switchAppMode(nextMode: AppMode) {
    setAppMode(nextMode);
    localStorage.setItem('mtcrm_app_mode', nextMode);
    setTab(nextMode === 'rider' ? 'bike' : 'dashboard');
    setMobileMoreOpen(false);
  }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mtcrm_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('mtcrm_lang', lang);
  }, [lang]);

  const t = TRANSLATIONS[lang];

  const [vehicles, setVehicles] = useState<VehicleDoc[]>([]);
  const [drivers, setDrivers] = useState<DriverDoc[]>([]);
  const [customers, setCustomers] = useState<CustomerDoc[]>([]);
  const [trips, setTrips] = useState<TripDoc[]>([]);
  const [expenses, setExpenses] = useState<ExpenseDoc[]>([]);
  const [invoices, setInvoices] = useState<InvoiceDoc[]>([]);

  const refreshData = useCallback(async (uid: string) => {
    const data = await loadAllWorkspaceData(uid);
    if (data.workspace) setWorkspace(data.workspace);
    setVehicles(data.vehicles);
    setDrivers(data.drivers);
    setCustomers(data.customers);
    setTrips(data.trips);
    setExpenses(data.expenses);
    setInvoices(data.invoices);
  }, []);

  const refreshDemoData = useCallback(() => {
    const data = getDemoData();
    setWorkspace(data.workspace);
    setVehicles(data.vehicles);
    setDrivers(data.drivers);
    setCustomers(data.customers);
    setTrips(data.trips);
    setExpenses(data.expenses);
    setInvoices(data.invoices);
  }, []);

  useEffect(() => {
    const bootTimer = window.setTimeout(() => setBooting(false), 4000);
    const unsub = onAuthStateChanged(auth, async (u) => {
      window.clearTimeout(bootTimer);
      setFbUser(u);
      if (!u) {
        setWorkspace(null);
        setBooting(false);
        return;
      }
      setDemoActive(false);
      setDemoMode(false);
      setAuthNotice('');
      try {
        const ws = await ensureWorkspace(u.uid, u.displayName || '', preferredTypeRef.current);
        setWorkspace(ws);
        await refreshData(u.uid);
      } catch (err) {
        console.error(err);
      } finally {
        setBooting(false);
      }
    });
    return () => {
      window.clearTimeout(bootTimer);
      unsub();
    };
  }, [refreshData]);

  function enterDemoMode(mode?: AppMode) {
    if (mode) switchAppMode(mode);
    setDemoActive(true);
    setDemoMode(true);
    setAuthNotice('');
    refreshDemoData();
  }

  async function handleGoogleSignInFromDemo() {
    setAuthNotice('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In popup was blocked in this embedded preview.';
      setAuthNotice(msg);
    }
  }

  async function handleLogout() {
    if (demoMode) {
      setDemoActive(false);
      setDemoMode(false);
      setWorkspace(null);
      return;
    }
    await signOut(auth);
  }

  const trackLr = new URLSearchParams(window.location.search).get('track');
  if (trackLr) {
    const demoMatch = getDemoData().trips.find((t) => t.lrNumber.toLowerCase() === trackLr.toLowerCase()) || trips.find((t) => t.lrNumber.toLowerCase() === trackLr.toLowerCase());
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: 'var(--bg-canvas)' }}>
        <div className="card" style={{ maxWidth: 520, width: '100%', padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <BrandLogo3D size={40} />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Live Consignment Tracking</h2>
              <div className="mono" style={{ fontSize: '0.82rem', color: 'var(--accent)', fontWeight: 700 }}>{trackLr}</div>
            </div>
          </div>
          {demoMatch ? (
            <div style={{ display: 'grid', gap: 10, fontSize: '0.88rem', marginBottom: 16 }}>
              <div><strong>Route:</strong> {demoMatch.origin} → {demoMatch.destination}</div>
              <div><strong>Vehicle:</strong> <span className="mono">{demoMatch.registrationNo}</span> ({demoMatch.driverName})</div>
              <div><strong>Status:</strong> <span className="badge badge-info">{demoMatch.status.replace('_', ' ').toUpperCase()}</span> • POD: <strong>{demoMatch.podStatus.toUpperCase()}</strong></div>
              {demoMatch.ewayBillNo && <div><strong>E-Way Bill:</strong> <span className="mono">{demoMatch.ewayBillNo}</span></div>}
            </div>
          ) : (
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Consignment <strong>{trackLr}</strong> is active on RouteLedger. Contact dispatch for live GPS coordinates.
            </p>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const u = new URL(window.location.href);
              u.searchParams.delete('track');
              window.location.href = u.toString();
            }}
          >
            Open Full RouteLedger
          </button>
        </div>
      </div>
    );
  }

  if (booting) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-secondary)' }}>
        Connecting to Google Cloud Firestore...
      </div>
    );
  }

  if ((!fbUser && !demoMode) || !workspace) {
    return (
      <Suspense fallback={<div className="splash-screen">Loading RouteLedger...</div>}>
        <LandingPage
          onPreferredTypeSelected={(tType) => {
            preferredTypeRef.current = tType;
            switchAppMode(tType === 'individual' ? 'rider' : 'fleet');
          }}
          onOpenDemo={(mode) => enterDemoMode(mode)}
          lang={lang}
          onLangChange={setLang}
        />
      </Suspense>
    );
  }

  const activeUid = fbUser?.uid || 'demo';

  const isRiderVehicle = (v: VehicleDoc) => /bike|2-wheeler|scooter|auto|taxi|cab/i.test(v.type || '');
  const riderVehicles = vehicles.filter(isRiderVehicle);
  const fleetVehicles = vehicles.filter((v) => !isRiderVehicle(v));
  const riderVehicleNums = new Set(riderVehicles.map((v) => v.registrationNo));
  const riderDriverIds = new Set(riderVehicles.map((v) => v.assignedDriverId).filter(Boolean));
  const riderDrivers = drivers.filter(
    (d) =>
      riderDriverIds.has(d.id) ||
      /rider|cab|taxi|auto|bike/i.test(`${d.licenseClass || ''} ${d.name || ''}`)
  );
  const fleetDrivers = drivers.filter((d) => !riderDrivers.some((rd) => rd.id === d.id));
  const isRiderTripOrExp = (vehNum?: string, ref?: string) =>
    Boolean((vehNum && riderVehicleNums.has(vehNum)) || /^(CAB|BIKE|AUTO)-/i.test(ref || ''));
  const riderTrips = trips.filter((tr) => isRiderTripOrExp(tr.registrationNo, tr.lrNumber));
  const fleetTrips = trips.filter((tr) => !isRiderTripOrExp(tr.registrationNo, tr.lrNumber));
  const fleetExpenses = expenses.filter((ex) => !isRiderTripOrExp(ex.registrationNo, ex.lrNumber || ex.description));

  const isRiderSection = tab === 'bike' || tab === 'rider-driver' || tab === 'rider-settings';
  const activeNotifMode: 'rider' | 'fleet' = isRiderSection ? 'rider' : 'fleet';
  const activeVehiclesForAlerts = isRiderSection ? riderVehicles : fleetVehicles;
  const activeTripsForAlerts = isRiderSection ? riderTrips : fleetTrips;

  const riderNavItems: Array<{ key: TabKey; label: string; mobileLabel: string; icon: typeof LayoutDashboard }> = [
    { key: 'bike', label: t.navBike, mobileLabel: 'Log', icon: Bike },
    { key: 'rider-driver', label: 'Rider Mobile & OCR', mobileLabel: 'Scan OCR', icon: Smartphone },
    { key: 'rider-settings', label: 'Rider SaaS & Setup', mobileLabel: 'Plans', icon: Settings },
  ];

  const fleetNavItems: Array<{ key: TabKey; label: string; mobileLabel: string; icon: typeof LayoutDashboard }> = [
    { key: 'dashboard', label: t.navDashboard, mobileLabel: 'Home', icon: LayoutDashboard },
    { key: 'fleet', label: t.navFleet, mobileLabel: 'Fleet', icon: Truck },
    { key: 'trips', label: t.navTrips, mobileLabel: 'Trips', icon: Route },
    { key: 'finance', label: t.navFinance, mobileLabel: 'Bills', icon: Wallet },
    { key: 'automation', label: t.navAutomation, mobileLabel: 'GPS', icon: Radio },
    { key: 'driver', label: t.navDriver, mobileLabel: 'Driver', icon: Smartphone },
    { key: 'settings', label: t.navSettings, mobileLabel: 'Setup', icon: Settings },
  ];

  const quotaPct = Math.min(100, Math.round((vehicles.length / Math.max(1, workspace.maxVehicles)) * 100));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <BrandLogo3D size={34} />
          <div className="sidebar-brand-text">
            <strong>
              RouteLedger <span className="rl-pro-pill">v3.0 Pro</span>
            </strong>
            <span className="sub">{workspace.businessType.toUpperCase()} • {workspace.plan.toUpperCase()}</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Navigation">
          <div
            id="sidebar-section-rider"
            style={{
              padding: '6px 10px 4px',
              fontSize: '0.68rem',
              fontWeight: 800,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
            }}
          >
            Rider &amp; Taxi Operators
          </div>
          {riderNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                id={`nav-${item.key}`}
                type="button"
                className={`nav-item ${tab === item.key ? 'active' : ''}`}
                onClick={() => setTab(item.key)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div
            id="sidebar-section-fleet"
            style={{
              margin: '10px 8px 4px',
              padding: '10px 2px 4px',
              borderTop: '1px solid var(--border-subtle)',
              fontSize: '0.68rem',
              fontWeight: 800,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
            }}
          >
            Trucks &amp; Transport
          </div>
          {fleetNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                id={`nav-${item.key}`}
                type="button"
                className={`nav-item ${tab === item.key ? 'active' : ''}`}
                onClick={() => setTab(item.key)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="quota-pill">
            <div className="quota-pill-row">
              <span>Vehicle Quota</span>
              <strong className="mono">{vehicles.length}/{workspace.maxVehicles}</strong>
            </div>
            <div className="quota-bar">
              <div className="quota-bar-fill" style={{ width: `${quotaPct}%` }} />
            </div>
          </div>

          <button id="logout-btn" type="button" className="nav-item" onClick={handleLogout}>
            <LogOut size={17} />
            <span>{demoMode ? 'Exit Demo' : `Sign Out (${(fbUser?.displayName || 'User').split(' ')[0]})`}</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <h1>
              {workspace.name}{' '}
              {demoMode && (
                <span className="badge badge-info" style={{ fontSize: '0.68rem', verticalAlign: 'middle', marginLeft: 4 }}>
                  Demo
                </span>
              )}
            </h1>
            <p>
              {demoMode ? 'Interactive Demo Mode' : fbUser?.displayName || fbUser?.email}
              {!isRiderSection ? ` • ${branchFilter}` : ' • Rider & Taxi Operators'}
              {' • '}
              <span style={{ color: 'var(--success)', fontWeight: 700 }}>● Live Updates Enabled</span>
            </p>
          </div>
          <div className="topbar-actions">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <Languages size={14} />
              <select
                id="lang-switcher"
                aria-label="Language"
                className="select"
                style={{ padding: '4px 8px', fontSize: '0.78rem', width: 'auto' }}
                value={lang}
                onChange={(e) => setLang(e.target.value as LangCode)}
              >
                {(Object.keys(LANG_LABELS) as LangCode[]).map((code) => (
                  <option key={code} value={code}>{LANG_LABELS[code]}</option>
                ))}
              </select>
            </label>
            {!isRiderSection && (
              <select
                id="branch-filter"
                aria-label="Branch Filter"
                className="select"
                style={{ padding: '4px 8px', fontSize: '0.78rem', width: 'auto' }}
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
              >
                <option value="All Branches">All Branches</option>
                <option value="Mumbai HQ">Mumbai HQ</option>
                <option value="Pune Hub">Pune Hub</option>
                <option value="Ahmedabad Hub">Ahmedabad Hub</option>
                <option value="Bengaluru Hub">Bengaluru Hub</option>
              </select>
            )}
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <Palette size={14} />
              <select
                id="theme-switcher"
                aria-label="Application Theme"
                className="select"
                style={{ padding: '4px 8px', fontSize: '0.78rem', width: 'auto' }}
                value={theme}
                onChange={(e) => setTheme(e.target.value as ThemeKey)}
              >
                <option value="light">Daylight</option>
                <option value="midnight">Midnight Dark</option>
                <option value="ocean">Ocean Logistics</option>
              </select>
            </label>
            {demoMode && (
              <button type="button" className="btn btn-primary btn-sm" onClick={handleGoogleSignInFromDemo}>
                Sign In with Google to Save
              </button>
            )}
            <button
              id="open-notifications-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setNotifOpen(true)}
              style={{ position: 'relative' }}
              title="Notifications & Pending Items"
            >
              <Bell size={15} />
              <span>Alerts ({buildNotifications(workspace, activeVehiclesForAlerts, activeTripsForAlerts, invoices, activeNotifMode).filter((i) => !dismissedNotifs.includes(i.id)).length})</span>
            </button>
            <button id="open-ai-copilot-btn" type="button" className="ai-trigger-btn" onClick={() => setAiOpen(true)}>
              <Sparkles size={15} /> {t.askCopilot}
            </button>
            <span className="platform-chip">{demoMode ? 'Demo Preview' : 'Cloud Firestore • Live'}</span>
          </div>
        </header>

        <main className="content">
          {authNotice && (
            <div className="alert alert-info" role="alert" style={{ marginBottom: 16 }}>
              <div>
                <strong>Google Sign-In popup blocked in embedded preview:</strong> {authNotice}{' '}
                <a href={window.location.href} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                  Open in Browser to Sign In <ExternalLink size={13} style={{ verticalAlign: 'middle' }} />
                </a>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAuthNotice('')}>Dismiss</button>
            </div>
          )}
          {tab === 'dashboard' && (
            <DashboardView
              workspace={workspace}
              vehicles={fleetVehicles}
              trips={fleetTrips}
              expenses={fleetExpenses}
              invoices={invoices}
              onNavigate={(t) => setTab(t as TabKey)}
              onOpenCopilot={() => setAiOpen(true)}
              onOpenAudit={() => setAuditOpen(true)}
            />
          )}
          <Suspense fallback={<div className="card">Loading module...</div>}>
            {tab === 'fleet' && (
              <FleetView
                uid={activeUid}
                workspace={workspace}
                vehicles={fleetVehicles}
                drivers={fleetDrivers}
                trips={fleetTrips}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
                onNavigatePlans={() => setTab('settings')}
              />
            )}
            {tab === 'trips' && (
              <TripsView
                uid={activeUid}
                workspace={workspace}
                trips={fleetTrips}
                vehicles={fleetVehicles}
                drivers={fleetDrivers}
                customers={customers}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
              />
            )}
            {tab === 'finance' && (
              <FinanceView
                uid={activeUid}
                workspace={workspace}
                invoices={invoices}
                expenses={fleetExpenses}
                customers={customers}
                vehicles={fleetVehicles}
                trips={fleetTrips}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
              />
            )}
            {tab === 'bike' && (
              <PersonalBikeView
                uid={activeUid}
                workspace={workspace}
                vehicles={riderVehicles}
                drivers={riderDrivers}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
                lang={lang}
              />
            )}
            {tab === 'rider-driver' && (
              <DriverModeView
                uid={activeUid}
                trips={riderTrips}
                vehicles={riderVehicles}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
                mode="rider"
              />
            )}
            {tab === 'rider-settings' && (
              <SaasSettingsView
                workspace={workspace}
                vehicleCount={riderVehicles.length}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
                onExportBackup={() => {
                  const snapshot = {
                    exportedAt: new Date().toISOString(),
                    category: 'Rider & Taxi Operators',
                    workspace: { id: workspace.id, name: workspace.name, plan: workspace.plan, maxVehicles: workspace.maxVehicles },
                    vehicles: riderVehicles,
                    drivers: riderDrivers,
                    trips: riderTrips,
                  };
                  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `MyTransportCRM-Rider-Backup-${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                mode="rider"
              />
            )}
            {tab === 'automation' && (
              <AutomationHubView
                uid={activeUid}
                workspace={workspace}
                vehicles={fleetVehicles}
                trips={fleetTrips}
                invoices={invoices}
                customers={customers}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
              />
            )}
            {tab === 'driver' && (
              <DriverModeView
                uid={activeUid}
                trips={fleetTrips}
                vehicles={fleetVehicles}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
                mode="fleet"
              />
            )}
            {tab === 'settings' && (
              <SaasSettingsView
                workspace={workspace}
                vehicleCount={fleetVehicles.length}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
                onExportBackup={() => {
                  const snapshot = {
                    exportedAt: new Date().toISOString(),
                    workspace,
                    vehicles,
                    drivers,
                    customers,
                    trips,
                    expenses,
                    invoices,
                  };
                  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `MyTransportCRM-Backup-${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                mode="fleet"
              />
            )}
          </Suspense>
        </main>
      </div>

      <AiCopilotDrawer
        key={activeNotifMode}
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        onNavigate={(t) => setTab(t as TabKey)}
        onOpenAudit={() => setAuditOpen(true)}
        workspace={workspace}
        vehicles={activeVehiclesForAlerts}
        trips={activeTripsForAlerts}
        expenses={isRiderSection ? [] : fleetExpenses}
        invoices={invoices}
        mode={activeNotifMode}
        lang={lang}
        uid={activeUid}
      />

      <NotificationsDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        onNavigate={(tTab) => setTab(tTab)}
        workspace={workspace}
        vehicles={activeVehiclesForAlerts}
        trips={activeTripsForAlerts}
        invoices={invoices}
        dismissedIds={dismissedNotifs}
        onDismiss={(id) => setDismissedNotifs((prev) => [...prev, id])}
        onDismissAll={(ids) => setDismissedNotifs((prev) => [...prev, ...ids])}
        lang={lang}
        mode={activeNotifMode}
      />

      <Suspense fallback={null}>
        {auditOpen && (
          <AiAuditReportModal
            open={auditOpen}
            onClose={() => setAuditOpen(false)}
            workspace={workspace}
            vehicles={fleetVehicles}
            drivers={fleetDrivers}
            customers={customers}
            trips={fleetTrips}
            expenses={fleetExpenses}
            invoices={invoices}
          />
        )}
      </Suspense>

      {mobileMoreOpen && (
        <div
          className="modal-backdrop"
          style={{ alignItems: 'flex-end', padding: 0, zIndex: 45 }}
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: 0,
              padding: '18px 16px 84px',
              display: 'grid',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <strong>More Tools &amp; Workspace Switch</strong>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMobileMoreOpen(false)} aria-label="Close More menu">
                <X size={16} />
              </button>
            </div>
            {fleetNavItems.slice(4).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`btn ${tab === item.key ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    setTab(item.key);
                    setMobileMoreOpen(false);
                  }}
                >
                  <Icon size={17} /> {item.label}
                </button>
              );
            })}
            <button
              type="button"
              className="btn btn-secondary"
              style={{ justifyContent: 'flex-start', borderColor: 'var(--accent)', color: 'var(--accent)' }}
              onClick={() => switchAppMode('rider')}
            >
              <Bike size={17} /> Switch to Rider &amp; Taxi Mode
            </button>
          </div>
        </div>
      )}

      <nav className="mobile-nav" aria-label="Mobile Navigation">
        {isRiderSection ? (
          <>
            {riderNavItems.slice(0, 2).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`mobile-nav-btn ${tab === item.key ? 'active' : ''}`}
                  onClick={() => setTab(item.key)}
                >
                  <Icon size={18} />
                  <span>{item.mobileLabel}</span>
                </button>
              );
            })}
            <button
              id="mobile-add-entry-fab"
              type="button"
              className="mobile-nav-fab"
              aria-label="Add Ride or Fuel Expense"
              title="Add Ride or Fuel Expense"
              onClick={() => {
                setTab('bike');
                window.setTimeout(() => {
                  window.dispatchEvent(new CustomEvent('rl-open-rider-add'));
                }, 80);
              }}
            >
              <Plus size={22} />
            </button>
            {riderNavItems.slice(2).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`mobile-nav-btn ${tab === item.key ? 'active' : ''}`}
                  onClick={() => setTab(item.key)}
                >
                  <Icon size={18} />
                  <span>{item.mobileLabel}</span>
                </button>
              );
            })}
            <button
              type="button"
              className="mobile-nav-btn"
              onClick={() => switchAppMode('fleet')}
              title="Switch to Trucks & Transport"
            >
              <Truck size={18} />
              <span>Trucks</span>
            </button>
          </>
        ) : (
          <>
            {fleetNavItems.slice(0, 4).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`mobile-nav-btn ${tab === item.key ? 'active' : ''}`}
                  onClick={() => {
                    setTab(item.key);
                    setMobileMoreOpen(false);
                  }}
                >
                  <Icon size={18} />
                  <span>{item.mobileLabel}</span>
                </button>
              );
            })}
            <button
              type="button"
              className={`mobile-nav-btn ${mobileMoreOpen || tab === 'automation' || tab === 'driver' || tab === 'settings' ? 'active' : ''}`}
              onClick={() => setMobileMoreOpen((v) => !v)}
            >
              <Menu size={18} />
              <span>More</span>
            </button>
          </>
        )}
      </nav>
    </div>
  );
}

export default App;

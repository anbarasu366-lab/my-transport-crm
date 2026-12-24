import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User as FirebaseUser } from 'firebase/auth';
import { LayoutDashboard, Truck, Route, Wallet, Settings, LogOut, Sparkles, ExternalLink, Radio, Smartphone, Palette } from 'lucide-react';
import { auth, googleProvider } from './firebase';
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
import { LandingPage } from './components/LandingPage';
import { DashboardView } from './components/DashboardView';
import { AiCopilotDrawer } from './components/AiCopilotDrawer';
import { FleetView } from './components/FleetView';
import { TripsView } from './components/TripsView';
import { FinanceView } from './components/FinanceView';
import { SaasSettingsView } from './components/SaasSettingsView';
import { AutomationHubView } from './components/AutomationHubView';
import { DriverModeView } from './components/DriverModeView';

const AiAuditReportModal = lazy(() => import('./components/AiAuditReportModal').then((m) => ({ default: m.AiAuditReportModal })));

type TabKey = 'dashboard' | 'fleet' | 'trips' | 'finance' | 'automation' | 'driver' | 'settings';
type ThemeKey = 'light' | 'midnight' | 'ocean';

export function App() {
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [booting, setBooting] = useState(true);
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [theme, setTheme] = useState<ThemeKey>(() => {
    const saved = localStorage.getItem('mtcrm_theme');
    return saved === 'midnight' || saved === 'ocean' ? saved : 'light';
  });
  const [aiOpen, setAiOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const preferredTypeRef = useRef<'individual' | 'company' | 'enterprise'>('individual');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mtcrm_theme', theme);
  }, [theme]);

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
    const unsub = onAuthStateChanged(auth, async (u) => {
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
    return () => unsub();
  }, [refreshData]);

  function enterDemoMode() {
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

  if (booting) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-secondary)' }}>
        Connecting to Google Cloud Firestore...
      </div>
    );
  }

  if ((!fbUser && !demoMode) || !workspace) {
    return (
      <LandingPage
        onPreferredTypeSelected={(t) => {
          preferredTypeRef.current = t;
        }}
        onOpenDemo={enterDemoMode}
      />
    );
  }

  const activeUid = fbUser?.uid || 'demo';

  const navItems: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard }> = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'fleet', label: 'Fleet & Drivers', icon: Truck },
    { key: 'trips', label: 'Dispatch & LR', icon: Route },
    { key: 'finance', label: 'Finance & GST', icon: Wallet },
    { key: 'automation', label: 'GPS, FASTag & WA', icon: Radio },
    { key: 'driver', label: 'Driver Mode', icon: Smartphone },
    { key: 'settings', label: 'SaaS & Setup', icon: Settings },
  ];

  const quotaPct = Math.min(100, Math.round((vehicles.length / Math.max(1, workspace.maxVehicles)) * 100));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="auth-brand-mark">
            <Truck size={19} />
          </div>
          <div className="sidebar-brand-text">
            <strong>My Transport CRM</strong>
            <span>{workspace.businessType.toUpperCase()} • {workspace.plan.toUpperCase()}</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Navigation">
          {navItems.map((item) => {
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
            <h1>{workspace.name}</h1>
            <p>
              {demoMode ? 'Interactive Demo Mode' : fbUser?.displayName || fbUser?.email} • {navItems.find((n) => n.key === tab)?.label}
            </p>
          </div>
          <div className="topbar-actions">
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
            <button id="open-ai-copilot-btn" type="button" className="ai-trigger-btn" onClick={() => setAiOpen(true)}>
              <Sparkles size={15} /> Ask AI Copilot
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
              vehicles={vehicles}
              trips={trips}
              expenses={expenses}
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
                vehicles={vehicles}
                drivers={drivers}
                trips={trips}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
                onNavigatePlans={() => setTab('settings')}
              />
            )}
            {tab === 'trips' && (
              <TripsView
                uid={activeUid}
                workspace={workspace}
                trips={trips}
                vehicles={vehicles}
                drivers={drivers}
                customers={customers}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
              />
            )}
            {tab === 'finance' && (
              <FinanceView
                uid={activeUid}
                workspace={workspace}
                invoices={invoices}
                expenses={expenses}
                customers={customers}
                vehicles={vehicles}
                trips={trips}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
              />
            )}
            {tab === 'automation' && (
              <AutomationHubView
                uid={activeUid}
                workspace={workspace}
                vehicles={vehicles}
                trips={trips}
                invoices={invoices}
                customers={customers}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
              />
            )}
            {tab === 'driver' && (
              <DriverModeView
                uid={activeUid}
                trips={trips}
                vehicles={vehicles}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
              />
            )}
            {tab === 'settings' && (
              <SaasSettingsView
                workspace={workspace}
                vehicleCount={vehicles.length}
                onRefresh={() => (demoMode ? refreshDemoData() : refreshData(activeUid))}
              />
            )}
          </Suspense>
        </main>
      </div>

      <AiCopilotDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        onNavigate={(t) => setTab(t as TabKey)}
        onOpenAudit={() => setAuditOpen(true)}
        workspace={workspace}
        vehicles={vehicles}
        trips={trips}
        expenses={expenses}
        invoices={invoices}
      />

      <Suspense fallback={null}>
        {auditOpen && (
          <AiAuditReportModal
            open={auditOpen}
            onClose={() => setAuditOpen(false)}
            workspace={workspace}
            vehicles={vehicles}
            drivers={drivers}
            customers={customers}
            trips={trips}
            expenses={expenses}
            invoices={invoices}
          />
        )}
      </Suspense>

      <nav className="mobile-nav" aria-label="Mobile Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              className={`mobile-nav-btn ${tab === item.key ? 'active' : ''}`}
              onClick={() => setTab(item.key)}
            >
              <Icon size={18} />
              <span>{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;

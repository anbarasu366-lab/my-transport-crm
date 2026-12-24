import { useCallback, useEffect, useState } from 'react';
import { LayoutDashboard, Truck, Route, Wallet, Settings, LogOut, Sparkles } from 'lucide-react';
import { apiFetch, getToken, setToken, type PlanInfo, type Tenant, type User } from './api';
import { LandingPage } from './components/LandingPage';
import { DashboardView, type AiInsight, type DashboardData } from './components/DashboardView';
import { FleetView, type Driver, type Vehicle } from './components/FleetView';
import { TripsView, type Customer, type Trip } from './components/TripsView';
import { FinanceView, type Expense, type Invoice } from './components/FinanceView';
import { SaasSettingsView } from './components/SaasSettingsView';
import { AiCopilotDrawer } from './components/AiCopilotDrawer';

type TabKey = 'dashboard' | 'fleet' | 'trips' | 'finance' | 'settings';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [plans, setPlans] = useState<Record<string, PlanInfo>>({});
  const [booting, setBooting] = useState(() => Boolean(getToken()));
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [aiOpen, setAiOpen] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [aiInsights, setAiInsights] = useState<AiInsight[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [team, setTeam] = useState<User[]>([]);

  const loadWorkspaceData = useCallback(async () => {
    const [dRes, aiRes, vRes, drRes, cRes, trRes, exRes, invRes, tRes] = await Promise.all([
      apiFetch<DashboardData>('/api/dashboard'),
      apiFetch<{ insights: AiInsight[] }>('/api/ai/insights'),
      apiFetch<{ vehicles: Vehicle[] }>('/api/vehicles'),
      apiFetch<{ drivers: Driver[] }>('/api/drivers'),
      apiFetch<{ customers: Customer[] }>('/api/customers'),
      apiFetch<{ trips: Trip[] }>('/api/trips'),
      apiFetch<{ expenses: Expense[] }>('/api/expenses'),
      apiFetch<{ invoices: Invoice[] }>('/api/invoices'),
      apiFetch<{ users: User[] }>('/api/team'),
    ]);
    setDashboard(dRes);
    setAiInsights(aiRes.insights);
    setTenant(dRes.tenant);
    setVehicles(vRes.vehicles);
    setDrivers(drRes.drivers);
    setCustomers(cRes.customers);
    setTrips(trRes.trips);
    setExpenses(exRes.expenses);
    setInvoices(invRes.invoices);
    setTeam(tRes.users);
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      return;
    }
    apiFetch<{ user: User; tenant: Tenant; plans: Record<string, PlanInfo> }>('/api/auth/me')
      .then(async (res) => {
        setUser(res.user);
        setTenant(res.tenant);
        setPlans(res.plans);
        await loadWorkspaceData();
      })
      .catch(() => {
        setToken(null);
      })
      .finally(() => setBooting(false));
  }, [loadWorkspaceData]);

  async function handleAuthenticated(u: User, t: Tenant) {
    setUser(u);
    setTenant(t);
    const pRes = await apiFetch<{ plans: Record<string, PlanInfo> }>('/api/plans');
    setPlans(pRes.plans);
    await loadWorkspaceData();
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
    setTenant(null);
    setDashboard(null);
  }

  if (booting) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-secondary)' }}>
        Loading My Transport CRM...
      </div>
    );
  }

  if (!user || !tenant) {
    return <LandingPage onAuthenticated={handleAuthenticated} />;
  }

  const navItems: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard }> = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'fleet', label: 'Fleet & Drivers', icon: Truck },
    { key: 'trips', label: 'Dispatch & LR', icon: Route },
    { key: 'finance', label: 'Finance & GST', icon: Wallet },
    { key: 'settings', label: 'SaaS & Setup', icon: Settings },
  ];

  const quotaPct = Math.min(100, Math.round((vehicles.length / Math.max(1, tenant.max_vehicles)) * 100));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="auth-brand-mark">
            <Truck size={19} />
          </div>
          <div className="sidebar-brand-text">
            <strong>My Transport CRM</strong>
            <span>{tenant.business_type.toUpperCase()} • {tenant.plan.toUpperCase()}</span>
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
              <strong className="mono">
                {vehicles.length}/{tenant.max_vehicles}
              </strong>
            </div>
            <div className="quota-bar">
              <div className="quota-bar-fill" style={{ width: `${quotaPct}%` }} />
            </div>
          </div>

          <button id="logout-btn" type="button" className="nav-item" onClick={handleLogout}>
            <LogOut size={17} />
            <span>Sign Out ({user.name.split(' ')[0]})</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <h1>{tenant.name}</h1>
            <p>
              {user.name} ({user.role}) • {navItems.find((n) => n.key === tab)?.label}
            </p>
          </div>
          <div className="topbar-actions">
            <button id="open-ai-copilot-btn" type="button" className="ai-trigger-btn" onClick={() => setAiOpen(true)}>
              <Sparkles size={15} /> Ask AI Copilot
            </button>
            <span className="platform-chip">Web • Windows • Android</span>
          </div>
        </header>

        <main className="content">
          {tab === 'dashboard' && dashboard && (
            <DashboardView
              data={dashboard}
              insights={aiInsights}
              onNavigate={(t) => setTab(t as TabKey)}
              onOpenCopilot={() => setAiOpen(true)}
            />
          )}
          {tab === 'fleet' && (
            <FleetView
              tenant={tenant}
              vehicles={vehicles}
              drivers={drivers}
              onRefresh={loadWorkspaceData}
              onNavigatePlans={() => setTab('settings')}
            />
          )}
          {tab === 'trips' && (
            <TripsView
              tenant={tenant}
              trips={trips}
              vehicles={vehicles}
              drivers={drivers}
              customers={customers}
              onRefresh={loadWorkspaceData}
            />
          )}
          {tab === 'finance' && (
            <FinanceView
              tenant={tenant}
              invoices={invoices}
              expenses={expenses}
              customers={customers}
              vehicles={vehicles}
              trips={trips}
              onRefresh={loadWorkspaceData}
            />
          )}
          {tab === 'settings' && (
            <SaasSettingsView
              tenant={tenant}
              plans={plans}
              team={team}
              vehicleCount={vehicles.length}
              onRefresh={loadWorkspaceData}
            />
          )}
        </main>
      </div>

      <AiCopilotDrawer open={aiOpen} onClose={() => setAiOpen(false)} onNavigate={(t) => setTab(t as TabKey)} />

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

import { useState } from 'react';
import {
  Truck,
  Route,
  Receipt,
  Sparkles,
  ShieldCheck,
  Globe,
  Laptop,
  Smartphone,
  ArrowRight,
  Check,
  X,
} from 'lucide-react';
import { apiFetch, setToken, type Tenant, type User } from '../api';

interface LandingPageProps {
  onAuthenticated: (user: User, tenant: Tenant) => void;
}

export function LandingPage({ onAuthenticated }: LandingPageProps) {
  const [authModal, setAuthModal] = useState<'login' | 'register' | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [businessType, setBusinessType] = useState<'individual' | 'company' | 'enterprise'>('individual');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (authModal === 'login') {
        const res = await apiFetch<{ token: string; user: User; tenant: Tenant }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setToken(res.token);
        onAuthenticated(res.user, res.tenant);
      } else {
        const plan = businessType === 'company' ? 'growth' : businessType === 'enterprise' ? 'enterprise' : 'starter';
        const res = await apiFetch<{ token: string; user: User; tenant: Tenant }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password, companyName, businessType, plan, phone }),
        });
        setToken(res.token);
        onAuthenticated(res.user, res.tenant);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  async function quickDemoLogin(demoEmail: string) {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User; tenant: Tenant }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: 'demo1234' }),
      });
      setToken(res.token);
      onAuthenticated(res.user, res.tenant);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
      setAuthModal('login');
    } finally {
      setLoading(false);
    }
  }

  function openRegisterWithType(type: 'individual' | 'company' | 'enterprise') {
    setBusinessType(type);
    setError('');
    setAuthModal('register');
  }

  return (
    <div className="fp-root">
      {/* Top Navbar */}
      <header className="fp-nav">
        <div className="fp-container fp-nav-inner">
          <div className="fp-brand">
            <div className="auth-brand-mark">
              <Truck size={19} />
            </div>
            <span>My Transport CRM</span>
          </div>

          <nav className="fp-nav-links" aria-label="Landing Navigation">
            <a href="#features">Features</a>
            <a href="#plans">Fleet Plans</a>
            <a href="#platforms">Platforms</a>
            <a href="#demos">Live Demo</a>
          </nav>

          <div className="fp-nav-actions">
            <button
              id="fp-signin-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setError('');
                setAuthModal('login');
              }}
            >
              Sign In
            </button>
            <button
              id="fp-getstarted-btn"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openRegisterWithType('individual')}
            >
              Start Free <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="fp-hero">
        <div className="fp-container fp-hero-grid">
          <div>
            <h1>One transport command center from 1 truck to 500+ fleets.</h1>
            <p className="fp-hero-sub">
              Manage vehicles, drivers, Lorry Receipts (LR), fuel &amp; toll expenses, GST invoicing, and AI fleet
              intelligence in one unified workspace across Web, Windows, and Android.
            </p>
            <div className="fp-hero-ctas">
              <button
                id="hero-start-btn"
                type="button"
                className="btn btn-primary"
                onClick={() => openRegisterWithType('individual')}
              >
                Create Free Workspace <ArrowRight size={16} />
              </button>
              <a href="#demos" className="btn btn-secondary">
                Try Instant Demo
              </a>
            </div>
            <div className="fp-hero-meta">
              <span>
                <ShieldCheck size={15} /> Minimum 1 vehicle • Multi-tenant isolated
              </span>
              <span>•</span>
              <span>Web + Windows (.exe) + Android (.apk)</span>
            </div>
          </div>

          {/* Live Product Snapshot Card */}
          <div className="fp-preview-card">
            <div className="fp-preview-head">
              <div>
                <strong>Bharat Express Logistics Pvt Ltd</strong>
                <span>Growth Plan • 5 / 50 Vehicles</span>
              </div>
              <span className="badge badge-info">
                <Sparkles size={12} /> AI Copilot Ready
              </span>
            </div>

            <div className="fp-preview-kpis">
              <div className="fp-preview-kpi">
                <span>Freight Revenue</span>
                <strong>₹2,80,000</strong>
              </div>
              <div className="fp-preview-kpi">
                <span>Net Margin</span>
                <strong style={{ color: 'var(--success)' }}>₹2,24,350 (80%)</strong>
              </div>
              <div className="fp-preview-kpi">
                <span>Active Dispatches</span>
                <strong>2 On Road</strong>
              </div>
              <div className="fp-preview-kpi">
                <span>Receivables Due</span>
                <strong>₹1,53,500</strong>
              </div>
            </div>

            <div className="fp-preview-ai">
              <Sparkles size={15} color="var(--accent)" />
              <span>
                <strong>AI Insight:</strong> 2 vehicles (MH-46-AF-3301, GJ-05-BX-4410) are ready for dispatch.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="fp-section">
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Everything transport owners &amp; dispatchers need</h2>
            <p>Built for speed on the road and precision in the office—with automatic GST billing and status sync.</p>
          </div>

          <div className="fp-features-grid">
            <div className="card">
              <div className="ai-badge-icon" style={{ marginBottom: 12 }}>
                <Truck size={18} />
              </div>
              <h3 className="fp-card-title">Fleet &amp; Driver Compliance</h3>
              <p className="fp-card-text">
                Track registration, capacity, odometer, assigned drivers, and 60-day insurance, permit, and fitness
                expiry alerts.
              </p>
            </div>
            <div className="card">
              <div className="ai-badge-icon" style={{ marginBottom: 12 }}>
                <Route size={18} />
              </div>
              <h3 className="fp-card-title">Smart Dispatch &amp; Lorry Receipts</h3>
              <p className="fp-card-text">
                Auto-assign drivers from selected vehicles, auto-generate 5% GST invoices on dispatch, verify PODs, and
                print clean LRs.
              </p>
            </div>
            <div className="card">
              <div className="ai-badge-icon" style={{ marginBottom: 12 }}>
                <Receipt size={18} />
              </div>
              <h3 className="fp-card-title">GST Billing &amp; Fuel Ledger</h3>
              <p className="fp-card-text">
                Calculate 0%/5%/12%/18% GST invoices, track advances and receivables, and log diesel, toll, and workshop
                expenses.
              </p>
            </div>
            <div className="card">
              <div className="ai-badge-icon" style={{ marginBottom: 12 }}>
                <Sparkles size={18} />
              </div>
              <h3 className="fp-card-title">AI Fleet Copilot</h3>
              <p className="fp-card-text">
                Ask natural-language questions about net profit, idle trucks, pending invoices, and compliance renewals
                anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Plans / Business Models */}
      <section id="plans" className="fp-section fp-section-alt">
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>One platform for every transport business model</h2>
            <p>Start with a minimum of 1 vehicle and scale smoothly up to 500+ vehicles.</p>
          </div>

          <div className="plans-grid">
            <div className="plan-card">
              <div>
                <strong>Starter — Individual Owner</strong>
                <div className="plan-price" style={{ marginTop: 8 }}>
                  ₹499 <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>/ mo</span>
                </div>
              </div>
              <ul className="plan-features">
                <li><Check size={14} color="var(--success)" /> 1 – 5 Vehicles</li>
                <li><Check size={14} color="var(--success)" /> 2 Team Users • 1 Branch</li>
                <li><Check size={14} color="var(--success)" /> Trip, Fuel &amp; LR Printing</li>
              </ul>
              <button type="button" className="btn btn-secondary" onClick={() => openRegisterWithType('individual')}>
                Start Starter
              </button>
            </div>

            <div className="plan-card current">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Growth — Transport Company</strong>
                  <span className="badge badge-info">Popular</span>
                </div>
                <div className="plan-price" style={{ marginTop: 8 }}>
                  ₹2,499 <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>/ mo</span>
                </div>
              </div>
              <ul className="plan-features">
                <li><Check size={14} color="var(--success)" /> 1 – 50 Vehicles</li>
                <li><Check size={14} color="var(--success)" /> 15 Team Users • 5 Branches</li>
                <li><Check size={14} color="var(--success)" /> GST Invoicing &amp; AI Copilot</li>
              </ul>
              <button type="button" className="btn btn-primary" onClick={() => openRegisterWithType('company')}>
                Start Growth
              </button>
            </div>

            <div className="plan-card">
              <div>
                <strong>Enterprise — SaaS Fleet</strong>
                <div className="plan-price" style={{ marginTop: 8 }}>
                  ₹7,999 <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>/ mo</span>
                </div>
              </div>
              <ul className="plan-features">
                <li><Check size={14} color="var(--success)" /> 1 – 500 Vehicles</li>
                <li><Check size={14} color="var(--success)" /> Unlimited Users &amp; Branches</li>
                <li><Check size={14} color="var(--success)" /> Multi-Tenant RBAC &amp; Audit</li>
              </ul>
              <button type="button" className="btn btn-secondary" onClick={() => openRegisterWithType('enterprise')}>
                Start Enterprise
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Platforms & Instant Demo Section */}
      <section id="platforms" className="fp-section">
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Runs natively on Web, Windows &amp; Android</h2>
            <p>Shared codebase and real-time API sync across office desktops and driver phones.</p>
          </div>
          <div className="plans-grid" style={{ marginBottom: 40 }}>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Globe size={20} color="var(--accent)" />
                <strong>Web Application</strong>
              </div>
              <p className="fp-card-text">Instant browser access for dispatchers, accountants, and owners.</p>
            </div>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Laptop size={20} color="var(--accent)" />
                <strong>Windows Desktop (.exe)</strong>
              </div>
              <p className="fp-card-text">Electron desktop app with embedded local database &amp; PDF invoice printing.</p>
            </div>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Smartphone size={20} color="var(--accent)" />
                <strong>Android Mobile (.apk)</strong>
              </div>
              <p className="fp-card-text">Capacitor mobile app with touch-friendly bottom navigation for the road.</p>
            </div>
          </div>

          <div id="demos" className="card" style={{ padding: 24 }}>
            <div className="section-head" style={{ marginBottom: 14 }}>
              <div>
                <h2>Instant Demo Workspaces (1-Click Launch)</h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Explore live data for each business model without typing a password.
                </p>
              </div>
            </div>
            {error && <div className="alert alert-error">{error}</div>}
            <div className="plans-grid">
              <button
                id="demo-individual-btn"
                type="button"
                className="demo-btn"
                disabled={loading}
                onClick={() => quickDemoLogin('owner@singhtransport.in')}
              >
                <div>
                  <strong>Individual Owner (1 Vehicle)</strong>
                  <span>Singh Owner-Operator • Starter Plan</span>
                </div>
                <span className="badge badge-info">1 / 5</span>
              </button>
              <button
                id="demo-company-btn"
                type="button"
                className="demo-btn"
                disabled={loading}
                onClick={() => quickDemoLogin('ops@bharatlogistics.in')}
              >
                <div>
                  <strong>Transport Company (5 Vehicles)</strong>
                  <span>Bharat Express Logistics • Growth Plan</span>
                </div>
                <span className="badge badge-success">5 / 50</span>
              </button>
              <button
                id="demo-enterprise-btn"
                type="button"
                className="demo-btn"
                disabled={loading}
                onClick={() => quickDemoLogin('admin@fleetscale.io')}
              >
                <div>
                  <strong>Enterprise SaaS Fleet</strong>
                  <span>FleetScale Network • Enterprise Plan</span>
                </div>
                <span className="badge badge-neutral">Up to 500</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="fp-footer">
        <div className="fp-container fp-footer-inner">
          <span>© 2026 My Transport CRM • Built for Individual Owners, Transport Companies &amp; SaaS</span>
          <span>Web • Windows • Android</span>
        </div>
      </footer>

      {/* Sign In / Create Workspace Modal */}
      {authModal && (
        <div className="modal-backdrop" onClick={() => setAuthModal(null)}>
          <div className="modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{authModal === 'login' ? 'Sign In to My Transport CRM' : 'Create Transport Workspace'}</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAuthModal(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="auth-tabs">
              <button
                id="tab-signin"
                type="button"
                className={`auth-tab ${authModal === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setAuthModal('login');
                  setError('');
                }}
              >
                Sign In
              </button>
              <button
                id="tab-register"
                type="button"
                className={`auth-tab ${authModal === 'register' ? 'active' : ''}`}
                onClick={() => {
                  setAuthModal('register');
                  setError('');
                }}
              >
                Create Workspace
              </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit}>
              {authModal === 'register' && (
                <>
                  <div className="form-group">
                    <label htmlFor="reg-type">Business Model</label>
                    <select
                      id="reg-type"
                      className="select"
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value as 'individual' | 'company' | 'enterprise')}
                    >
                      <option value="individual">Individual Owner (1 – 5 Vehicles)</option>
                      <option value="company">Transport Company (1 – 50 Vehicles)</option>
                      <option value="enterprise">Enterprise / SaaS Fleet (1 – 500 Vehicles)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="reg-company">Fleet / Company Name</label>
                    <input
                      id="reg-company"
                      className="input"
                      required
                      placeholder="e.g. Sharma Roadlines"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                    />
                  </div>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="reg-name">Your Name</label>
                      <input
                        id="reg-name"
                        className="input"
                        required
                        placeholder="Full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="reg-phone">Phone</label>
                      <input
                        id="reg-phone"
                        className="input"
                        placeholder="+91 98..."
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="form-group">
                <label htmlFor="auth-email">Work Email</label>
                <input
                  id="auth-email"
                  type="email"
                  className="input"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  type="password"
                  className="input"
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button id="auth-submit-btn" type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                {loading ? 'Please wait...' : authModal === 'login' ? 'Sign In to Workspace' : 'Launch Transport CRM'}
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

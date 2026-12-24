import { useState } from 'react';
import { Truck, ShieldCheck, ArrowRight } from 'lucide-react';
import { apiFetch, setToken, type Tenant, type User } from '../api';

interface AuthScreenProps {
  onAuthenticated: (user: User, tenant: Tenant) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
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
      if (mode === 'login') {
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
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <section className="auth-hero">
        <div className="auth-brand">
          <div className="auth-brand-mark">
            <Truck size={20} />
          </div>
          <span>My Transport CRM</span>
        </div>

        <div>
          <h1>One logistics command center from 1 truck to 500+ fleets.</h1>
          <p>
            Manage vehicles, drivers, Lorry Receipts (LR), fuel &amp; toll expenses, GST invoicing, and multi-tenant SaaS
            workspaces across Web, Windows, and Android.
          </p>

          <div className="auth-tier-list">
            <div className="auth-tier-item">
              <div>
                <strong>Starter — Individual Owner</strong>
                <span>Owner-operators starting with a single vehicle</span>
              </div>
              <span className="auth-tier-cap">1 – 5 Vehicles</span>
            </div>
            <div className="auth-tier-item">
              <div>
                <strong>Growth — Transport Company</strong>
                <span>Multi-driver dispatch, GST billing &amp; branch control</span>
              </div>
              <span className="auth-tier-cap">1 – 50 Vehicles</span>
            </div>
            <div className="auth-tier-item">
              <div>
                <strong>Enterprise — SaaS Fleet</strong>
                <span>Large logistics networks, RBAC &amp; unlimited branches</span>
              </div>
              <span className="auth-tier-cap">1 – 500 Vehicles</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.82rem', color: 'hsl(215, 18%, 70%)' }}>
          <ShieldCheck size={16} />
          <span>Multi-tenant isolated SQLite workspace • Ready for Web, Windows (Electron) &amp; Android (Capacitor)</span>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-tabs">
            <button
              id="tab-signin"
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              id="tab-register"
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Workspace
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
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
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In to Workspace' : 'Launch Transport CRM'}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="demo-box">
            <div className="demo-box-title">Instant Demo Workspaces</div>
            <div className="demo-grid">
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
    </div>
  );
}

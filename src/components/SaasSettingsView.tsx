import { useState } from 'react';
import { Check, Laptop, Smartphone, Globe, UserPlus } from 'lucide-react';
import { apiFetch, formatMoney, type PlanInfo, type Tenant, type User } from '../api';

interface SaasSettingsViewProps {
  tenant: Tenant;
  plans: Record<string, PlanInfo>;
  team: User[];
  vehicleCount: number;
  onRefresh: () => void;
}

export function SaasSettingsView({ tenant, plans, team, vehicleCount, onRefresh }: SaasSettingsViewProps) {
  const [profile, setProfile] = useState({
    name: tenant.name,
    business_type: tenant.business_type,
    gst_number: tenant.gst_number || '',
    address: tenant.address || '',
    phone: tenant.phone || '',
    currency: tenant.currency || 'INR',
  });
  const [memberForm, setMemberForm] = useState({ name: '', email: '', password: '', role: 'dispatcher', phone: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await apiFetch('/api/tenant', { method: 'PATCH', body: JSON.stringify(profile) });
      setMsg('Workspace profile updated.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    }
  }

  async function switchPlan(planKey: string) {
    setError('');
    setMsg('');
    try {
      const business_type = planKey === 'starter' ? 'individual' : planKey === 'growth' ? 'company' : 'enterprise';
      await apiFetch('/api/tenant', { method: 'PATCH', body: JSON.stringify({ plan: planKey, business_type }) });
      setMsg(`Switched to ${plans[planKey]?.label} plan.`);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Plan change failed');
    }
  }

  async function inviteMember(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await apiFetch('/api/team', { method: 'POST', body: JSON.stringify(memberForm) });
      setMemberForm({ name: '', email: '', password: '', role: 'dispatcher', phone: '' });
      setMsg('Team member added to workspace.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add member');
    }
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-info">{msg}</div>}

      <div className="card">
        <div className="section-head">
          <div>
            <h2>SaaS Plans &amp; Vehicle Capacity</h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Active Fleet: <strong>{vehicleCount}</strong> / <strong>{tenant.max_vehicles}</strong> vehicles (minimum 1 vehicle required).
            </p>
          </div>
        </div>
        <div className="plans-grid">
          {Object.entries(plans).map(([key, info]) => {
            const isCurrent = tenant.plan === key;
            return (
              <div key={key} className={`plan-card ${isCurrent ? 'current' : ''}`}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <strong style={{ fontSize: '0.96rem' }}>{info.label}</strong>
                    {isCurrent && <span className="badge badge-info">Current</span>}
                  </div>
                  <div className="plan-price">
                    {formatMoney(info.priceInr, 'INR')}
                    <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}> / mo</span>
                  </div>
                </div>
                <ul className="plan-features">
                  <li>
                    <Check size={14} color="var(--success)" /> 1 – {info.maxVehicles} Vehicles
                  </li>
                  <li>
                    <Check size={14} color="var(--success)" /> Up to {info.maxUsers === 999 ? 'Unlimited' : info.maxUsers} Team Users
                  </li>
                  <li>
                    <Check size={14} color="var(--success)" /> {info.maxBranches === 999 ? 'Unlimited' : info.maxBranches} Branch(es)
                  </li>
                  <li>
                    <Check size={14} color="var(--success)" /> Web + Windows + Android Sync
                  </li>
                </ul>
                <button
                  type="button"
                  className={`btn ${isCurrent ? 'btn-secondary' : 'btn-primary'}`}
                  disabled={isCurrent}
                  onClick={() => switchPlan(key)}
                >
                  {isCurrent ? 'Active Plan' : `Switch to ${key}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="section-head">
            <h2>Workspace &amp; Business Profile</h2>
          </div>
          <form onSubmit={saveProfile}>
            <div className="form-group">
              <label htmlFor="s-name">Company / Fleet Name</label>
              <input id="s-name" className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="s-gst">GSTIN / Tax ID</label>
                <input id="s-gst" className="input mono" value={profile.gst_number} onChange={(e) => setProfile({ ...profile, gst_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label htmlFor="s-cur">Currency</label>
                <select id="s-cur" className="select" value={profile.currency} onChange={(e) => setProfile({ ...profile, currency: e.target.value })}>
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="s-addr">Registered Office Address</label>
              <input id="s-addr" className="input" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">
              Save Workspace Settings
            </button>
          </form>
        </div>

        <div className="card">
          <div className="section-head">
            <h2>Team &amp; Role-Based Access ({team.length})</h2>
          </div>
          <div className="table-wrap" style={{ marginBottom: 14 }}>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {team.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.name}</td>
                    <td style={{ fontSize: '0.82rem' }}>{u.email}</td>
                    <td>
                      <span className="badge badge-neutral">{u.role}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form onSubmit={inviteMember} style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>Add Team Member</div>
            <div className="form-grid">
              <input
                className="input"
                placeholder="Name"
                required
                value={memberForm.name}
                onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
              />
              <input
                className="input"
                type="email"
                placeholder="Email"
                required
                value={memberForm.email}
                onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
              />
              <input
                className="input"
                type="password"
                placeholder="Temp password"
                required
                value={memberForm.password}
                onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
              />
              <select className="select" value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })}>
                <option value="dispatcher">Dispatcher</option>
                <option value="accountant">Accountant</option>
                <option value="driver">Driver</option>
                <option value="owner">Co-Owner / Admin</option>
              </select>
            </div>
            <button type="submit" className="btn btn-secondary btn-sm" style={{ marginTop: 10 }}>
              <UserPlus size={14} /> Add User
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="section-head">
          <h2>Multi-Platform Targets (Web + Windows + Android)</h2>
        </div>
        <div className="plans-grid">
          <div className="plan-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Globe size={20} color="var(--accent)" />
              <strong>Web Application</strong>
            </div>
            <span style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              React + TypeScript + Vite SPA backed by Express 5 &amp; SQLite multi-tenant API.
            </span>
            <span className="badge badge-success">Active &amp; Live</span>
          </div>
          <div className="plan-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Laptop size={20} color="var(--accent)" />
              <strong>Windows Desktop (Electron)</strong>
            </div>
            <span style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Packaged via <code className="mono">electron/main.cjs</code> &amp; <code className="mono">electron-builder.json</code> with embedded local API &amp; print-to-PDF.
            </span>
            <span className="badge badge-info">Configured</span>
          </div>
          <div className="plan-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Smartphone size={20} color="var(--accent)" />
              <strong>Android Mobile (Capacitor)</strong>
            </div>
            <span style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Mobile-responsive bottom navigation + <code className="mono">capacitor.config.ts</code> ready for Android APK/AAB build.
            </span>
            <span className="badge badge-info">Configured</span>
          </div>
        </div>
      </div>
    </div>
  );
}

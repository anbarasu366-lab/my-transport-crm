import { useState } from 'react';
import { Check, Laptop, Smartphone, Globe } from 'lucide-react';
import { formatMoney, PLAN_LIMITS, updateWorkspaceDoc, type Workspace } from '../crmStore';

interface SaasSettingsViewProps {
  workspace: Workspace;
  vehicleCount: number;
  onRefresh: () => void;
}

export function SaasSettingsView({ workspace, vehicleCount, onRefresh }: SaasSettingsViewProps) {
  const [profile, setProfile] = useState({
    name: workspace.name,
    businessType: workspace.businessType,
    gstNumber: workspace.gstNumber || '',
    address: workspace.address || '',
    phone: workspace.phone || '',
    currency: workspace.currency || 'INR',
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await updateWorkspaceDoc(workspace.id, profile);
      setMsg('Workspace profile saved to Cloud Firestore.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    }
  }

  async function switchPlan(planKey: 'starter' | 'growth' | 'enterprise') {
    setError('');
    setMsg('');
    const maxVehicles = PLAN_LIMITS[planKey].maxVehicles;
    if (vehicleCount > maxVehicles) {
      setError(`Cannot downgrade to ${planKey} (${maxVehicles} max vehicles) while you have ${vehicleCount} active vehicles.`);
      return;
    }
    try {
      const businessType = planKey === 'starter' ? 'individual' : planKey === 'growth' ? 'company' : 'enterprise';
      await updateWorkspaceDoc(workspace.id, { plan: planKey, businessType, maxVehicles });
      setMsg(`Switched to ${PLAN_LIMITS[planKey].label} plan.`);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Plan change failed');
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
              Active Fleet: <strong>{vehicleCount}</strong> / <strong>{workspace.maxVehicles}</strong> vehicles (minimum 1 vehicle required).
            </p>
          </div>
        </div>
        <div className="plans-grid">
          {Object.entries(PLAN_LIMITS).map(([key, info]) => {
            const isCurrent = workspace.plan === key;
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
                  <li><Check size={14} color="var(--success)" /> 1 – {info.maxVehicles} Vehicles</li>
                  <li><Check size={14} color="var(--success)" /> Up to {info.maxUsers === 999 ? 'Unlimited' : info.maxUsers} Team Users</li>
                  <li><Check size={14} color="var(--success)" /> {info.maxBranches === 999 ? 'Unlimited' : info.maxBranches} Branch(es)</li>
                  <li><Check size={14} color="var(--success)" /> Cloud Firestore + Web/Windows/Android</li>
                </ul>
                <button
                  type="button"
                  className={`btn ${isCurrent ? 'btn-secondary' : 'btn-primary'}`}
                  disabled={isCurrent}
                  onClick={() => switchPlan(key as 'starter' | 'growth' | 'enterprise')}
                >
                  {isCurrent ? 'Active Plan' : `Switch to ${key}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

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
              <input id="s-gst" className="input mono" value={profile.gstNumber} onChange={(e) => setProfile({ ...profile, gstNumber: e.target.value })} />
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
          <button type="submit" className="btn btn-primary">Save Workspace Settings</button>
        </form>
      </div>

      <div className="card">
        <div className="section-head">
          <h2>Multi-Platform Targets (Web + Windows + Android)</h2>
        </div>
        <div className="plans-grid">
          <div className="plan-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Globe size={20} color="var(--accent)" />
              <strong>Web (Cloud Run)</strong>
            </div>
            <span style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Live Cloud Run web app backed by Google Cloud Firestore &amp; Firebase Auth.
            </span>
            <span className="badge badge-success">Active &amp; Live</span>
          </div>
          <div className="plan-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Laptop size={20} color="var(--accent)" />
              <strong>Windows Desktop (.exe)</strong>
            </div>
            <span style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Packaged via Electron with native print-to-PDF for Lorry Receipts &amp; GST Invoices.
            </span>
            <span className="badge badge-info">Configured</span>
          </div>
          <div className="plan-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Smartphone size={20} color="var(--accent)" />
              <strong>Android Mobile (.apk)</strong>
            </div>
            <span style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              Capacitor mobile app with touch-friendly bottom navigation synced to Firestore.
            </span>
            <span className="badge badge-info">Configured</span>
          </div>
        </div>
      </div>
    </div>
  );
}

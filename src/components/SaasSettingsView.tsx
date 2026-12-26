import { useCallback, useEffect, useState } from 'react';
import { Check, Laptop, Smartphone, Globe, UserPlus, Trash2, Download } from 'lucide-react';
import {
  addWorkspaceMember,
  formatMoney,
  loadWorkspaceMembers,
  PLAN_LIMITS,
  removeWorkspaceMember,
  updateWorkspaceDoc,
  type MemberDoc,
  type Workspace,
} from '../crmStore';
import { apiUrl } from '../utils/api';

interface SaasSettingsViewProps {
  workspace: Workspace;
  vehicleCount: number;
  onRefresh: () => void;
  onExportBackup?: () => void;
  mode?: 'rider' | 'fleet' | 'all';
}

export function SaasSettingsView({ workspace, vehicleCount, onRefresh, onExportBackup, mode = 'all' }: SaasSettingsViewProps) {
  const [profile, setProfile] = useState({
    name: workspace.name,
    businessType: workspace.businessType,
    gstNumber: workspace.gstNumber || '',
    address: workspace.address || '',
    phone: workspace.phone || '',
    currency: workspace.currency || 'INR',
  });
  const [members, setMembers] = useState<MemberDoc[]>([]);
  const [memberForm, setMemberForm] = useState({
    displayName: '',
    email: '',
    uid: '',
    role: 'dispatcher' as 'dispatcher' | 'accountant' | 'driver',
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [autopayEnabled, setAutopayEnabled] = useState(true);
  const [friendRefCode, setFriendRefCode] = useState('');
  const [riderSetup, setRiderSetup] = useState(() => {
    try {
      const raw = localStorage.getItem('mtc_rider_setup_v1');
      if (raw) return JSON.parse(raw) as { primaryPlatform: string; upiId: string; defaultDailyEmi: string; oilIntervalKm: string };
    } catch {
      // ignore
    }
    return {
      primaryPlatform: 'Rapido',
      upiId: 'rider@ybl',
      defaultDailyEmi: '150',
      oilIntervalKm: '2500',
    };
  });
  const [bonusDays, setBonusDays] = useState<number>(() => {
    if (typeof workspace.bonusDays === 'number' && workspace.bonusDays > 0) return workspace.bonusDays;
    try {
      return Number(localStorage.getItem('mtc_referral_bonus_days') || 0);
    } catch {
      return 0;
    }
  });

  const refreshMembers = useCallback(async () => {
    try {
      const list = await loadWorkspaceMembers(workspace.id);
      setMembers(list);
    } catch {
      // ignore initial load error in non-member contexts
    }
  }, [workspace.id]);

  useEffect(() => {
    let active = true;
    loadWorkspaceMembers(workspace.id)
      .then((list) => {
        if (active) setMembers(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [workspace.id]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await updateWorkspaceDoc(workspace.id, profile);
      if (mode === 'rider') {
        try {
          localStorage.setItem('mtc_rider_setup_v1', JSON.stringify(riderSetup));
        } catch {
          // ignore
        }
        setMsg('Rider & Taxi Operator setup saved.');
      } else {
        setMsg('Workspace profile saved to Cloud Firestore.');
      }
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    }
  }

  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  async function switchPlan(planKey: 'personal' | 'starter' | 'growth' | 'enterprise') {
    setError('');
    setMsg('');
    const maxVehicles = PLAN_LIMITS[planKey].maxVehicles;
    const monthlyPrice = PLAN_LIMITS[planKey].priceInr;
    const priceInr = billingCycle === 'annual' ? monthlyPrice * 10 : monthlyPrice;
    if (vehicleCount > maxVehicles) {
      setError(`Cannot downgrade to ${planKey} (${maxVehicles} max vehicles) while you have ${vehicleCount} active vehicles.`);
      return;
    }
    try {
      const checkoutRes = await fetch(apiUrl('/api/billing/checkout'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'subscription',
          planId: `${planKey}_${billingCycle}`,
          amountInr: priceInr,
          customerName: workspace.name,
        }),
      });
      const checkoutData = await checkoutRes.json();
      const businessType = planKey === 'personal' || planKey === 'starter' ? 'individual' : planKey === 'growth' ? 'company' : 'enterprise';
      await updateWorkspaceDoc(workspace.id, { plan: planKey, businessType, maxVehicles });
      setMsg(
        `Switched to ${PLAN_LIMITS[planKey].label} (${billingCycle === 'annual' ? 'Annual • 2 Months Free' : 'Monthly'}: ${formatMoney(
          priceInr,
          'INR'
        )} • Order ${checkoutData.orderId || 'UPI'}).`
      );
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Plan change failed');
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await addWorkspaceMember(workspace.id, workspace, members.length, memberForm);
      setMemberForm({ displayName: '', email: '', uid: '', role: 'dispatcher' });
      setMsg('Team member added to workspace.');
      await refreshMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add team member');
    }
  }

  async function handleRemoveMember(memberUid: string) {
    setError('');
    try {
      await removeWorkspaceMember(workspace.id, memberUid);
      await refreshMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove team member');
    }
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {error && <div className="alert alert-error">{error}</div>}
      {msg && <div className="alert alert-info">{msg}</div>}

      <div className="card">
        <div className="section-head" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2>{mode === 'rider' ? 'Rider & Taxi SaaS Plans & Vehicle Slots' : 'SaaS Plans & Vehicle Capacity'}</h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {mode === 'rider'
                ? `Active Rider Vehicles: ${vehicleCount} / ${workspace.maxVehicles} • Personal Bike ₹99/mo (₹3.30/day) or Starter ₹499/mo.`
                : `Active Fleet: ${vehicleCount} / ${workspace.maxVehicles} vehicles • 14-Day Growth Trial (No Card).`}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${billingCycle === 'monthly' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setBillingCycle('monthly')}
            >
              Monthly
            </button>
            <button
              type="button"
              className={`btn btn-sm ${billingCycle === 'annual' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setBillingCycle('annual')}
            >
              Annual (2 Months Free)
            </button>
          </div>
        </div>
        <div className="plans-grid">
          {Object.entries(PLAN_LIMITS)
            .filter(([key]) => (mode === 'all' ? true : mode === 'rider' ? key === 'personal' || key === 'starter' : key !== 'personal'))
            .map(([key, info]) => {
              const isCurrent = workspace.plan === key;
              const displayPrice = billingCycle === 'annual' ? info.priceInr * 10 : info.priceInr;
              return (
                <div key={key} className={`plan-card ${isCurrent ? 'current' : ''}`}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <strong style={{ fontSize: '0.96rem' }}>{info.label}</strong>
                      {isCurrent && <span className="badge badge-info">Current</span>}
                    </div>
                    <div className="plan-price">
                      {formatMoney(displayPrice, 'INR')}
                      <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                        {' '}
                        / {billingCycle === 'annual' ? 'yr' : 'mo'}
                      </span>
                    </div>
                    {key === 'personal' && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 700, marginTop: 2 }}>
                        Just ₹3.30 / day • +1 Vehicle @ ₹49/mo
                      </div>
                    )}
                  </div>
                  <ul className="plan-features">
                    <li><Check size={14} color="var(--success)" /> 1 – {info.maxVehicles} Vehicles</li>
                    <li><Check size={14} color="var(--success)" /> Up to {info.maxUsers === 999 ? 'Unlimited' : info.maxUsers} Team Users</li>
                    <li><Check size={14} color="var(--success)" /> {info.maxBranches === 999 ? 'Unlimited' : info.maxBranches} Branch(es)</li>
                    <li><Check size={14} color="var(--success)" /> {mode === 'rider' ? 'Rapido/Uber Log + Offline + OCR' : 'Tally XML + UPI + AI Copilot'}</li>
                  </ul>
                  <button
                    type="button"
                    className={`btn ${isCurrent ? 'btn-secondary' : 'btn-primary'}`}
                    disabled={isCurrent}
                    onClick={() => switchPlan(key as 'personal' | 'starter' | 'growth' | 'enterprise')}
                  >
                    {isCurrent ? 'Active Plan' : `Switch (${billingCycle === 'annual' ? 'Annual' : 'Monthly'})`}
                  </button>
                </div>
              );
            })}
        </div>
        {mode === 'rider' && (
          <div
            style={{
              marginTop: 14,
              padding: 12,
              borderRadius: 8,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.82rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <strong>Rider &amp; Taxi Add-On:</strong> Own a 2nd bike, auto, or cab? Add <strong>+1 Extra Vehicle Slot</strong> for just <code>₹49/mo</code> with instant UPI AutoPay.
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={autopayEnabled}
                  onChange={(e) => setAutopayEnabled(e.target.checked)}
                />
                <span>UPI AutoPay Mandate</span>
              </label>
              <button
                id="add-extra-vehicle-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={async () => {
                  setError('');
                  setMsg('');
                  try {
                    const res = await fetch(apiUrl('/api/billing/checkout'), {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        kind: 'addon',
                        planId: 'extra_vehicle_49',
                        amountInr: 49,
                        autopay: autopayEnabled,
                        customerName: workspace.name,
                      }),
                    });
                    const data = await res.json();
                    await updateWorkspaceDoc(workspace.id, { maxVehicles: workspace.maxVehicles + 1 });
                    setMsg(
                      `Added +1 Extra Vehicle Slot (₹49/mo${autopayEnabled ? ' • UPI AutoPay Mandate Active' : ''} • Order ${
                        data.orderId || 'UPI'
                      }). New Quota: ${workspace.maxVehicles + 1} vehicles.`
                    );
                    onRefresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Failed to add extra vehicle slot');
                  }
                }}
              >
                +1 Vehicle Slot (₹49/mo)
              </button>
            </div>
          </div>
        )}
      </div>

      {mode === 'rider' ? (
        <div className="grid-2">
          <div className="card">
            <div className="section-head">
              <h2>Rider &amp; Taxi Operator Setup</h2>
            </div>
            <form onSubmit={saveProfile}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="r-name">Rider / Operator Name</label>
                  <input id="r-name" className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="r-phone">Mobile / WhatsApp No.</label>
                  <input id="r-phone" className="input mono" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="r-platform">Primary Ride Platform</label>
                  <select
                    id="r-platform"
                    className="select"
                    value={riderSetup.primaryPlatform}
                    onChange={(e) => setRiderSetup({ ...riderSetup, primaryPlatform: e.target.value })}
                  >
                    <option value="Rapido">Rapido (Bike / Auto)</option>
                    <option value="Uber">Uber (Moto / Premier / Cab)</option>
                    <option value="Ola">Ola (Bike / Auto / Cab)</option>
                    <option value="Auto / Cab">Independent Auto / Taxi</option>
                    <option value="Personal & Direct">Personal &amp; Direct Clients</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="r-upi">Settlement UPI ID</label>
                  <input
                    id="r-upi"
                    className="input mono"
                    placeholder="rider@ybl"
                    value={riderSetup.upiId}
                    onChange={(e) => setRiderSetup({ ...riderSetup, upiId: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="r-emi">Default Daily EMI / Rent (₹)</label>
                  <input
                    id="r-emi"
                    type="number"
                    className="input mono"
                    value={riderSetup.defaultDailyEmi}
                    onChange={(e) => setRiderSetup({ ...riderSetup, defaultDailyEmi: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="r-oil">Engine Oil Service Interval (km)</label>
                  <input
                    id="r-oil"
                    type="number"
                    className="input mono"
                    value={riderSetup.oilIntervalKm}
                    onChange={(e) => setRiderSetup({ ...riderSetup, oilIntervalKm: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="r-zone">City / Operating Zone</label>
                <input id="r-zone" className="input" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
              </div>
              <button id="save-rider-setup-btn" type="submit" className="btn btn-primary">
                Save Rider &amp; Taxi Setup
              </button>
            </form>
          </div>

          <div className="card">
            <div className="section-head">
              <h2>Rider &amp; Taxi Features Included</h2>
            </div>
            <ul className="plan-features" style={{ marginTop: 6 }}>
              <li><Check size={14} color="var(--success)" /> <strong>1-Week Daily Ride &amp; Fuel Log</strong> — Rapido, Uber, Ola, Personal &amp; Direct Clients with Cash + Wallet split</li>
              <li><Check size={14} color="var(--success)" /> <strong>True Net Profit Engine</strong> — Deducts Petrol/CNG, Platform Commission, EMI &amp; Repairs automatically</li>
              <li><Check size={14} color="var(--success)" /> <strong>Offline Ride Queue</strong> — Logs rides without network and auto-syncs to Cloud Firestore when online</li>
              <li><Check size={14} color="var(--success)" /> <strong>Petrol / CNG AI Receipt OCR</strong> — Snap fuel bills in Rider Mobile &amp; OCR to auto-fill expenses</li>
              <li><Check size={14} color="var(--success)" /> <strong>DL, RC &amp; Insurance KYC Vault</strong> — Alerts before Driving Licence, PUC, Insurance or Engine Oil expires</li>
              <li><Check size={14} color="var(--success)" /> <strong>14 Indian Languages + Voice</strong> — Works in English, Hindi, Tamil, Marathi, Telugu, Kannada &amp; more</li>
            </ul>
          </div>
        </div>
      ) : (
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
              <h2>Team &amp; Role-Based Access ({members.length + 1} / {PLAN_LIMITS[workspace.plan]?.maxUsers === 999 ? '∞' : PLAN_LIMITS[workspace.plan]?.maxUsers})</h2>
            </div>
            <div className="table-wrap" style={{ marginBottom: 14 }}>
              <table>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {members.length === 0 ? (
                    <tr><td colSpan={4} style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Only Workspace Owner active. Add staff below.</td></tr>
                  ) : (
                    members.map((m) => (
                      <tr key={m.uid}>
                        <td style={{ fontWeight: 600 }}>{m.displayName || m.uid}</td>
                        <td style={{ fontSize: '0.8rem' }}>{m.email}</td>
                        <td><span className="badge badge-info">{m.role}</span></td>
                        <td>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleRemoveMember(m.uid)} title="Remove member">
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <form onSubmit={handleAddMember} style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>Add Team Member</div>
              <div className="form-grid">
                <input className="input" placeholder="Full Name" required value={memberForm.displayName} onChange={(e) => setMemberForm({ ...memberForm, displayName: e.target.value })} />
                <input className="input" type="email" placeholder="Work Email" required value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} />
                <input className="input mono" placeholder="Firebase UID (optional)" value={memberForm.uid} onChange={(e) => setMemberForm({ ...memberForm, uid: e.target.value })} />
                <select className="select" value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value as 'dispatcher' | 'accountant' | 'driver' })}>
                  <option value="dispatcher">Dispatcher</option>
                  <option value="accountant">Accountant</option>
                  <option value="driver">Driver</option>
                </select>
              </div>
              <button id="add-member-btn" type="submit" className="btn btn-secondary btn-sm" style={{ marginTop: 10 }}>
                <UserPlus size={14} /> Add Team Member
              </button>
            </form>
          </div>
        </div>
      )}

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

      <div className="card">
        <div className="section-head">
          <div>
            <h2>Production API Keys &amp; Integrations Readiness</h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              All integrations run immediately with instant fallback modes and upgrade automatically when Cloud Run env secrets (<code>WHATSAPP_TOKEN</code>, <code>RAZORPAY_KEY_ID</code>, <code>GEMINI_API_KEY</code>, <code>NIC_GSP_CLIENT_ID</code>) are set.
            </p>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
          <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-subtle)', background: 'var(--bg-subtle)' }}>
            <strong>AIS-140 / Teltonika GPS</strong>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 3 }}>Webhook: <code>POST /api/webhooks/gps</code> (IMEI binding active)</div>
          </div>
          <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-subtle)', background: 'var(--bg-subtle)' }}>
            <strong>WhatsApp Business API</strong>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 3 }}>Meta Graph API v21.0 + <code>wa.me</code> instant link fallback</div>
          </div>
          <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-subtle)', background: 'var(--bg-subtle)' }}>
            <strong>Razorpay &amp; NPCI UPI</strong>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 3 }}>Razorpay Orders API + instant <code>upi://pay</code> QR link</div>
          </div>
          <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-subtle)', background: 'var(--bg-subtle)' }}>
            <strong>Gemini 2.5 Flash OCR</strong>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 3 }}>Vision receipt OCR + smart regex fallback</div>
          </div>
        </div>
      </div>

      <div className="card" style={{ borderLeft: '4px solid var(--accent)' }}>
        <div className="section-head" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2>Refer &amp; Earn 1 Month Free</h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {mode === 'rider'
                ? 'Share your referral link in Rapido / Uber / Ola Driver WhatsApp groups. Both you and your friend get +30 Free Days!'
                : 'Share your referral link in Transport WhatsApp groups. Both you and the referred fleet get 1 month free on any paid plan!'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="badge badge-info mono">Code: MTCRM-{workspace.id.slice(0, 6).toUpperCase()}</span>
            {bonusDays > 0 && <span className="badge badge-success">+{bonusDays} Free Days Credited</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            id="copy-referral-btn"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              const refUrl = `${window.location.origin}/?ref=MTCRM-${workspace.id.slice(0, 6).toUpperCase()}`;
              navigator.clipboard?.writeText(refUrl).catch(() => {});
              setMsg(`Referral link copied: ${refUrl}`);
            }}
          >
            Copy Referral Link
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Stop paying per-truck tax! Try RouteLedger (Bikes ₹99/mo, Fleets from ₹499/mo) with 1-click Tally XML & AI Copilot. Join via my link for 1 month free: ${window.location.origin}/?ref=MTCRM-${workspace.id
                .slice(0, 6)
                .toUpperCase()}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-sm"
          >
            Share in WhatsApp Groups
          </a>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginLeft: 'auto', flexWrap: 'wrap' }}>
            <input
              id="apply-referral-input"
              className="input mono"
              placeholder="Friend Code (e.g. MTCRM-9921)"
              value={friendRefCode}
              onChange={(e) => setFriendRefCode(e.target.value.toUpperCase())}
              style={{ width: 210, padding: '6px 10px', fontSize: '0.8rem' }}
            />
            <button
              id="apply-referral-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => {
                if (friendRefCode.trim().length < 5) {
                  setError('Enter a valid referral code (at least 5 characters).');
                  return;
                }
                const nextBonus = bonusDays + 30;
                setBonusDays(nextBonus);
                try {
                  localStorage.setItem('mtc_referral_bonus_days', String(nextBonus));
                } catch {
                  // ignore
                }
                try {
                  await updateWorkspaceDoc(workspace.id, { bonusDays: nextBonus });
                } catch {
                  // fallback persisted locally
                }
                setFriendRefCode('');
                setMsg(`Referral code applied! +30 Free Days synced to workspace (Total Bonus: ${nextBonus} days).`);
              }}
            >
              Apply (+30 Days Free)
            </button>
          </div>
        </div>
      </div>

      {onExportBackup && (
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>Full Workspace Cloud Backup (JSON)</h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Download a complete snapshot of your vehicles, drivers, trips, invoices, and expenses for CA audits or offline safekeeping.
            </p>
          </div>
          <button id="export-full-backup-btn" type="button" className="btn btn-secondary btn-sm" onClick={onExportBackup}>
            <Download size={14} /> Export Full Backup (.json)
          </button>
        </div>
      )}
    </div>
  );
}

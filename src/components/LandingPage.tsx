import { useEffect, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import {
  Sparkles,
  ShieldCheck,
  Globe,
  Laptop,
  Smartphone,
  ArrowRight,
  Check,
  ExternalLink,
  Phone,
  Play,
  X,
  Truck,
  Bike,
  Receipt,
  ScanLine,
  FileSpreadsheet,
  MessageCircle,
  QrCode,
  Navigation,
  Plus,
  Trash2,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { PLAN_LIMITS } from '../crmStore';
import { LANG_LABELS, TRANSLATIONS, type LangCode } from '../i18n';
import { BrandLogo3D } from './BrandLogo3D';
import { DemoReelPlayer } from './DemoReelPlayer';

interface LandingPageProps {
  onPreferredTypeSelected: (type: 'individual' | 'company' | 'enterprise') => void;
  onOpenDemo: (mode?: 'rider' | 'fleet') => void;
  lang?: LangCode;
  onLangChange?: (lang: LangCode) => void;
}

interface SampleLedgerRow {
  id: string;
  title: string;
  subtitle: string;
  grossInr: number;
  expenseInr: number;
  tag: string;
}

const INITIAL_RIDER_LEDGER: SampleLedgerRow[] = [
  { id: 'r1', title: 'Rapido + Uber Morning Shift (14 Rides)', subtitle: 'Cash ₹640 • Wallet ₹780 • 68 km', grossInr: 1420, expenseInr: 210, tag: 'Petrol OCR' },
  { id: 'r2', title: 'Ola Airport Drop + Return', subtitle: 'UPI ₹950 • CNG ₹185 • 54 km', grossInr: 950, expenseInr: 185, tag: 'CNG Auto' },
  { id: 'r3', title: 'Evening Porter Parcel Runs (6 Drops)', subtitle: 'Wallet ₹680 • Chain Lube ₹90', grossInr: 680, expenseInr: 90, tag: 'Khata Sync' },
];

const INITIAL_FLEET_LEDGER: SampleLedgerRow[] = [
  { id: 'f1', title: 'LR-BEL-401 • MH-12-TR-4401 (Pune → Bengaluru)', subtitle: 'NIC E-Way Verified • Khalapur FASTag ₹320', grossInr: 48500, expenseInr: 14200, tag: '5% GST + UPI' },
  { id: 'f2', title: 'LR-MUM-409 • MH-04-DK-8821 (Mumbai → Surat)', subtitle: 'HPCL Diesel OCR ₹5,150 (54.5 L) • POD Uploaded', grossInr: 26800, expenseInr: 7950, tag: 'Tally XML' },
  { id: 'f3', title: 'LR-DEL-415 • HR-55-AN-1920 (Delhi → Jaipur)', subtitle: 'WhatsApp LR Sent • Driver Advance ₹3,000', grossInr: 21400, expenseInr: 6400, tag: 'FASTag Auto' },
];

const PARTNER_BADGES = [
  { name: 'Rapido', detail: 'Bike & Auto Payouts' },
  { name: 'Uber', detail: 'Moto, Auto & Cab' },
  { name: 'Ola', detail: 'Daily Wallet Sync' },
  { name: 'Porter', detail: 'Mini-Truck & Parcel' },
  { name: 'NHAI FASTag', detail: 'Toll Auto-Match' },
  { name: 'NIC E-Way Bill', detail: '1-Click IRN Sync' },
  { name: 'TallyPrime', detail: 'Voucher XML Export' },
  { name: 'WhatsApp', detail: 'Instant LR & POD' },
  { name: 'NPCI UPI', detail: '0% Fee Pay Links' },
];

export function LandingPage({ onPreferredTypeSelected, onOpenDemo, lang = 'en', onLangChange }: LandingPageProps) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showBrowserLink, setShowBrowserLink] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [simTrucks, setSimTrucks] = useState(12);
  const [workspaceTab, setWorkspaceTab] = useState<'rider' | 'fleet'>(() => {
    const saved = localStorage.getItem('mtcrm_app_mode');
    return saved === 'rider' ? 'rider' : 'fleet';
  });
  const [demoModalMode, setDemoModalMode] = useState<'rider' | 'fleet' | null>(null);
  const [riderRows, setRiderRows] = useState<SampleLedgerRow[]>(INITIAL_RIDER_LEDGER);
  const [fleetRows, setFleetRows] = useState<SampleLedgerRow[]>(INITIAL_FLEET_LEDGER);
  const [newEntryTitle, setNewEntryTitle] = useState('');
  const [newEntryGross, setNewEntryGross] = useState('1250');
  const [newEntryExpense, setNewEntryExpense] = useState('240');

  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpMsg, setOtpMsg] = useState('');
  const [showReelModal, setShowReelModal] = useState(false);
  const [reelMode, setReelMode] = useState<'rider' | 'fleet'>('rider');
  const [reelLang, setReelLang] = useState<LangCode>(lang);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.hostname === '127.0.0.1') {
      url.hostname = 'localhost';
      window.location.replace(url.toString());
    }
  }, []);

  async function handleGoogleSignIn(preferredType: 'individual' | 'company' | 'enterprise') {
    setError('');
    setShowBrowserLink(false);
    setLoading(true);
    try {
      localStorage.setItem('mtc_preferred_type', preferredType);
      onPreferredTypeSelected(preferredType);
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setShowBrowserLink(true);
      }
      setError(err instanceof Error ? err.message : 'Google Sign-In failed');
    } finally {
      setLoading(false);
    }
  }

  function openInteractiveDemoModal(mode: 'rider' | 'fleet') {
    setWorkspaceTab(mode);
    setDemoModalMode(mode);
    setNewEntryTitle('');
    setNewEntryGross(mode === 'rider' ? '1150' : '32500');
    setNewEntryExpense(mode === 'rider' ? '210' : '8400');
  }

  function handleAddSampleRow() {
    if (!demoModalMode) return;
    const gross = Math.max(0, Number(newEntryGross) || 0);
    const expense = Math.max(0, Number(newEntryExpense) || 0);
    const row: SampleLedgerRow = {
      id: `custom-${Date.now()}`,
      title: newEntryTitle.trim() || (demoModalMode === 'rider' ? 'Evening Ride Shift (Custom Entry)' : 'LR-PUN-502 • Custom Highway Trip'),
      subtitle: demoModalMode === 'rider' ? 'Instant Sample Entry • ₹/km Updated' : 'NIC E-Way Ready • Custom Sample Trip',
      grossInr: gross,
      expenseInr: expense,
      tag: 'Sample Added',
    };
    if (demoModalMode === 'rider') {
      setRiderRows((prev) => [row, ...prev]);
    } else {
      setFleetRows((prev) => [row, ...prev]);
    }
    setNewEntryTitle('');
  }

  function handleDeleteSampleRow(id: string) {
    if (demoModalMode === 'rider') {
      setRiderRows((prev) => prev.filter((r) => r.id !== id));
    } else {
      setFleetRows((prev) => prev.filter((r) => r.id !== id));
    }
  }

  const activeRows = demoModalMode === 'rider' ? riderRows : fleetRows;
  const activeGross = activeRows.reduce((s, r) => s + r.grossInr, 0);
  const activeExpense = activeRows.reduce((s, r) => s + r.expenseInr, 0);
  const activeNet = activeGross - activeExpense;

  return (
    <div className="fp-root">
      {/* 1. Sticky Dark-Navy Glassmorphic Navbar */}
      <header className="fp-nav">
        <div className="fp-container fp-nav-inner">
          <a href="#" className="fp-brand">
            <BrandLogo3D size={36} />
            <span>RouteLedger</span>
          </a>

          <nav className="fp-nav-links" aria-label="Landing Navigation">
            <a href="#features">Features</a>
            <a href="#plans">Fleet Plans</a>
            <a href="#platforms">Platforms</a>
          </nav>

          <div className="fp-nav-actions">
            {onLangChange && (
              <select
                id="fp-lang-switcher"
                aria-label="Language"
                className="fp-lang-select"
                value={lang}
                onChange={(e) => onLangChange(e.target.value as LangCode)}
              >
                {(Object.keys(LANG_LABELS) as LangCode[]).map((code) => (
                  <option key={code} value={code}>
                    {LANG_LABELS[code]}
                  </option>
                ))}
              </select>
            )}
            <button
              id="nav-demo-btn"
              type="button"
              className="fp-btn-ghost"
              onClick={() => openInteractiveDemoModal(workspaceTab)}
            >
              Live Demo
            </button>
            <button
              id="fp-signin-btn"
              type="button"
              className="fp-btn-primary"
              style={{ padding: '8px 14px', fontSize: '0.84rem' }}
              disabled={loading}
              onClick={() => handleGoogleSignIn('individual')}
            >
              {loading ? 'Signing in...' : 'Sign in with Google'} <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {(error || showBrowserLink) && (
        <div className="fp-container" style={{ paddingTop: 14 }}>
          <div
            role="alert"
            style={{
              background: 'rgba(14, 165, 233, 0.14)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              color: '#E0F2FE',
              borderRadius: 12,
              padding: '12px 16px',
              fontSize: '0.86rem',
            }}
          >
            {error && <div style={{ fontWeight: 600, marginBottom: showBrowserLink ? 6 : 0 }}>{error}</div>}
            {showBrowserLink && (
              <div>
                Embedded preview windows may block Google Sign-In popups.{' '}
                <a href={window.location.href} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700, color: '#38BDF8' }}>
                  Open in Browser to Sign In <ExternalLink size={13} style={{ verticalAlign: 'middle' }} />
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 1. Above-the-Fold Hero Banner directly below sticky navbar */}
      <section className="fp-hero">
        <div className="fp-container fp-hero-grid">
          <div>
            <div className="fp-ai-pill">
              <Sparkles size={14} /> Built For India • ₹ INR Ledger
            </div>

            <h1>One RouteLedger for Bikes, Taxis &amp; Highway Trucks</h1>

            <p className="fp-hero-sub">
              Track daily Rapido/Uber/Ola rides and Petrol/CNG expenses on one side, and full LR/Bilty, NIC E-Way Bill,
              FASTag, and TallyPrime XML on the other — all in ₹ INR across 14 Indian languages.
            </p>

            {/* Dynamic 14-language greeting/CTA strip */}
            <div
              id="hero-lang-greeting"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 12px',
                borderRadius: 10,
                background: 'rgba(56, 189, 248, 0.1)',
                border: '1px solid rgba(56, 189, 248, 0.24)',
                color: '#BAE6FD',
                fontSize: '0.82rem',
                fontWeight: 600,
                marginBottom: 20,
              }}
            >
              <Globe size={14} color="#38BDF8" />
              <span>
                {t.heroTitle} — <strong>{t.heroStartTrial}</strong>
              </span>
            </div>

            <div className="fp-hero-ctas">
              <button
                id="try-demo-btn"
                type="button"
                className="fp-btn-primary"
                onClick={() => openInteractiveDemoModal('rider')}
              >
                <Bike size={16} /> Open Rider &amp; Taxi Demo <ArrowRight size={15} />
              </button>
              <button
                id="open-fleet-demo-btn"
                type="button"
                className="fp-btn-outline"
                onClick={() => openInteractiveDemoModal('fleet')}
              >
                <Truck size={16} /> Open Trucks &amp; Transport Demo
              </button>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
              <button
                id="mobile-otp-btn"
                type="button"
                className="fp-btn-ghost"
                style={{ fontSize: '0.79rem', padding: '6px 12px' }}
                onClick={() => {
                  setOtpSent(false);
                  setOtpMsg('');
                  setShowOtpModal(true);
                }}
              >
                <Phone size={13} /> Mobile OTP Login (+91)
              </button>
              <button
                id="watch-rider-reel-btn"
                type="button"
                className="fp-btn-ghost"
                style={{ fontSize: '0.79rem', padding: '6px 12px' }}
                onClick={() => {
                  setReelMode('rider');
                  setShowReelModal(true);
                }}
              >
                <Play size={13} /> Rider Demo Video (60s)
              </button>
              <button
                id="watch-fleet-reel-btn"
                type="button"
                className="fp-btn-ghost"
                style={{ fontSize: '0.79rem', padding: '6px 12px' }}
                onClick={() => {
                  setReelMode('fleet');
                  setShowReelModal(true);
                }}
              >
                <Play size={13} /> Fleet Demo Video (60s)
              </button>
            </div>

            <div className="fp-hero-meta">
              <span>
                <ShieldCheck size={15} color="#34D399" /> 14-Day Free Trial (No Card)
              </span>
              <span>•</span>
              <span>14 Indian Languages + Voice TTS</span>
              <span>•</span>
              <span>Web, Windows &amp; Android</span>
            </div>
          </div>

          {/* Right Column: Glassmorphic Live Dashboard Preview Card */}
          <div className="fp-preview-card">
            <div className="fp-preview-head">
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#38BDF8', marginBottom: 3 }}>
                  ROUTELEDGER LIVE TELEMETRY
                </div>
                <strong>Mumbai → Pune → Bengaluru Corridor</strong>
                <span>NH-48 Highway + City Rider Sync</span>
              </div>
              <span
                style={{
                  background: 'rgba(16, 185, 129, 0.16)',
                  border: '1px solid rgba(52, 211, 153, 0.35)',
                  color: '#6EE7B7',
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                }}
              >
                ● LIVE ₹ INR
              </span>
            </div>

            {/* Animated SVG Highway Route */}
            <div
              style={{
                background: 'rgba(7, 13, 25, 0.72)',
                border: '1px solid rgba(56, 189, 248, 0.18)',
                borderRadius: 14,
                padding: '12px 14px',
                marginBottom: 14,
              }}
            >
              <svg viewBox="0 0 380 120" width="100%" height="112" fill="none" aria-label="Animated Highway Route">
                <defs>
                  <linearGradient id="rl-highway-grad" x1="16" y1="92" x2="360" y2="24" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="55%" stopColor="#0066FF" />
                    <stop offset="100%" stopColor="#34D399" />
                  </linearGradient>
                </defs>
                {/* Subtle highway base */}
                <path
                  d="M28 92 C105 92, 130 38, 200 54 C265 68, 295 26, 350 28"
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                {/* Glowing animated dash */}
                <path
                  d="M28 92 C105 92, 130 38, 200 54 C265 68, 295 26, 350 28"
                  stroke="url(#rl-highway-grad)"
                  strokeWidth="3.5"
                  strokeDasharray="10 6"
                  strokeLinecap="round"
                  className="rl-route-dash"
                />
                {/* Mumbai Node */}
                <circle cx="28" cy="92" r="7" fill="#38BDF8" />
                <text x="14" y="112" fill="#CBD5E1" fontSize="9.5" fontWeight="700">Mumbai</text>
                {/* Khalapur FASTag Toll */}
                <circle cx="132" cy="54" r="6" fill="#0EA5E9" />
                <rect x="88" y="24" width="90" height="18" rx="6" fill="rgba(15, 23, 42, 0.92)" stroke="rgba(56, 189, 248, 0.45)" />
                <text x="133" y="36" textAnchor="middle" fill="#7DD3FC" fontSize="8.5" fontWeight="700">FASTag -₹320</text>
                {/* Active Truck Node */}
                <circle cx="240" cy="54" r="12" fill="rgba(52, 211, 153, 0.25)" className="rl-pulse-ring" />
                <circle cx="240" cy="54" r="6" fill="#34D399" />
                <rect x="196" y="70" width="96" height="18" rx="6" fill="rgba(16, 185, 129, 0.16)" stroke="rgba(52, 211, 153, 0.4)" />
                <text x="244" y="82" textAnchor="middle" fill="#6EE7B7" fontSize="8.5" fontWeight="700">LR-401 • 64 km/h</text>
                {/* Bengaluru Destination Pin */}
                <circle cx="350" cy="28" r="8" fill="#34D399" />
                <text x="318" y="48" fill="#CBD5E1" fontSize="9.5" fontWeight="700">Bengaluru</text>
              </svg>
            </div>

            {/* Live ₹ INR Telemetry Chips */}
            <div className="fp-preview-kpis">
              <div className="fp-preview-kpi">
                <span>Rider Weekly Net Profit</span>
                <strong style={{ color: '#6EE7B7' }}>+₹18,450</strong>
              </div>
              <div className="fp-preview-kpi" style={{ borderLeftColor: '#34D399' }}>
                <span>Active Fleet Freight</span>
                <strong>₹2,84,000</strong>
              </div>
              <div className="fp-preview-kpi" style={{ borderLeftColor: '#0EA5E9' }}>
                <span>NHAI FASTag Matched</span>
                <span>14 Tolls • ₹4,680</span>
              </div>
              <div className="fp-preview-kpi" style={{ borderLeftColor: '#38BDF8' }}>
                <span>NIC E-Way Bill / IRN</span>
                <strong style={{ color: '#7DD3FC' }}>100% Verified</strong>
              </div>
            </div>

            {/* Gemini Vision OCR Receipt Scan Indicator */}
            <div className="fp-preview-ai">
              <ScanLine size={18} color="#34D399" style={{ flexShrink: 0 }} />
              <div>
                <strong style={{ color: '#6EE7B7' }}>Gemini Vision OCR Scan:</strong> HPCL Diesel ₹5,150 (54.5 L) &amp;
                Rapido Petrol ₹380 auto-logged to ledger.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Social Proof & Platform Strip */}
      <section className="fp-section fp-section-alt">
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Trusted by Indian Riders, Taxi Operators &amp; Transport Fleets</h2>
            <p>Real pilot results from 1-bike solo riders to multi-city transport companies.</p>
          </div>

          <div className="fp-partner-strip" style={{ marginBottom: 32 }}>
            {PARTNER_BADGES.map((partner) => (
              <div key={partner.name} className="fp-partner-pill">
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #38BDF8, #34D399)',
                    display: 'inline-block',
                  }}
                />
                <span>{partner.name}</span>
                <span style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 500 }}>• {partner.detail}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            <div className="fp-glass-card" style={{ padding: 20 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38BDF8', marginBottom: 6 }}>
                PERSONAL BIKE • ₹99/MO
              </div>
              <h3 className="fp-card-title">“Saves ₹1,200/mo on petrol &amp; repairs”</h3>
              <p className="fp-card-text">
                “I log my daily Rapido rides and petrol fills in 10 seconds. The ₹/km mileage &amp; service alerts paid for the ₹99 plan in week one.”
              </p>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#E2E8F0', marginTop: 12 }}>
                — Vikram S., Pune (Bajaj Pulsar 150)
              </div>
            </div>

            <div className="fp-glass-card" style={{ padding: 20 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#34D399', marginBottom: 6 }}>
                TAXI &amp; 4-VEHICLE OPERATOR • ₹499/MO
              </div>
              <h3 className="fp-card-title">“Daily Profit &amp; Khata in 1 tap”</h3>
              <p className="fp-card-text">
                “Tracking Mumbai–Pune airport Uber/Ola cabs and CNG slips used to take hours. Now driver khata and net profit update automatically.”
              </p>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#E2E8F0', marginTop: 12 }}>
                — Imran Shaikh, Mumbai (4 Vehicles)
              </div>
            </div>

            <div className="fp-glass-card" style={{ padding: 20 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#7DD3FC', marginBottom: 6 }}>
                12-TRUCK AGENCY • GROWTH
              </div>
              <h3 className="fp-card-title">“Saved ₹78,000/yr vs per-truck SaaS”</h3>
              <p className="fp-card-text">
                “Switching from ₹650/truck software to flat pricing + 1-click TallyPrime XML and WhatsApp LR dispatch cut billing time by 70%.”
              </p>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#E2E8F0', marginTop: 12 }}>
                — Bharat Express Logistics, Navi Mumbai
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Interactive Dual-Workspace Switcher */}
      <section id="features" className="fp-section">
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Two Dedicated Workspaces. Zero Clutter.</h2>
            <p>Switch between Rider &amp; Taxi Mode and Trucks &amp; Transport Mode to inspect every workflow built for India.</p>
            <div style={{ marginTop: 20 }}>
              <div className="fp-segmented" role="tablist" aria-label="Workspace Mode Switcher">
                <button
                  id="switch-rider-mode-btn"
                  type="button"
                  role="tab"
                  aria-selected={workspaceTab === 'rider'}
                  className={`fp-segmented-btn ${workspaceTab === 'rider' ? 'active' : ''}`}
                  onClick={() => setWorkspaceTab('rider')}
                >
                  Rider &amp; Taxi Mode
                </button>
                <button
                  id="switch-fleet-mode-btn"
                  type="button"
                  role="tab"
                  aria-selected={workspaceTab === 'fleet'}
                  className={`fp-segmented-btn ${workspaceTab === 'fleet' ? 'active' : ''}`}
                  onClick={() => setWorkspaceTab('fleet')}
                >
                  Trucks &amp; Transport Mode
                </button>
              </div>
            </div>
          </div>

          {workspaceTab === 'rider' ? (
            <div className="fp-features-grid">
              <div className="fp-glass-card" style={{ padding: 20 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(56, 189, 248, 0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <Bike size={20} color="#38BDF8" />
                </div>
                <h3 className="fp-card-title">Daily Rapido / Uber / Ola Payouts</h3>
                <p className="fp-card-text">
                  Track Cash vs. Wallet payouts, platform incentives, and daily ride counts in a fast 10-second mobile log.
                </p>
              </div>

              <div className="fp-glass-card" style={{ padding: 20 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16, 185, 129, 0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <Navigation size={20} color="#34D399" />
                </div>
                <h3 className="fp-card-title">Petrol / CNG Mileage (₹/km)</h3>
                <p className="fp-card-text">
                  Automatic ₹/km fuel cost analysis, true net daily profit after EMI/maintenance, and oil/DL/insurance expiry alerts.
                </p>
              </div>

              <div className="fp-glass-card" style={{ padding: 20 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(56, 189, 248, 0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <ScanLine size={20} color="#38BDF8" />
                </div>
                <h3 className="fp-card-title">Gemini Vision OCR Fuel Auto-Fill</h3>
                <p className="fp-card-text">
                  Snap any Indian Oil, HPCL, or CNG pump slip—AI extracts litres, ₹ amount, and odometer into your ledger instantly.
                </p>
              </div>

              <div className="fp-glass-card" style={{ padding: 20 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16, 185, 129, 0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <Receipt size={20} color="#34D399" />
                </div>
                <h3 className="fp-card-title">Driver Khata &amp; 14-Language Voice</h3>
                <p className="fp-card-text">
                  Log owner-driver split, advances, and hear daily profit summaries read aloud in Hindi, Tamil, Telugu, Marathi &amp; 10 more languages.
                </p>
              </div>
            </div>
          ) : (
            <div className="fp-features-grid">
              <div className="fp-glass-card" style={{ padding: 20 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(56, 189, 248, 0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <ShieldCheck size={20} color="#38BDF8" />
                </div>
                <h3 className="fp-card-title">1-Click NIC E-Way &amp; WhatsApp LR</h3>
                <p className="fp-card-text">
                  Verify NIC E-Way Bills &amp; IRN in 1 click, generate LR / Bilty PDFs, and auto-dispatch them to parties on WhatsApp.
                </p>
              </div>

              <div className="fp-glass-card" style={{ padding: 20 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16, 185, 129, 0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <QrCode size={20} color="#34D399" />
                </div>
                <h3 className="fp-card-title">5% GST Invoicing &amp; NPCI UPI Links</h3>
                <p className="fp-card-text">
                  Issue GTA 5% / 12% GST freight invoices embedded with instant NPCI UPI payment links for faster party collections.
                </p>
              </div>

              <div className="fp-glass-card" style={{ padding: 20 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(56, 189, 248, 0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <Truck size={20} color="#38BDF8" />
                </div>
                <h3 className="fp-card-title">NHAI FASTag &amp; Idle Truck Alerts</h3>
                <p className="fp-card-text">
                  Auto-reconcile NHAI FASTag toll deductions to active trips, track AIS-140 GPS webhooks, and catch idle trucks early.
                </p>
              </div>

              <div className="fp-glass-card" style={{ padding: 20 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16, 185, 129, 0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <FileSpreadsheet size={20} color="#34D399" />
                </div>
                <h3 className="fp-card-title">GSTR-1 CSV &amp; TallyPrime XML</h3>
                <p className="fp-card-text">
                  1-click CA-ready TallyPrime Voucher XML and GSTR-1 CSV exports, plus Gemini AI Health Audit PDF reports.
                </p>
              </div>
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: 26 }}>
            <button
              type="button"
              className="fp-btn-primary"
              onClick={() => openInteractiveDemoModal(workspaceTab)}
            >
              Try Interactive {workspaceTab === 'rider' ? 'Rider & Taxi' : 'Trucks & Transport'} Demo <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* 4. Transparent ₹ INR Pricing with Monthly/Annual Toggle */}
      <section id="plans" className="fp-section fp-section-alt">
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Transparent ₹ INR Pricing — Zero Per-Truck Tax</h2>
            <p>14-Day Full-Feature Trial (No Card Required). Switch to Annual &amp; get 2 Months Free (17% Off).</p>
            <div style={{ marginTop: 18 }}>
              <div className="fp-segmented" role="group" aria-label="Billing Cycle Toggle">
                <button
                  id="billing-monthly-btn"
                  type="button"
                  className={`fp-segmented-btn ${billingCycle === 'monthly' ? 'active' : ''}`}
                  onClick={() => setBillingCycle('monthly')}
                >
                  Monthly
                </button>
                <button
                  id="billing-annual-btn"
                  type="button"
                  className={`fp-segmented-btn ${billingCycle === 'annual' ? 'active' : ''}`}
                  onClick={() => setBillingCycle('annual')}
                >
                  Annual (2 Months Free)
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))', gap: 16, alignItems: 'stretch' }}>
            {(['personal', 'starter', 'growth', 'enterprise'] as const).map((key) => {
              const info = PLAN_LIMITS[key];
              const displayPrice = billingCycle === 'annual' ? info.priceInr * 10 : info.priceInr;
              const isPopular = key === 'growth';
              const preferredType = key === 'personal' || key === 'starter' ? 'individual' : key === 'growth' ? 'company' : 'enterprise';
              return (
                <div
                  key={key}
                  className="fp-glass-card"
                  style={{
                    padding: 22,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 16,
                    border: isPopular ? '2px solid #38BDF8' : undefined,
                    background: isPopular
                      ? 'linear-gradient(180deg, rgba(0, 102, 255, 0.16) 0%, rgba(15, 23, 42, 0.88) 100%)'
                      : undefined,
                    boxShadow: isPopular ? '0 24px 60px rgba(0, 102, 255, 0.25)' : undefined,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 24 }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: isPopular ? '#6EE7B7' : '#38BDF8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        {key === 'personal' ? 'Rider & Bike' : key === 'starter' ? 'Taxi & Small Owner' : key === 'growth' ? 'Transport Company' : 'SaaS Fleet'}
                      </span>
                      {isPopular && (
                        <span
                          style={{
                            background: 'linear-gradient(135deg, #0066FF, #0EA5E9)',
                            color: '#FFFFFF',
                            padding: '3px 9px',
                            borderRadius: 999,
                            fontSize: '0.7rem',
                            fontWeight: 800,
                          }}
                        >
                          Most Popular
                        </span>
                      )}
                    </div>
                    <strong style={{ fontSize: '1.08rem', color: '#FFFFFF', display: 'block', marginTop: 6 }}>
                      {info.label}
                    </strong>
                    <div style={{ fontSize: '1.95rem', fontWeight: 800, color: isPopular ? '#38BDF8' : '#FFFFFF', marginTop: 8 }}>
                      ₹{displayPrice.toLocaleString('en-IN')}{' '}
                      <span style={{ fontSize: '0.84rem', fontWeight: 500, color: '#94A3B8' }}>
                        / {billingCycle === 'annual' ? 'yr' : 'mo'}
                      </span>
                    </div>
                    {key === 'personal' && (
                      <div style={{ fontSize: '0.75rem', color: '#6EE7B7', fontWeight: 700, marginTop: 3 }}>
                        Just ₹3.30 / day • +1 Vehicle @ ₹49/mo
                      </div>
                    )}
                    <ul className="plan-features" style={{ marginTop: 14, color: isPopular ? '#E2E8F0' : '#CBD5E1' }}>
                      <li><Check size={14} color="#34D399" /> 1 – {info.maxVehicles} Vehicles</li>
                      <li><Check size={14} color="#34D399" /> Up to {info.maxUsers === 999 ? 'Unlimited' : info.maxUsers} Team Users</li>
                      <li><Check size={14} color="#34D399" /> {info.maxBranches === 999 ? 'Unlimited' : info.maxBranches} Branch(es)</li>
                      <li>
                        <Check size={14} color="#34D399" />{' '}
                        {key === 'personal'
                          ? 'Rapido/Uber Log + Offline + OCR'
                          : key === 'starter'
                            ? 'Trip, Fuel OCR & WhatsApp LR'
                            : key === 'growth'
                              ? 'Tally XML + UPI + AI Copilot'
                              : 'NIC E-Way + White-Label + GPS'}
                      </li>
                    </ul>
                  </div>
                  <button
                    type="button"
                    className={isPopular ? 'fp-btn-primary' : 'fp-btn-outline'}
                    disabled={loading}
                    onClick={() => handleGoogleSignIn(preferredType)}
                  >
                    {key === 'personal'
                      ? `Start Personal (₹${displayPrice.toLocaleString('en-IN')}/${billingCycle === 'annual' ? 'yr' : 'mo'})`
                      : `Start 14-Day Trial`}
                    {isPopular && <ArrowRight size={14} />}
                  </button>
                </div>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 16,
              padding: '12px 16px',
              borderRadius: 12,
              background: 'rgba(15, 23, 42, 0.72)',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              textAlign: 'center',
              fontSize: '0.82rem',
              color: '#CBD5E1',
            }}
          >
            <strong style={{ color: '#FFFFFF' }}>In-App Add-Ons:</strong> Extra Rider Vehicle (<code>₹49/mo</code>) • WhatsApp Auto-Dispatch Pack (<code>₹499/mo</code> for 1,000 alerts) • White-Label Custom Domain (<code>₹2,499/mo</code>) • AIS-140 GPS Hardware (<code>₹3,500–₹4,500</code> + <code>₹150/truck/mo</code>)
          </div>

          {/* Interactive Fleet ROI Calculator */}
          <div className="fp-glass-card" style={{ marginTop: 24, padding: 22 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#FFFFFF' }}>Interactive Fleet ROI &amp; Competitor Savings Calculator</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#94A3B8' }}>
                  Slide your fleet size to compare RouteLedger flat pricing vs. ₹500/truck/month SaaS
                </p>
              </div>
              <strong className="mono" style={{ color: '#38BDF8', fontSize: '1rem' }}>
                {simTrucks} {simTrucks === 1 ? 'Truck' : 'Trucks'}
              </strong>
            </div>
            <input
              aria-label="Simulate fleet size"
              type="range"
              min={1}
              max={250}
              value={simTrucks}
              onChange={(e) => setSimTrucks(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#38BDF8', marginBottom: 14 }}
            />
            {(() => {
              const moPrice =
                simTrucks <= PLAN_LIMITS.starter.maxVehicles
                  ? PLAN_LIMITS.starter.priceInr
                  : simTrucks <= PLAN_LIMITS.growth.maxVehicles
                    ? PLAN_LIMITS.growth.priceInr
                    : PLAN_LIMITS.enterprise.priceInr;
              const tierLabel =
                simTrucks <= PLAN_LIMITS.starter.maxVehicles
                  ? `Starter (1–${PLAN_LIMITS.starter.maxVehicles})`
                  : simTrucks <= PLAN_LIMITS.growth.maxVehicles
                    ? `Growth (1–${PLAN_LIMITS.growth.maxVehicles})`
                    : `Enterprise (1–${PLAN_LIMITS.enterprise.maxVehicles})`;
              const ourYr = billingCycle === 'annual' ? moPrice * 10 : moPrice * 12;
              const rivalYr = simTrucks * 500 * 12;
              const savings = Math.max(0, rivalYr - ourYr);
              return (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <div style={{ padding: 12, borderRadius: 10, background: 'rgba(30, 41, 59, 0.7)', border: '1px solid rgba(148, 163, 184, 0.16)' }}>
                    <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>Recommended Tier</div>
                    <div style={{ fontWeight: 700, marginTop: 2, color: '#FFFFFF' }}>{tierLabel}</div>
                    <div className="mono" style={{ fontWeight: 800, color: '#38BDF8', fontSize: '1.05rem', marginTop: 2 }}>
                      {billingCycle === 'annual' ? `₹${(moPrice * 10).toLocaleString('en-IN')}/yr` : `₹${moPrice.toLocaleString('en-IN')}/mo`}
                    </div>
                  </div>
                  <div style={{ padding: 12, borderRadius: 10, background: 'rgba(30, 41, 59, 0.7)', border: '1px solid rgba(148, 163, 184, 0.16)' }}>
                    <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>Per-Truck SaaS Avg</div>
                    <div className="mono" style={{ fontWeight: 800, fontSize: '1.05rem', marginTop: 4, color: '#FFFFFF' }}>
                      ₹{rivalYr.toLocaleString('en-IN')}/yr
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#94A3B8', marginTop: 2 }}>@ ₹500/truck/month</div>
                  </div>
                  <div style={{ padding: 12, borderRadius: 10, background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(52, 211, 153, 0.35)' }}>
                    <div style={{ fontSize: '0.78rem', color: '#A7F3D0' }}>Your Annual Savings</div>
                    <div className="mono" style={{ fontWeight: 800, color: '#6EE7B7', fontSize: '1.05rem', marginTop: 4 }}>
                      ₹{savings.toLocaleString('en-IN')}/yr
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#A7F3D0', marginTop: 2 }}>
                      Only ₹{Math.round(ourYr / 12 / simTrucks)} / truck / month
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* Platforms & Final Glassmorphic CTA Banner */}
      <section id="platforms" className="fp-section">
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Runs natively on Web, Windows &amp; Android</h2>
            <p>Real-time Google Cloud Firestore sync across office desktops and driver phones.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 36 }}>
            <div className="fp-glass-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Globe size={20} color="#38BDF8" />
                  <strong style={{ color: '#FFFFFF' }}>Web Application</strong>
                </div>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(56, 189, 248, 0.16)', color: '#7DD3FC' }}>
                  v3.0 Pro
                </span>
              </div>
              <p className="fp-card-text">Hosted live on Google Cloud Run with instant browser access and offline-first sync.</p>
            </div>
            <div className="fp-glass-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Laptop size={20} color="#38BDF8" />
                  <strong style={{ color: '#FFFFFF' }}>Windows Desktop (.exe)</strong>
                </div>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(56, 189, 248, 0.16)', color: '#7DD3FC' }}>
                  v3.0.0
                </span>
              </div>
              <p className="fp-card-text" style={{ marginBottom: 10 }}>
                Electron desktop app with native PDF invoice, LR/Bilty printing, and Tally XML export.
              </p>
              <a
                href="https://github.com/anbarasu366-lab/my-transport-crm/releases/latest"
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '0.82rem', fontWeight: 700, color: '#38BDF8', textDecoration: 'none' }}
              >
                Download Windows .EXE →
              </a>
            </div>
            <div className="fp-glass-card" style={{ padding: 20, border: '1px solid rgba(52, 211, 153, 0.38)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Smartphone size={20} color="#34D399" />
                  <strong style={{ color: '#FFFFFF' }}>Android App (.apk / .aab)</strong>
                </div>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(16, 185, 129, 0.18)', color: '#6EE7B7' }}>
                  v3.0.0 • New
                </span>
              </div>
              <p className="fp-card-text" style={{ marginBottom: 10 }}>
                Updated Android 8+ field app for Rapido/Uber riders &amp; truck drivers with Gemini OCR &amp; POD capture.
              </p>
              <a
                id="download-android-apk-link"
                href="https://github.com/anbarasu366-lab/my-transport-crm/releases/latest/download/RouteLedger-v3.0.0-Android.apk"
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '0.82rem', fontWeight: 700, color: '#6EE7B7', textDecoration: 'none' }}
              >
                Download Direct Android APK (v3.0.0) →
              </a>
            </div>
          </div>

          <div
            style={{
              background: 'linear-gradient(135deg, rgba(0, 102, 255, 0.28) 0%, rgba(16, 185, 129, 0.22) 100%)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: 22,
              padding: '38px 24px',
              textAlign: 'center',
              backdropFilter: 'blur(16px)',
              boxShadow: '0 24px 60px rgba(0, 102, 255, 0.18)',
            }}
          >
            <h2 style={{ margin: '0 0 10px', fontSize: 'clamp(1.4rem, 2.8vw, 2.05rem)', fontWeight: 800, color: '#FFFFFF' }}>
              Ready to Stop Paying Per-Truck Tax?
            </h2>
            <p style={{ margin: '0 auto 24px', maxWidth: 620, fontSize: '0.96rem', color: '#E2E8F0', lineHeight: 1.55 }}>
              Start tracking every ₹ INR of profit across Rapido/Uber/Ola bikes, taxis, and highway fleets with Gemini Vision OCR, NIC E-Way Bills, and TallyPrime XML.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
              <button
                type="button"
                className="fp-btn-primary"
                disabled={loading}
                onClick={() => handleGoogleSignIn('company')}
              >
                {t.heroStartTrial} <ArrowRight size={15} />
              </button>
              <button
                type="button"
                className="fp-btn-outline"
                onClick={() => openInteractiveDemoModal(workspaceTab)}
              >
                Open Interactive Demo
              </button>
              <a
                href="https://github.com/anbarasu366-lab/my-transport-crm/releases/latest/download/RouteLedger-v3.0.0-Android.apk"
                target="_blank"
                rel="noopener noreferrer"
                className="fp-btn-ghost"
                style={{ textDecoration: 'none' }}
              >
                <Smartphone size={15} /> Download Android v3.0.0 (.APK)
              </a>
              <a
                href="https://wa.me/?text=RouteLedger%20Transport%20CRM"
                target="_blank"
                rel="noopener noreferrer"
                className="fp-btn-ghost"
                style={{ textDecoration: 'none' }}
              >
                <MessageCircle size={15} /> WhatsApp Support
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Dark Navy 4-Column Footer */}
      <footer className="fp-footer">
        <div className="fp-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 24,
              paddingBottom: 24,
              borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <BrandLogo3D size={26} />
                <strong style={{ fontSize: '1.04rem', color: '#FFFFFF' }}>RouteLedger</strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#94A3B8', lineHeight: 1.55 }}>
                India&apos;s AI-first Transport &amp; Fleet Ledger for bikes, cabs, and highway trucks.
              </p>
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#FFFFFF', marginBottom: 8, fontSize: '0.86rem' }}>Workspaces</div>
              <div style={{ display: 'grid', gap: 6, fontSize: '0.82rem' }}>
                <button type="button" onClick={() => openInteractiveDemoModal('rider')} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#94A3B8', cursor: 'pointer' }}>
                  Rider &amp; Taxi Demo
                </button>
                <button type="button" onClick={() => openInteractiveDemoModal('fleet')} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#94A3B8', cursor: 'pointer' }}>
                  Trucks &amp; Transport Demo
                </button>
                <a href="#plans" style={{ color: '#94A3B8', textDecoration: 'none' }}>₹ INR Pricing Plans</a>
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#FFFFFF', marginBottom: 8, fontSize: '0.86rem' }}>Integrations</div>
              <div style={{ display: 'grid', gap: 6, fontSize: '0.82rem' }}>
                <a href="#features" style={{ color: '#94A3B8', textDecoration: 'none' }}>NHAI FASTag &amp; GPS</a>
                <a href="#features" style={{ color: '#94A3B8', textDecoration: 'none' }}>NIC E-Way Bill &amp; 5% GST</a>
                <a href="#features" style={{ color: '#94A3B8', textDecoration: 'none' }}>TallyPrime XML &amp; OCR</a>
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#FFFFFF', marginBottom: 8, fontSize: '0.86rem' }}>Contact &amp; Apps</div>
              <div style={{ display: 'grid', gap: 6, fontSize: '0.82rem', color: '#94A3B8' }}>
                <span>support@routeledger.in</span>
                <a href="#platforms" style={{ color: '#94A3B8', textDecoration: 'none' }}>Web, Windows &amp; Android</a>
                <span>14 Indian Languages</span>
              </div>
            </div>
          </div>
          <div className="fp-footer-inner" style={{ paddingTop: 16 }}>
            <span>© 2026 RouteLedger • All rights reserved</span>
            <span>Made with ♥ in India for Transporters</span>
          </div>
        </div>
      </footer>

      {/* 5. Interactive Sample ₹ INR Ledger Demo Modal */}
      {demoModalMode && (
        <div
          className="modal-backdrop"
          style={{ background: 'rgba(2, 6, 23, 0.78)', backdropFilter: 'blur(8px)' }}
          onClick={() => setDemoModalMode(null)}
        >
          <div
            className="modal fp-glass-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 740,
              width: '100%',
              padding: 24,
              background: '#0F172A',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              color: '#F8FAFC',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10 }}>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#38BDF8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Interactive Sample ₹ INR Ledger
                </div>
                <h3 style={{ margin: '2px 0 0', color: '#FFFFFF', fontSize: '1.16rem' }}>
                  {demoModalMode === 'rider' ? 'Rider & Taxi Demo Workspace' : 'Trucks & Transport Demo Workspace'}
                </h3>
              </div>
              <button
                type="button"
                className="fp-btn-ghost"
                style={{ padding: '6px 10px' }}
                aria-label="Close Demo Modal"
                onClick={() => setDemoModalMode(null)}
              >
                <X size={16} />
              </button>
            </div>

            {/* Quick Mode Switch inside Modal */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`fp-segmented-btn ${demoModalMode === 'rider' ? 'active' : ''}`}
                style={{ border: '1px solid rgba(148,163,184,0.25)' }}
                onClick={() => openInteractiveDemoModal('rider')}
              >
                Rider &amp; Taxi Ledger
              </button>
              <button
                type="button"
                className={`fp-segmented-btn ${demoModalMode === 'fleet' ? 'active' : ''}`}
                style={{ border: '1px solid rgba(148,163,184,0.25)' }}
                onClick={() => openInteractiveDemoModal('fleet')}
              >
                Trucks &amp; Transport Ledger
              </button>
            </div>

            {/* Summary KPIs */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
              <div className="fp-preview-kpi">
                <span>Gross Revenue</span>
                <strong>₹{activeGross.toLocaleString('en-IN')}</strong>
              </div>
              <div className="fp-preview-kpi" style={{ borderLeftColor: '#F59E0B' }}>
                <span>Fuel / Toll / Exp</span>
                <strong>₹{activeExpense.toLocaleString('en-IN')}</strong>
              </div>
              <div className="fp-preview-kpi" style={{ borderLeftColor: '#34D399' }}>
                <span>Net Profit</span>
                <strong style={{ color: '#6EE7B7' }}>₹{activeNet.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            {/* Interactive Sample Rows */}
            <div style={{ display: 'grid', gap: 8, maxHeight: 230, overflowY: 'auto', marginBottom: 14 }}>
              {activeRows.map((row) => (
                <div
                  key={row.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(30, 41, 59, 0.72)',
                    border: '1px solid rgba(148, 163, 184, 0.16)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#FFFFFF' }}>{row.title}</div>
                    <div style={{ fontSize: '0.76rem', color: '#94A3B8' }}>{row.subtitle}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div className="mono" style={{ fontWeight: 800, color: '#6EE7B7', fontSize: '0.9rem' }}>
                        +₹{(row.grossInr - row.expenseInr).toLocaleString('en-IN')}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#7DD3FC' }}>{row.tag}</div>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete sample row"
                      onClick={() => handleDeleteSampleRow(row.id)}
                      style={{
                        background: 'rgba(239, 68, 68, 0.14)',
                        border: '1px solid rgba(248, 113, 113, 0.3)',
                        color: '#FCA5A5',
                        borderRadius: 8,
                        padding: 6,
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Add Sample Entry */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '2fr 1fr 1fr auto',
                gap: 8,
                marginBottom: 16,
              }}
            >
              <input
                className="input"
                style={{ background: '#1E293B', color: '#FFFFFF', borderColor: 'rgba(148,163,184,0.28)' }}
                placeholder={demoModalMode === 'rider' ? 'Add sample ride shift...' : 'Add sample LR / trip...'}
                value={newEntryTitle}
                onChange={(e) => setNewEntryTitle(e.target.value)}
              />
              <input
                className="input mono"
                type="number"
                style={{ background: '#1E293B', color: '#FFFFFF', borderColor: 'rgba(148,163,184,0.28)' }}
                placeholder="Gross ₹"
                value={newEntryGross}
                onChange={(e) => setNewEntryGross(e.target.value)}
              />
              <input
                className="input mono"
                type="number"
                style={{ background: '#1E293B', color: '#FFFFFF', borderColor: 'rgba(148,163,184,0.28)' }}
                placeholder="Exp ₹"
                value={newEntryExpense}
                onChange={(e) => setNewEntryExpense(e.target.value)}
              />
              <button type="button" className="fp-btn-ghost" onClick={handleAddSampleRow}>
                <Plus size={15} /> Add
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
                Add or delete entries above, or launch the full CRM workspace with Tally XML, OCR &amp; GPS.
              </span>
              <button
                id="launch-full-workspace-btn"
                type="button"
                className="fp-btn-primary"
                onClick={() => {
                  const target = demoModalMode;
                  setDemoModalMode(null);
                  onOpenDemo(target);
                }}
              >
                Launch Full {demoModalMode === 'rider' ? 'Rider & Taxi' : 'Trucks & Transport'} Workspace <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile OTP Modal */}
      {showOtpModal && (
        <div className="modal-backdrop" onClick={() => setShowOtpModal(false)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420, width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Phone size={18} color="var(--accent)" /> Mobile OTP Rider Login (+91)
              </h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowOtpModal(false)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Fast 10-second sign-in for Rapido, Uber, Ola riders &amp; truck drivers without typing an email.
            </p>
            {otpMsg && <div className="alert alert-info" style={{ marginBottom: 10 }}>{otpMsg}</div>}
            {!otpSent ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <label className="field">
                  <span>10-Digit Mobile Number (+91)</span>
                  <input
                    id="otp-phone-input"
                    className="input mono"
                    placeholder="9876543210"
                    maxLength={10}
                    value={otpPhone}
                    onChange={(e) => setOtpPhone(e.target.value.replace(/\D/g, ''))}
                  />
                </label>
                <button
                  id="send-otp-btn"
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (otpPhone.length < 10) {
                      setOtpMsg('Please enter a valid 10-digit Indian mobile number.');
                      return;
                    }
                    setOtpSent(true);
                    setOtpCode('123456');
                    setOtpMsg(`OTP sent to +91 ${otpPhone}. (Instant Sandbox OTP: 123456)`);
                  }}
                >
                  Send OTP
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <label className="field">
                  <span>Enter 6-Digit OTP</span>
                  <input
                    id="otp-code-input"
                    className="input mono"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  />
                </label>
                <button
                  id="verify-otp-btn"
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (otpCode.length < 4) {
                      setOtpMsg('Enter the 6-digit OTP.');
                      return;
                    }
                    try {
                      localStorage.setItem('mtc_mobile_otp_phone', `+91${otpPhone}`);
                      localStorage.setItem('mtcrm_app_mode', workspaceTab);
                    } catch {
                      // ignore
                    }
                    setShowOtpModal(false);
                    onPreferredTypeSelected(workspaceTab === 'rider' ? 'individual' : 'company');
                    onOpenDemo(workspaceTab);
                  }}
                >
                  Verify &amp; Open {workspaceTab === 'rider' ? 'Rider & Taxi' : 'Trucks & Transport'} Workspace
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 60s Demo Video Modal */}
      {showReelModal && (
        <div className="modal-backdrop" onClick={() => setShowReelModal(false)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680, width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Play size={18} color="var(--accent)" /> 60-Second Demo — {reelMode === 'rider' ? 'Rider & Taxi Operators' : 'Trucks & Transport'}
              </h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowReelModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              <button
                id="modal-rider-video-btn"
                type="button"
                className={`btn btn-sm ${reelMode === 'rider' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setReelMode('rider')}
              >
                Rider &amp; Taxi Operators Video
              </button>
              <button
                id="modal-fleet-video-btn"
                type="button"
                className={`btn btn-sm ${reelMode === 'fleet' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setReelMode('fleet')}
              >
                Trucks &amp; Transport Video
              </button>
            </div>
            <DemoReelPlayer
              key={reelMode}
              lang={reelLang}
              onLangChange={setReelLang}
              mode={reelMode}
              onTryLive={() => {
                setShowReelModal(false);
                onOpenDemo(reelMode);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

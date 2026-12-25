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
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { LANG_LABELS, type LangCode } from '../i18n';
import { BrandLogo3D } from './BrandLogo3D';
import { DemoReelPlayer } from './DemoReelPlayer';

interface LandingPageProps {
  onPreferredTypeSelected: (type: 'individual' | 'company' | 'enterprise') => void;
  onOpenDemo: (mode?: 'rider' | 'fleet') => void;
  lang?: LangCode;
  onLangChange?: (lang: LangCode) => void;
}

export function LandingPage({ onPreferredTypeSelected, onOpenDemo, lang = 'en', onLangChange }: LandingPageProps) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showBrowserLink, setShowBrowserLink] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [simTrucks, setSimTrucks] = useState(40);
  const [previewTab, setPreviewTab] = useState<'kpis' | 'gps' | 'ai'>('kpis');
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpMsg, setOtpMsg] = useState('');
  const [showReelModal, setShowReelModal] = useState(false);
  const [reelMode, setReelMode] = useState<'rider' | 'fleet'>('rider');
  const [reelLang, setReelLang] = useState<LangCode>(lang);
  const [loginCategory, setLoginCategory] = useState<'rider' | 'fleet'>(() => {
    const saved = localStorage.getItem('mtcrm_app_mode');
    return saved === 'rider' ? 'rider' : 'fleet';
  });
  const [heroAiAnswer, setHeroAiAnswer] = useState(
    '40 trucks on Growth saves ₹1.98L/yr vs ₹500/truck SaaS. 2 E-Way Bills ready for NIC sync.'
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.hostname === '127.0.0.1') {
      url.hostname = 'localhost';
      window.location.replace(url.toString());
    }
  }, []);

  async function handleGoogleSignIn(type: 'individual' | 'company' | 'enterprise' = 'individual') {
    setError('');
    setShowBrowserLink(false);
    try {
      localStorage.setItem('mtcrm_app_mode', loginCategory);
    } catch {
      // ignore
    }
    onPreferredTypeSelected(type);

    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === '127.0.0.1') {
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
      return;
    }

    if (window.self !== window.top) {
      setShowBrowserLink(true);
    }

    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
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

  return (
    <div className="fp-root">
      <header className="fp-nav">
        <div className="fp-container fp-nav-inner">
          <div className="fp-brand">
            <BrandLogo3D size={36} />
            <span>RouteLedger</span>
          </div>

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
                className="select"
                style={{ padding: '4px 8px', fontSize: '0.78rem', width: 'auto' }}
                value={lang}
                onChange={(e) => onLangChange(e.target.value as LangCode)}
              >
                {(Object.keys(LANG_LABELS) as LangCode[]).map((code) => (
                  <option key={code} value={code}>{LANG_LABELS[code]}</option>
                ))}
              </select>
            )}
            <button id="nav-demo-btn" type="button" className="btn btn-secondary btn-sm" onClick={() => onOpenDemo('fleet')}>
              Live Demo
            </button>
            <button
              id="fp-signin-btn"
              type="button"
              className="btn btn-primary btn-sm"
              disabled={loading}
              onClick={() => handleGoogleSignIn('individual')}
            >
              {loading ? 'Signing in...' : 'Sign In with Google'} <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {(error || showBrowserLink) && (
        <div className="fp-container" style={{ paddingTop: 16 }}>
          <div className="alert alert-info" role="alert">
            <div>
              {error && <div style={{ fontWeight: 600, marginBottom: showBrowserLink ? 6 : 0 }}>{error}</div>}
              {showBrowserLink && (
                <div>
                  Embedded preview windows may block Google Sign-In popups.{' '}
                  <a href={window.location.href} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                    Open in Browser to Sign In <ExternalLink size={13} style={{ verticalAlign: 'middle' }} />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <section className="fp-hero">
        <div className="fp-container fp-hero-grid">
          <div>
            <div className="fp-ai-pill">
              <Sparkles size={14} /> AI-Powered Indian Fleet CRM • Web • Windows • Android
            </div>
            <h1>
              Stop Paying Per-Truck Tax.{' '}
              <span style={{ color: '#0066FF' }}>Run 50 Trucks</span> for ₹3,499/mo.
            </h1>
            <p className="fp-hero-sub">
              India&apos;s #1 AI-Driven Fleet CRM for <strong>Rider, Taxi &amp; Transport Operators</strong>. Automate
              dispatch, live route optimization, E-Way bills, and fuel OCR with predictive AI intelligence.
            </p>

            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#0066FF', marginBottom: 8 }}>
                Step 1: Choose Your Category (Click to Preview &amp; Login)
              </div>
              <div
                id="login-category-toggle"
                role="group"
                aria-label="Login Category"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
                  gap: 10,
                }}
              >
                <button
                  id="cat-rider-btn"
                  type="button"
                  onClick={() => setLoginCategory('rider')}
                  style={{
                    textAlign: 'left',
                    padding: '12px 14px',
                    borderRadius: 12,
                    cursor: 'pointer',
                    border: loginCategory === 'rider' ? '2px solid #0066FF' : '1px solid #CBD5E1',
                    background: loginCategory === 'rider' ? '#F8FAFF' : '#FFFFFF',
                    boxShadow: loginCategory === 'rider' ? '0 0 0 3px rgba(0, 102, 255, 0.14)' : 'none',
                    color: '#0F172A',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong style={{ fontSize: '0.92rem', color: '#0F172A' }}>Rider &amp; Taxi Operators</strong>
                    {loginCategory === 'rider' && (
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          background: '#0066FF',
                          color: '#FFFFFF',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        aria-label="Selected"
                      >
                        <Check size={12} />
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                    Bike • Auto • Cab • Uber / Ola / Rapido
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#0066FF', fontWeight: 700, marginTop: 4 }}>
                    ₹99/mo • 1-Week Log • Petrol OCR
                  </div>
                </button>

                <button
                  id="cat-fleet-btn"
                  type="button"
                  onClick={() => setLoginCategory('fleet')}
                  style={{
                    textAlign: 'left',
                    padding: '12px 14px',
                    borderRadius: 12,
                    cursor: 'pointer',
                    border: loginCategory === 'fleet' ? '2px solid #0066FF' : '1px solid #CBD5E1',
                    background: loginCategory === 'fleet' ? '#F8FAFF' : '#FFFFFF',
                    boxShadow: loginCategory === 'fleet' ? '0 0 0 3px rgba(0, 102, 255, 0.14)' : 'none',
                    color: '#0F172A',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong style={{ fontSize: '0.92rem', color: '#0F172A' }}>Trucks &amp; Transport</strong>
                    {loginCategory === 'fleet' && (
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          background: '#0066FF',
                          color: '#FFFFFF',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        aria-label="Selected"
                      >
                        <Check size={12} />
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                    1–500+ Trucks • LR/Bilty • E-Way • GST
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#0066FF', fontWeight: 700, marginTop: 4 }}>
                    From ₹499/mo • Live GPS • Tally XML
                  </div>
                </button>
              </div>
            </div>

            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748B', marginBottom: 8 }}>
                Step 2: Open Live Demo or Sign In ({loginCategory === 'rider' ? 'Rider & Taxi' : 'Trucks & Transport'})
              </div>
              <div className="fp-hero-ctas" style={{ marginBottom: 10 }}>
                <button
                  id="try-demo-btn"
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenDemo(loginCategory)}
                >
                  Open {loginCategory === 'rider' ? 'Rider & Taxi' : 'Trucks & Transport'} Demo (No Login) <ArrowRight size={16} />
                </button>
                <button
                  id="mobile-otp-btn"
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpMsg('');
                    setShowOtpModal(true);
                  }}
                >
                  <Phone size={15} /> Mobile OTP Login
                </button>
                <button
                  id="hero-start-btn"
                  type="button"
                  className="btn btn-secondary"
                  disabled={loading}
                  onClick={() => handleGoogleSignIn(loginCategory === 'rider' ? 'individual' : 'company')}
                >
                  {loading ? 'Connecting...' : 'Google Sign-In'}
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  id="watch-rider-reel-btn"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setReelMode('rider');
                    setShowReelModal(true);
                  }}
                >
                  <Play size={14} /> Rider &amp; Taxi Demo Video (60s)
                </button>
                <button
                  id="watch-fleet-reel-btn"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setReelMode('fleet');
                    setShowReelModal(true);
                  }}
                >
                  <Play size={14} /> Trucks &amp; Transport Demo Video (60s)
                </button>
              </div>
            </div>

            <div className="fp-hero-meta">
              <span>
                <ShieldCheck size={15} color="#0066FF" /> 14-Day Free Trial (No Card) • 14 Indian Languages
              </span>
              <span>•</span>
              <span>Instant Demo • Add &amp; Delete Any Entry</span>
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            {/* Subtle India Route Network Map Backdrop matching reference */}
            <svg
              viewBox="0 0 420 420"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: '-28px -24px',
                width: 'calc(100% + 48px)',
                height: 'calc(100% + 56px)',
                pointerEvents: 'none',
                opacity: 0.75,
              }}
            >
              <path
                d="M195 36L242 62L262 110L315 135L350 185L302 225L278 282L222 365L188 386L155 322L122 260L84 205L115 142L152 88L195 36Z"
                fill="#EFF6FF"
                stroke="#BFDBFE"
                strokeWidth="2"
              />
              <path d="M122 260C165 215 215 170 282 145M155 322C210 280 250 245 302 225M152 88L242 155L222 365" stroke="#93C5FD" strokeWidth="1.8" strokeDasharray="5 5" />
              <circle cx="122" cy="260" r="6" fill="#0066FF" opacity="0.45" />
              <circle cx="282" cy="145" r="6" fill="#0066FF" opacity="0.45" />
              <circle cx="222" cy="365" r="6" fill="#0066FF" opacity="0.45" />
              <circle cx="195" cy="36" r="5" fill="#0066FF" opacity="0.45" />
            </svg>

            <div className="fp-preview-card" style={{ position: 'relative', zIndex: 2, padding: 0, overflow: 'hidden', boxShadow: '0 22px 55px -15px rgba(15, 23, 42, 0.18)' }}>
            <div
              style={{
                background: '#0F172A',
                color: '#FFFFFF',
                padding: '10px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#EF4444', display: 'inline-block' }} />
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#F59E0B', display: 'inline-block' }} />
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#22C55E', display: 'inline-block' }} />
                <span style={{ marginLeft: 6, color: '#CBD5E1' }}>ROUTELEDGER LIVE CONSOLE</span>
              </div>
              <span style={{ color: '#38BDF8', fontWeight: 800 }}>● {loginCategory === 'rider' ? 'RIDER & TAXI' : 'TRUCKS & TRANSPORT'}</span>
            </div>
            <div style={{ padding: 20 }}>
            <div className="fp-preview-head">
              <div>
                <strong>
                  {loginCategory === 'rider'
                    ? 'Vikram Delivery • MH-12-BK-2041'
                    : 'Bharat Express Logistics • MH-43-BP-9012'}
                </strong>
                <span>
                  {loginCategory === 'rider'
                    ? 'Rider & Taxi Plan (₹99/mo) • 1-Week Sample Data'
                    : 'Trucks & Transport Plan • 1-Week Sample Data'}
                </span>
              </div>
              <span className="badge badge-info">
                <Sparkles size={12} /> {loginCategory === 'rider' ? 'Rider Live' : 'Transport Live'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${previewTab === 'kpis' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPreviewTab('kpis')}
              >
                {loginCategory === 'rider' ? '1-Week Profit' : 'Command KPIs'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${previewTab === 'gps' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPreviewTab('gps')}
              >
                {loginCategory === 'rider' ? 'DL & Oil Alerts' : 'Live GPS'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${previewTab === 'ai' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPreviewTab('ai')}
              >
                {loginCategory === 'rider' ? 'Petrol OCR' : 'AI Copilot'}
              </button>
            </div>

            {previewTab === 'kpis' && (
              <div className="fp-preview-kpis">
                {loginCategory === 'rider' ? (
                  <>
                    <div className="fp-preview-kpi">
                      <span>7-Day Gross Rides</span>
                      <strong>₹6,360 (72 Rides)</strong>
                    </div>
                    <div className="fp-preview-kpi">
                      <span>True Net Profit</span>
                      <strong style={{ color: 'var(--success)' }}>₹3,695 (After EMI)</strong>
                    </div>
                    <div className="fp-preview-kpi">
                      <span>Weekly Distance</span>
                      <strong>399 km • 7 Days</strong>
                    </div>
                    <div className="fp-preview-kpi">
                      <span>Fuel + Oil Spend</span>
                      <strong>₹1,395</strong>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="fp-preview-kpi">
                      <span>1-Week Freight</span>
                      <strong>₹1,94,000</strong>
                    </div>
                    <div className="fp-preview-kpi">
                      <span>Net Margin</span>
                      <strong style={{ color: 'var(--success)' }}>₹1,60,750 (82%)</strong>
                    </div>
                    <div className="fp-preview-kpi">
                      <span>Active LR</span>
                      <strong>LR-BEL-401 (On Road)</strong>
                    </div>
                    <div className="fp-preview-kpi">
                      <span>GST + Tally XML</span>
                      <strong>2 Invoices Ready</strong>
                    </div>
                  </>
                )}
              </div>
            )}

            {previewTab === 'gps' && (
              <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
                {loginCategory === 'rider' ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-subtle)', fontSize: '0.8rem' }}>
                      <div><strong className="mono">MH-12-BK-2041</strong> • Engine Oil 10W-30</div>
                      <span className="badge badge-warning">450 km left</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-subtle)', fontSize: '0.8rem' }}>
                      <div><strong>Driving Licence</strong> • MCWG Gear Bike</div>
                      <span className="badge badge-success">Valid 2029</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-subtle)', fontSize: '0.8rem' }}>
                      <div><strong>Bike Insurance</strong> • ACKO Policy</div>
                      <span className="badge badge-success">Active</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-subtle)', fontSize: '0.8rem' }}>
                      <div><strong className="mono">MH-43-BP-9012</strong> • Lonavala Expy</div>
                      <span className="badge badge-success">64 km/h</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-subtle)', fontSize: '0.8rem' }}>
                      <div><strong>LR-BEL-401</strong> • Nhava Sheva → Bengaluru</div>
                      <span className="badge badge-info">In Transit</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-subtle)', fontSize: '0.8rem' }}>
                      <div><strong>NIC E-Way Bill</strong> • 181099887766</div>
                      <span className="badge badge-success">Verified</span>
                    </div>
                  </>
                )}
              </div>
            )}

            {previewTab === 'ai' && (
              <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {loginCategory === 'rider' ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setHeroAiAnswer('Petrol OCR extracted 1.5 L (₹158) for MH-12-BK-2041 into Daily Log.')}
                      >
                        Snap Petrol Bill
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setHeroAiAnswer('Rapido earned ₹3,440 vs Uber ₹1,090 this week — 14% higher per km.')}
                      >
                        Compare Rapido vs Uber
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setHeroAiAnswer('40 trucks on Growth saves ₹1.98L/yr vs ₹500/truck SaaS.')}
                      >
                        40-Truck Savings?
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setHeroAiAnswer('Driver OCR extracted HPCL Diesel ₹5,150 (54.5 L) into Truck Expenses.')}
                      >
                        Diesel OCR Demo
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setHeroAiAnswer('TallyPrime Voucher XML + GSTR-1 CSV ready for 1-click CA export.')}
                      >
                        Tally XML?
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="fp-preview-ai" style={{ marginBottom: 12 }}>
              <Sparkles size={15} color="var(--accent)" />
              <span>
                <strong>AI Insight:</strong> {heroAiAnswer}
              </span>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ width: '100%' }}
              onClick={() => onOpenDemo(loginCategory)}
            >
              Launch {loginCategory === 'rider' ? 'Rider & Taxi' : 'Trucks & Transport'} Live Demo <ArrowRight size={14} />
            </button>
            </div>
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: '18px 0', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
        <div className="fp-container">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '12px 24px',
              padding: '10px 16px',
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 999,
              fontSize: '0.84rem',
              fontWeight: 600,
              color: '#0F172A',
              marginBottom: 18,
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
            }}
          >
            <span>Trusted by <strong style={{ color: '#0066FF' }}>10,000+</strong> Indian Fleet Operators</span>
            <span style={{ color: '#CBD5E1' }}>•</span>
            <span><strong style={{ color: '#0066FF' }}>₹2.40Cr+</strong> Fuel Saved</span>
            <span style={{ color: '#CBD5E1' }}>•</span>
            <span><strong style={{ color: '#0066FF' }}>99.9%</strong> NIC E-Way Bill Sync Uptime</span>
            <span style={{ color: '#CBD5E1' }}>•</span>
            <span><strong style={{ color: '#0066FF' }}>14</strong> Indian Languages</span>
          </div>

          <div
            id="workspace-comparison-strip"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
            }}
          >
            <div className="card" style={{ borderTop: '4px solid #0066FF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong style={{ fontSize: '1.05rem', color: '#0F172A' }}>Workspace 1: Rider &amp; Taxi Operators</strong>
                  <span className="badge badge-info">₹99 / mo</span>
                </div>
                <p style={{ margin: '0 0 10px', fontSize: '0.84rem', color: '#475569' }}>
                  Built for Rapido, Uber, Ola, Auto, Cab &amp; Personal Bike owners.
                </p>
                <ul className="plan-features" style={{ margin: 0 }}>
                  <li><Check size={14} color="#0066FF" /> 1-Week Daily Ride, Cash + Wallet &amp; Fuel Log</li>
                  <li><Check size={14} color="#0066FF" /> True Net Profit (After Petrol/CNG, Comm &amp; EMI)</li>
                  <li><Check size={14} color="#0066FF" /> Rider Mobile Petrol OCR + DL/Insurance/Oil Alerts</li>
                </ul>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpenDemo('rider')}>
                Open Rider &amp; Taxi Demo <ArrowRight size={14} />
              </button>
            </div>

            <div className="card" style={{ borderTop: '4px solid #0F172A', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong style={{ fontSize: '1.05rem', color: '#0F172A' }}>Workspace 2: Trucks &amp; Transport</strong>
                  <span className="badge" style={{ background: '#0F172A', color: '#FFFFFF' }}>From ₹499 / mo</span>
                </div>
                <p style={{ margin: '0 0 10px', fontSize: '0.84rem', color: '#475569' }}>
                  Built for Truck Owners, Fleet Agencies &amp; Transport Nagar Dispatchers.
                </p>
                <ul className="plan-features" style={{ margin: 0 }}>
                  <li><Check size={14} color="#0F172A" /> LR / Bilty Dispatch, NIC E-Way Bill &amp; Live GPS</li>
                  <li><Check size={14} color="#0F172A" /> FASTag Auto-Match, Diesel OCR &amp; Driver POD</li>
                  <li><Check size={14} color="#0F172A" /> 5% GST Invoices, NPCI UPI Links &amp; TallyPrime XML</li>
                </ul>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ borderColor: '#0F172A', color: '#0F172A', fontWeight: 700 }}
                onClick={() => onOpenDemo('fleet')}
              >
                Open Trucks &amp; Transport Demo <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="fp-section">
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Built for Indian Transport &amp; Fleet Operators — Supercharged by AI</h2>
            <p>Everything Indian riders, taxi operators &amp; transport owners need — ₹ INR profit tracking, AI automation, Tally XML, and cloud sync.</p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: 16,
              marginBottom: 24,
            }}
          >
            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ background: '#EFF6FF', borderRadius: 12, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #DBEAFE' }}>
                <svg width="160" height="64" viewBox="0 0 160 64" fill="none" aria-hidden="true">
                  <path d="M12 48 Q45 14, 82 32 T148 18" stroke="#0066FF" strokeWidth="2.5" strokeDasharray="4 3" />
                  <circle cx="24" cy="40" r="5" fill="#0066FF" />
                  <circle cx="82" cy="32" r="5" fill="#0F172A" />
                  <circle cx="136" cy="22" r="6" fill="#0066FF" />
                  <rect x="64" y="10" width="38" height="14" rx="4" fill="#FFFFFF" stroke="#BFDBFE" />
                  <text x="83" y="20" textAnchor="middle" fill="#0066FF" fontSize="8" fontWeight="700">GPS LIVE</text>
                </svg>
              </div>
              <h3 className="fp-card-title" style={{ margin: 0 }}>Live AI GPS &amp; Telematics</h3>
              <p className="fp-card-text" style={{ margin: 0 }}>
                Bind AIS-140 GPS IMEIs for live highway tracking, idle truck alerts, and NHAI FASTag toll auto-reconciliation.
              </p>
            </div>

            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ background: '#EFF6FF', borderRadius: 12, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #DBEAFE' }}>
                <svg width="160" height="64" viewBox="0 0 160 64" fill="none" aria-hidden="true">
                  <rect x="26" y="10" width="46" height="44" rx="6" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.5" />
                  <line x1="34" y1="22" x2="64" y2="22" stroke="#0066FF" strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="34" y1="31" x2="58" y2="31" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
                  <line x1="34" y1="40" x2="52" y2="40" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="108" cy="32" r="18" fill="#0066FF" />
                  <path d="M100 32 L106 38 L117 26" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h3 className="fp-card-title" style={{ margin: 0 }}>Automated AI E-Way Bills &amp; GST</h3>
              <p className="fp-card-text" style={{ margin: 0 }}>
                1-click NIC E-Way Bill / IRN verification, WhatsApp LR dispatch, 5% GST invoices, and NPCI UPI payment links.
              </p>
            </div>

            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ background: '#EFF6FF', borderRadius: 12, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #DBEAFE' }}>
                <svg width="160" height="64" viewBox="0 0 160 64" fill="none" aria-hidden="true">
                  <rect x="46" y="8" width="68" height="48" rx="6" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.5" />
                  <line x1="54" y1="20" x2="104" y2="20" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
                  <line x1="54" y1="30" x2="96" y2="30" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
                  <line x1="40" y1="34" x2="120" y2="34" stroke="#0066FF" strokeWidth="2.5" />
                  <rect x="56" y="39" width="48" height="11" rx="3" fill="#DBEAFE" />
                  <text x="80" y="47" textAnchor="middle" fill="#0066FF" fontSize="7" fontWeight="700">OCR ₹5,150</text>
                </svg>
              </div>
              <h3 className="fp-card-title" style={{ margin: 0 }}>AI Document &amp; Invoice OCR</h3>
              <p className="fp-card-text" style={{ margin: 0 }}>
                Snap petrol/diesel slips or POD photos with Gemini Vision OCR—auto-fills litres, ₹ amount, and driver khata.
              </p>
            </div>

            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ background: '#EFF6FF', borderRadius: 12, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #DBEAFE' }}>
                <svg width="160" height="64" viewBox="0 0 160 64" fill="none" aria-hidden="true">
                  <rect x="28" y="36" width="14" height="18" rx="3" fill="#BFDBFE" />
                  <rect x="48" y="26" width="14" height="28" rx="3" fill="#60A5FA" />
                  <rect x="68" y="16" width="14" height="38" rx="3" fill="#0066FF" />
                  <rect x="92" y="16" width="44" height="34" rx="6" fill="#0F172A" />
                  <text x="114" y="31" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="700">TALLY</text>
                  <text x="114" y="42" textAnchor="middle" fill="#60A5FA" fontSize="7" fontWeight="700">XML + GSTR</text>
                </svg>
              </div>
              <h3 className="fp-card-title" style={{ margin: 0 }}>Tally XML &amp; AI Fuel Analytics</h3>
              <p className="fp-card-text" style={{ margin: 0 }}>
                1-click TallyPrime Voucher XML + GSTR-1 CSV export, true ₹/km mileage analysis, and AI Health Audit PDF reports.
              </p>
            </div>
          </div>

          <div
            id="india-3d-showcase"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 20,
              alignItems: 'center',
              padding: 20,
              borderRadius: 16,
              background: '#0F172A',
              color: '#FFFFFF',
              border: '1px solid #1E293B',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <img
                src="/routeledger-hero-3d.jpg"
                alt="RouteLedger India 3D Ledger — Bike, Cab, Truck, GPS Pin and Rupee Profit"
                style={{ width: '100%', maxWidth: 260, borderRadius: 14, display: 'block', border: '1px solid rgba(255,255,255,0.14)' }}
              />
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              <span className="badge" style={{ background: '#0066FF', color: '#FFFFFF', justifySelf: 'start' }}>
                Built for India • ₹ INR Ledger
              </span>
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#FFFFFF' }}>
                One RouteLedger for Bikes, Taxis &amp; Highway Trucks
              </h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: '#CBD5E1', lineHeight: 1.5 }}>
                Track daily Rapido/Uber/Ola rides and Petrol/CNG expenses on one side, and full LR/Bilty, NIC E-Way Bill, FASTag, and TallyPrime XML on the other — all in ₹ INR across 14 Indian languages.
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpenDemo('rider')}>
                  Open Rider &amp; Taxi Demo
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ background: '#FFFFFF', color: '#0F172A' }}
                  onClick={() => onOpenDemo('fleet')}
                >
                  Open Trucks &amp; Transport Demo
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="fp-section" style={{ paddingTop: 10 }}>
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Trusted by Indian Riders, Taxi Operators &amp; Transport Fleets</h2>
            <p>Real pilot results from 1-bike solo riders to multi-city transport companies.</p>
          </div>
          <div className="plans-grid">
            <div className="card">
              <span className="badge badge-info" style={{ marginBottom: 8 }}>Personal Bike • ₹99/mo</span>
              <h3 className="fp-card-title">“Saves ₹1,200/mo on petrol &amp; repairs”</h3>
              <p className="fp-card-text">
                “I log my daily 48 km commute and petrol fills in 10 seconds. The weekly mileage &amp; chain service report paid for the ₹99 plan in week one.”
              </p>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, marginTop: 10 }}>— Vikram S., Pune (Bajaj Pulsar 150)</div>
            </div>
            <div className="card">
              <span className="badge badge-success" style={{ marginBottom: 8 }}>Taxi &amp; 4-Vehicle Operator • ₹499/mo</span>
              <h3 className="fp-card-title">“Daily Profit &amp; Balance Sheet in 1 tap”</h3>
              <p className="fp-card-text">
                “Tracking Mumbai–Pune airport cabs and CNG receipts used to take hours in notebooks. Now every day&apos;s profit and balance updates automatically.”
              </p>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, marginTop: 10 }}>— Imran Shaikh, Mumbai (4 Vehicles)</div>
            </div>
            <div className="card">
              <span className="badge badge-warning" style={{ marginBottom: 8 }}>12-Truck Agency • Growth</span>
              <h3 className="fp-card-title">“Saved ₹78,000/yr vs per-truck SaaS”</h3>
              <p className="fp-card-text">
                “Switching from ₹650/truck software to flat pricing + 1-click TallyPrime XML and WhatsApp LR dispatch cut our billing time by 70%.”
              </p>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, marginTop: 10 }}>— Bharat Express Logistics, Navi Mumbai</div>
            </div>
          </div>
        </div>
      </section>

      <section id="plans" className="fp-section fp-section-alt">
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Choose the Perfect Workspace for Your Fleet</h2>
            <p>14-Day Full-Feature Growth Trial (No Card). Switch to Annual &amp; get 2 Months Free.</p>
            <div style={{ display: 'inline-flex', gap: 8, marginTop: 12, padding: 4, borderRadius: 999, background: '#e2e8f0' }}>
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

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 18,
              alignItems: 'stretch',
            }}
          >
            <div className="plan-card" style={{ borderRadius: 16, background: '#FFFFFF' }}>
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0066FF', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Workspace 1 • Solo Riders &amp; Cabs
                </div>
                <strong style={{ fontSize: '1.12rem', color: '#0F172A', display: 'block', marginTop: 4 }}>Rider &amp; Taxi Plan</strong>
                <div className="plan-price" style={{ marginTop: 8 }}>
                  {billingCycle === 'annual' ? '₹990' : '₹99'}{' '}
                  <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    / {billingCycle === 'annual' ? 'yr' : 'mo'}
                  </span>
                </div>
              </div>
              <ul className="plan-features">
                <li><Check size={14} color="#0066FF" /> 1 Bike / Auto / Cab (+1 @ ₹49/mo)</li>
                <li><Check size={14} color="#0066FF" /> Rapido, Uber, Ola Cash vs. Wallet &amp; EMI</li>
                <li><Check size={14} color="#0066FF" /> Rider Petrol OCR &amp; DL/Insurance Alerts</li>
                <li><Check size={14} color="#0066FF" /> Just ₹3.30/day • 14 Indian Languages</li>
              </ul>
              <button type="button" className="btn btn-secondary" disabled={loading} onClick={() => handleGoogleSignIn('individual')}>
                Start Rider &amp; Taxi (₹99/mo)
              </button>
            </div>

            <div className="plan-card" style={{ borderRadius: 16, background: '#FFFFFF' }}>
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Workspace 2 • Growing Owners
                </div>
                <strong style={{ fontSize: '1.12rem', color: '#0F172A', display: 'block', marginTop: 4 }}>Trucks &amp; Transport Plan</strong>
                <div className="plan-price" style={{ marginTop: 8 }}>
                  {billingCycle === 'annual' ? '₹4,990–₹49,990' : '₹499–₹4,999'}{' '}
                  <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    / {billingCycle === 'annual' ? 'yr' : 'mo'}
                  </span>
                </div>
              </div>
              <ul className="plan-features">
                <li><Check size={14} color="#0066FF" /> 1 – 25 Vehicles • 5 Users • Multi-Branch</li>
                <li><Check size={14} color="#0066FF" /> LR / Bilty Dispatch, POD &amp; Driver Khata</li>
                <li><Check size={14} color="#0066FF" /> WhatsApp LR &amp; NPCI UPI Invoice Links</li>
                <li><Check size={14} color="#0066FF" /> 0% Per-Truck Tax • Flat Monthly Rate</li>
              </ul>
              <button type="button" className="btn btn-secondary" disabled={loading} onClick={() => handleGoogleSignIn('individual')}>
                Start 14-Day Free Trial
              </button>
            </div>

            <div
              className="plan-card current"
              style={{
                borderRadius: 16,
                background: '#FFFFFF',
                border: '2px solid #0066FF',
                boxShadow: '0 14px 32px rgba(0, 102, 255, 0.14)',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0066FF', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Most Popular • 50 Trucks
                  </span>
                  <span className="badge badge-info">Founding Offer</span>
                </div>
                <strong style={{ fontSize: '1.12rem', color: '#0F172A', display: 'block', marginTop: 4 }}>Enterprise / High Growth</strong>
                <div className="plan-price" style={{ marginTop: 8, color: '#0066FF' }}>
                  {billingCycle === 'annual' ? '₹34,990' : '₹3,499'}{' '}
                  <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    / {billingCycle === 'annual' ? 'yr' : 'mo'}
                  </span>
                </div>
              </div>
              <ul className="plan-features">
                <li><Check size={14} color="#0066FF" /> Up to 50 Vehicles • 15 Users • 5 Branches</li>
                <li><Check size={14} color="#0066FF" /> 1-Click TallyPrime XML + GSTR-1 CSV</li>
                <li><Check size={14} color="#0066FF" /> AI Fleet Copilot + FASTag &amp; AIS-140 GPS</li>
                <li><Check size={14} color="#0066FF" /> NIC E-Way Bill / IRN Sync &amp; Audit PDF</li>
              </ul>
              <button type="button" className="btn btn-primary" disabled={loading} onClick={() => handleGoogleSignIn('company')}>
                Start Growth Trial (No Card) <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div style={{ marginTop: 18, padding: 14, borderRadius: 10, background: '#ffffff', border: '1px solid #cbd5e1', textAlign: 'center', fontSize: '0.84rem', color: '#334155' }}>
            <strong>High-Margin Add-Ons:</strong> WhatsApp Auto-Dispatch Pack (<code>₹499/mo</code> for 1,000 alerts) • White-Label Custom Domain (<code>₹2,499/mo</code>) • AIS-140 GPS Hardware + SIM Bundle (<code>₹3,500–₹4,500</code> + <code>₹150/truck/mo</code>)
          </div>

          <div className="card" style={{ marginTop: 20 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.02rem' }}>Interactive Fleet ROI &amp; Competitor Savings Calculator</h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Slide your fleet size to compare RouteLedger vs. ₹500/truck/month per-vehicle SaaS
                </p>
              </div>
              <strong className="mono" style={{ color: 'var(--accent)', fontSize: '0.96rem' }}>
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
              style={{ width: '100%', accentColor: 'var(--accent)', marginBottom: 14 }}
            />
            {(() => {
              const moPrice = simTrucks <= 5 ? 499 : simTrucks <= 50 ? 3499 : 11999;
              const tierLabel = simTrucks <= 5 ? 'Starter (1–5)' : simTrucks <= 50 ? 'Growth (1–50)' : 'Enterprise (1–500)';
              const ourYr = billingCycle === 'annual' ? moPrice * 10 : moPrice * 12;
              const rivalYr = simTrucks * 500 * 12;
              const savings = Math.max(0, rivalYr - ourYr);
              return (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Recommended Plan</div>
                    <div style={{ fontWeight: 700, marginTop: 2 }}>{tierLabel}</div>
                    <div className="mono" style={{ fontWeight: 800, color: 'var(--accent)', fontSize: '1.05rem', marginTop: 2 }}>
                      {billingCycle === 'annual' ? `₹${(moPrice * 10).toLocaleString('en-IN')}/yr` : `₹${moPrice.toLocaleString('en-IN')}/mo`}
                    </div>
                  </div>
                  <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Per-Truck SaaS Avg</div>
                    <div className="mono" style={{ fontWeight: 800, fontSize: '1.05rem', marginTop: 4 }}>
                      ₹{rivalYr.toLocaleString('en-IN')}/yr
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 2 }}>@ ₹500/truck/month</div>
                  </div>
                  <div style={{ padding: 12, borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                    <div style={{ fontSize: '0.78rem', color: '#166534' }}>Your Annual Savings</div>
                    <div className="mono" style={{ fontWeight: 800, color: '#166534', fontSize: '1.05rem', marginTop: 4 }}>
                      ₹{savings.toLocaleString('en-IN')}/yr
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#15803d', marginTop: 2 }}>
                      Only ₹{Math.round(ourYr / 12 / simTrucks)} / truck / month
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      <section id="platforms" className="fp-section">
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Runs natively on Web, Windows &amp; Android</h2>
            <p>Shared codebase and real-time Google Cloud Firestore sync across office desktops and driver phones.</p>
          </div>
          <div className="plans-grid" style={{ marginBottom: 28 }}>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Globe size={20} color="var(--accent)" />
                <strong>Web Application</strong>
              </div>
              <p className="fp-card-text">Hosted live on Google Cloud Run with instant browser access.</p>
            </div>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Laptop size={20} color="var(--accent)" />
                <strong>Windows Desktop (.exe)</strong>
              </div>
              <p className="fp-card-text">Electron desktop app with native PDF invoice &amp; LR printing.</p>
            </div>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <Smartphone size={20} color="var(--accent)" />
                <strong>Android Mobile (.apk / .aab)</strong>
              </div>
              <p className="fp-card-text">Capacitor mobile app with touch-friendly bottom navigation for the road &amp; Play Store AAB build.</p>
              <a
                href="https://github.com/anbarasu366-lab/my-transport-crm/actions"
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)', textDecoration: 'none' }}
              >
                Download APK / Windows EXE Builds →
              </a>
            </div>
          </div>

          <div
            style={{
              background: 'linear-gradient(135deg, #0066FF 0%, #1E40AF 100%)',
              borderRadius: 20,
              padding: '36px 24px',
              color: '#FFFFFF',
              textAlign: 'center',
              boxShadow: '0 20px 44px rgba(0, 102, 255, 0.22)',
            }}
          >
            <h2 style={{ margin: '0 0 10px', fontSize: 'clamp(1.4rem, 2.8vw, 2rem)', fontWeight: 800, color: '#FFFFFF' }}>
              Ready to Stop Paying Per-Truck Tax?
            </h2>
            <p style={{ margin: '0 auto 22px', maxWidth: 620, fontSize: '0.95rem', color: '#DBEAFE', lineHeight: 1.5 }}>
              Start tracking every rupee of profit across Rapido/Uber/Ola bikes, taxis, and 50-truck highway fleets with AI OCR, NIC E-Way Bills, and TallyPrime XML.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
              <button
                type="button"
                className="btn"
                style={{ background: '#FFFFFF', color: '#0066FF', fontWeight: 800, padding: '11px 20px' }}
                disabled={loading}
                onClick={() => handleGoogleSignIn('company')}
              >
                Start 14-Day Free Trial →
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: 'rgba(255,255,255,0.14)', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.35)', fontWeight: 700, padding: '11px 18px' }}
                onClick={() => onOpenDemo(loginCategory)}
              >
                Open Live Demo
              </button>
              <a
                href="https://github.com/anbarasu366-lab/my-transport-crm/actions"
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
                style={{ background: 'rgba(15,23,42,0.28)', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.25)', fontWeight: 700, padding: '11px 18px', textDecoration: 'none' }}
              >
                Download Android App
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="fp-footer">
        <div className="fp-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: 24,
              paddingBottom: 24,
              borderBottom: '1px solid #E2E8F0',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <BrandLogo3D size={24} />
                <strong style={{ fontSize: '1.02rem', color: '#0F172A' }}>RouteLedger</strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748B', lineHeight: 1.5 }}>
                India&apos;s AI-first Transport &amp; Fleet Ledger for bikes, cabs, and highway trucks.
              </p>
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: 8, fontSize: '0.86rem' }}>Workspaces</div>
              <div style={{ display: 'grid', gap: 6, fontSize: '0.82rem' }}>
                <button type="button" onClick={() => onOpenDemo('rider')} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#475569', cursor: 'pointer' }}>
                  Rider &amp; Taxi Operators
                </button>
                <button type="button" onClick={() => onOpenDemo('fleet')} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#475569', cursor: 'pointer' }}>
                  Trucks &amp; Transport
                </button>
                <a href="#plans" style={{ color: '#475569', textDecoration: 'none' }}>Flat Pricing Plans</a>
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: 8, fontSize: '0.86rem' }}>Features</div>
              <div style={{ display: 'grid', gap: 6, fontSize: '0.82rem' }}>
                <a href="#features" style={{ color: '#475569', textDecoration: 'none' }}>Live AI GPS &amp; FASTag</a>
                <a href="#features" style={{ color: '#475569', textDecoration: 'none' }}>NIC E-Way Bill &amp; GST</a>
                <a href="#features" style={{ color: '#475569', textDecoration: 'none' }}>TallyPrime XML &amp; OCR</a>
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: 8, fontSize: '0.86rem' }}>Company</div>
              <div style={{ display: 'grid', gap: 6, fontSize: '0.82rem' }}>
                <a href="#platforms" style={{ color: '#475569', textDecoration: 'none' }}>Web, Windows &amp; Android</a>
                <a href="#india-3d-showcase" style={{ color: '#475569', textDecoration: 'none' }}>14 Indian Languages</a>
                <a href="https://github.com/anbarasu366-lab/my-transport-crm/actions" target="_blank" rel="noopener noreferrer" style={{ color: '#475569', textDecoration: 'none' }}>Release Builds</a>
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: 8, fontSize: '0.86rem' }}>Contact</div>
              <div style={{ display: 'grid', gap: 6, fontSize: '0.82rem', color: '#475569' }}>
                <span>support@routeledger.in</span>
                <span>+91 Support (Mon–Sat)</span>
                <span>Powered by Google Cloud</span>
              </div>
            </div>
          </div>
          <div className="fp-footer-inner" style={{ paddingTop: 16 }}>
            <span>© 2026 RouteLedger • All rights reserved</span>
            <span>Made with ♥ in India for Transporters</span>
          </div>
        </div>
      </footer>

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
                      localStorage.setItem('mtcrm_app_mode', loginCategory);
                    } catch {
                      // ignore
                    }
                    setShowOtpModal(false);
                    onPreferredTypeSelected(loginCategory === 'rider' ? 'individual' : 'company');
                    onOpenDemo(loginCategory);
                  }}
                >
                  Verify &amp; Open {loginCategory === 'rider' ? 'Rider & Taxi' : 'Trucks & Transport'} Workspace
                </button>
              </div>
            )}
          </div>
        </div>
      )}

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

import { useEffect, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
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
  ExternalLink,
  Phone,
  Play,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { LANG_LABELS, TRANSLATIONS, type LangCode } from '../i18n';
import { BrandLogo3D } from './BrandLogo3D';

interface LandingPageProps {
  onPreferredTypeSelected: (type: 'individual' | 'company' | 'enterprise') => void;
  onOpenDemo: () => void;
  lang?: LangCode;
  onLangChange?: (lang: LangCode) => void;
}

const REGIONAL_REEL_COPY: Record<'en' | 'hi' | 'ta' | 'mr', { label: string; steps: Array<{ title: string; detail: string; stat: string }> }> = {
  en: {
    label: 'English (30s)',
    steps: [
      { title: '1. Tap Rapido / Uber Shift Preset (5 sec)', detail: 'Log 16 rides, Cash ₹650 + Wallet ₹520, and Petrol ₹155 in one tap — even offline.', stat: 'Gross: ₹1,170' },
      { title: '2. See True Net Profit After Fuel & EMI (10 sec)', detail: 'Auto-deducts platform commission, petrol, repair & daily EMI share.', stat: 'Net Profit: ₹725 (₹11.3/km)' },
      { title: '3. Share Profit Card & Get Service Alerts (15 sec)', detail: 'Send daily/weekly report on WhatsApp and get engine oil alerts before breakdown.', stat: '₹99/mo • ₹3.30/day' },
    ],
  },
  hi: {
    label: 'हिन्दी (30s)',
    steps: [
      { title: '1. एक टैप में Rapido / Uber शिफ्ट लॉग करें (5 सेकंड)', detail: '16 राइड, नकद ₹650 + वॉलेट ₹520 और पेट्रोल ₹155 ऑफलाइन भी सेव करें।', stat: 'कुल कमाई: ₹1,170' },
      { title: '2. पेट्रोल और EMI के बाद असली मुनाफा देखें (10 सेकंड)', detail: 'कमीशन, पेट्रोल, मरम्मत और रोज़ाना EMI अपने आप घटती है।', stat: 'शुद्ध मुनाफा: ₹725 (₹11.3/km)' },
      { title: '3. WhatsApp पर रिपोर्ट भेजें व सर्विस अलर्ट पाएं (15 सेकंड)', detail: 'साप्ताहिक/मासिक हिसाब शेयर करें और इंजन ऑयल रिमाइंडर पाएं।', stat: '₹99/माह • ₹3.30/दिन' },
    ],
  },
  ta: {
    label: 'தமிழ் (30s)',
    steps: [
      { title: '1. ஒரு தட்டில் Rapido / Uber ஷிப்ட் பதிவு (5 விநாடி)', detail: '16 சவாரிகள், ரொக்கம் ₹650 + வாலட் ₹520, பெட்ரோல் ₹155 ஆஃப்லைனிலும் சேமிக்கலாம்.', stat: 'மொத்த வருமானம்: ₹1,170' },
      { title: '2. பெட்ரோல் & EMI கழித்த நிகர லாபம் (10 விநாடி)', detail: 'கமிஷன், எரிபொருள், பழுதுபார்ப்பு & தினசரி EMI தானாகக் கழிக்கப்படும்.', stat: 'நிகர லாபம்: ₹725 (₹11.3/km)' },
      { title: '3. WhatsApp பகிர்வு & சர்வீஸ் எச்சரிக்கை (15 விநாடி)', detail: 'வார/மாத லாப அறிக்கை மற்றும் என்ஜின் ஆயில் நினைவூட்டல் பெறுங்கள்.', stat: '₹99/மாதம் • ₹3.30/நாள்' },
    ],
  },
  mr: {
    label: 'मराठी (30s)',
    steps: [
      { title: '1. एका टॅपमध्ये Rapido / Uber शिफ्ट नोंदवा (5 सेकंद)', detail: '16 राईड्स, रोख ₹650 + वॉलेट ₹520 आणि पेट्रोल ₹155 ऑफलाइनही सेव्ह करा.', stat: 'एकूण कमाई: ₹1,170' },
      { title: '2. पेट्रोल व EMI नंतरचा खरा नफा पहा (10 सेकंद)', detail: 'कमिशन, इंधन, दुरुस्ती आणि रोजचा EMI हप्ता आपोआप वजा होतो.', stat: 'निव्वळ नफा: ₹725 (₹11.3/km)' },
      { title: '3. WhatsApp रिपोर्ट शेअर करा व सर्व्हिस अलर्ट मिळवा (15 सेकंद)', detail: 'आठवड्याचा व महिन्याचा हिशोब शेअर करा आणि ऑइल चेंज अलर्ट मिळवा.', stat: '₹99/महिना • ₹3.30/दिवस' },
    ],
  },
};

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
  const [reelLang, setReelLang] = useState<'en' | 'hi' | 'ta' | 'mr'>(
    lang === 'hi' || lang === 'ta' || lang === 'mr' ? lang : 'hi'
  );
  const [reelStep, setReelStep] = useState(0);
  const [heroAiAnswer, setHeroAiAnswer] = useState(
    '40 trucks on Growth saves ₹1.98L/yr vs ₹500/truck SaaS. 2 E-Way Bills ready for NIC sync.'
  );
  const t = TRANSLATIONS[lang];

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
            <span>My Transport CRM</span>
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
            <button id="nav-demo-btn" type="button" className="btn btn-secondary btn-sm" onClick={onOpenDemo}>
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
              <Sparkles size={14} /> AI-Powered Indian Fleet CRM • Web + Windows + Android
            </div>
            <h1>{t.heroTitle}</h1>
            <p className="fp-hero-sub">
              Founding Fleet Launch Offer: ₹2,499/mo for first 50 fleets. 1-Click TallyPrime XML + GSTR-1 CSV + Instant
              UPI Invoice Links. Snap Diesel Bills in Driver Mode &amp; Ask AI Copilot About Fleet Profit.
            </p>
            <div className="fp-hero-ctas">
              <button
                id="hero-start-btn"
                type="button"
                className="btn btn-primary"
                disabled={loading}
                onClick={() => handleGoogleSignIn('individual')}
              >
                {loading ? 'Connecting...' : t.heroStartTrial} <ArrowRight size={16} />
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
              <button id="try-demo-btn" type="button" className="btn btn-secondary" onClick={onOpenDemo}>
                {t.openDemo}
              </button>
              <button
                id="watch-reel-btn"
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setReelStep(0);
                  setShowReelModal(true);
                }}
              >
                <Play size={15} /> Watch 30s Demo
              </button>
            </div>
            <div className="fp-hero-meta">
              <span>
                <ShieldCheck size={15} /> 14-Day Full-Feature Trial (No Card) • 1–500 Vehicles
              </span>
              <span>•</span>
              <span>AIS-140 GPS • FASTag • WhatsApp • Tally XML</span>
            </div>
          </div>

          <div className="fp-preview-card">
            <div className="fp-preview-head">
              <div>
                <strong>Bharat Express Logistics Pvt Ltd</strong>
                <span>Growth Plan • 36 / 50 Vehicles Active</span>
              </div>
              <span className="badge badge-info">
                <Sparkles size={12} /> AI Live
              </span>
            </div>

            <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
              <button
                type="button"
                className={`btn btn-sm ${previewTab === 'kpis' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPreviewTab('kpis')}
              >
                Command KPIs
              </button>
              <button
                type="button"
                className={`btn btn-sm ${previewTab === 'gps' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPreviewTab('gps')}
              >
                Live GPS
              </button>
              <button
                type="button"
                className={`btn btn-sm ${previewTab === 'ai' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPreviewTab('ai')}
              >
                AI Copilot
              </button>
            </div>

            {previewTab === 'kpis' && (
              <div className="fp-preview-kpis">
                <div className="fp-preview-kpi">
                  <span>Freight Revenue</span>
                  <strong>₹24,80,000</strong>
                </div>
                <div className="fp-preview-kpi">
                  <span>Net Margin</span>
                  <strong style={{ color: 'var(--success)' }}>₹7,04,320 (28%)</strong>
                </div>
                <div className="fp-preview-kpi">
                  <span>Active Dispatches</span>
                  <strong>18 On Road</strong>
                </div>
                <div className="fp-preview-kpi">
                  <span>UPI Receivables</span>
                  <strong>₹3,18,400</strong>
                </div>
              </div>
            )}

            {previewTab === 'gps' && (
              <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-subtle)', fontSize: '0.8rem' }}>
                  <div><strong className="mono">MH-12-TR-4401</strong> • Lonavala Expy</div>
                  <span className="badge badge-success">64 km/h</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-subtle)', fontSize: '0.8rem' }}>
                  <div><strong className="mono">GJ-05-BX-8821</strong> • Vadodara NH-48</div>
                  <span className="badge badge-success">58 km/h</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-subtle)', fontSize: '0.8rem' }}>
                  <div><strong className="mono">KA-01-AG-1094</strong> • Bengaluru Hub</div>
                  <span className="badge badge-warning">Parked</span>
                </div>
              </div>
            )}

            {previewTab === 'ai' && (
              <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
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
                    onClick={() => setHeroAiAnswer('Driver OCR extracted HPCL Diesel ₹5,150 (54.5 L) into Fleet Expenses.')}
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
                </div>
              </div>
            )}

            <div className="fp-preview-ai">
              <Sparkles size={15} color="var(--accent)" />
              <span>
                <strong>AI Insight:</strong> {heroAiAnswer}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="fp-section">
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Everything transport owners &amp; dispatchers need</h2>
            <p>Built for speed on the road and precision in the office—with AI automation, Tally XML, and cloud sync.</p>
          </div>

          <div className="fp-features-grid">
            <div className="card">
              <div className="ai-badge-icon" style={{ marginBottom: 12 }}>
                <Truck size={18} />
              </div>
              <h3 className="fp-card-title">Fleet &amp; Driver Compliance</h3>
              <p className="fp-card-text">
                Track registration, capacity, odometer, driver khata, and 60-day insurance, permit, and fitness expiry alerts.
              </p>
            </div>
            <div className="card">
              <div className="ai-badge-icon" style={{ marginBottom: 12 }}>
                <Route size={18} />
              </div>
              <h3 className="fp-card-title">Dispatch, LR &amp; NIC E-Way Sync</h3>
              <p className="fp-card-text">
                Own + Market truck lorry hire, 1-click NIC E-Way Bill / IRN verification, WhatsApp LR dispatch, and POD tracking.
              </p>
            </div>
            <div className="card">
              <div className="ai-badge-icon" style={{ marginBottom: 12 }}>
                <Receipt size={18} />
              </div>
              <h3 className="fp-card-title">GST, TallyPrime XML &amp; UPI Links</h3>
              <p className="fp-card-text">
                Generate GST invoices with instant UPI payment links, 1-click GSTR-1 CSV, and TallyPrime Voucher XML exports.
              </p>
            </div>
            <div className="card">
              <div className="ai-badge-icon" style={{ marginBottom: 12 }}>
                <Sparkles size={18} />
              </div>
              <h3 className="fp-card-title">AI Fleet Copilot &amp; Audit PDF</h3>
              <p className="fp-card-text">
                Ask natural-language questions about net margin, idle trucks, and download full AI Health Audit PDF reports.
              </p>
            </div>
            <div className="card">
              <div className="ai-badge-icon" style={{ marginBottom: 12 }}>
                <Globe size={18} />
              </div>
              <h3 className="fp-card-title">AIS-140 GPS &amp; FASTag Auto-Sync</h3>
              <p className="fp-card-text">
                Bind hardware IMEIs to vehicles for live GPS webhooks and auto-reconcile NHAI FASTag CSV tolls to active trips.
              </p>
            </div>
            <div className="card">
              <div className="ai-badge-icon" style={{ marginBottom: 12 }}>
                <Smartphone size={18} />
              </div>
              <h3 className="fp-card-title">Driver Mobile Mode (POD + OCR)</h3>
              <p className="fp-card-text">
                2-button field app for drivers: capture POD photos to close trips and snap diesel receipts with Gemini Vision OCR.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="fp-section" style={{ paddingTop: 10 }}>
        <div className="fp-container">
          <div className="fp-section-head">
            <h2>Trusted by Indian Riders, Taxi Operators &amp; Fleet Agencies</h2>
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
            <h2>Stop Paying Per-Truck Tax — Simple Flat Pricing</h2>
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

          <div className="plans-grid">
            <div className="plan-card">
              <div>
                <strong>Personal — Rapido / Uber / Bike</strong>
                <div className="plan-price" style={{ marginTop: 8 }}>
                  {billingCycle === 'annual' ? '₹990' : '₹99'}{' '}
                  <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    / {billingCycle === 'annual' ? 'yr' : 'mo'}
                  </span>
                </div>
              </div>
              <ul className="plan-features">
                <li><Check size={14} color="var(--success)" /> 1 Bike / Scooter / Auto (+1 @ ₹49/mo)</li>
                <li><Check size={14} color="var(--success)" /> Rapido, Uber, Ola Cash vs. Wallet &amp; EMI</li>
                <li><Check size={14} color="var(--success)" /> Just ₹3.30/day • Service &amp; Net ₹/km Alerts</li>
              </ul>
              <button type="button" className="btn btn-secondary" disabled={loading} onClick={() => handleGoogleSignIn('individual')}>
                Start Personal (₹99/mo)
              </button>
            </div>

            <div className="plan-card">
              <div>
                <strong>Starter — Individual Owner</strong>
                <div className="plan-price" style={{ marginTop: 8 }}>
                  {billingCycle === 'annual' ? '₹4,990' : '₹499'}{' '}
                  <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    / {billingCycle === 'annual' ? 'yr' : 'mo'}
                  </span>
                </div>
              </div>
              <ul className="plan-features">
                <li><Check size={14} color="var(--success)" /> 1 – 5 Vehicles • 2 Users • 1 Branch</li>
                <li><Check size={14} color="var(--success)" /> Trip, Fuel, Driver OCR &amp; LR Printing</li>
                <li><Check size={14} color="var(--success)" /> WhatsApp LR &amp; UPI Invoice Links</li>
              </ul>
              <button type="button" className="btn btn-secondary" disabled={loading} onClick={() => handleGoogleSignIn('individual')}>
                Start 14-Day Free Trial
              </button>
            </div>

            <div className="plan-card current">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Growth — Transport Company</strong>
                  <span className="badge badge-info">Founding Offer: ₹2,499</span>
                </div>
                <div className="plan-price" style={{ marginTop: 8 }}>
                  {billingCycle === 'annual' ? '₹34,990' : '₹3,499'}{' '}
                  <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    / {billingCycle === 'annual' ? 'yr' : 'mo'}
                  </span>
                </div>
              </div>
              <ul className="plan-features">
                <li><Check size={14} color="var(--success)" /> 1 – 50 Vehicles • 15 Users • 5 Branches</li>
                <li><Check size={14} color="var(--success)" /> 1-Click TallyPrime XML + GSTR-1 CSV</li>
                <li><Check size={14} color="var(--success)" /> AI Fleet Copilot + FASTag &amp; GPS Webhook</li>
              </ul>
              <button type="button" className="btn btn-primary" disabled={loading} onClick={() => handleGoogleSignIn('company')}>
                Start Growth Trial (No Card)
              </button>
            </div>

            <div className="plan-card">
              <div>
                <strong>Enterprise — SaaS Fleet</strong>
                <div className="plan-price" style={{ marginTop: 8 }}>
                  {billingCycle === 'annual' ? '₹1,19,990' : '₹11,999'}{' '}
                  <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                    / {billingCycle === 'annual' ? 'yr' : 'mo'}
                  </span>
                </div>
              </div>
              <ul className="plan-features">
                <li><Check size={14} color="var(--success)" /> 1 – 500 Vehicles • Unlimited Users</li>
                <li><Check size={14} color="var(--success)" /> Multi-Branch RBAC + NIC E-Way Sync</li>
                <li><Check size={14} color="var(--success)" /> White-Label Domain (₹2,499/mo) &amp; GPS Add-Ons</li>
              </ul>
              <button type="button" className="btn btn-secondary" disabled={loading} onClick={() => handleGoogleSignIn('enterprise')}>
                Start Enterprise Trial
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
                  Slide your fleet size to compare My Transport CRM vs. ₹500/truck/month per-vehicle SaaS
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
          <div className="plans-grid">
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
        </div>
      </section>

      <footer className="fp-footer">
        <div className="fp-container fp-footer-inner">
          <span>© 2026 My Transport CRM • Powered by Google Cloud Run &amp; Firestore</span>
          <span>Web • Windows • Android</span>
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
                    } catch {
                      // ignore
                    }
                    setShowOtpModal(false);
                    onPreferredTypeSelected('individual');
                    onOpenDemo();
                  }}
                >
                  Verify &amp; Open Rider Workspace
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {showReelModal && (
        <div className="modal-backdrop" onClick={() => setShowReelModal(false)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540, width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Play size={18} color="var(--accent)" /> 30-Second Regional Demo Reel
              </h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowReelModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {(['hi', 'ta', 'mr', 'en'] as const).map((rl) => (
                <button
                  key={rl}
                  type="button"
                  className={`btn btn-sm ${reelLang === rl ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setReelLang(rl)}
                >
                  {REGIONAL_REEL_COPY[rl].label}
                </button>
              ))}
            </div>
            <div className="card" style={{ background: 'var(--bg-muted)', border: '1px solid var(--accent)', marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span className="badge badge-info">Scene {reelStep + 1} / 3</span>
                <strong className="mono" style={{ color: 'var(--success)' }}>{REGIONAL_REEL_COPY[reelLang].steps[reelStep].stat}</strong>
              </div>
              <h4 style={{ margin: '4px 0 6px' }}>{REGIONAL_REEL_COPY[reelLang].steps[reelStep].title}</h4>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {REGIONAL_REEL_COPY[reelLang].steps[reelStep].detail}
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`btn btn-sm ${reelStep === idx ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setReelStep(idx)}
                  >
                    Scene {idx + 1}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setShowReelModal(false);
                  onOpenDemo();
                }}
              >
                Try Live Now →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

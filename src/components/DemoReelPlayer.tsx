import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { LANG_LABELS, type LangCode } from '../i18n';

interface Props {
  lang: LangCode;
  onLangChange: (l: LangCode) => void;
  onTryLive: () => void;
  mode?: 'rider' | 'fleet';
}

interface ReelScene {
  title: string;
  subtitle: string;
  badge: string;
  stat: string;
  phoneHeader: string;
}

type SixScenes = [ReelScene, ReelScene, ReelScene, ReelScene, ReelScene, ReelScene];

const RIDER_EN_SCENES: SixScenes = [
  {
    title: 'Step 1: Rider & Taxi Login + 1 Sample Bike (MH-12-BK-2041)',
    subtitle: 'Select Rider & Taxi Operator, sign in with +91 OTP, pick from 14 languages & start with 1 Bike/Auto/Cab.',
    badge: 'Rider & Taxi • 0:00–0:10',
    stat: '14 Languages • 10s Setup',
    phoneHeader: 'Rider & Taxi • Onboarding',
  },
  {
    title: 'Step 2: 1-Week Rapido / Uber / Ola & Personal Ride Log',
    subtitle: '1-Tap Preset: 14 rides, Cash ₹680 + Wallet ₹500, Petrol ₹158, EMI ₹150. Add & delete any daily shift.',
    badge: 'Rider & Taxi • 0:10–0:20',
    stat: '7-Day Weekly Log • Offline Ready',
    phoneHeader: 'Rider & Taxi • 1-Week Log',
  },
  {
    title: 'Step 3: True Net Profit (After Fuel, Comm & EMI)',
    subtitle: 'Automatically deducts Petrol/CNG, Rapido/Uber commission, daily EMI & repairs to show real net profit per km.',
    badge: 'Rider & Taxi • 0:20–0:30',
    stat: 'Net Profit: ₹732 (₹10.8/km)',
    phoneHeader: 'Rider & Taxi • True Profit',
  },
  {
    title: 'Step 4: Rider Mobile & Petrol / CNG AI Receipt OCR',
    subtitle: 'Snap any Petrol, CNG, or Repair bill in Rider Mobile & OCR — Gemini AI auto-fills liters & ₹ amount.',
    badge: 'Rider & Taxi • 0:30–0:40',
    stat: '1-Snap Fuel OCR • Zero Typing',
    phoneHeader: 'Rider Mobile & OCR',
  },
  {
    title: 'Step 5: DL, RC, Insurance KYC & Engine Oil Countdown',
    subtitle: 'Store Driving Licence, RC, PUC & Insurance expiry dates with automatic alerts + Engine Oil service countdown.',
    badge: 'Rider & Taxi • 0:40–0:50',
    stat: 'Oil Due in 450 km • 0 Missed',
    phoneHeader: 'Rider & Taxi • KYC & Alerts',
  },
  {
    title: 'Step 6: Rider SaaS ₹99/mo, +1 Vehicle ₹49 & WhatsApp Card',
    subtitle: 'Start for ₹99/mo (₹3.30/day), add a 2nd bike/cab for ₹49/mo, share profit on WhatsApp & earn +30 Free Days.',
    badge: 'Rider & Taxi • 0:50–1:00',
    stat: '₹99/mo • +30 Free Referral Days',
    phoneHeader: 'Rider SaaS & Setup',
  },
];

const FLEET_EN_SCENES: SixScenes = [
  {
    title: 'Step 1: Trucks & Transport Setup + Sample Truck (MH-43-BP-9012)',
    subtitle: 'Select Trucks & Transport, sign in via Google/OTP, & manage 1 to 500+ trucks, trailers & containers.',
    badge: 'Trucks & Transport • 0:00–0:10',
    stat: '1–500+ Trucks • Multi-Branch',
    phoneHeader: 'Trucks & Transport • Fleet',
  },
  {
    title: 'Step 2: Dispatch LR / Bilty & NIC E-Way Bill Sync',
    subtitle: 'Create Sample Trip LR-BEL-401 (Nhava Sheva→Bengaluru ₹92,000), print Lorry Receipt & verify NIC E-Way Bill.',
    badge: 'Trucks & Transport • 0:10–0:20',
    stat: 'LR-BEL-401 • NIC EWB Verified',
    phoneHeader: 'Trucks & Transport • Dispatch LR',
  },
  {
    title: 'Step 3: Live AIS-140 GPS & FASTag Toll Auto-Match',
    subtitle: 'Track live truck speed & route via AIS-140 GPS webhook and auto-reconcile NHAI FASTag toll deductions.',
    badge: 'Trucks & Transport • 0:20–0:30',
    stat: '64 km/h Live • FASTag Synced',
    phoneHeader: 'Trucks & Transport • GPS & FASTag',
  },
  {
    title: 'Step 4: Driver Mode — Diesel Bill OCR & POD Verification',
    subtitle: 'Drivers upload Diesel Pump bills via AI OCR and capture verified Proof of Delivery (POD) from mobile.',
    badge: 'Trucks & Transport • 0:30–0:40',
    stat: 'POD Verified • Diesel OCR',
    phoneHeader: 'Trucks & Transport • Driver Mode',
  },
  {
    title: 'Step 5: GST Invoices, NPCI UPI Pay Link & TallyPrime XML',
    subtitle: 'Auto-generate 5% GST invoices, send instant WhatsApp UPI payment links & export 1-click TallyPrime XML.',
    badge: 'Trucks & Transport • 0:40–0:50',
    stat: 'Tally XML + GSTR-1 CSV Ready',
    phoneHeader: 'Trucks & Transport • Finance & GST',
  },
  {
    title: 'Step 6: AI Fleet Copilot, 4-Pillar Audit & ₹499–₹4,999 Plans',
    subtitle: 'Ask AI Copilot about truck profit, run Audit PDF reports & scale without paying per-truck ₹500 fees.',
    badge: 'Trucks & Transport • 0:50–1:00',
    stat: 'Save ₹1.98L/yr vs Per-Truck SaaS',
    phoneHeader: 'Trucks & Transport • AI Copilot',
  },
];

const BASE_EN_SCENES = RIDER_EN_SCENES;

const LOCALIZED_SCENES: Partial<Record<LangCode, SixScenes>> = {
  en: BASE_EN_SCENES,
  hi: [
    {
      title: 'स्टेप 1: मोबाइल OTP लॉगिन और सैंपल गाड़ी #1',
      subtitle: '+91 OTP से लॉगिन करें, 14 भाषाओं में से चुनें और सैंपल गाड़ी TN-09-AB-1234 जोड़ें।',
      badge: 'सीन 1 • 0:00–0:10',
      stat: '14 भाषाएं • 10 सेकंड सेटअप',
      phoneHeader: 'स्टेप 1 • ऑनबोर्डिंग',
    },
    {
      title: 'स्टेप 2: राइडर लॉग — सैंपल Rapido शिफ्ट',
      subtitle: '1-टैप प्रीसेट: 16 राइड, नकद ₹650 + वॉलेट ₹520, पेट्रोल ₹155, EMI ₹150। ऑफलाइन भी चलता है!',
      badge: 'सीन 2 • 0:10–0:20',
      stat: 'शुद्ध मुनाफा: ₹725 (₹11.3/km)',
      phoneHeader: 'स्टेप 2 • सैंपल राइडर लॉग',
    },
    {
      title: 'स्टेप 3: LR डिस्पैच, NIC E-Way और लाइव GPS',
      subtitle: 'सैंपल ट्रिप LR-1042 (मुंबई→पुणे ₹18,500) बनाएं, NIC E-Way बिल और लाइव GPS ट्रैक करें।',
      badge: 'सीन 3 • 0:20–0:30',
      stat: 'LR-1042 • 64 km/h लाइव',
      phoneHeader: 'स्टेप 3 • डिस्पैच व GPS',
    },
    {
      title: 'स्टेप 4: FASTag, UPI लिंक और Tally XML',
      subtitle: 'FASTag टोल ऑटो-मैच करें, डेली बैलेंस शीट देखें, UPI लिंक भेजें और Tally XML डाउनलोड करें।',
      badge: 'सीन 4 • 0:30–0:40',
      stat: '1-क्लिक Tally व GST तैयार',
      phoneHeader: 'स्टेप 4 • हिसाब व Tally',
    },
    {
      title: 'स्टेप 5: ड्राइवर AI OCR और अलर्ट सेंटर',
      subtitle: 'डीज़ल बिल की फोटो से OCR स्कैन करें और पेंडिंग बिल, POD व इंजन ऑयल अलर्ट देखें।',
      badge: 'सीन 5 • 0:40–0:50',
      stat: 'ऑयल 450 km में • 0 चूक',
      phoneHeader: 'स्टेप 5 • OCR व अलर्ट',
    },
    {
      title: 'स्टेप 6: WhatsApp कार्ड, ₹99 प्लान व रेफरल',
      subtitle: 'WhatsApp पर मुनाफा शेयर करें, +1 गाड़ी (₹49/माह) जोड़ें और रेफरल पर 30 दिन मुफ्त पाएं।',
      badge: 'सीन 6 • 0:50–1:00',
      stat: '₹99/माह (₹3.30/दिन)',
      phoneHeader: 'स्टेप 6 • शेयर व ग्रोथ',
    },
  ],
  ta: [
    {
      title: 'படி 1: மொபைல் OTP உள்நுழைவு & மாதிரி வாகனம் #1',
      subtitle: '+91 OTP மூலம் உள்நுழைந்து, 14 மொழிகளில் ஒன்றைத் தேர்ந்து TN-09-AB-1234 வாகனத்தைச் சேர்க்கவும்.',
      badge: 'காட்சி 1 • 0:00–0:10',
      stat: '14 மொழிகள் • 10 விநாடி அமைப்பு',
      phoneHeader: 'படி 1 • தொடக்கம் & வாகனம்',
    },
    {
      title: 'படி 2: ரைடர் லாக் — மாதிரி Rapido ஷிப்ட்',
      subtitle: 'ஒரு தட்டில்: 16 சவாரிகள், ரொக்கம் ₹650 + வாலட் ₹520, பெட்ரோல் ₹155, EMI ₹150. ஆஃப்லைனிலும் இயங்கும்!',
      badge: 'காட்சி 2 • 0:10–0:20',
      stat: 'நிகர லாபம்: ₹725 (₹11.3/km)',
      phoneHeader: 'படி 2 • மாதிரி ரைடர் லாக்',
    },
    {
      title: 'படி 3: LR டிஸ்பேட்ச், NIC E-Way & நேரலை GPS',
      subtitle: 'மாதிரி பயணம் LR-1042 (மும்பை→புனே ₹18,500) உருவாக்கி NIC E-Way & GPS மூலம் கண்காணிக்கவும்.',
      badge: 'காட்சி 3 • 0:20–0:30',
      stat: 'LR-1042 • 64 km/h நேரலை',
      phoneHeader: 'படி 3 • டிஸ்பேட்ச் & GPS',
    },
    {
      title: 'படி 4: FASTag, UPI இணைப்பு & Tally XML',
      subtitle: 'FASTag சுங்கம் தானாகப் பொருந்தும், தினசரி இருப்புநிலை, UPI பில் & Tally XML ஏற்றுமதி செய்யலாம்.',
      badge: 'காட்சி 4 • 0:30–0:40',
      stat: '1-கிளிக் Tally & GST தயார்',
      phoneHeader: 'படி 4 • கணக்கு & Tally',
    },
    {
      title: 'படி 5: டிரைவர் AI OCR & எச்சரிக்கை மையம்',
      subtitle: 'டீசல் ரசீது புகைப்படத்தை OCR ஸ்கேன் செய்து நிலுவை பில், POD & என்ஜின் ஆயில் அலர்ட் பெறுங்கள்.',
      badge: 'காட்சி 5 • 0:40–0:50',
      stat: 'ஆயில் 450 km-ல் • தவறில்லை',
      phoneHeader: 'படி 5 • OCR & அலர்ட்',
    },
    {
      title: 'படி 6: WhatsApp பகிர்வு, ₹99 திட்டம் & பரிந்துரை',
      subtitle: 'WhatsApp-ல் லாபம் பகிரவும், +1 வாகனம் (₹49/மாதம்) சேர்க்கவும், பரிந்துரையில் 30 நாள் இலவசம்!',
      badge: 'காட்சி 6 • 0:50–1:00',
      stat: '₹99/மாதம் (₹3.30/நாள்)',
      phoneHeader: 'படி 6 • பகிர்வு & வளர்ச்சி',
    },
  ],
  mr: [
    {
      title: 'पायरी 1: मोबाईल OTP लॉगिन व सॅम्पल वाहन #1',
      subtitle: '+91 OTP ने लॉगिन करा, 14 भाषांमधून निवडा आणि सॅम्पल वाहन TN-09-AB-1234 जोडा.',
      badge: 'दृश्य 1 • 0:00–0:10',
      stat: '14 भाषा • 10 सेकंद सेटअप',
      phoneHeader: 'पायरी 1 • सुरुवात',
    },
    {
      title: 'पायरी 2: रायडर लॉग — सॅम्पल Rapido शिफ्ट',
      subtitle: '1-टॅप प्रीसेट: 16 राईड्स, रोख ₹650 + वॉलेट ₹520, पेट्रोल ₹155, EMI ₹150. ऑफलाइनही चालते!',
      badge: 'दृश्य 2 • 0:10–0:20',
      stat: 'निव्वळ नफा: ₹725 (₹11.3/km)',
      phoneHeader: 'पायरी 2 • सॅम्पल रायडर लॉग',
    },
    {
      title: 'पायरी 3: LR डिस्पॅच, NIC E-Way व लाईव्ह GPS',
      subtitle: 'सॅम्पल ट्रिप LR-1042 (मुंबई→पुणे ₹18,500) तयार करा, NIC E-Way व लाईव्ह GPS पहा.',
      badge: 'दृश्य 3 • 0:20–0:30',
      stat: 'LR-1042 • 64 km/h लाईव्ह',
      phoneHeader: 'पायरी 3 • डिस्पॅच व GPS',
    },
    {
      title: 'पायरी 4: FASTag, UPI लिंक व Tally XML',
      subtitle: 'FASTag टोल ऑटो-मॅच करा, डेली बॅलन्स शीट पहा, UPI लिंक पाठवा व Tally XML एक्सपोर्ट करा.',
      badge: 'दृश्य 4 • 0:30–0:40',
      stat: '1-क्लिक Tally व GST तयार',
      phoneHeader: 'पायरी 4 • फायनान्स व Tally',
    },
    {
      title: 'पायरी 5: ड्रायव्हर AI OCR व अलर्ट सेंटर',
      subtitle: 'डिझेल बिलाचा फोटो OCR स्कॅन करा व प्रलंबित बिले, POD आणि ऑइल चेंज अलर्ट पहा.',
      badge: 'दृश्य 5 • 0:40–0:50',
      stat: 'ऑइल 450 km मध्ये • 0 चुक',
      phoneHeader: 'पायरी 5 • OCR व अलर्ट',
    },
    {
      title: 'पायरी 6: WhatsApp कार्ड, ₹99 प्लॅन व रेफरल',
      subtitle: 'WhatsApp वर नफा शेअर करा, +1 वाहन (₹49/महिना) जोडा व रेफरलवर 30 दिवस मोफत मिळवा.',
      badge: 'दृश्य 6 • 0:50–1:00',
      stat: '₹99/महिना (₹3.30/दिवस)',
      phoneHeader: 'पायरी 6 • शेअर व वाढ',
    },
  ],
};

function getScenesForLang(lang: LangCode, mode: 'rider' | 'fleet' = 'rider'): SixScenes {
  if (mode === 'fleet') return FLEET_EN_SCENES;
  return LOCALIZED_SCENES[lang] || RIDER_EN_SCENES;
}

export function DemoReelPlayer({ lang, onLangChange, onTryLive, mode = 'rider' }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const lastSpokenKeyRef = useRef<string>('');

  const sceneIdx = Math.min(5, Math.floor(elapsedSec / 10));
  const scenes = getScenesForLang(lang, mode);
  const currentScene = scenes[sceneIdx];

  const stopAllSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
  }, []);

  useEffect(() => {
    setElapsedSec(0);
    lastSpokenKeyRef.current = '';
    stopAllSpeech();
  }, [mode, stopAllSpeech]);

  const speakScene = useCallback(
    (targetLang: LangCode, idx: number) => {
      const sc = getScenesForLang(targetLang, mode)[idx];
      const text = `${sc.title}. ${sc.subtitle}`;
      stopAllSpeech();

      const base = targetLang.toLowerCase();
      const voices = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [];
      const nativeVoice = voices.find((v) => v.lang.toLowerCase().startsWith(base));

      if (nativeVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(text);
        utter.voice = nativeVoice;
        utter.lang = nativeVoice.lang;
        utter.rate = 0.98;
        setVoiceStatus(`OS Voice: ${nativeVoice.name}`);
        window.speechSynthesis.speak(utter);
        return;
      }

      const audio = new Audio(`/api/tts?lang=${encodeURIComponent(base)}&text=${encodeURIComponent(text)}`);
      audioRef.current = audio;
      setVoiceStatus(`Cloud TTS: ${LANG_LABELS[targetLang]}`);
      audio.play().catch(() => {
        setVoiceStatus(`Tap Voice to hear ${LANG_LABELS[targetLang]}`);
      });
    },
    [stopAllSpeech, mode]
  );

  // Auto-advance 60-second video timer
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev >= 60) return 0;
        return Number((prev + 0.1).toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (!voiceOn || !playing) return;
    const key = `${mode}:${lang}:${sceneIdx}`;
    if (lastSpokenKeyRef.current === key) return;
    lastSpokenKeyRef.current = key;
    speakScene(lang, sceneIdx);
  }, [voiceOn, playing, mode, lang, sceneIdx, speakScene]);

  useEffect(() => {
    return () => stopAllSpeech();
  }, [stopAllSpeech]);

  // Draw animated 6-scene HD video frame on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const localT = (elapsedSec % 10) / 10;

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.55, '#1e3a8a');
    bg.addColorStop(1, '#0369a1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(0, 0, w, 42);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    ctx.fillText('MY TRANSPORT CRM • ALL-FEATURE WALKTHROUGH', 16, 26);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 11.5px monospace';
    ctx.fillText(currentScene.badge, w - 165, 26);

    // Smartphone / App Screen Mockup on right
    const px = 392;
    const py = 56;
    const pw = 222;
    const ph = 282;
    ctx.fillStyle = '#020617';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(px + 10, py + 12, pw - 20, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10.5px system-ui, sans-serif';
    ctx.fillText(currentScene.phoneHeader, px + 18, py + 32);

    if (sceneIdx === 0) {
      // Scene 1: Mobile OTP + Sample Vehicle #1
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 54, pw - 28, 72, 10);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('📱 +91 98765 43210 • OTP ✓', px + 24, py + 76);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '10.5px system-ui, sans-serif';
      ctx.fillText('Language: ' + LANG_LABELS[lang], px + 24, py + 98);
      ctx.fillStyle = '#4ade80';
      ctx.fillText('Sample #1 Added:', px + 24, py + 116);

      ctx.fillStyle = '#064e3b';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 136, pw - 28, 126, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('TN-09-AB-1234', px + 24, py + 162);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '10.5px system-ui, sans-serif';
      ctx.fillText('Bike / 2-Wheeler • Rapido/Uber', px + 24, py + 184);
      ctx.fillText('Or Bulk CSV: 50 Trucks Ready', px + 24, py + 206);
      ctx.fillStyle = '#fde68a';
      ctx.fillText('Status: Active • Insured ✓', px + 24, py + 232);
    } else if (sceneIdx === 1) {
      // Scene 2: Sample Rider Log (Rapido Shift)
      const rides = Math.round(16 * Math.min(1, localT * 1.5));
      const cash = Math.round(650 * Math.min(1, localT * 1.5));
      const wallet = Math.round(520 * Math.min(1, localT * 1.5));

      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 54, pw - 28, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('⚡ 1-Tap: Rapido Shift', px + 32, py + 73);

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 92, pw - 28, 170, 10);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '10.5px system-ui, sans-serif';
      ctx.fillText(`Rides: ${rides} • Cash: ₹${cash}`, px + 24, py + 114);
      ctx.fillText(`App Wallet: ₹${wallet}`, px + 24, py + 136);
      ctx.fillStyle = '#f87171';
      ctx.fillText('Petrol: -₹155 • Comm: -₹140', px + 24, py + 158);
      ctx.fillText('Daily EMI Share: -₹150', px + 24, py + 180);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('Net Profit: ₹725', px + 24, py + 214);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText('✓ Auto-queued offline', px + 24, py + 242);
    } else if (sceneIdx === 2) {
      // Scene 3: Sample Trip LR-1042 + NIC E-Way + GPS
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 54, pw - 28, 114, 10);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('LR-1042 • Sample Trip #1', px + 24, py + 76);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10.5px system-ui, sans-serif';
      ctx.fillText('Mumbai → Pune • ₹18,500', px + 24, py + 98);
      ctx.fillStyle = '#4ade80';
      ctx.fillText('NIC E-Way: 1810...8921 ✓', px + 24, py + 120);
      ctx.fillText('Share Link: /?track=LR-1042', px + 24, py + 142);

      const dotX = px + 34 + ((localT * 140) % 140);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 178, pw - 28, 86, 10);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 10.5px system-ui, sans-serif';
      ctx.fillText('🛰️ AIS-140 GPS Live (64 km/h)', px + 24, py + 200);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 28, py + 232);
      ctx.lineTo(px + 190, py + 232);
      ctx.stroke();
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(dotX, py + 232, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (sceneIdx === 3) {
      // Scene 4: Finance, FASTag, UPI & Tally XML
      const items = [
        { k: 'NHAI FASTag', v: 'Matched ₹480', c: '#38bdf8' },
        { k: 'Daily Balance', v: 'Net +₹12,420', c: '#4ade80' },
        { k: 'UPI Pay Link', v: 'Sent ₹18,500', c: '#fde68a' },
        { k: 'TallyPrime XML', v: 'Exported ✓', c: '#a7f3d0' },
      ];
      items.forEach((it, idx) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(px + 14, py + 54 + idx * 52, pw - 28, 44, 8);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '10.5px system-ui, sans-serif';
        ctx.fillText(it.k, px + 24, py + 73 + idx * 52);
        ctx.fillStyle = it.c;
        ctx.font = 'bold 11.5px monospace';
        ctx.fillText(it.v, px + 24, py + 91 + idx * 52);
      });
    } else if (sceneIdx === 4) {
      // Scene 5: Driver AI OCR & Alerts Center
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 54, pw - 28, 92, 10);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('📸 Driver AI OCR Scan', px + 24, py + 76);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10.5px monospace';
      ctx.fillText('HPCL Diesel • ₹3,250 ✓', px + 24, py + 98);
      ctx.fillText('Auto-posted to Expenses', px + 24, py + 120);

      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 156, pw - 28, 108, 10);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('🔔 Alerts & Pending (3)', px + 24, py + 178);
      ctx.fillStyle = '#fef3c7';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText('• Pending Bill: INV-204 (₹18.5k)', px + 24, py + 200);
      ctx.fillText('• Insurance Expiry: 14 days', px + 24, py + 220);
      ctx.fillText('• Engine Oil due in 450 km', px + 24, py + 240);
    } else {
      // Scene 6: WhatsApp Profit Card + ₹99 + Referral
      ctx.fillStyle = '#064e3b';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 54, pw - 28, 110, 10);
      ctx.fill();
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('💬 WhatsApp Profit Card', px + 24, py + 76);
      ctx.fillStyle = '#ecfdf5';
      ctx.font = '10.5px monospace';
      ctx.fillText('16 Rides • Gross ₹1,170', px + 24, py + 100);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('True Net: ₹725 ✅', px + 24, py + 124);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText('Shared to WhatsApp ✓', px + 24, py + 148);

      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 174, pw - 28, 90, 10);
      ctx.fill();
      ctx.fillStyle = '#c7d2fe';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('🚀 ₹99/mo • ₹3.30/day', px + 24, py + 196);
      ctx.fillStyle = '#e0e7ff';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText('+1 Extra Vehicle: ₹49/mo', px + 24, py + 218);
      ctx.fillStyle = '#4ade80';
      ctx.fillText('Refer Friend: +30 Days Free!', px + 24, py + 240);
    }

    // Left narrative panel
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    wrapText(ctx, currentScene.title, 20, 88, 348, 25);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '13px system-ui, sans-serif';
    wrapText(ctx, currentScene.subtitle, 20, 160, 348, 19);

    ctx.fillStyle = '#059669';
    ctx.beginPath();
    ctx.roundRect(20, 252, 250, 42, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13.5px monospace';
    ctx.fillText(currentScene.stat, 32, 278);

    // 60-second bottom progress bar
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, h - 6, w, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, h - 6, (w * elapsedSec) / 60, 6);
  }, [elapsedSec, sceneIdx, currentScene, lang]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            id="demo-reel-lang-select"
            aria-label="Select Demo Video Language (14 Indian Languages)"
            className="select"
            value={lang}
            onChange={(e) => {
              const nextLang = e.target.value as LangCode;
              lastSpokenKeyRef.current = `${nextLang}:${sceneIdx}`;
              onLangChange(nextLang);
              if (voiceOn) speakScene(nextLang, sceneIdx);
            }}
            style={{ width: 'auto', padding: '6px 10px', fontSize: '0.84rem' }}
          >
            {(Object.keys(LANG_LABELS) as LangCode[]).map((code) => (
              <option key={code} value={code}>
                {LANG_LABELS[code]}
              </option>
            ))}
          </select>
          {voiceStatus && voiceOn && (
            <span className="badge badge-info" style={{ fontSize: '0.75rem' }}>
              {voiceStatus}
            </span>
          )}
        </div>
        <button
          id="demo-voice-toggle-btn"
          type="button"
          className={`btn btn-sm ${voiceOn ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            if (voiceOn) {
              stopAllSpeech();
              setVoiceOn(false);
              setVoiceStatus('');
            } else {
              setVoiceOn(true);
              lastSpokenKeyRef.current = `${lang}:${sceneIdx}`;
              speakScene(lang, sceneIdx);
            }
          }}
        >
          {voiceOn ? <Volume2 size={14} /> : <VolumeX size={14} />} {voiceOn ? 'Voice On' : 'Voice Off (Tap to Speak)'}
        </button>
      </div>

      <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', background: '#0f172a' }}>
        <canvas
          ref={canvasRef}
          width={640}
          height={360}
          style={{ width: '100%', height: 'auto', display: 'block', cursor: 'pointer' }}
          onClick={() => setPlaying((p) => !p)}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setPlaying((p) => !p)}>
          {playing ? <Pause size={14} /> : <Play size={14} />} {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            lastSpokenKeyRef.current = '';
            setElapsedSec(0);
            setPlaying(true);
          }}
        >
          <RotateCcw size={14} /> Restart
        </button>
        <input
          type="range"
          min={0}
          max={60}
          step={0.5}
          value={elapsedSec}
          aria-label="Demo video timeline"
          onChange={(e) => {
            lastSpokenKeyRef.current = '';
            setElapsedSec(Number(e.target.value));
          }}
          style={{ flex: 1, minWidth: 120 }}
        />
        <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
          {Math.floor(elapsedSec / 60)}:{String(Math.floor(elapsedSec % 60)).padStart(2, '0')} / 1:00
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <button
              key={idx}
              type="button"
              className={`btn btn-sm ${sceneIdx === idx ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                lastSpokenKeyRef.current = `${lang}:${idx}`;
                setElapsedSec(idx * 10);
                setPlaying(true);
                if (voiceOn) speakScene(lang, idx);
              }}
            >
              Step {idx + 1}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onTryLive}>
          Open Sample #1 Workspace →
        </button>
      </div>
    </div>
  );
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, curY);
      line = words[n] + ' ';
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) ctx.fillText(line.trim(), x, curY);
}

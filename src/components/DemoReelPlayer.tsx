import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

export type ReelLang = 'en' | 'hi' | 'ta' | 'mr';

interface Props {
  lang: ReelLang;
  onLangChange: (l: ReelLang) => void;
  onTryLive: () => void;
}

const REEL_SCRIPTS: Record<
  ReelLang,
  {
    label: string;
    speechLang: string;
    scenes: [
      { title: string; subtitle: string; badge: string; stat: string },
      { title: string; subtitle: string; badge: string; stat: string },
      { title: string; subtitle: string; badge: string; stat: string }
    ];
  }
> = {
  en: {
    label: 'English (30s)',
    speechLang: 'en-IN',
    scenes: [
      {
        title: '1. Tap Rapido / Uber Shift Preset',
        subtitle: 'Log 16 rides, Cash ₹650 + Wallet ₹520 & Petrol ₹155 in 5 seconds — even offline.',
        badge: 'Scene 1 • 0:00–0:10',
        stat: 'Gross: ₹1,170',
      },
      {
        title: '2. See True Net Profit After Fuel & EMI',
        subtitle: 'Auto-deducts platform commission, petrol, repair & daily EMI share.',
        badge: 'Scene 2 • 0:10–0:20',
        stat: 'Net: ₹725 (₹11.3/km)',
      },
      {
        title: '3. Share Profit Card & Service Alerts',
        subtitle: 'Send daily/weekly report on WhatsApp & get engine oil alerts before breakdown.',
        badge: 'Scene 3 • 0:20–0:30',
        stat: '₹99/mo • ₹3.30/day',
      },
    ],
  },
  hi: {
    label: 'हिन्दी (30s)',
    speechLang: 'hi-IN',
    scenes: [
      {
        title: '1. एक टैप में Rapido / Uber शिफ्ट लॉग करें',
        subtitle: '16 राइड, नकद ₹650 + वॉलेट ₹520 और पेट्रोल ₹155 ऑफलाइन भी सेव करें।',
        badge: 'सीन 1 • 0:00–0:10',
        stat: 'कुल कमाई: ₹1,170',
      },
      {
        title: '2. पेट्रोल और EMI के बाद असली मुनाफा देखें',
        subtitle: 'कमीशन, पेट्रोल, मरम्मत और रोज़ाना EMI अपने आप घटती है।',
        badge: 'सीन 2 • 0:10–0:20',
        stat: 'शुद्ध मुनाफा: ₹725',
      },
      {
        title: '3. WhatsApp रिपोर्ट और सर्विस अलर्ट पाएं',
        subtitle: 'साप्ताहिक हिसाब शेयर करें और इंजन ऑयल रिमाइंडर पाएं।',
        badge: 'सीन 3 • 0:20–0:30',
        stat: '₹99/माह • ₹3.30/दिन',
      },
    ],
  },
  ta: {
    label: 'தமிழ் (30s)',
    speechLang: 'ta-IN',
    scenes: [
      {
        title: '1. ஒரு தட்டில் Rapido / Uber ஷிப்ட் பதிவு',
        subtitle: '16 சவாரிகள், ரொக்கம் ₹650 + வாலட் ₹520, பெட்ரோல் ₹155 ஆஃப்லைனிலும் சேமிக்கலாம்.',
        badge: 'காட்சி 1 • 0:00–0:10',
        stat: 'மொத்த வருமானம்: ₹1,170',
      },
      {
        title: '2. பெட்ரோல் & EMI கழித்த நிகர லாபம்',
        subtitle: 'கமிஷன், எரிபொருள், பழுதுபார்ப்பு & தினசரி EMI தானாகக் கழிக்கப்படும்.',
        badge: 'காட்சி 2 • 0:10–0:20',
        stat: 'நிகர லாபம்: ₹725',
      },
      {
        title: '3. WhatsApp பகிர்வு & சர்வீஸ் எச்சரிக்கை',
        subtitle: 'வார/மாத லாப அறிக்கை மற்றும் என்ஜின் ஆயில் நினைவூட்டல் பெறுங்கள்.',
        badge: 'காட்சி 3 • 0:20–0:30',
        stat: '₹99/மாதம் • ₹3.30/நாள்',
      },
    ],
  },
  mr: {
    label: 'मराठी (30s)',
    speechLang: 'mr-IN',
    scenes: [
      {
        title: '1. एका टॅपमध्ये Rapido / Uber शिफ्ट नोंदवा',
        subtitle: '16 राईड्स, रोख ₹650 + वॉलेट ₹520 आणि पेट्रोल ₹155 ऑफलाइनही सेव्ह करा.',
        badge: 'दृश्य 1 • 0:00–0:10',
        stat: 'एकूण कमाई: ₹1,170',
      },
      {
        title: '2. पेट्रोल व EMI नंतरचा खरा नफा पहा',
        subtitle: 'कमिशन, इंधन, दुरुस्ती आणि रोजचा EMI हप्ता आपोआप वजा होतो.',
        badge: 'दृश्य 2 • 0:10–0:20',
        stat: 'निव्वळ नफा: ₹725',
      },
      {
        title: '3. WhatsApp रिपोर्ट व सर्व्हिस अलर्ट मिळवा',
        subtitle: 'आठवड्याचा हिशोब शेअर करा आणि ऑइल चेंज अलर्ट मिळवा.',
        badge: 'दृश्य 3 • 0:20–0:30',
        stat: '₹99/महिना • ₹3.30/दिवस',
      },
    ],
  },
};

export function DemoReelPlayer({ lang, onLangChange, onTryLive }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [voiceOn, setVoiceOn] = useState(false);
  const lastSpokenSceneRef = useRef<number>(-1);

  const sceneIdx = elapsedSec < 10 ? 0 : elapsedSec < 20 ? 1 : 2;
  const script = REEL_SCRIPTS[lang];
  const currentScene = script.scenes[sceneIdx];

  // Auto-advance 30-second video timer
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev >= 30) return 0;
        return Number((prev + 0.1).toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [playing]);

  // Optional browser speechSynthesis voiceover per scene
  useEffect(() => {
    if (!voiceOn || !playing || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (lastSpokenSceneRef.current === sceneIdx) return;
    lastSpokenSceneRef.current = sceneIdx;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(`${currentScene.title}. ${currentScene.subtitle}`);
    utter.lang = script.speechLang;
    utter.rate = 1.0;
    window.speechSynthesis.speak(utter);
  }, [voiceOn, playing, sceneIdx, currentScene, script.speechLang]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Draw animated HD video frame on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const localT = (elapsedSec % 10) / 10; // 0 -> 1 inside each 10s scene

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.55, '#1e3a8a');
    bg.addColorStop(1, '#0369a1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle grid lines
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

    // Top brand bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(0, 0, w, 42);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('MY TRANSPORT CRM • LIVE DEMO VIDEO', 18, 26);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(currentScene.badge, w - 165, 26);

    // Animated smartphone mockup on right
    const px = 395;
    const py = 58;
    const pw = 215;
    const ph = 278;
    ctx.fillStyle = '#020617';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 18);
    ctx.fill();
    ctx.stroke();

    // Phone header
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(px + 10, py + 12, pw - 20, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('Rider Log • Rapido / Uber', px + 20, py + 33);

    if (sceneIdx === 0) {
      // Scene 1: 1-Tap Preset & animated numbers
      const rides = Math.round(16 * Math.min(1, localT * 1.5));
      const cash = Math.round(650 * Math.min(1, localT * 1.5));
      const wallet = Math.round(520 * Math.min(1, localT * 1.5));

      ctx.fillStyle = localT > 0.2 ? '#0284c7' : '#334155';
      ctx.beginPath();
      ctx.roundRect(px + 16, py + 58, pw - 32, 34, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText('⚡ 1-Tap: Rapido Shift', px + 34, py + 79);

      // Tap ripple
      if (localT > 0.15 && localT < 0.45) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px + 105, py + 75, (localT - 0.15) * 90, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(px + 16, py + 104, pw - 32, 148, 10);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(`Rides Completed: ${rides}`, px + 28, py + 130);
      ctx.fillText(`Cash Collected: ₹${cash}`, px + 28, py + 156);
      ctx.fillText(`App Wallet: ₹${wallet}`, px + 28, py + 182);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`Gross: ₹${cash + wallet}`, px + 28, py + 216);
      ctx.fillStyle = '#4ade80';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('✓ Works Offline Too', px + 28, py + 238);
    } else if (sceneIdx === 1) {
      // Scene 2: P&L Waterfall -> Net Profit ₹725
      const rows = [
        { label: 'Gross Earnings', val: '+₹1,170', color: '#38bdf8' },
        { label: 'Commission', val: '-₹140', color: '#fbbf24' },
        { label: 'Petrol (1.5L)', val: '-₹155', color: '#f87171' },
        { label: 'Daily EMI Share', val: '-₹150', color: '#f87171' },
      ];
      rows.forEach((r, i) => {
        const show = localT > i * 0.15;
        if (!show) return;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(px + 14, py + 56 + i * 36, pw - 28, 30, 6);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '11px system-ui, sans-serif';
        ctx.fillText(r.label, px + 22, py + 75 + i * 36);
        ctx.fillStyle = r.color;
        ctx.font = 'bold 12px monospace';
        ctx.fillText(r.val, px + 135, py + 75 + i * 36);
      });

      ctx.fillStyle = '#065f46';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 206, pw - 28, 54, 10);
      ctx.fill();
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText('TRUE NET TAKE-HOME', px + 26, py + 224);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px monospace';
      ctx.fillText('₹725 (₹11.3/km)', px + 26, py + 247);
    } else {
      // Scene 3: WhatsApp Card + Service Alert
      ctx.fillStyle = '#064e3b';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 58, pw - 28, 112, 10);
      ctx.fill();
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('💬 WhatsApp Profit Card', px + 24, py + 80);
      ctx.fillStyle = '#ecfdf5';
      ctx.font = '10.5px monospace';
      ctx.fillText('16 Rides • 64 km', px + 24, py + 104);
      ctx.fillText('Gross: ₹1,170', px + 24, py + 124);
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('Net Profit: ₹725 ✅', px + 24, py + 148);

      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(px + 14, py + 182, pw - 28, 74, 10);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('🔔 Service Alert', px + 24, py + 205);
      ctx.fillStyle = '#fef3c7';
      ctx.font = '10.5px system-ui, sans-serif';
      ctx.fillText('Engine Oil due in 450 km', px + 24, py + 226);
      ctx.fillText('Plan: ₹99/mo (₹3.30/day)', px + 24, py + 245);
    }

    // Left-side narrative card
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    wrapText(ctx, currentScene.title, 22, 92, 345, 27);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '13.5px system-ui, sans-serif';
    wrapText(ctx, currentScene.subtitle, 22, 165, 345, 20);

    // Highlight stat pill
    ctx.fillStyle = '#059669';
    ctx.beginPath();
    ctx.roundRect(22, 250, 225, 42, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(currentScene.stat, 36, 276);

    // Bottom progress bar inside video
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, h - 6, w, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, h - 6, (w * elapsedSec) / 30, 6);
  }, [elapsedSec, sceneIdx, currentScene]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(['hi', 'ta', 'mr', 'en'] as const).map((rl) => (
            <button
              key={rl}
              type="button"
              className={`btn btn-sm ${lang === rl ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                lastSpokenSceneRef.current = -1;
                onLangChange(rl);
              }}
            >
              {REEL_SCRIPTS[rl].label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`btn btn-sm ${voiceOn ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            if (voiceOn && typeof window !== 'undefined' && 'speechSynthesis' in window) {
              window.speechSynthesis.cancel();
            }
            lastSpokenSceneRef.current = -1;
            setVoiceOn((v) => !v);
          }}
        >
          {voiceOn ? <Volume2 size={14} /> : <VolumeX size={14} />} {voiceOn ? 'Voice On' : 'Voice Off'}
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

      {/* Video Player Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setPlaying((p) => !p)}>
          {playing ? <Pause size={14} /> : <Play size={14} />} {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            lastSpokenSceneRef.current = -1;
            setElapsedSec(0);
            setPlaying(true);
          }}
        >
          <RotateCcw size={14} /> Restart
        </button>
        <input
          type="range"
          min={0}
          max={30}
          step={0.5}
          value={elapsedSec}
          aria-label="Demo video timeline"
          onChange={(e) => {
            lastSpokenSceneRef.current = -1;
            setElapsedSec(Number(e.target.value));
          }}
          style={{ flex: 1, minWidth: 120 }}
        />
        <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
          0:{String(Math.floor(elapsedSec)).padStart(2, '0')} / 0:30
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              className={`btn btn-sm ${sceneIdx === idx ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                lastSpokenSceneRef.current = -1;
                setElapsedSec(idx * 10);
                setPlaying(true);
              }}
            >
              Scene {idx + 1}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onTryLive}>
          Try Live App Now →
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

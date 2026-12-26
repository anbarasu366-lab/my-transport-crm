import { useEffect, useState } from 'react';
import { Sparkles, Send, X, ArrowRight, FileText, Volume2 } from 'lucide-react';
import {
  askTransportAi,
  loadBikeLogs,
  type BikeLogDoc,
  type ExpenseDoc,
  type InvoiceDoc,
  type TripDoc,
  type VehicleDoc,
  type Workspace,
} from '../crmStore';
import type { LangCode } from '../i18n';
import { apiUrl } from '../utils/api';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  engine?: string;
  suggestedTab?: string;
  suggestedLabel?: string;
}

interface AiCopilotDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: string) => void;
  onOpenAudit?: () => void;
  workspace: Workspace;
  vehicles: VehicleDoc[];
  trips: TripDoc[];
  expenses: ExpenseDoc[];
  invoices: InvoiceDoc[];
  mode?: 'rider' | 'fleet';
  lang?: LangCode;
  uid?: string;
}

const FLEET_PROMPTS = [
  'What is my net profit?',
  'Which trucks are available?',
  'Who owes me money?',
  'Check expiring documents',
];

const RIDER_PROMPTS = [
  'What is my net ₹/km?',
  'Rapido vs Uber vs Ola?',
  'Check fuel leakage & OCR',
  'Check DL & Insurance alerts',
];

export function AiCopilotDrawer({
  open,
  onClose,
  onNavigate,
  onOpenAudit,
  workspace,
  vehicles,
  trips,
  expenses,
  invoices,
  mode = 'fleet',
  lang = 'en',
  uid = 'demo',
}: AiCopilotDrawerProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text:
        mode === 'rider'
          ? 'RouteLedger Rider AI is connected to your live Rapido/Uber/Ola logs, Petrol/CNG expenses, and DL/Insurance alerts. Ask anything below.'
          : 'RouteLedger Transport AI is connected to your live Cloud Firestore fleet, LRs, expenses, FASTag tolls, and GST ledger. Ask anything below.',
    },
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [bikeLogs, setBikeLogs] = useState<BikeLogDoc[]>([]);

  useEffect(() => {
    if (!open || mode !== 'rider') return;
    let active = true;
    loadBikeLogs(uid)
      .then((rows) => {
        if (active) setBikeLogs(rows);
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, [open, mode, uid]);

  if (!open) return null;

  function speakText(text: string) {
    try {
      const url = apiUrl(`/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(text.slice(0, 220))}`);
      const audio = new Audio(url);
      audio.play().catch(() => {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = `${lang}-IN`;
          window.speechSynthesis.speak(u);
        }
      });
    } catch {
      // ignore
    }
  }

  async function askQuestion(q: string) {
    const trimmed = q.trim();
    if (!trimmed || thinking) return;

    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setThinking(true);

    const sixtyDays = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
    const expiringCount = vehicles.filter(
      (v) => v.insuranceExpiry <= sixtyDays || v.permitExpiry <= sixtyDays || v.fitnessExpiry <= sixtyDays
    ).length;

    const riderNetProfit = bikeLogs.reduce(
      (s, l) =>
        s +
        ((l.cashAmount || 0) +
          (l.onlineAmount || 0) -
          (l.commissionAmount || 0) -
          (l.emiShare || 0) -
          (l.fuelAmount || 0) -
          (l.repairAmount || 0)),
      0
    );
    const riderTotalKm = bikeLogs.reduce((s, l) => s + (l.dailyKm || 0), 0);
    const platformTotals = new Map<string, number>();
    for (const l of bikeLogs) {
      const p = l.platform || 'Rapido';
      platformTotals.set(p, (platformTotals.get(p) || 0) + (l.cashAmount || 0) + (l.onlineAmount || 0));
    }
    const riderTopPlatform = Array.from(platformTotals.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Rapido';

    const totalFreight = trips.reduce((s, t) => s + Number(t.freightAmount || 0), 0);
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const receivable = invoices.reduce((s, i) => s + Math.max(0, Number(i.totalAmount || 0) - Number(i.paidAmount || 0)), 0);
    const readyCount = vehicles.filter((v) => v.status === 'active').length;

    try {
      const resp = await fetch(apiUrl('/api/ai/copilot'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          mode,
          lang,
          context: {
            workspaceName: workspace.name,
            vehicleCount: vehicles.length,
            expiringCount,
            riderNetProfit,
            riderTotalKm,
            riderTopPlatform,
            totalFreight,
            totalExpenses,
            receivable,
            readyCount,
          },
        }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        answer?: string;
        engine?: string;
        suggestedTab?: string;
        suggestedLabel?: string;
      };
      if (data.ok && data.answer) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: data.answer!,
            engine: data.engine === 'gemini_2_5_flash' ? 'Gemini 2.5 Flash' : 'Smart Transport AI',
            suggestedTab: data.suggestedTab,
            suggestedLabel: data.suggestedLabel,
          },
        ]);
        setThinking(false);
        return;
      }
    } catch {
      // Fallback to local engine below
    }

    const res = askTransportAi(trimmed, workspace, vehicles, trips, expenses, invoices);
    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        text: res.answer,
        engine: 'Offline Smart AI',
        suggestedTab: res.suggestedTab,
        suggestedLabel: res.suggestedLabel,
      },
    ]);
    setThinking(false);
  }

  const quickPrompts = mode === 'rider' ? RIDER_PROMPTS : FLEET_PROMPTS;

  return (
    <div className="copilot-backdrop" onClick={onClose}>
      <aside className="copilot-drawer" onClick={(e) => e.stopPropagation()} aria-label="RouteLedger AI Copilot">
        <div className="copilot-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div className="ai-badge-icon">
              <Sparkles size={16} />
            </div>
            <div>
              <strong style={{ fontSize: '0.96rem', display: 'block' }}>
                {mode === 'rider' ? 'Rider & Taxi AI Copilot' : 'Trucks & Transport AI Copilot'}
              </strong>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                Gemini 2.5 Flash • 14-Lang Voice TTS
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {onOpenAudit && mode === 'fleet' && (
              <button
                id="copilot-export-audit-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onClose();
                  onOpenAudit();
                }}
              >
                <FileText size={14} /> PDF Report
              </button>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close AI Copilot">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="copilot-chips">
          {quickPrompts.map((p) => (
            <button key={p} type="button" className="copilot-chip" onClick={() => askQuestion(p)}>
              {p}
            </button>
          ))}
        </div>

        <div className="copilot-messages">
          {messages.map((m, i) => (
            <div key={i} className={`copilot-msg ${m.role === 'user' ? 'user' : 'assistant'}`}>
              <div>{m.text}</div>
              {m.role === 'assistant' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 8 }}>
                  {m.engine && <span className="badge badge-info">{m.engine}</span>}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '3px 8px', fontSize: '0.74rem' }}
                    onClick={() => speakText(m.text)}
                    title="Listen in selected language"
                  >
                    <Volume2 size={13} /> Listen
                  </button>
                  {m.suggestedTab && m.suggestedLabel && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '3px 8px', fontSize: '0.74rem' }}
                      onClick={() => {
                        onNavigate(m.suggestedTab!);
                        onClose();
                      }}
                    >
                      {m.suggestedLabel} <ArrowRight size={12} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
          {thinking && (
            <div className="copilot-msg assistant">
              <span>Analyzing live {mode === 'rider' ? 'Rider & Taxi' : 'Fleet & GST'} ledger...</span>
            </div>
          )}
        </div>

        <form
          className="copilot-form"
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(input);
          }}
        >
          <input
            id="ai-copilot-input"
            className="input"
            placeholder={
              mode === 'rider'
                ? 'Ask about ₹/km, Rapido vs Uber, petrol OCR...'
                : 'Ask about profit, idle trucks, GST dues...'
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button id="ai-copilot-send" type="submit" className="btn btn-primary" disabled={!input.trim() || thinking}>
            <Send size={15} />
          </button>
        </form>
      </aside>
    </div>
  );
}

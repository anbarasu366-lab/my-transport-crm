import { useState } from 'react';
import { Sparkles, Send, X, ArrowRight, FileText } from 'lucide-react';
import { askTransportAi, type ExpenseDoc, type InvoiceDoc, type TripDoc, type VehicleDoc, type Workspace } from '../crmStore';

interface Message {
  role: 'user' | 'assistant';
  text: string;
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
}

const QUICK_PROMPTS = [
  'What is my net profit?',
  'Which trucks are available?',
  'Who owes me money?',
  'Check expiring documents',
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
}: AiCopilotDrawerProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'Transport AI Copilot is connected to your live Cloud Firestore fleet, trips, expenses, and GST ledger. Ask anything below.',
    },
  ]);
  const [input, setInput] = useState('');

  if (!open) return null;

  function askQuestion(q: string) {
    const trimmed = q.trim();
    if (!trimmed) return;
    const res = askTransportAi(trimmed, workspace, vehicles, trips, expenses, invoices);
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: trimmed },
      {
        role: 'assistant',
        text: res.answer,
        suggestedTab: res.suggestedTab,
        suggestedLabel: res.suggestedLabel,
      },
    ]);
    setInput('');
  }

  return (
    <div className="copilot-backdrop" onClick={onClose}>
      <aside className="copilot-drawer" onClick={(e) => e.stopPropagation()} aria-label="Transport AI Copilot">
        <div className="copilot-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div className="ai-badge-icon">
              <Sparkles size={16} />
            </div>
            <div>
              <strong style={{ fontSize: '0.96rem', display: 'block' }}>Transport AI Copilot</strong>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Live Cloud Firestore Intelligence</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {onOpenAudit && (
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
          {QUICK_PROMPTS.map((p) => (
            <button key={p} type="button" className="copilot-chip" onClick={() => askQuestion(p)}>
              {p}
            </button>
          ))}
        </div>

        <div className="copilot-messages">
          {messages.map((m, i) => (
            <div key={i} className={`copilot-msg ${m.role === 'user' ? 'user' : 'assistant'}`}>
              <div>{m.text}</div>
              {m.suggestedTab && m.suggestedLabel && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: 8 }}
                  onClick={() => {
                    onNavigate(m.suggestedTab!);
                    onClose();
                  }}
                >
                  {m.suggestedLabel} <ArrowRight size={13} />
                </button>
              )}
            </div>
          ))}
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
            placeholder="Ask about profit, idle trucks, GST dues..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button id="ai-copilot-send" type="submit" className="btn btn-primary" disabled={!input.trim()}>
            <Send size={15} />
          </button>
        </form>
      </aside>
    </div>
  );
}

import { useState } from 'react';
import { Sparkles, Send, X, ArrowRight } from 'lucide-react';
import { apiFetch } from '../api';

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
}

const QUICK_PROMPTS = [
  'What is my net profit?',
  'Which trucks are available?',
  'Who owes me money?',
  'Check expiring documents',
];

export function AiCopilotDrawer({ open, onClose, onNavigate }: AiCopilotDrawerProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'Transport AI Copilot is connected to your live fleet, trips, expenses, and GST ledger. Ask anything below.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function askQuestion(q: string) {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const res = await apiFetch<{ answer: string; suggestedTab?: string; suggestedLabel?: string }>('/api/ai/ask', {
        method: 'POST',
        body: JSON.stringify({ question: trimmed }),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.answer,
          suggestedTab: res.suggestedTab,
          suggestedLabel: res.suggestedLabel,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: err instanceof Error ? err.message : 'Unable to reach Transport AI right now.' },
      ]);
    } finally {
      setLoading(false);
    }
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
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Live Fleet &amp; Profit Intelligence</span>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close AI Copilot">
            <X size={16} />
          </button>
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
          {loading && <div className="copilot-msg assistant">Analyzing live fleet data...</div>}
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
          <button id="ai-copilot-send" type="submit" className="btn btn-primary" disabled={loading || !input.trim()}>
            <Send size={15} />
          </button>
        </form>
      </aside>
    </div>
  );
}

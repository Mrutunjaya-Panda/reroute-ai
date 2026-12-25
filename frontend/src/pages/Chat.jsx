import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';

const REASONS = [
  { code: 'CUSTOMER_NOT_REACHABLE', label: 'Not Reachable' },
  { code: 'ADDRESS_ISSUE', label: 'Address Issue' },
  { code: 'FUTURE_DELIVERY_REQUESTED', label: 'Future Delivery' },
  { code: 'CUSTOMER_REFUSED', label: 'Customer Refused' },
  { code: 'COD_NOT_READY', label: 'COD Not Ready' },
];

export default function Chat({ navigate }) {
  const [csrfToken, setCsrfToken] = useState('');
  const [conversationId, setConversationId] = useState(null);
  const [reasonCode, setReasonCode] = useState('CUSTOMER_NOT_REACHABLE');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/chat/session')
      .then((s) => {
        setCsrfToken(s.csrfToken);
        if (s.conversationId) {
          setConversationId(s.conversationId);
          return apiFetch('/api/chat/messages').then((h) => setMessages(h.messages ?? []));
        }
      })
      .catch((e) => setError(e.message));
  }, []);

  async function startChat(startOver = false) {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/chat/start', {
        method: 'POST',
        csrfToken,
        body: { reasonCode, startOver },
      });
      setConversationId(res.conversationId);
      setMessages((res.messages ?? []).map((text) => ({ role: 'assistant', text })));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage(textToSend) {
    const trimmed = textToSend.trim();
    if (!trimmed || !conversationId) return;
    setLoading(true);
    setError('');
    setMessages((prev) => [...prev, { role: 'customer', text: trimmed }]);
    setInput('');
    try {
      const res = await apiFetch('/api/chat/messages', {
        method: 'POST',
        csrfToken,
        body: { text: trimmed },
      });
      const replies = (res.messages ?? []).map((text) => ({ role: 'assistant', text }));
      setMessages((prev) => [...prev, ...replies]);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col max-w-md mx-auto border-x border-slate-800">
      <header className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <button onClick={() => navigate('/')} className="text-xs text-slate-400 hover:text-white">
            ← Home
          </button>
          <h1 className="font-semibold text-base">Delivery Recovery Chat</h1>
        </div>
        <button
          onClick={() => startChat(true)}
          disabled={loading}
          className="text-xs px-2.5 py-1 rounded border border-slate-700 hover:border-slate-500 disabled:opacity-50"
        >
          Start Over
        </button>
      </header>

      <div className="p-3 border-b border-slate-800 bg-slate-900/50 flex flex-wrap gap-1.5">
        {REASONS.map((r) => (
          <button
            key={r.code}
            onClick={() => setReasonCode(r.code)}
            className={`text-xs px-2.5 py-1 rounded-full border transition ${
              reasonCode === r.code
                ? 'bg-emerald-500 text-slate-950 border-emerald-500 font-medium'
                : 'border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            {r.label}
          </button>
        ))}
        {!conversationId && (
          <button
            onClick={() => startChat(false)}
            disabled={loading || !csrfToken}
            className="w-full mt-2 py-2 rounded-lg bg-emerald-500 text-slate-950 font-medium text-sm hover:bg-emerald-400 disabled:opacity-50"
          >
            {loading ? 'Starting...' : 'Start Demo Recovery'}
          </button>
        )}
      </div>

      <main className="flex-1 p-4 space-y-3 overflow-y-auto">
        {error && (
          <div className="p-2.5 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-200 text-xs">
            {error}
          </div>
        )}
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm ${
              m.role === 'customer'
                ? 'ml-auto bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-100'
            }`}
          >
            {m.text}
          </div>
        ))}
      </main>

      {conversationId && (
        <footer className="p-3 border-t border-slate-800 space-y-2">
          <div className="flex gap-1.5 overflow-x-auto">
            {['tomorrow morning', 'YES', 'STOP'].map((chip) => (
              <button
                key={chip}
                onClick={() => sendMessage(chip)}
                disabled={loading}
                className="text-xs px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 whitespace-nowrap"
              >
                {chip}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your reply..."
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-medium text-sm disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </footer>
      )}
    </div>
  );
}

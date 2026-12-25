import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';

export default function Ops({ navigate }) {
  const [session, setSession] = useState({ authenticated: false, role: null, csrfToken: '' });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [evalReport, setEvalReport] = useState(null);
  const [error, setError] = useState('');

  async function refreshSession() {
    const s = await apiFetch('/api/ops/session');
    setSession(s);
    if (s.authenticated) {
      const [ov, convs] = await Promise.all([
        apiFetch('/api/ops/overview'),
        apiFetch('/api/ops/conversations'),
      ]);
      setOverview(ov);
      setConversations(convs.conversations ?? []);
    }
  }

  useEffect(() => {
    refreshSession().catch((e) => setError(e.message));
    apiFetch('/api/ops/evaluation').then(setEvalReport).catch(() => {});
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/ops/login', {
        method: 'POST',
        csrfToken: session.csrfToken,
        body: { username, password },
      });
      setPassword('');
      await refreshSession();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLogout() {
    await apiFetch('/api/ops/logout', { method: 'POST', csrfToken: session.csrfToken });
    setSession({ authenticated: false, role: null, csrfToken: '' });
    await refreshSession();
  }

  async function handleTakeover(id) {
    try {
      await apiFetch(`/api/ops/conversations/${id}/takeover`, {
        method: 'POST',
        csrfToken: session.csrfToken,
        body: { operatorMessage: 'Operator assumed control' },
      });
      await refreshSession();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/')} className="text-sm text-slate-400 hover:text-white">
            ← Home
          </button>
          <h1 className="font-semibold text-lg">Operations Console</h1>
        </div>
        {session.authenticated && (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-xs px-2 py-1 rounded bg-slate-800 text-emerald-400">{session.role}</span>
            <button onClick={handleLogout} className="text-slate-400 hover:text-white">
              Logout
            </button>
          </div>
        )}
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex gap-2 border-b border-slate-800 pb-3">
          <button
            onClick={() => setTab('overview')}
            className={`px-3 py-1.5 rounded-lg text-sm ${tab === 'overview' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}
          >
            Queue &amp; Recovery
          </button>
          <button
            onClick={() => setTab('lab')}
            className={`px-3 py-1.5 rounded-lg text-sm ${tab === 'lab' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}
          >
            AI Evaluation Lab
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-200 text-sm">
            {error}
          </div>
        )}

        {tab === 'lab' && evalReport && (
          <section className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                <p className="text-xs text-slate-400">Official Deterministic Replay</p>
                <p className="text-2xl font-bold mt-1">
                  {evalReport.officialDeterministic?.totalConversations ?? 0} convs
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                <p className="text-xs text-slate-400">Official Gemini Attempt Rate</p>
                <p className="text-2xl font-bold mt-1 text-emerald-400">
                  {evalReport.officialDeterministic?.privacyGate?.geminiAttemptRate?.rate ?? 0}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                <p className="text-xs text-slate-400">Actual AI Charge (INR)</p>
                <p className="text-2xl font-bold mt-1">₹{evalReport.officialDeterministic?.actualChargeInr ?? 0}</p>
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60 space-y-2">
              <h2 className="font-semibold text-sm">Documented Limitations</h2>
              <ul className="list-disc list-inside text-sm text-slate-400 space-y-1">
                {(evalReport.limitations ?? []).map((l, i) => <li key={i}>{l}</li>)}
              </ul>
            </div>
          </section>
        )}

        {tab === 'overview' && !session.authenticated && (
          <form onSubmit={handleLogin} className="max-w-sm p-6 rounded-xl border border-slate-800 bg-slate-900/60 space-y-4">
            <h2 className="font-semibold">Operator Sign In</h2>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-emerald-500 text-slate-950 font-medium text-sm hover:bg-emerald-400"
            >
              Sign In
            </button>
          </form>
        )}

        {tab === 'overview' && session.authenticated && (
          <section className="space-y-4">
            {overview && (
              <div className="grid sm:grid-cols-4 gap-4">
                {Object.entries(overview).map(([k, v]) => (
                  <div key={k} className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                    <p className="text-xs text-slate-400">{k}</p>
                    <p className="text-2xl font-bold mt-1">{String(v)}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 font-semibold text-sm">
                Active Conversations
              </div>
              {conversations.length === 0 ? (
                <p className="p-4 text-sm text-slate-400">No active conversations.</p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {conversations.map((c) => (
                    <div key={c.conversationId} className="p-4 flex items-center justify-between text-sm">
                      <div>
                        <span className="font-mono text-xs text-slate-400">{c.conversationId}</span>
                        <span className="ml-3 text-slate-200">{c.reasonCode}</span>
                      </div>
                      <button
                        onClick={() => handleTakeover(c.conversationId)}
                        className="px-3 py-1 rounded border border-amber-600 text-amber-300 text-xs hover:bg-amber-950"
                      >
                        Takeover
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

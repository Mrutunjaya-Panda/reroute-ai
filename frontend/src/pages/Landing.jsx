export default function Landing({ navigate }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-emerald-400" />
          <span className="font-semibold tracking-tight text-lg">ReRoute AI</span>
        </div>
        <nav className="flex gap-3 text-sm">
          <button
            onClick={() => navigate('/chat')}
            className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-medium hover:bg-emerald-400 transition"
          >
            Customer Chat
          </button>
          <button
            onClick={() => navigate('/ops')}
            className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 transition"
          >
            Operations Console
          </button>
        </nav>
      </header>

      <main className="flex-1 max-w-4xl mx-auto px-6 py-16 flex flex-col justify-center gap-8">
        <div className="space-y-4">
          <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold">
            India AI Delivery Recovery
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
            Deterministic-first NDR recovery with strict privacy &amp; TMS verification.
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl">
            Resolve failed deliveries across English, Hinglish, Hindi, and Tamil with
            backend-owned state transitions, PIN serviceability gating, and zero PII leakage.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-6 rounded-xl border border-slate-800 bg-slate-900/60 space-y-3">
            <h2 className="font-semibold text-lg">Public Customer Chat</h2>
            <p className="text-sm text-slate-400">
              Try the mobile-first recovery flow across all 5 NDR reasons in an isolated demo session.
            </p>
            <button
              onClick={() => navigate('/chat')}
              className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-medium text-sm hover:bg-emerald-400 transition"
            >
              Open /chat
            </button>
          </div>

          <div className="p-6 rounded-xl border border-slate-800 bg-slate-900/60 space-y-3">
            <h2 className="font-semibold text-lg">Operations &amp; AI Eval Lab</h2>
            <p className="text-sm text-slate-400">
              Monitor active recoveries, trigger human takeover, and inspect privacy-gated evaluation metrics.
            </p>
            <button
              onClick={() => navigate('/ops')}
              className="px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-sm font-medium transition"
            >
              Open /ops
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

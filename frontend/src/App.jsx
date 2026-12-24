const foundation = [
  'Validated configuration',
  'Safe logging and consistent error responses',
  'MongoDB connection lifecycle',
  'Health and readiness endpoints',
  'Production static file serving',
  'Offline automated tests',
];

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="bg-slate-950 px-5 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 border-b border-slate-800 py-5">
          <p className="text-xl font-bold tracking-tight">ReRoute <span className="text-teal-300">AI</span></p>
          <span className="rounded-full bg-teal-950 px-3 py-1 text-xs font-semibold text-teal-200 ring-1 ring-teal-800">
            Phase 1 Foundation
          </span>
        </div>
      </header>
      <main>
        <section className="bg-slate-950 px-5 py-12 text-white sm:py-16">
          <div className="mx-auto max-w-5xl">
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">Failed-delivery <span className="text-teal-300">recovery</span></h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-200">
              Phase 1 brings together this landing page, an Express service with health and readiness endpoints, and MongoDB connection management.
            </p>
            <p className="mt-3 text-slate-300">Customer chat and the operations console are planned but not yet available.</p>
          </div>
        </section>
        <div className="mx-auto grid max-w-5xl gap-10 px-5 py-10 md:grid-cols-2 md:py-14 xl:px-0">
          <section>
            <h2 className="text-2xl font-bold tracking-tight">Foundation</h2>
            <ul className="mt-5 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-5 text-slate-700">
              {foundation.map(item => (
                <li key={item} className="flex gap-3 py-3">
                  <span aria-hidden="true" className="font-bold text-emerald-700">✓</span>{item}
                </li>
              ))}
            </ul>
          </section>
          <section className="space-y-5 leading-relaxed text-slate-700 [&_h3]:font-semibold [&_h3]:text-teal-800">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">Planned capabilities</h2>
            <div>
              <h3>Customer chat</h3>
              <p>Ask what went wrong in English, Hinglish, Hindi or Tamil.</p>
            </div>
            <div>
              <h3>Recovery workflows</h3>
              <p>Match next steps to the reason for failure and verify updates written back to the transport management system (TMS).</p>
            </div>
            <div>
              <h3>Operations console</h3>
              <p>Track durable background jobs, evaluate recovery decisions and review delivery analytics.</p>
            </div>
          </section>
        </div>
      </main>
      <footer className="border-t border-slate-200 px-5 py-6 text-sm text-slate-600">
        <p className="mx-auto max-w-5xl">Built for India AI Open, Round 2 — Forward Deployed Engineer Build · Target: a zero-cost pilot</p>
      </footer>
    </div>
  );
}

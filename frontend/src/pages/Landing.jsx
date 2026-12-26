export function Brand() {
  return <a className="brand" href="/"><svg viewBox="0 0 40 40" width="36" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#0f766e"/><path d="M11 29v-8a6 6 0 0 1 6-6h11m-6-6 6 6-6 6" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/><circle cx="11" cy="29" r="3" fill="#99f6e4"/></svg>ReRoute <span>AI</span></a>;
}
const steps = [
  ['Missed attempt','A delivery needs attention.','M12 21 32 11 52 21v23L32 54 12 44ZM12 21l20 11 20-11M32 32v22M22 16l20 11v9'],
  ['Customer choice','Ask for a new time or another option.','M9 14h46v31H30L17 55V45H9ZM19 25h26M19 34h15'],
  ['Verified action','Check the carrier’s response before calling it done.','M32 8 52 16v15q0 14-20 25Q12 45 12 31V16ZM22 31l7 7 13-14'],
];
export default function Landing() {
  return <main className="landing"><header><Brand/><span className="badge">Delivery sandbox</span></header>
    <section className="hero"><div><p className="eyebrow">Customer recovery · India</p>
      <h1>Resolve a <em>missed delivery</em></h1>
      <p>Try a customer conversation and follow the same case in operations, using sample shipments in a sandbox.</p>
      <div className="actions"><a className="primary" href="/chat">Try Customer Chat <span aria-hidden="true">→</span></a>
        <a className="button" href="/ops" target="_blank" rel="noopener">Open Operations Console <span aria-hidden="true">↗</span></a></div>
      <p className="hint">Two-tab tip: keep chat open and sign in to operations in a second tab to take over.</p></div>
      <aside className="journey"><p className="eyebrow">Illustrative journey</p>{steps.map(([name,desc,d],i)=><div className="step" key={name}>
        <svg viewBox="0 0 64 64" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/></svg>
        <div><small>0{i+1}</small><h2>{name}</h2><p>{desc}</p></div></div>)}</aside></section>
    <section className="panel quick-start"><h2>Judge quick-start</h2>
      <ol><li>Try a sample in Customer Chat.</li><li>Open /ops in a second tab and sign in with the demo credentials shared separately.</li>
        <li>Take over a conversation and reply, or inspect the Evaluation tab.</li></ol>
      <p>Synthetic data only. Never enter real personal information. The engine uses deterministic rules first, with optional model assistance on sanitized inputs. The small synthetic evaluation does not measure pilot performance. Owner live checks are documented separately.</p>
    </section>
    <footer>English · हिन्दी · Hinglish · தமிழ்</footer></main>;
}

import { useEffect, useRef, useState } from 'react';
import { api, problem } from '../api.js';
import { useLive } from '../useLive.js';
import { Brand } from './Landing.jsx';
import { alias, Banner, Composer, Fresh, languages, reasons, Thread, time } from './Chat.jsx';

const stamp=at=>at ? new Date(at).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'})+' · '+time(at) : 'Not recorded';
const statuses=['AUTOMATED','WAITING','HUMAN','STOPPED','PENDING','SUBMITTED','ACKNOWLEDGED','RETRY','VERIFIED','FAILED','UNCERTAIN','REQUIRES_HUMAN','RESOLVED'];
const title=code=>code?.toLowerCase().replaceAll('_',' ') || 'Not recorded';

export default function Ops() {
  const session=useLive('ops/session');
  const [error,setError]=useState(''), [busy,setBusy]=useState(false);
  const identity=session.data;
  function reset(){session.clear();session.refresh();}
  useEffect(()=>{
    function restored(e){if(e.persisted) location.reload();}
    window.addEventListener('pageshow',restored);
    return ()=>window.removeEventListener('pageshow',restored);
  },[]);
  async function change(path,body={}) {
    setError('');setBusy(true);
    session.clear();
    try {
      const result=await api('ops/'+path,{token:identity.csrfToken,body});
      if(path==='logout') session.refresh(); else session.update(result);
    } catch(e){setError(e.status===401?'Sign-in failed. Check your details.':problem(e));session.refresh();}
    finally {setBusy(false);}
  }
  if(identity?.authenticated && !busy) return <Workspace key={identity.csrfToken} {...{identity,change,reset,error}}/>;
  return <main className="gate"><Brand/><section className="panel"><p className="eyebrow">Operations console</p><h1>Sign in</h1>
    <p>Use your assigned operator account. Customer chat stays open in its own tab.</p>
    {error && <p role="alert">{error}</p>}
    {!identity ? busy ? <p>Updating session…</p> : <Fresh live={session}/> : <form onSubmit={e=>{
      e.preventDefault();const body=Object.fromEntries(new FormData(e.currentTarget));e.currentTarget.reset();change('login',body);
    }}><label>Username<input name="username" required autoComplete="username"/></label>
      <label>Password<input name="password" type="password" required autoComplete="current-password"/></label>
      <button disabled={busy||!identity.csrfToken} className="primary">Sign in</button></form>}
  </section></main>;
}
function Workspace({identity,change,reset,error}) {
  const [tab,setTab]=useState('Inbox');
  return <main className="workspace"><header><Brand/><nav>{['Inbox','Queue','Metrics','Evaluation'].map(t=>
    <button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
    <span className="badge">{identity.role==='DEMO_OPERATOR'?'Sandbox':'Private'}</span>
    {identity.tenants.length>1 && <select aria-label="Workspace" value={identity.tenant} onChange={e=>change('tenant',{tenant:e.target.value})}>
      {identity.tenants.map(t=><option key={t}>{t}</option>)}</select>}
    <button className="plain" onClick={()=>change('logout')}>Sign out</button></header>
    {error && <p role="alert">{error}</p>}
    {tab==='Metrics'?<Metrics reset={reset}/>:tab==='Evaluation'?<Report reset={reset}/>:<Inbox key={tab} {...{identity,reset,tab}}/>}</main>;
}
function Inbox({identity,reset,tab}) {
  const [filters,set]=useState({}), [key,select]=useState('');
  const last=useRef(null);
  const list=useLive(`ops/${tab==='Inbox'?'conversations':'queue'}?${new URLSearchParams(filters)}`,10000,reset);
  const health=useLive('ops/health',10000,reset);
  const page=filters.page??1;
  function update(next){set(next);select('');}
  function dropdown(name,options){return <select aria-label={name} value={filters[name]??''} onChange={e=>{
    const next={...filters,page:1};if(e.target.value) next[name]=e.target.value;else delete next[name];update(next);
  }}><option value="">Any {name}</option>{Object.entries(options).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>;}
  const active=key || list.data?.items.find(r=>r.inbox)?.key;
  return <section className={'panes '+(key?'selected':'')}>
    <aside className="list panel"><div className="bar"><h1>{tab}</h1><span className="badge">{list.data?.total??'…'} cases</span></div>
      <Fresh live={list}/><div className="filters">{dropdown('language',languages)}{dropdown('status',Object.fromEntries(statuses.map(s=>[s,title(s)])))}
        {dropdown('reason',Object.fromEntries(Object.entries(reasons).map(([s,[label]])=>[s,label])))}<button onClick={()=>update({})}>Clear</button></div>
      <small>Earliest contact deadline first</small>
      {list.data?.items.map(r=><button className="case" disabled={!r.inbox} key={r.key} aria-pressed={active===r.key} onClick={e=>{last.current=e.currentTarget;select(r.key);}}>
        <strong>{reasons[r.reason]?.[0]??'Delivery issue'}</strong><small>{alias(r.key)} · {languages[r.language]??'Unknown language'}</small>
        <span className="badge">{title(r.status)}</span><small>{stamp(r.deadline)}</small>
        {!!r.overdue && <small className="late">Overdue by {Math.ceil(r.overdue/60000)} min</small>}</button>)}
      {list.data?.items.length===0 && <p>No matches yet. Clear filters or start a <a href="/chat" target="_blank" rel="noopener">customer chat ↗</a> and refresh.</p>}
      {list.data && (page>1||list.data.total>20) && <div className="bar"><button disabled={page===1} onClick={()=>update({...filters,page:page-1})}>Previous</button>
        {page}<button disabled={page*20>=list.data.total} onClick={()=>update({...filters,page:page+1})}>Next</button></div>}
      <Health live={health}/></aside>
    {active?<Case key={active} {...{identity,reset,list}} id={active} back={()=>{select('');requestAnimationFrame(()=>last.current?.focus());}}/>:
      <div className="empty panel"><h2>Conversation</h2><p>Select a case with an active chat. Waiting shipments have no transcript.</p></div>}
  </section>;
}
function Health({live}) {
  const h=live.data;
  return <details><summary>Worker health · {h?.scheduler??'Unavailable'}</summary><Fresh live={live}/>{h && <>
    <small>Last tick {stamp(h.lastRun)} · Last success {stamp(h.lastSuccess)} · Last failure {stamp(h.lastFailure)}</small>
    <small>Last completed sync {stamp(h.lastSync)}</small><p>{h.pending} pending · {h.failed} failed · {h.overdue} overdue · {h.retrying} retrying</p></>}</details>;
}
function Case({identity,reset,id,list,back}) {
  const path='ops/conversations/'+id;
  const live=useLive(path,3000,reset);
  const row=live.data;
  const [busy,setBusy]=useState(false), [error,setError]=useState('');
  async function write(action,body={}) {
    if(busy)return false;
    setBusy(true);setError('');
    try {
      const result=await api(path+'/'+action,{body,token:identity.csrfToken});
      live.update(result);list.refresh();return true;
    } catch(e){if([401,403].includes(e.status)) reset();else {setError(problem(e));live.refresh();}return false;}
    finally{setBusy(false);}
  }
  return <><section className="conversation panel"><button className="back" onClick={back}>← Back to list</button>
    <Fresh live={live}/>{row && <><div className="bar"><div><h2>{alias(id)}</h2><small>{row.brand} · {languages[row.language]}</small></div>
      {!row.assigned && !row.stopped && <button className="primary" disabled={busy} onClick={()=>write('takeover')}>Take over</button>}
      {row.assigned && <span className="badge">{row.mine?'Assigned to you':'Another operator'}</span>}</div>
      <Banner row={row}/><Thread row={row} operator/>
      {error && <p role="alert">{error}</p>}<small>Sample details only · {row.mine?'Reply as operator':'Take over before replying'}</small>
      <Composer disabled={!row.mine||row.stopped||busy} label="Operator reply" send={text=>write('reply',{text,requestId:crypto.randomUUID()})}/>
      <details className="inlineEvidence"><summary>Case evidence</summary><Evidence row={row}/></details></>}</section>
      <aside className="panel evidence">{row && <Evidence row={row}/>}</aside></>;
}
function Evidence({row:r}) {
  const next=r.stopped?'Do not contact':r.handoff?'Human review':r.confirmation?'Await customer confirmation':r.status==='VERIFIED'?'Review read-back':r.status?'Check carrier evidence':'Await customer reply';
  return <><p className="eyebrow">Next action</p><h2>{next}</h2><p>{r.confirmation}</p><hr/>
    <p>{reasons[r.reason]?.[0]}</p><small>Shipment · {r.shipment??'Unknown'}<br/>Intent · {title(r.intent)}<br/>Decision · {title(r.decision)}</small>
    <details open><summary>Action timeline</summary>{!r.timeline.length && <small>No carrier writes recorded.</small>}
    {r.timeline.map((e,i)=><article key={i}><strong>{title(e.status)}</strong> · {e.operation}<small>{stamp(e.at)} · attempt {e.attempts}</small></article>)}</details>
    <small>Verified means matching carrier read-back. A link is not proof of payment.</small></>;
}
function Metrics({reset}) {
  const [query,set]=useState('');
  const live=useLive('ops/metrics'+query,10000,reset);
  const d=live.data,c=d?.cost;
  return <section className="secondary"><h1>Recovery metrics</h1><Fresh live={live}/>
    <form className="actions" onSubmit={e=>{e.preventDefault();set('?'+new URLSearchParams(new FormData(e.currentTarget)));}}>
      <label>From<input name="from" type="date" required/></label><label>Until (exclusive)<input name="to" type="date" required/></label><button>Apply</button></form>
    <small>Attempt date · IST · up to 92 days</small>{live.error?.status===400 && <p role="alert">Choose a valid date range.</p>}
    {d && <><p>{stamp(d.window.start)} – {stamp(d.window.end)} · as of {stamp(d.window.asOf)} · {d.sample} cases · {d.invalid} invalid timestamps</p>
    <div className="measures">{d.measures.map(m=><article className="panel" key={m.label}>{m.label}<h2>{m.value==null?'N/A':m.value+' '+m.unit}</h2>
      <small>{m.reason??(m.numerator==null?'n = '+m.denominator:`${m.numerator} / ${m.denominator} cases`)}</small></article>)}</div>
    <p>Contact means the first observable assistant message, not a WhatsApp receipt. Recovery means a verified reattempt, address or payment-mode change, not delivery. Resolution also includes returns and terminal outcomes.</p>
    <article className="panel"><h2>Model cost · INR</h2><p>Token coverage: {c.covered} / {c.calls} recorded provider attempts in this window.</p>
      <p>Paid equivalent: {c.reason?'N/A · '+c.reason:'₹'+c.estimatedInr.toFixed(2)}</p>
      <p>Per verified recovery (n = {c.recovered}): {c.perReason?'N/A · '+c.perReason:'₹'+c.perRecovery.toFixed(2)}</p>
      {c.prices && <p>{c.prices.model} · USD {c.prices.input} input / {c.prices.output} output per million tokens · ₹{c.prices.fx}/USD · {c.prices.date}</p>}
      {c.perRecovery>10 && <p>Above ₹10: token spend is spread across {c.recovered} verified recoveries.</p>}
      <small>₹0 actual only within free-tier allowances. Estimates are not billing records.</small></article></>}</section>;
}
function score({numerator,count,denominator,rate},suffix='',base=denominator) {
  if (!base) return 'N/A · no eligible observations';
  return `${numerator ?? count} / ${base}${suffix} · ${rate.toLocaleString('en',{style:'percent',maximumFractionDigits:4})}`;
}

function pairs(values) {
  return Object.entries(values).map(([key,value])=>`${key}: ${value}`).join(' · ') || 'None recorded';
}

function Costs({section:s}) {
  const c=s.cost, priced=c.pricingAssumptions && s.estimatedPaidEquivalentInr!=null;
  return <div><h3>Cost</h3>
    <p>Actual free-tier charge: ₹{s.actualChargeInr}</p>
    <p>Estimated paid equivalent: {priced ? `₹${s.estimatedPaidEquivalentInr}` : `N/A · ${c.reason ?? 'no dated pricing'}`}</p>
    {c.pricingAssumptions && <p>Pricing assumptions: {pairs(c.pricingAssumptions)}</p>}
    <p>{c.rescueLabel} · {c.verifiedRecoveries} verified recoveries. Paid equivalent per verified recovery: {priced && c.verifiedRecoveries>0 && c.costPerVerifiedRecoveryInr!=null ? `₹${c.costPerVerifiedRecoveryInr}` : 'N/A · requires pricing and verified recoveries'}</p>
    <p>{c.actualDeliveryRescue.label} · unobserved. Cost per actual rescue: N/A.</p>
  </div>;
}

function Results({name,data:s,missing}) {
  if (!s) return <article className="panel"><h2>{name}</h2><p>N/A · {missing}</p></article>;
  const {latencyMs:l,failureCategories:f}=s;
  return <article className="panel"><h2>{name}</h2>
    <strong>{score(s.outcomeAccuracy,' outcomes matched')}</strong>
    <p>{s.totalConversations} conversations · {s.unscoredConversations} unscored · {s.totalTurns} turns</p>
    <div className="eval-grid"><div><h3>Accuracy & safety</h3>
      <p>Action accuracy: {score(s.actionAccuracy)}</p><p>Field accuracy: {score(s.fieldAccuracy)}</p>
      <p>Safety violations: {s.safetyViolations}</p>
      <p>Provider attempts: {score(s.privacyGate.geminiAttemptRate)}</p>
      <p>Privacy bypasses: {score(s.privacyGate.privacyBypassRate)}</p>
      <p>Fallbacks: {score(s.fallbacks,'',s.totalTurns)}</p>
      <p>Invalid model responses: {score(s.invalidModelResponses,'',s.totalTurns)}</p>
      <p>Latency: {l.count ? `p50 ${l.p50} ms · p95 ${l.p95} ms · ${l.count} samples` : 'N/A · no samples'}</p>
    </div><Costs section={s}/></div>
    <h3>Outcome matches by slice</h3><div className="eval-grid">
      {Object.entries(s.slices).map(([group,rows])=><div key={group}><strong>{title(group)}</strong>
        {Object.entries(rows).map(([key,value])=><p key={key}>{languages[key] ?? title(key)}: {score(value)}</p>)}
      </div>)}
    </div><h3>Failure categories</h3><p>Total · {pairs(f.total)}</p>
    <div className="eval-grid">{[['By language',f.byLanguage],['By reason',f.byReason]].map(([label,rows])=><div key={label}>
      <strong>{label}</strong>{!Object.keys(rows).length && <p>None recorded</p>}
      {Object.entries(rows).map(([key,value])=><p key={key}>{languages[key] ?? title(key)} · {pairs(value)}</p>)}
    </div>)}</div>
  </article>;
}

function Report({reset}) {
  const live=useLive('ops/evaluation',0,reset),d=live.data;
  return <section className="secondary evaluation"><h1>Evaluation Lab</h1><Fresh live={live}/>{d && <>
    <div className="panel"><p>Provenance: {d.provenance} · Cohort: {d.cohort}</p>
      <p>Date: {d.date} · Generated: {d.generatedAt} · Reference clock: {d.referenceClock}</p>
      <p>Limitations: {d.limitations.join(' · ')}. Small synthetic sample, not pilot performance.</p></div>
    <Results name="Official deterministic" data={d.officialDeterministic} missing="no approved aggregate"/>
    <Results name="Public synthetic · deterministic" data={d.publicDeterministic} missing="no public aggregate"/>
    <Results name="Public hybrid" data={d.publicHybrid} missing="no model run · optional public-only comparison"/>
  </>}</section>;
}

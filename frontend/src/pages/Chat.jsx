import { useEffect, useRef, useState } from 'react';
import { Brand } from './Landing.jsx';
import { api, problem } from '../api.js';
import { useLive } from '../useLive.js';

export const reasons = {
  CUSTOMER_NOT_REACHABLE:['Missed the call','Find another delivery time.'],
  ADDRESS_ISSUE:['Address needs a check','Test a sample PIN and address.'],
  FUTURE_DELIVERY_REQUESTED:['Need a later delivery','Choose a day and time slot.'],
  CUSTOMER_REFUSED:['Refused the parcel','Discuss a return or another attempt.'],
  COD_NOT_READY:['Cash not ready','Explore switching from cash on delivery.'],
};
export const languages = {en:'English',hi:'हिन्दी',hinglish:'Hinglish',ta:'தமிழ்'};
const samples = {en:['Tomorrow morning','Yes','No'],hi:['कल सुबह','हाँ','नहीं'],ta:['நாளை காலை','ஆம்','வேண்டாம்'],hinglish:['Kal subah','Haan','Nahi']};
export const time = at => at ? new Date(at).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' IST' : 'Not recorded';
export const alias = key => 'Case '+ key.slice(0,6);
export function Fresh({live}) {
  return <div className="fresh"><small>{live.error ? 'Reconnecting · ' : ''}{live.at ? `Updated ${time(live.at)}` : live.error ? 'Unavailable' : 'Connecting…'}</small>
    <button className="plain" onClick={live.refresh}>Refresh</button></div>;
}
export function Thread({row,operator=false}) {
  const ref=useRef(null), follow=useRef(true);
  useEffect(()=>{ if(follow.current) ref.current.scrollTop=ref.current.scrollHeight; },[row.messages.length]);
  return <div className="thread" role="log" aria-label="Conversation" aria-relevant="additions" ref={ref}
    onScroll={({currentTarget:t})=>{follow.current=t.scrollHeight-t.scrollTop-t.clientHeight<60;}}>
    {row.messages.map(({text,at,sender},i)=><article className={'bubble '+sender+(sender===(operator?'operator':'customer')?' own':'')} key={i}>
      <small>{({operator:'Operator',assistant:row.brand+' · AI',customer:'Customer'})[sender]} · {time(at)}</small>
      <p dir="auto">{text}</p></article>)}
  </div>;
}
export function Banner({row}) {
  const outcome={VERIFIED:'Carrier read-back verified · not proof of delivery or payment',FAILED:'Action failed · not applied',
    PENDING:'Submitted or pending · awaiting verification',UNCERTAIN:'Outcome uncertain · do not repeat'}[row.status];
  return <>{row.stopped ? <p className="warn">STOP received · messaging paused</p> : row.handoff && <p className="warn">Human handoff · automation paused</p>}
    {outcome && <p className={row.status==='VERIFIED'?'notice':'warn'}>{outcome}</p>}</>;
}
export function Composer({disabled,send,label='Your message'}) {
  const [draft,set]=useState('');
  const ref=useRef(null);
  return <form className="composer" onSubmit={async e=>{e.preventDefault();if(!disabled && draft.trim() && await send(draft.trim())) set('');ref.current?.focus();}}>
    <textarea ref={ref} rows="1" aria-label={label} placeholder={label} value={draft} maxLength={1000} readOnly={disabled}
      onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form.requestSubmit();}}}/>
    <button className="primary" disabled={disabled||!draft.trim()}>Send</button></form>;
}
function Scenarios({start,busy}) {
  return <div className="choices">{Object.entries(reasons).map(([id,[title,desc]])=><button key={id} disabled={busy} onClick={()=>start(id)}>
    <span><strong>{title}</strong><small>{desc}</small></span><span aria-hidden="true">→</span></button>)}</div>;
}
function Conversation({row,live,send,busy,error}) {
  const [when,yes,no]=samples[row.language] ?? samples.en;
  const can=action=>row.allowedActions.includes(action);
  const chip=(label,text=label,addressAlias)=> <button key={label} disabled={busy} onClick={()=>send(text,addressAlias)}>{label}</button>;
  return <><div className="bar"><div><strong>{row.brand}</strong> · {languages[row.language]}<small>{alias(row.conversationId)}</small></div><Fresh live={live}/></div>
    <Banner row={row}/><Thread row={row}/>
    <div className="composeArea">
      <details className="chat-guide"><summary>Sample PINs and status guide</summary>
        <p>Serviceability is checked live. Same area keeps the shipment’s city and PIN and proposes Demo Unit, Example Road, near Sample Park.</p>
        <p>Confirm only if the proposed change is correct. Pending means wait. Uncertain means the result is unknown; don’t retry. Verified means the carrier recorded the change, not that delivery occurred.</p>
      </details>
      {error && <p role="alert">{error}</p>}{busy && <small role="status">Processing…</small>}
      {row.pinState && <p className="notice">Sample PIN · {row.pinState}</p>}
      {!row.stopped && <>{row.confirmation && <p className="notice">{row.confirmation}</p>}
      <div className="chips">
        {row.confirmation ? <>{chip(yes)}{chip('Edit / cancel · '+no,no)}</> : !row.handoff && !row.status && <>
          <select aria-label="Conversation language" value={row.language} disabled={busy} onChange={e=>send(languages[e.target.value])}>
            {Object.entries(languages).filter(([code])=>!row.allowedLanguages || row.allowedLanguages.includes(code))
              .map(([code,label])=><option key={code} value={code}>{label}</option>)}</select>
          {can('UPDATE_ADDRESS') && <>{chip('Same area','Check sample address','same-area')}{chip('Sample PIN A','Check sample address','sample-a')}{chip('Sample PIN B','Check sample address','sample-b')}</>}
          {can('PREPAID') && chip('Explore prepaid',yes)}{can('REATTEMPT') && chip(when)}</>}
        {chip('STOP')}</div>
      <Composer send={send} disabled={busy}/></>}
    </div></>;
}
export default function Chat() {
  const session=useLive('chat/session',10000);
  const active=session.data?.conversationId;
  const live=useLive(active?'chat/messages':null,3000,()=>session.refresh());
  const [busy,setBusy]=useState(false), [error,setError]=useState('');
  const dialog=useRef(null);
  const row=active && live.data?.conversationId===active ? live.data : null;
  const expired=live.error?.status===404;
  async function post(route,body) {
    if (busy) return false;
    setBusy(true);setError('');
    try {
      const result=await api('chat/'+route,{body:{...body,requestId:crypto.randomUUID()},token:session.data.csrfToken});
      if (route==='start') {
        dialog.current.close();
        session.update({...session.data,conversationId:result.conversationId});
        if(active) live.update(result);
      } else live.update(result);
      return true;
    } catch(e) {
      setError(e.status===409 ? 'No sample available. Try a different scenario or wait and retry.' : problem(e));
      if(e.status===403) session.refresh();
      live.refresh(); return false;
    } finally {setBusy(false);}
  }
  const choices=<Scenarios start={reasonCode=>post('start',{reasonCode,startOver:!!active})} busy={busy}/>;
  return <main className="chat"><header><Brand/><a href="/ops" target="_blank" rel="noopener">Operations ↗</a>
    {row && <button className="plain" onClick={()=>{setError('');dialog.current.showModal();}}>Start over</button>}</header>
    <p className="privacy">Use sample details only · No real addresses, names or phone numbers.</p>
    {row ? <Conversation key={active} {...{row,live,busy,error}} send={(text,addressAlias)=>post('messages',{text,addressAlias})}/> :
      !session.data || (active&&!expired) ? <Fresh live={active?live:session}/> : <section className="intro">
        {expired && <p className="warn">Session expired. Choose a new shipment.</p>}
        <p className="eyebrow">Customer chat</p><h1>What happened?</h1><p>Pick a sample delivery. Then type freely, for example “tomorrow morning”.</p>
        {error && <p role="alert">{error}</p>}{busy && <p role="status">Checking shipment availability…</p>}{choices}</section>}
    <dialog ref={dialog} aria-label="Start over"><h2>Start a new conversation?</h2><p>Choosing a scenario ends access to this chat. Earlier carrier changes remain in place.</p>
      <button onClick={()=>dialog.current.close()} disabled={busy}>Keep this chat</button>{error && <p role="alert">{error}</p>}{row && choices}</dialog>
  </main>;
}

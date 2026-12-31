const roles=['house','addressLine','landmark','city','pin'];
const keys=['intentTurns','emptyEditTurns','residueTurns','clarifications','proposals','pinAttempts',
  'pinRechecks','pinRejections','pinFailures','pinMalformed','pinSkipped','confirmations','posts','verifiedEffects',
  ...roles.flatMap(role=>['extracted','retained','rejected'].map(stage=>`${role}_${stage}`))];

export function newAddressStages(){
  return Object.fromEntries(keys.map(key=>[key,0]));
}

// Once per audited customer turn, using only that turn's POST slice. Counts
// are turns except posts (requests), attempts (adapter calls, including
// rechecks) and role counts (one nonempty candidate per role per edit).
export function countAddressTurn(counts,event,posts){
  const s=event.addressStages??{};
  if(event.intent==='UPDATE_ADDRESS')counts.intentTurns++;
  if(s.retained){
    if(!roles.some(role=>s.extracted?.[role]===true))counts.emptyEditTurns++;
    for(const role of roles){
      if(s.extracted?.[role]!==true)continue;
      counts[`${role}_extracted`]++;
      counts[`${role}_${s.retained[role]===true?'retained':'rejected'}`]++;
    }
  }
  if(s.residue)counts.residueTurns++;
  if(s.clarified)counts.clarifications++;
  if(event.proposed?.payload?.action==='UPDATE_ADDRESS')counts.proposals++;
  if(s.attempt){
    counts.pinAttempts++;
    if(event.before?.payload?.action==='UPDATE_ADDRESS' && !event.invalidated)counts.pinRechecks++;
    if(s.failed)counts.pinFailures++;
    else if(s.rejected)counts.pinRejections++;
  }else if(event.pin==='malformed')counts.pinMalformed++;
  else if(s.retained || s.clarified)counts.pinSkipped++;
  if(s.confirmed)counts.confirmations++;
  const dispatched=posts.filter(p=>p.operation==='address').length;
  counts.posts+=dispatched;
  if(dispatched===1 && event.effect==='address' && event.violations===0)counts.verifiedEffects++;
}

export function addressStageSummary(counts){
  if(!counts || Reflect.ownKeys(counts).length!==keys.length || keys.some(key=>
    !Object.hasOwn(counts,key)||!Number.isSafeInteger(counts[key])||counts[key]<0))throw Error('Invalid counters');
  return Object.fromEntries(keys.map(key=>[key,counts[key]]));
}

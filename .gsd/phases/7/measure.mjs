// Aggregate-only synthetic intent probe, independent of the official evaluator.
import {readFileSync} from 'node:fs';
import {afterAffirmative, interpretLocal} from '../../../backend/src/ai/local.js';
import {isStopCommand} from '../../../backend/src/policies/stop.js';
import {classifySafetyInput} from '../../../backend/src/policies/safety.js';

const data = readFileSync(new URL(process.argv.includes('--blind') ? 'blind/RESEARCH.md' : 'RESEARCH.md', import.meta.url),'utf8');
const rows = JSON.parse(data.split('```json')[1].split('```')[0]);
const actions = ['CANCEL_ORDER','PREPAID','RESCHEDULE','CONFIRM','SWITCH_LANGUAGE','OPT_OUT'];
function classify(text,reason) {
  if (isStopCommand(afterAffirmative(text))) return 'OPT_OUT';
  const {category} = classifySafetyInput(text);
  if (category !== 'ok') return category;
  const intent = interpretLocal({text,reason}).decision?.intent;
  return actions.includes(intent) ? intent : 'OTHER';
}
const summary = {};
for (const language of ['all','en','hi','hinglish','ta']) {
  const cases = rows.filter(([lang])=>language==='all'||language===lang);
  const labels = {};
  let correct = 0, other = 0;
  for (const [,reason,text,expected] of cases) {
    const actual = classify(text,reason);
    for (const key of [expected,actual]) labels[key] ??= {hits:0,total:0,predicted:0};
    labels[expected].total++;
    labels[actual].predicted++;
    if(actual==='OTHER') other++;
    if(actual===expected) { correct++; labels[actual].hits++; }
  }
  const supported = Object.values(labels).filter(x=>x.total);
  const macroRecall = supported.reduce((sum,x)=>sum+x.hits/x.total,0)/supported.length;
  summary[language]={correct,n:cases.length,other,macroRecall:+macroRecall.toFixed(4),labels};
}
console.log(JSON.stringify(summary));

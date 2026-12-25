import { it, expect } from 'vitest';
import { dateWindow } from '../src/db/metrics.js';
import { metrics } from '../src/browser/metrics.js';
const window = dateWindow({from:'2026-12-01',to:'2026-12-02'},Date.parse('2026-12-03'));
it('uses IST half-open boundaries, unique contacts and only verified recovery attempts', () => {
  const sample = (ndrId,minutes,operation = 'address') => ({ndrId,attemptedAt:new Date(window.start).toISOString(),
    contactedAt:window.start+1800000, timeline:[{status:'VERIFIED',operation,at:window.start+minutes*60000}]});
  const input = [sample(1,35),sample(1,40),sample(2,50),sample(3,55,'rto'),{...sample(4,40),attemptedAt:new Date(window.end).toISOString()},
    {...sample(5,30),timeline:[],contactedAt:window.start-1,takeover:true}];
  const {measures,sample:count,invalid} = metrics(input,window,[]);
  expect([count,invalid]).toEqual([4,1]);
  expect(measures.map(m=>m.value)).toEqual([75,75,50,66.67,100,25,0,42.5]);
  expect(metrics([...input,sample(6,40)],window,[]).measures.at(-1).value).toBe(40);
  expect(metrics([],window,[]).measures.every(m=>m.reason && m.value===null)).toBe(true);
});

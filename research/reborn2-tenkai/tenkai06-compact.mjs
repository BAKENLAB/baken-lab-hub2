// Declaration subset from Codex33 10e5b76aab46ef7646c87c1b36206498ce42d349 controls blob 7be5013f73a1abba961cade3b1d83c3f24c4a0b8.
import {field,horse,current,hist,registry} from './tenkai02-fixed-operands.mjs';
const symbols=registry[0].rows.map(({grid,...r})=>r);
const newCurrent={...current,date:'2000-01-03',cutoff:'2000-01-03T01:00:00+09:00'};
const compact=symbols.map(r=>{const positions=r.horse===horse?[4,4]:r.horse==='X'?[3,3]:r.positions;return {...r,positions,first:positions[0],last:positions.at(-1),role:positions[0]<=3?'FORWARD':'OTHER',grid:'CORNER:3,4'};});
const newField=field.map(x=>({...x,roles:[compact.find(r=>r.horse===x.horse).role]}));
const records=hist.map((z,i)=>({event:z.event,date:i?'2000-01-01':'2000-01-02',venue:z.venue,context:z.context,count:4,declaredCount:4,starterCount:4,starterBound:true,rankBound:true,refs:[z.event],rows:compact}));
export {newCurrent,newField,records};

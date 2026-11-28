// Claim-local comparison primitives. No authority, no invented denominator.
import assert from 'node:assert/strict';
export const uniq=a=>[...new Set(a)].sort();
export function classifyHistoricalField({declaredCount,starterCount=null,rows}){
 const rosterBound=Number.isInteger(declaredCount)&&declaredCount===rows.length&&new Set(rows.map(r=>r.horse)).size===rows.length&&rows.every(r=>typeof r.horse==='string'&&r.horse.length);
 const started=new Set(['FINISHED','DID_NOT_FINISH','DISQUALIFIED']),nonstarted=new Set(['CANCELLED','EXCLUDED']);
 const unknown=rows.filter(r=>!started.has(r.status)&&!nonstarted.has(r.status));
 const starters=rows.filter(r=>started.has(r.status)),finishers=rows.filter(r=>r.status==='FINISHED');
 const classificationBound=rosterBound&&!unknown.length;
 // A separately published starter count, if present, must agree with the
 // complete explicit classification. Never count ACTIVE as a result.
 const count=classificationBound?starters.length:null;
 const starterBound=classificationBound&&(starterCount===null||Number.isInteger(starterCount)&&starterCount===count);
 const rankBound=starterBound&&finishers.every(r=>Number.isInteger(r.finish)&&r.finish>=1&&r.finish<=count)&&new Set(finishers.map(r=>r.finish)).size===finishers.length;
 return {rosterBound,starterBound,rankBound,count:starterBound?count:null,finisherCount:classificationBound?finishers.length:null,unknown:unknown.map(r=>r.horse),starters:starters.map(r=>r.horse),finishers:finishers.map(r=>r.horse)};
}
// Detached controls omit count/status; actual graph-backed responses must
// provide both. Never infer either from finish. When provided, enforce them.
export function validResponseRank(z){
 return Number.isInteger(z.finish)&&z.finish>=1&&z.finish<=24&&
  (z.count===undefined||Number.isInteger(z.count)&&z.count>=1&&z.finish<=z.count)&&
  (z.starterBound===undefined||z.starterBound===true)&&
  (z.status===undefined||z.status==='FINISHED');
}
export function intervalRelation(a,b){
 if(!a||!b||a.unknown.length||b.unknown.length||!a.n||!b.n)return 'UNKNOWN';
 if(a.max*b.n<b.min*a.n)return 'LESS';
 if(b.max*a.n<a.min*b.n)return 'MORE';
 return 'OVERLAP';
}
export function independentConditionPair(a,b){
 // Source disjointness is necessary, not sufficient. Only independently
 // evidenced mechanisms with separated response histories can combine.
 if(!a.scenario||a.scenario!==b.scenario||a.dimension===b.dimension)return false;
 const approvedDimensions=new Set(['INCIDENT','CONTEXT','GEOMETRY','FIELD_COMPOSITION','CLASS']);
 if(!approvedDimensions.has(a.dimension)||!approvedDimensions.has(b.dimension))return false;
 if(!a.mechanism||!b.mechanism||a.mechanism===b.mechanism)return false;
 for(const k of ['groups','responseEvents'])if(!Array.isArray(a[k])||!a[k].length||!Array.isArray(b[k])||!b[k].length||a[k].some(x=>b[k].includes(x)))return false;
 return !a.holds.length&&!b.holds.length;
}
// Recompute conditional response paths from reviewed common claims BEFORE
// looking for a matching previously supported path. Separate from V48 grade.
export function recomputeConditionalRoutes({field,horse,claims,baseline,rosterBound,currentHolds=[],comparisons}){
 const own=field.find(x=>x.horse===horse),routes=[];
 const rivals=field.filter(x=>x.horse!==horse&&!['CANCELLED','EXCLUDED'].includes(x.status)).map(x=>({horse:x.horse,status:x.status,state:comparisons.find(c=>c.rival===x.horse)?.state??'HELD',roles:x.roles,refs:comparisons.find(c=>c.rival===x.horse)?.refs??[]}));
 for(const scenario of ['ORDINAL_FORWARD','ORDINAL_OTHER']){
  const role=scenario.slice(8),relevant=claims.filter(c=>c.scenario===scenario),same=baseline.filter(p=>p.scenario===scenario);
  for(const kind of ['WIN','PLACE']){
   const invalid=relevant.flatMap(c=>c.responses).filter(z=>!validResponseRank(z)||typeof z.event!=='string'||!z.event);
   const eligible=z=>validResponseRank(z)&&typeof z.event==='string'&&z.event.length>0&&(kind==='WIN'?z.finish===1:z.finish<=3);
   const candidate=relevant.flatMap(c=>c.responses.filter(eligible).map(z=>({...z,claim:c.eye,refs:uniq([...z.refs,...c.refs])})));
   const positive=candidate.filter(z=>!z.holds.length),counter=relevant.flatMap(c=>c.counters);
   const original=same.filter(p=>p.kind===kind),oldSupport=original.filter(p=>p.state==='SUPPORT'),oldCounter=original.filter(p=>['COUNTER','MIXED'].includes(p.state));
   const holds=uniq([...currentHolds,...(!rosterBound?['CURRENT_ROSTER_UNVERIFIED']:[]),...(own?.status!=='ACTIVE'?['SUBJECT_STATUS_UNKNOWN']:[]),...(!own?.roles.includes(role)?['SUBJECT_ROLE_UNBOUND']:[]),...(rivals.some(x=>x.status!=='ACTIVE'||x.state==='HELD'||!x.roles.length)?['UNRESOLVED_RIVAL_OR_ROLE']:[]),...invalid.map(()=> 'INVALID_RESPONSE_RANK_OR_ID'),...candidate.flatMap(z=>z.holds)]);
   const events=uniq(positive.map(z=>z.event));
   const adverse=counter.length>0||oldCounter.length>0||(kind==='WIN'&&rivals.some(x=>['COUNTER','MIXED'].includes(x.state)));
   const hasSupport=oldSupport.length>0||events.length>=2;
   const state=holds.length?'HELD':hasSupport&&adverse?'MIXED':adverse?'COUNTER':hasSupport?'CONDITIONAL_SUPPORT':'HELD';
   routes.push({kind,scenario,state,events,counterEvents:uniq(counter.flatMap(c=>c.events??[])),holds,rivals,invalidResponses:invalid,sourceClaims:uniq(positive.map(z=>z.claim)),refs:uniq([...positive.flatMap(z=>z.refs),...counter.flatMap(c=>c.refs??[]),...original.flatMap(p=>p.refs??[]),...rivals.flatMap(x=>x.refs)]),gradeEligible:false});
  }
 }
 const supported=routes.filter(r=>r.state==='CONDITIONAL_SUPPORT'),adverse=routes.filter(r=>['MIXED','COUNTER'].includes(r.state));
 return {routes,currentAbility:supported.length?'CONDITIONAL_RESPONSE_SUPPORTED':adverse.length?'CONDITIONAL_RESPONSE_COUNTER_OR_MIXED':'HELD',axisD:supported.length&&adverse.length?'MIXED':supported.length?'SUPPORT':adverse.length?'COUNTER':'HELD',scope:'RESEARCH_RESPONSE_RECOMPUTATION_NOT_STRICT_GRADE',formal:false};
}

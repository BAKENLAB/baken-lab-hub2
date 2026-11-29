// Research-only transfer review. No source acquisition, scoring or admission.
const list=x=>Array.isArray(x)?x:[];
const uniq=x=>[...new Set(x)];
const id=x=>typeof x==='string'&&x.length>0;
const int=x=>Number.isSafeInteger(x);
const refs=x=>Array.isArray(x)&&x.length>0&&x.every(id)&&uniq(x).length===x.length;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const keys=['surfaceLiteral','distanceM','goingLiteral','directionLiteral','classLiteral'];
const ctx=(a,b)=>keys.every(k=>a?.[k]!=null&&a[k]===b?.[k]);
const at=(rows,h)=>list(rows).filter(r=>r?.horse===h);
const pastStatus=new Set(['FINISHED','DID_NOT_FINISH','DISQUALIFIED']);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const isFrozen=x=>!x||typeof x!=='object'||Object.isFrozen(x)&&Object.values(x).every(isFrozen);
const time=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(x)?Date.parse(x):NaN;
const before=(a,b)=>Number.isFinite(time(a))&&Number.isFinite(time(b))&&time(a)<time(b);
const sameRow=(a,b)=>a?.finish===b?.finish&&a?.status===b?.status&&a?.role===b?.role&&eq(a?.positions,b?.positions)&&(a?.grid??a?.convention)===(b?.grid??b?.convention);
export function auditDetached({field,horse,current,history,eventRegistry,pairEvidence,comparison}){
 const holds=[],events=[],conflicts=[];
 for(const z of list(history)){
  const es=list(eventRegistry).filter(e=>e?.event===z.event),e=es[0],rr=at(e?.rows,horse),r=rr[0],h=[];
  if(es.length!==1||rr.length!==1)h.push('EVENT_OR_SUBJECT_ID_UNBOUND');
  if(e&&r&&(!sameRow(z,r)||z.count!==e.count||z.venue!==e.venue||!ctx(z.context,e.context)))conflicts.push({event:z.event,horse,kind:'HISTORY_REGISTRY_CONFLICT',historyFinish:z.finish,registryFinish:r.finish});
  for(const w of list(pairEvidence).filter(w=>w?.event===z.event))for(const q of list(w.runners)){
   const a=at(e?.rows,q.horse);
   if(a.length!==1||!sameRow({...q,grid:w.grid},a[0])||w.count!==e?.count)conflicts.push({event:z.event,horse:q.horse,kind:'PAIR_REGISTRY_CONFLICT',pairFinish:q.finish,registryFinish:a[0]?.finish??null});
  }
  const rows=list(e?.rows),starters=rows.filter(q=>pastStatus.has(q?.status));
  if(!int(e?.count)||e.count!==starters.length||uniq(starters.map(q=>q.horse)).length!==starters.length)h.push('INDEPENDENT_STARTER_MEMBERSHIP_INCOMPLETE');
  if(!Array.isArray(z.profile)||z.profile.length!==e?.count)h.push('PRIOR_PROFILE_INCOMPLETE');
  if(!refs(e?.starterCountRefs))h.push('INDEPENDENT_STARTER_COUNT_SOURCE_MISSING');
  if(!before(e?.startAt,current?.cutoffAt))h.push('EVENT_TIME_CUTOFF_UNBOUND');
  if(!e?.revisionId||!r?.rowId)h.push('REVISION_OR_ROW_ID_UNBOUND');
  if(!e?.sections||!r?.sections)h.push('MEASURED_SECTION_LOAD_UNBOUND');
  if(!e?.courseVersion||!r?.gate||!r?.weightG)h.push('COURSE_GATE_WEIGHT_UNBOUND');
  events.push({event:z.event,declaredStarterCount:e?.count??null,classifiedRows:starters.length,profileRows:list(z.profile).length,holds:h});
 }
 const c=uniq(conflicts.map(x=>JSON.stringify(x))).map(x=>JSON.parse(x));
 if(c.length)holds.push('CANONICAL_EVENT_ROW_CONFLICT');
 if(!before(current?.cutoffAt,current?.startAt))holds.push('CURRENT_CUTOFF_UNBOUND');
 const rivals=list(field).filter(r=>r.horse!==horse&&!['CANCELLED','EXCLUDED'].includes(r.status));
 return freeze({events,conflicts:c,holds,allRivals:rivals.map(r=>r.horse),indirect:comparison?{events:list(comparison.events),rival:comparison.rival,state:c.some(x=>list(comparison.events).includes(x.event))?'HELD_CONFLICT':'UNVERIFIED_DETACHED_OBSERVATION'}:null,affirmativeRefs:[],formalGrade:null});
}
// The integration supplies a private issuer lookup, never from a request or a hash-shaped label.
// A lookup must return the identical immutable scope, already verified by Codex31.
// Its typed projection is specified in the handoff; no such approved issuer is implemented here.
export function createTransferReviewer(readIssued){
 if(typeof readIssued!=='function')throw Error('PRIVATE_ISSUER_REQUIRED');
 return function review(scope,horse,scenarioId){
  const held=(reasons,details={})=>freeze({state:'HELD',reasons:uniq(reasons),...details,affirmativeRefs:[],formalGrade:null});
  if(!scope||readIssued(scope)!==scope||!isFrozen(scope))return held(['ISSUER_OR_IMMUTABILITY_UNBOUND']);
  const {current,field,events,scenarios,findings}=scope;
  if(!current||!before(current.cutoffAt,current.startAt)||!refs(current.refs)||!Array.isArray(field)||!Array.isArray(events)||!Array.isArray(scenarios)||!Array.isArray(findings))return held(['SCOPE_SCHEMA_OR_CUTOFF_UNBOUND']);
  const possible=field.filter(r=>!['CANCELLED','EXCLUDED'].includes(r.status));
  const own=at(possible,horse)[0],sc=scenarios.find(s=>s.id===scenarioId&&s.horse===horse);
  if(!own||!sc||!refs(sc.refs)||uniq(field.map(r=>r.horse)).length!==field.length||possible.some(r=>r.status!=='ACTIVE'||!id(r.rowId)||!refs(r.refs)))return held(['CURRENT_FIELD_OR_SCENARIO_UNBOUND']);
  if(!int(current.declaredCount)||field.length!==current.declaredCount||!refs(current.declaredCountRefs)||uniq(events.map(e=>e.event)).length!==events.length||uniq(findings.map(f=>f.id)).length!==findings.length)return held(['DENOMINATOR_OR_IDENTITY_UNBOUND']);
  const rivalIds=possible.filter(r=>r.horse!==horse).map(r=>r.horse);
  // Historical measured values, not asserted actual current pace. Exact transfer is a deliberately narrow proposal.
  const sectionGrid=sc.sectionDistancesM,pace=sc.hypotheticalLeaderSectionMs,load=sc.hypotheticalSubjectSectionMs,lead=sc.hypotheticalLeadState,gaps=sc.hypotheticalLeaderGapMm;
  const positiveInts=a=>Array.isArray(a)&&a.length>=2&&a.every(n=>int(n)&&n>0);
  if(!positiveInts(sectionGrid)||sectionGrid.reduce((a,b)=>a+b,0)!==current.context?.distanceM||!positiveInts(pace)||!positiveInts(load)||pace.length!==sectionGrid.length||load.length!==sectionGrid.length||!['LEAD_PERSISTS','LEAD_CHANGES','NOT_LEADING'].includes(lead)||sc.assumption!=='IF_MATCHED_MEASURED_LOAD_AND_COMPETITION_RECUR')return held(['MEASURED_SCENARIO_ASSUMPTION_UNBOUND']);
  const assigned=list(sc.roles),knownRole=r=>['FORWARD','OTHER'].includes(r);
  if(assigned.length!==possible.length||uniq(assigned.map(r=>r.horse)).length!==possible.length||possible.some(r=>{const a=at(assigned,r.horse)[0];return !a||!knownRole(a.role)||!list(r.roles).includes(a.role)||!refs(a.refs)||!refs(r.roleRefs);})||!Array.isArray(gaps)||gaps.length!==sectionGrid.length||!gaps.every(n=>int(n)&&n>=0))return held(['CURRENT_ROLE_HYPOTHESIS_OR_MEASURED_GAPS_UNBOUND']);
  const forwardCount=assigned.filter(r=>r.role==='FORWARD').length;
  const conditions=(e,r,c)=>ctx(current.context,e.context)&&current.venue===e.venue&&['courseVersion','firstCornerM','straightM','courseGeometryId'].every(k=>current[k]!=null&&current[k]===e[k])&&int(c.gate)&&c.gate>0&&int(c.weightG)&&c.weightG>0&&r.gate===c.gate&&r.weightG===c.weightG;
  const event=e=>events.find(q=>q.event===e);
  const validEvent=e=>e&&e.event!==current.event&&before(e.startAt,current.cutoffAt)&&id(e.revisionId)&&refs(e.refs)&&refs(e.starterCountRefs)&&int(e.count)&&e.count>=4&&Array.isArray(e.rows)&&uniq(e.rows.map(r=>r.horse)).length===e.rows.length&&e.rows.every(r=>id(r.rowId)&&refs(r.refs)&&pastStatus.has(r.status)&& (r.status!=='FINISHED'||int(r.finish)&&r.finish>=1&&r.finish<=e.count))&&e.rows.length===e.count&&uniq(e.rows.filter(r=>r.status==='FINISHED').map(r=>r.finish)).length===e.rows.filter(r=>r.status==='FINISHED').length&&Array.isArray(e.priorProfiles)&&e.priorProfiles.length===e.count&&uniq(e.priorProfiles.map(p=>p.horse)).length===e.count&&e.priorProfiles.every(p=>at(e.rows,p.horse).length===1&&refs(p.refs)&&list(p.sourceEvents).length>0&&p.sourceEvents.every(x=>{const q=event(x),a=at(q?.rows,p.horse);return before(q?.startAt,e.startAt)&&a.length===1&&refs(a[0].refs)&&a[0].refs.every(v=>p.refs.includes(v));}));
  const row=(e,h)=>at(e?.rows,h)[0];
  const composition=e=>e.rows.every(r=>knownRole(r.role))&&e.rows.filter(r=>r.role==='FORWARD').length===forwardCount&&e.count===possible.length&&e.priorProfiles.every(p=>list(p.roles).length>0&&p.roles.every(knownRole))&&e.priorProfiles.filter(p=>p.roles.length===1&&p.roles[0]==='FORWARD').length<=forwardCount&&e.priorProfiles.filter(p=>p.roles.includes('FORWARD')).length>=forwardCount;
  const measured=e=>eq(e.sectionDistancesM,sectionGrid)&&eq(e.leaderSectionMs,pace)&&eq(e.leaderGapMm,gaps)&&refs(e.sectionRefs)&&refs(e.gapRefs)&&composition(e);
  const observedLead=r=>Array.isArray(r.positions)&&r.positions.length>=2&&r.positions.every(p=>int(p)&&p>0)?r.positions.every(p=>p===1)?'LEAD_PERSISTS':r.positions.some(p=>p===1)?'LEAD_CHANGES':'NOT_LEADING':null;
  const matched=[],excluded=[],unrelated=[];
  // All supplied histories of this horse are checked, not only selected winners.
  for(const e of events.filter(q=>at(q.rows,horse).length)){
   const r=row(e,horse);
   // A separately issued, evidence-bound relevance finding may exclude a proven non-comparable event. Missing material is never such a finding.
   const irrelevant=findings.find(f=>f.item==='RANK70'&&f.horse===horse&&f.scenarioId===scenarioId&&f.event===e.event&&f.relevance==='PROVEN_NONCOMPARABLE'&&id(f.id)&&refs(f.refs)&&refs(e.refs)&&refs(r.refs)&&[...e.refs,...r.refs].every(v=>f.refs.includes(v)));
   if(irrelevant){unrelated.push({event:e.event,findingId:irrelevant.id,refs:irrelevant.refs});continue;}
   if(!validEvent(e)||!conditions(e,r,own)||r.status!=='FINISHED'||!measured(e)||!eq(r.sectionMs,load)||!refs(r.sectionRefs)||!refs(r.positionRefs)||observedLead(r)!==lead||r.role!==at(assigned,horse)[0].role){excluded.push({event:e.event,reason:'RESPONSE_LOAD_OR_CONTEXT_NOT_BOUND'});continue;}
   const relations=[];
   for(const rival of rivalIds){
    const candidates=findings.filter(f=>f.item==='RANK36'&&f.horse===horse&&f.rival===rival&&f.events?.[0]===e.event);
    const good=[];
    for(const f of candidates){
     const other=f.events.length===1?e:event(f.events[1]),rr=row(other,rival),c=at(possible,rival)[0];
     if(!id(f.id)||!refs(f.refs)||!validEvent(other)||!rr||rr.status!=='FINISHED'||!conditions(other,rr,c)||!measured(other)||rr.role!==at(assigned,rival)[0].role||!positiveInts(rr.sectionMs)||!eq(rr.sectionMs,sc.hypotheticalRivalSectionMs?.[rival])||!refs(rr.sectionRefs)||!refs(rr.positionRefs))continue;
     let direction;
     if(f.events.length===1)direction=Math.sign(rr.finish-r.finish);
     else if(f.events.length===2&&other.event!==e.event&&id(f.peer)&&![horse,rival].includes(f.peer)){
      const p=row(e,f.peer),q=row(other,f.peer);if(p?.status!=='FINISHED'||q?.status!=='FINISHED')continue;
      if(![e,other,r,rr,p,q].every(x=>x.refs.every(v=>f.refs.includes(v))))continue;
      const a=Math.sign(p.finish-r.finish),b=Math.sign(q.finish-rr.finish);direction=a>0&&b<0?1:a<0&&b>0?-1:0;
     }else continue;
     if(![e,other,r,rr].every(x=>x.refs.every(v=>f.refs.includes(v))))continue;
     const order=direction>0?'SUPPORT':direction<0?'COUNTER':'NEUTRAL';if(order===f.order)good.push({id:f.id,order,refs:uniq([...f.refs,...other.starterCountRefs,...other.sectionRefs,...other.gapRefs,...rr.sectionRefs,...rr.positionRefs,...other.priorProfiles.flatMap(p=>p.refs)])});
    }
    relations.push({rival,state:!good.length?'UNKNOWN':good.some(q=>q.order==='COUNTER')?'COUNTER_OR_MIXED':good.some(q=>q.order==='SUPPORT')?'SUPPORT':'NEUTRAL',findings:good});
   }
   matched.push({event:e.event,finish:r.finish,relations,refs:uniq([...e.refs,...r.refs,...e.starterCountRefs,...e.sectionRefs,...e.gapRefs,...r.sectionRefs,...r.positionRefs,...e.priorProfiles.flatMap(p=>p.refs),...relations.flatMap(q=>q.findings.flatMap(f=>f.refs))])});
  }
  const routes=['WIN','PLACE'].map(kind=>{
   const qualifies=z=>kind==='WIN'?z.finish===1:z.finish<=3;
   const support=matched.filter(qualifies),counter=matched.filter(z=>!qualifies(z));
   const blockers=[...(support.length<2?['REPEATED_MATCHED_RESPONSE_NOT_ESTABLISHED']:[]),...(counter.length?['MATCHED_RESPONSE_COUNTER']:[]),...(excluded.length?['EXCLUDED_RESPONSE_RELEVANCE_UNRESOLVED']:[]),...(support.some(z=>z.relations.some(r=>r.state!=='SUPPORT'))?['RESPONSE_SPECIFIC_RIVAL_NOT_SUPPORTED']:[])];
   return {kind,state:blockers.length?'HELD':'CONDITIONAL_RESEARCH_SUPPORT',support,counter,holds:blockers,findingIds:uniq(support.flatMap(z=>z.relations.flatMap(r=>r.findings.map(f=>f.id)))),affirmativeRefs:blockers.length?[]:uniq([...current.refs,...current.declaredCountRefs,...sc.refs,...assigned.flatMap(r=>r.refs),...field.flatMap(r=>r.refs??[]),...support.flatMap(z=>z.refs),...unrelated.flatMap(z=>z.refs)]),formalGrade:null};
  });
  return freeze({state:'RESEARCH_REVIEW',horse,scenarioId,assumption:sc.assumption,excluded,unrelated,routes,formalGrade:null,scope:'NOT_A_FORECAST_OR_ADMISSION'});
 };
}

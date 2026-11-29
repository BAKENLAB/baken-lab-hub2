// Independent research: historical route mechanisms, as-of residuals, and joint order entailment.
import {calibrateChronological,feasibleDifferences} from './tenkai05.mjs';
const arr=x=>Array.isArray(x)?x:[];
const id=x=>typeof x==='string'&&x.length>0;
const refs=x=>Array.isArray(x)&&x.length>0&&x.every(id)&&new Set(x).size===x.length;
const uniq=x=>[...new Set(x)];
const int=Number.isSafeInteger;
const lit=['surfaceLiteral','distanceM','goingLiteral','directionLiteral','classLiteral'];
const matching=(a,b)=>a?.venue===b?.venue&&id(a?.venue)&&lit.every(k=>a?.context?.[k]!=null&&a.context[k]===b?.context?.[k]);
const range=x=>Array.isArray(x)&&x.length===2&&x.every(int)&&x[0]<=x[1];
const time=x=>int(x)&&x>=0;
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
// Realized ordinal route: named pair reversals, not inferred overtaking location, speed or causal advantage.
export function observedRoutes({current,field,events,blockedEvents=[]}){
 const possible=arr(field).filter(r=>!['CANCELLED','EXCLUDED'].includes(r.status)),ids=possible.map(r=>r.horse);
 const ledger=[];
 for(const e of arr(events)){
  if(!e||!matching(e,current)||e.event===current.event)continue;
  const rows=arr(e.rows),n=e.count,why=[];
  if(!id(e.event)||arr(events).filter(q=>q.event===e.event).length!==1||blockedEvents.includes(e.event))why.push('EVENT_ID_OR_CONFLICT');
  // Strict complete finished-only subset. DNF/DQ, dead heats and nonstandard checkpoint ranks need separate rules.
  if(!int(n)||n<1||rows.length!==n||rows.some(r=>!id(r?.horse)||!refs(r.refs)||r.status!=='FINISHED'||!int(r.finish)||r.finish<1||r.finish>n)||uniq(rows.map(r=>r.horse)).length!==n||uniq(rows.map(r=>r.finish)).length!==n||!refs(e.refs))why.push('COMPLETE_STRICT_CLASSIFIED_ROWS_UNBOUND');
  const grid=rows[0]?.grid;
  if(typeof grid!=='string'||!/^CORNER:[1-4](,[1-4]){1,3}$/.test(grid)||grid.slice(7).split(',').some((v,i,a)=>i&&+v<=+a[i-1])||rows.some(r=>r.grid!==grid||!Array.isArray(r.positions)||r.positions.length!==grid.slice(7).split(',').length||r.positions.some(p=>!int(p)||p<1||p>n))||rows[0]?.positions?.some((_,i)=>uniq(rows.map(r=>r.positions?.[i])).length!==n))why.push('COMPLETE_STRICT_CHECKPOINT_ORDER_UNBOUND');
  const sourceBound=e.rankBound===true&&e.starterBound===true&&e.starterCount===n&&refs(e.starterCountRefs);
  if(why.length){ledger.push({event:e.event,state:'UNUSABLE_FOR_PAIR_MECHANISM',holds:why,sourceBound:false});continue;}
  for(const r of rows.filter(r=>ids.includes(r.horse))){
   const last=r.positions.at(-1),rivals=rows.filter(q=>q.horse!==r.horse);
   const gained=rivals.filter(q=>q.positions.at(-1)<last&&q.finish>r.finish),lost=rivals.filter(q=>q.positions.at(-1)>last&&q.finish<r.finish);
   const keptAhead=rivals.filter(q=>q.positions.at(-1)>last&&q.finish>r.finish),keptBehind=rivals.filter(q=>q.positions.at(-1)<last&&q.finish<r.finish);
   const pair=q=>({horse:q.horse,checkpointRank:q.positions.at(-1),finish:q.finish,currentRival:ids.includes(q.horse),refs:uniq([...e.refs,...r.refs,...q.refs])});
   const claims=[['WIN',1],['PLACE',3]].map(([kind,k])=>({kind,observed:r.finish<=k?'SUCCESS':'COUNTER',requiredNetGain:Math.max(0,last-k),actualNetGain:last-r.finish,routeCondition:'IF_COMPARABLE_CHECKPOINT_ORDER_AND_RESPONSE_RECUR',finish:r.finish}));
   ledger.push({event:e.event,horse:r.horse,state:'OBSERVED_ORDINAL_MECHANISM',grid,checkpointRank:last,finish:r.finish,sourceBound,netGain:gained.length-lost.length,gained:gained.map(pair),lost:lost.map(pair),keptAhead:keptAhead.map(pair),keptBehind:keptBehind.map(pair),currentRivalsNotObserved:ids.filter(h=>h!==r.horse&&!rivals.some(q=>q.horse===h)),claims,refs:uniq([...e.refs,...r.refs,...arr(e.starterCountRefs),...rivals.flatMap(q=>q.refs)])});
  }
 }
 return freeze({scope:'REPORTED_LITERAL_CONTEXT_AND_ORDINAL_MECHANISM_NOT_CURRENT_SUPPORT',roster:{declaredCount:current.declaredCount??null,declaredCountRefs:arr(current.declaredCountRefs),supplied:arr(field).length,possible:ids,independentCountBound:int(current.declaredCount)&&current.declaredCount===arr(field).length&&refs(current.declaredCountRefs)},ledger,formalGrade:null,affirmativeRefs:[]});
}
// Per historical prediction cutoff, never training on information first available after that cutoff.
// Relevance is preserved as supplied evidence, not proof of complete history or counter dismissal.
export function asOfResiduals({observations,holdouts,currentCutoffUs,horse,measureId,mode}){
 const os=arr(observations),hs=arr(holdouts);
 if(!time(currentCutoffUs)||!id(horse)||!id(measureId)||!['DIRECT','SHIFT'].includes(mode)||os.some(o=>!id(o?.id)||!id(o.event)||!id(o.revisionId)||!id(o.horse)||!refs(o.refs))||uniq(os.map(o=>o.id)).length!==os.length||uniq(os.map(o=>JSON.stringify([o.event,o.horse,o.measureId]))).length!==os.length||uniq(hs.map(h=>h?.observationId)).length!==hs.length)return {state:'UNBOUND',records:[],empiricalResidualMs:null,predictiveBounds:null};
 const own=os.filter(o=>o.horse===horse&&o.measureId===measureId),records=[];
 for(const h of hs){
  const actual=own.find(o=>o.id===h.observationId),cut=h.cutoffUs;
  if(!actual||!time(cut)||!time(actual.startUs)||!time(actual.availableUs)||cut>=actual.startUs||actual.availableUs<actual.startUs||actual.availableUs>currentCutoffUs||!refs(h.cutoffRefs)||!refs(actual.starterCountRefs)||actual.starterBound!==true){records.push({holdout:h.observationId,state:'HOLDOUT_CHRONOLOGY_UNBOUND'});continue;}
  const prior=own.filter(o=>o.event!==actual.event&&time(o.startUs)&&time(o.availableUs)&&o.startUs<cut&&o.availableUs>=o.startUs&&o.availableUs<=cut);
  const excluded=own.filter(o=>o.event!==actual.event&&!prior.includes(o)).map(o=>({id:o.id,reason:'NOT_KNOWN_AS_OF_PREDICTION_CUTOFF'}));
  const adverse=prior.filter(o=>o.status!=='FINISHED'||!range(o.elapsedMs)||o.elapsedMs[0]<=0).map(o=>({id:o.id,event:o.event,status:o.status,refs:o.refs}));
  const p=calibrateChronological({observations:prior,currentTarget:{horse,startUs:actual.startUs,context:actual.context},cutoffUs:cut,mode,measureId}).currentAnchorPrediction;
  const raw=p&&actual.status==='FINISHED'&&range(actual.elapsedMs)&&actual.elapsedMs[0]>0?[actual.elapsedMs[0]-p.prediction[1],actual.elapsedMs[1]-p.prediction[0]]:null;
  const residual=range(raw)?raw:null;
  records.push({holdout:actual.id,cutoffUs:cut,training:p?.training??[],eligible:prior.map(o=>o.id),excluded,adverse,actualStatus:actual.status,residualMs:residual,state:residual?'EMPIRICAL_RESIDUAL':'OBSERVED_COUNTER_OR_UNTESTED',refs:uniq([...h.cutoffRefs,...actual.refs,...actual.starterCountRefs,...prior.flatMap(o=>[...o.refs,...arr(o.starterCountRefs)])])});
 }
 const rs=records.filter(r=>r.residualMs).map(r=>r.residualMs);
 return freeze({state:rs.length?'EMPIRICAL_ONLY':'NO_MEASURED_RESIDUAL',records,unreviewed:own.filter(o=>!hs.some(h=>h.observationId===o.id)).map(o=>o.id),empiricalResidualMs:rs.length?[Math.min(...rs.map(r=>r[0])),Math.max(...rs.map(r=>r[1]))]:null,predictiveBounds:null,scope:'COUNTERS_RETAINED_NO_PROSPECTIVE_COVERAGE'});
}
// Difference-constraint closure derives necessary pair order from all supplied constraints, including transitive relations.
// Negative upper bound on t[b]-t[a] entails b before a; zero is not strict. No physical proof follows.
export function entailedOrder(nodes,edges){
 const feasibility=feasibleDifferences(nodes,edges);
 if(feasibility.state!=='TIMING_CONSISTENT')return {...feasibility,strictBefore:[]};
 const d=nodes.map((a,i)=>nodes.map((b,j)=>i===j?0n:null)),idx=new Map(nodes.map((n,i)=>[n,i]));
 for(const e of edges){const i=idx.get(e.from),j=idx.get(e.to),v=BigInt(e.max);if(d[i][j]===null||v<d[i][j])d[i][j]=v;}
 for(let k=0;k<nodes.length;k++)for(let i=0;i<nodes.length;i++)for(let j=0;j<nodes.length;j++)if(d[i][k]!==null&&d[k][j]!==null){const v=d[i][k]+d[k][j];if(d[i][j]===null||v<d[i][j])d[i][j]=v;}
 return {state:'TIMING_CONSISTENT',strictBefore:nodes.flatMap((a,i)=>nodes.flatMap((b,j)=>i!==j&&d[i][j]!==null&&d[i][j]<0n?[{before:b,after:a}]:[]))};
}
// The common scenario must be supplied by an already reviewed graph, not synthesized from historical ranks.
// Compare an observed relative-order reversal to the SAME named rivals at reviewed equivalent checkpoints.
export function connectJointMechanisms({history,field,distancesM,sectionBounds,pairBounds,checkpointGrid,checkpointIndex}){
 const possible=arr(field).filter(r=>!['CANCELLED','EXCLUDED'].includes(r.status)),horses=possible.map(r=>r.horse);
 const empty=reason=>({state:'UNBOUND',reason,routes:[],affirmativeRefs:[],formalGrade:null});
 if(!horses.length||uniq(horses).length!==horses.length||horses.some(h=>!id(h))||!Array.isArray(distancesM)||distancesM.length<3||distancesM[0]!==0||distancesM.some((v,i)=>!int(v)||(i>0&&v<=distancesM[i-1]))||!int(checkpointIndex)||checkpointIndex<1||checkpointIndex>=distancesM.length-1||!id(checkpointGrid)||!Array.isArray(sectionBounds)||!Array.isArray(pairBounds))return empty('SCENARIO_GRID_OR_ROSTER_UNBOUND');
 const node=(h,i)=>JSON.stringify([h,i]),finish=distancesM.length-1,zero='START',nodes=[zero,...horses.flatMap(h=>distancesM.map((_,i)=>node(h,i)))],edges=[];
 const limit=(a,b,x)=>{edges.push({from:a,to:b,max:x[1]},{from:b,to:a,max:-x[0]});};
 if(sectionBounds.length!==horses.length||horses.some(h=>sectionBounds.filter(r=>r.horse===h).length!==1))return empty('ALL_HORSE_SECTION_CONSTRAINTS_UNBOUND');
 for(const h of horses){const r=sectionBounds.find(r=>r.horse===h);if(!refs(r.refs)||!Array.isArray(r.bounds)||r.bounds.length!==finish||!r.bounds.every(b=>range(b)&&b[0]>0))return empty('INDIVIDUAL_SECTION_CONSTRAINTS_UNBOUND');limit(zero,node(h,0),[0,0]);r.bounds.forEach((b,i)=>limit(node(h,i),node(h,i+1),b));}
 if(!pairBounds.length||pairBounds.some(p=>!horses.includes(p.from)||!horses.includes(p.to)||p.from===p.to||!int(p.checkpoint)||p.checkpoint<1||p.checkpoint>finish||!range(p.deltaMs)||!refs(p.refs)))return empty('PAIR_CONSTRAINTS_UNBOUND');
 for(const p of pairBounds)limit(node(p.from,p.checkpoint),node(p.to,p.checkpoint),p.deltaMs);
 const order=entailedOrder(nodes,edges);if(order.state!=='TIMING_CONSISTENT')return empty(order.state);
 const before=(a,b,i)=>order.strictBefore.some(p=>p.before===node(a,i)&&p.after===node(b,i));
 const routes=horses.map(h=>{const rivals=horses.filter(q=>q!==h),ahead=rivals.filter(q=>before(h,q,finish)),behind=rivals.filter(q=>before(q,h,finish)),unknown=rivals.filter(q=>!ahead.includes(q)&&!behind.includes(q));
 const reversed=rivals.filter(q=>before(q,h,checkpointIndex)&&before(h,q,finish));
 const observed=arr(history?.ledger).filter(r=>r.horse===h&&r.sourceBound===true&&r.grid===checkpointGrid&&r.state==='OBSERVED_ORDINAL_MECHANISM');
 const links=reversed.map(q=>({rival:q,events:observed.filter(r=>r.gained.some(p=>p.horse===q)).map(r=>({event:r.event,refs:r.refs}))}));
 const claims=['WIN','PLACE'].map(kind=>{const limitRank=kind==='WIN'?1:3;return {kind,elapsedRankUpper:1+behind.length+unknown.length,logicalSufficiency:horses.length>=limitRank&&1+behind.length+unknown.length<=limitRank,observedSuccesses:observed.filter(r=>r.claims.some(c=>c.kind===kind&&c.observed==='SUCCESS')).map(r=>r.event),observedCounters:observed.filter(r=>r.claims.some(c=>c.kind===kind&&c.observed==='COUNTER')).map(r=>r.event),officialOutcome:'UNPROVEN'};});
 return {horse:h,guaranteedAheadOf:ahead,guaranteedBehind:behind,unresolved:unknown,reversed,observedReversalLinks:links,claims};});
 return freeze({state:'CONDITIONAL_ORDER_ENTAILED_NOT_PHYSICAL_PROOF',routes,constraintRefs:uniq([...sectionBounds.flatMap(r=>r.refs),...pairBounds.flatMap(p=>p.refs)]),affirmativeRefs:[],formalGrade:null});
}

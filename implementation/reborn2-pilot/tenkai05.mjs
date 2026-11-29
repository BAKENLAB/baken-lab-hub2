// Tenkai05: research only; no source admission or official grade.
const arr=x=>Array.isArray(x)?x:[];
const id=x=>typeof x==='string'&&x.length>0;
const int=Number.isSafeInteger;
const refs=x=>Array.isArray(x)&&x.length>0&&x.every(id)&&new Set(x).size===x.length;
const uniq=x=>[...new Set(x)];
const bound=x=>Array.isArray(x)&&x.length===2&&x.every(int)&&x[0]<=x[1];
const positive=x=>bound(x)&&x[0]>0;
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const frozen=x=>!x||typeof x!=='object'||Object.isFrozen(x)&&Object.values(x).every(frozen);
const keys=['surface','distanceM','going','classRuleId','courseVersion','direction','firstCornerM','straightM','geometryId','gate','weightG','competitionId'];
const numeric=new Set(['distanceM','firstCornerM','straightM','gate','weightG']);
const contextOK=c=>c&&keys.every(k=>numeric.has(k)?int(c[k])&&c[k]>=0&&(!['distanceM','gate','weightG'].includes(k)||c[k]>0):id(c[k]));
const sameContext=(a,b)=>contextOK(a)&&contextOK(b)&&keys.every(k=>a[k]===b[k]);
const hull=a=>a.length&&a.every(bound)?[Math.min(...a.map(x=>x[0])),Math.max(...a.map(x=>x[1]))]:null;
const difference=(a,b)=>{if(!bound(a)||!bound(b))return null;const z=[a[0]-b[1],a[1]-b[0]];return bound(z)?z:null;};
const plus=(a,b)=>{if(!bound(a)||!bound(b))return null;const z=[a[0]+b[0],a[1]+b[1]];return bound(z)?z:null;};
// Reported literal context is not equivalent to complete physical/class/competition context.
export function directReported({horse,current,events}){
 const ks=['surfaceLiteral','distanceM','goingLiteral','directionLiteral','classLiteral'];
 const rows=[];
 for(const e of arr(events)){
  const q=arr(e.rows).filter(r=>r.horse===horse);
  if(arr(events).filter(x=>x.event===e.event).length!==1||q.length!==1||e.event===current.event||e.venue!==current.venue||!ks.every(k=>current.context?.[k]!=null&&e.context?.[k]===current.context[k]))continue;
  const r=q[0];
  rows.push({event:e.event,horse,finish:r.finish??null,status:r.status,positions:r.positions??null,starterCount:e.count??null,rowCount:arr(e.rows).length,sourceBound:e.rankBound===true&&e.starterBound===true&&e.starterCount===e.count&&refs(e.starterCountRefs)&&arr(e.rows).filter(x=>['FINISHED','DID_NOT_FINISH','DISQUALIFIED'].includes(x.status)).length===e.count,refs:uniq([...arr(e.refs),...arr(r.refs)])});
 }
 return freeze({state:'REPORTED_CONTEXT_OBSERVATIONS_ONLY',rows,win:rows.filter(r=>r.status==='FINISHED'&&r.finish===1).length,place:rows.filter(r=>r.status==='FINISHED'&&int(r.finish)&&r.finish>=1&&r.finish<=3).length,other:rows.filter(r=>r.status!=='FINISHED'||!int(r.finish)||r.finish>3||r.finish<1).length,denominatorBoundRows:rows.filter(r=>r.sourceBound),formalGrade:null});
}
// The fixed method computes genuine chronological holdout residuals, never training on the held-out response.
// It uses a unique latest earlier anchor; for changed context it uses a unique latest eligible paired contrast.
// Results are empirical, NOT an assured future error range. No numeric coverage claim.
export function calibrateChronological({observations,targetId,currentTarget,cutoffUs,mode,measureId}){
 const os=arr(observations),target=currentTarget??os.find(o=>o.id===targetId);
 const valid=o=>o&&id(o.id)&&id(o.event)&&id(o.horse)&&id(o.revisionId)&&o.measureId===measureId&&o.status==='FINISHED'&&o.starterBound===true&&refs(o.starterCountRefs)&&refs(o.refs)&&contextOK(o.context)&&int(o.startUs)&&int(o.availableUs)&&o.availableUs>=o.startUs&&positive(o.elapsedMs);
 const targetOK=currentTarget?id(target.horse)&&contextOK(target.context)&&int(target.startUs)&&int(cutoffUs)&&cutoffUs<target.startUs&&!target.event&&!target.elapsedMs:valid(target);
 if(!targetOK||!['DIRECT','SHIFT'].includes(mode)||new Set(os.map(o=>o.id)).size!==os.length||new Set(os.map(o=>JSON.stringify([o.event,o.horse,o.measureId]))).size!==os.length)return {state:'HELD',residuals:[],empiricalResidualMs:null,holds:['CALIBRATION_IDENTITY_OR_MEASURE_UNBOUND']};
 const pool=os.filter(o=>valid(o)&&o.horse===target.horse&&o.startUs<target.startUs&&o.availableUs<target.startUs&&(!currentTarget||o.availableUs<=cutoffUs));
 const latest=a=>{if(!a.length)return null;const t=Math.max(...a.map(o=>o.startUs));const q=a.filter(o=>o.startUs===t);return q.length===1?q[0]:null;};
 function prediction(out){
  const past=pool.filter(o=>o.startUs<out.startUs&&o.availableUs<out.startUs);
  if(mode==='DIRECT'){const a=latest(past.filter(o=>sameContext(o.context,out.context)));return a?{prediction:a.elapsedMs,training:[a.id]}:null;}
  // Same measured target condition previously observed; no unseen extrapolation.
  const a=latest(past.filter(o=>!sameContext(o.context,out.context)));if(!a)return null;
  const b=latest(past.filter(o=>sameContext(o.context,out.context)&&o.event!==a.event&&o.startUs<a.startUs));if(!b)return null;
  const f=latest(past.filter(o=>sameContext(o.context,a.context)&&o.event!==a.event&&o.event!==b.event&&o.startUs<b.startUs));if(!f)return null;
  const p=plus(a.elapsedMs,difference(b.elapsedMs,f.elapsedMs));return positive(p)?{prediction:p,training:[a.id,f.id,b.id]}:null;
 }
 const eligible=pool.filter(o=>sameContext(o.context,target.context));
 const residuals=eligible.flatMap(o=>{const p=prediction(o);if(!p)return [];const delta=difference(o.elapsedMs,p.prediction);return delta?[{holdout:o.id,training:p.training,predictionMs:p.prediction,residualMs:delta,refs:uniq([...o.refs,...o.starterCountRefs,...p.training.flatMap(k=>{const q=os.find(v=>v.id===k);return [...q.refs,...q.starterCountRefs];})])}]:[];});
 const predicted=prediction(target),empirical=hull(residuals.map(r=>r.residualMs));
 const translated=predicted&&empirical?plus(predicted.prediction,empirical):null;
 return freeze({state:residuals.length&&predicted?'EMPIRICAL_ONLY':'HELD',mode,observedElapsedRangeMs:hull(eligible.map(o=>o.elapsedMs)),eligibleHoldouts:eligible.map(o=>o.id),untestedHoldouts:eligible.filter(o=>!residuals.some(r=>r.holdout===o.id)).map(o=>o.id),residuals,empiricalResidualMs:empirical,currentAnchorPrediction:predicted,empiricalTransportMs:positive(translated)?translated:null,predictiveBounds:null,holds:[...(!residuals.length?['NO_CHRONOLOGICAL_RESIDUAL']:[]),...(!predicted?['NO_PREDICTION_ANCHOR']:[]),'EMPIRICAL_RESIDUAL_NOT_PREDICTIVE_COVERAGE']});
}
// Generic difference-constraint feasibility: x[to]-x[from] <= max.
// Bellman-Ford with exact BigInt. Feasible is necessary timing consistency, not physical racing proof.
export function feasibleDifferences(nodes,edges){
 if(!Array.isArray(nodes)||!nodes.length||nodes.some(n=>!id(n))||uniq(nodes).length!==nodes.length||!Array.isArray(edges)||edges.some(e=>!nodes.includes(e?.from)||!nodes.includes(e?.to)||!int(e.max)))return {state:'HELD_INVALID'};
 const d=new Map(nodes.map(n=>[n,0n]));
 for(let k=0;k<nodes.length;k++){let changed=false;for(const e of edges){const v=d.get(e.from)+BigInt(e.max);if(v<d.get(e.to)){d.set(e.to,v);changed=true;}}if(!changed)return {state:'TIMING_CONSISTENT'};if(k===nodes.length-1)return {state:'INFEASIBLE_NEGATIVE_CYCLE'};}
 return {state:'HELD_INVALID'};
}
// Full current field shares physical checkpoint distances. Individual section limits and pairwise passage-time
// constraints must be source-backed scenario hypotheses; observed ordinal ranks are not converted into time gaps.
export function reviewJointTiming({field,distancesM,sectionBounds,pairBounds}){
 const horses=arr(field).filter(r=>!['CANCELLED','EXCLUDED'].includes(r.status)).map(r=>r.horse);
 if(!horses.length||uniq(horses).length!==horses.length||!Array.isArray(distancesM)||distancesM.length<2||distancesM[0]!==0||!distancesM.every((v,i)=>int(v)&&(!i||v>distancesM[i-1]))||!Array.isArray(sectionBounds)||!Array.isArray(pairBounds))return {state:'HELD',holds:['JOINT_GRID_OR_ROSTER_UNBOUND']};
 const node=(h,i)=>JSON.stringify([h,i]),zero='START',nodes=[zero,...horses.flatMap(h=>distancesM.map((_,i)=>node(h,i)))],edges=[],missing=[];
 const limit=(from,to,b)=>{edges.push({from,to,max:b[1]},{from:to,to:from,max:-b[0]});};
 for(const h of horses){limit(zero,node(h,0),[0,0]);const q=sectionBounds.filter(v=>v.horse===h);if(q.length!==1||!Array.isArray(q[0].bounds)||q[0].bounds.length!==distancesM.length-1||!q[0].bounds.every(positive)||!refs(q[0].refs)){missing.push(h);continue;}q[0].bounds.forEach((b,i)=>limit(node(h,i),node(h,i+1),b));}
 if(pairBounds.some(q=>!horses.includes(q.from)||!horses.includes(q.to)||q.from===q.to||!int(q.checkpoint)||q.checkpoint<1||q.checkpoint>=distancesM.length||!bound(q.deltaMs)||!refs(q.refs)))return {state:'HELD',holds:['PAIR_TIMING_UNBOUND']};
 for(const q of pairBounds)limit(node(q.from,q.checkpoint),node(q.to,q.checkpoint),q.deltaMs);
 const result=feasibleDifferences(nodes,edges);
 return freeze({state:result.state,missing,holds:[...(missing.length?['UNBOUNDED_HORSE_TIMING']:[]),...(!pairBounds.length?['NO_EXPLICIT_PAIR_TIMING_CONSTRAINT']:[]),'TIMING_CONSISTENCY_NOT_PHYSICAL_OR_OFFICIAL_FEASIBILITY'],refs:uniq([...sectionBounds.flatMap(q=>arr(q.refs)),...pairBounds.flatMap(q=>q.refs)])});
}
// No caller supplied release. Codex's actual private issuer must own the identical frozen scope.
export function createDirectReviewer(readIssued){
 if(typeof readIssued!=='function')throw Error('PRIVATE_ISSUER_REQUIRED');
 return scope=>{
  const held=(holds,extra={})=>freeze({state:'HELD',holds,...extra,affirmativeRefs:[],formalGrade:null});
  if(!scope||readIssued(scope)!==scope||!frozen(scope))return held(['ISSUER_UNBOUND']);
  const {current,field,events,observations,scenario}=scope;
  if(!current||!id(current.event)||!int(current.cutoffUs)||!refs(current.refs)||!int(current.declaredCount)||!refs(current.declaredCountRefs)||!Array.isArray(field)||field.length!==current.declaredCount||field.some(r=>!id(r.horse)||!refs(r.refs))||uniq(field.map(r=>r.horse)).length!==field.length)return held(['CURRENT_SCOPE_UNBOUND']);
  const possible=field.filter(r=>!['CANCELLED','EXCLUDED'].includes(r.status));
  const reports=possible.map(r=>directReported({horse:r.horse,current,events}));
  if(!scenario||!Array.isArray(observations)||!id(scenario.id)||!refs(scenario.refs))return held(['MEASURED_SCENARIO_OR_OBSERVATIONS_UNBOUND'],{reports});
  const timing=reviewJointTiming({field,distancesM:scenario.distancesM,sectionBounds:scenario.sectionBounds,pairBounds:scenario.pairBounds});
  const runners=possible.map(r=>{
   const target=arr(scenario.targets).filter(t=>t.horse===r.horse),t=target[0],hist=observations.filter(o=>o.horse===r.horse);
   if(target.length!==1||!t||r.status!=='ACTIVE'||!id(t.measureId)||!sameContext(t.context,r.context)||!int(t.startUs)||t.startUs<=current.cutoffUs||!hist.every(o=>o.availableUs<=current.cutoffUs&&o.event!==current.event))return {horse:r.horse,state:'HELD',holds:['TARGET_OR_CUTOFF_UNBOUND']};
   const matched=hist.filter(o=>sameContext(o.context,t.context));
   const calibration=calibrateChronological({observations:hist,currentTarget:{horse:r.horse,startUs:t.startUs,context:t.context},cutoffUs:current.cutoffUs,mode:t.mode,measureId:t.measureId});
   return {horse:r.horse,state:'OBSERVED_RESPONSE_AND_EMPIRICAL_CALIBRATION_ONLY',matched:matched.map(o=>({id:o.id,event:o.event,elapsedMs:o.elapsedMs,refs:o.refs})),calibration,predictiveBounds:null,holds:['FUTURE_RESIDUAL_COVERAGE_AND_COUNTER_RELEVANCE_UNPROVEN']};
  });
  return held(['OFFICIAL_OUTCOME_AND_JOINT_PHYSICAL_PROOF_UNBOUND'],{reports,timing,runners,routes:possible.flatMap(r=>['WIN','PLACE'].map(kind=>({horse:r.horse,kind,state:'HELD',affirmativeRefs:[]})))});
 };
}

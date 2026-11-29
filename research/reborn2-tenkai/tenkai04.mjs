// Independent research; observed contrasts and conditional bounds are distinct.
const arr=x=>Array.isArray(x)?x:[];
const id=x=>typeof x==='string'&&x.length>0;
const uniq=x=>[...new Set(x)];
const refs=x=>Array.isArray(x)&&x.length>0&&x.every(id)&&uniq(x).length===x.length;
const int=Number.isSafeInteger;
const interval=x=>Array.isArray(x)&&x.length===2&&x.every(int)&&x[0]<=x[1];
const positive=x=>interval(x)&&x[0]>0;
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const frozen=x=>!x||typeof x!=='object'||Object.isFrozen(x)&&Object.values(x).every(frozen);
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
export function difference(before,after){if(!interval(before)||!interval(after))return null;const d=[after[0]-before[1],after[1]-before[0]];return interval(d)?d:null;}
export function envelope(values){if(!Array.isArray(values)||!values.length||!values.every(interval))return null;return [Math.min(...values.map(v=>v[0])),Math.max(...values.map(v=>v[1]))];}
export function translate(anchor,delta,residual){if(!positive(anchor)||!interval(delta)||!interval(residual))return null;const p=add(anchor,delta);if(!interval(p))return null;const q=add(p,residual);return positive(q)?q:null;}
const dimensions=['surface','distanceM','going','classRuleId','courseVersion','direction','firstCornerM','straightM','geometryId','gate','weightG','competitionId'];
const validContext=c=>c&&dimensions.every(k=>['distanceM','firstCornerM','straightM','gate','weightG'].includes(k)?int(c[k])&&c[k]>=0&&(!['distanceM','gate','weightG'].includes(k)||c[k]>0):id(c[k]));
const sameContext=(a,b)=>validContext(a)&&validContext(b)&&dimensions.every(k=>a[k]===b[k]);
const shift=(a,b)=>dimensions.filter(k=>a[k]!==b[k]).map(k=>({dimension:k,from:a[k],to:b[k]}));
// The measure must refer to an independently observed whole-race or same physical segment quantity.
// Different distance elapsed contrasts are total response changes, NOT a causal speed/ability coefficient.
export function observedContrast(a,b){
 if(!a||!b||a.horse!==b.horse||!id(a.horse)||!id(a.event)||!id(b.event)||a.event===b.event||!id(a.measureId)||a.measureId!==b.measureId||!validContext(a.context)||!validContext(b.context)||!positive(a.elapsedMs)||!positive(b.elapsedMs)||!refs(a.refs)||!refs(b.refs))return null;
 const changes=shift(a.context,b.context);if(!changes.length)return null;
 const delta=difference(a.elapsedMs,b.elapsedMs);if(!delta)return null;
 return {horse:a.horse,events:[a.event,b.event],measureId:a.measureId,changes,deltaMs:delta,refs:uniq([...a.refs,...b.refs]),scope:'OBSERVED_ASSOCIATION_NOT_CAUSAL_OR_PREDICTIVE'};
}
const unknown=(horse,holds,observed=[])=>({horse,state:'HELD',holds:uniq(holds),observed,bounds:null,findingIds:[],affirmativeRefs:[]});
// Private lookup must be supplied by the already mandatory graph/admission layer. No source access here.
export function createAbilityDeriver(readIssued){
 if(typeof readIssued!=='function')throw Error('PRIVATE_ISSUER_REQUIRED');
 return (scope,scenarioId)=>{
  const held=(reasons,details={})=>freeze({state:'HELD',reasons:uniq(reasons),...details,affirmativeRefs:[],formalGrade:null});
  if(!scope||readIssued(scope)!==scope||!frozen(scope))return held(['ISSUER_OR_IMMUTABILITY_UNBOUND']);
  const {current,field,observations,findings,scenarios}=scope;
  if(!current||!id(current.event)||!id(current.cutoffId)||!refs(current.refs)||!refs(current.declaredCountRefs)||!int(current.declaredCount)||!Array.isArray(field)||field.length!==current.declaredCount||!Array.isArray(observations)||!Array.isArray(findings)||!Array.isArray(scenarios))return held(['SCOPE_UNBOUND']);
  if(field.some(r=>!id(r?.horse)||!refs(r.refs)||!['ACTIVE','UNKNOWN','CANCELLED','EXCLUDED'].includes(r.status))||uniq(field.map(r=>r.horse)).length!==field.length||findings.some(f=>!id(f?.id)||!refs(f.refs))||uniq(findings.map(f=>f.id)).length!==findings.length||observations.some(o=>!id(o?.id)||!id(o.horse)||!id(o.event)||o.event===current.event||!refs(o.refs))||uniq(observations.map(o=>o.id)).length!==observations.length)return held(['IDENTITY_OR_REFS_UNBOUND']);
  const possible=field.filter(r=>!['CANCELLED','EXCLUDED'].includes(r.status));
  const ss=scenarios.filter(s=>s?.id===scenarioId),sc=ss[0];
  if(ss.length!==1||!refs(sc.refs)||!id(sc.competitionId)||!id(sc.methodId)||!Array.isArray(sc.cells)||!sc.cells.length||sc.cells.some(c=>!id(c?.id))||uniq(sc.cells.map(c=>c.id)).length!==sc.cells.length)return held(['SCENARIO_UNBOUND']);
  const find=(fid,kind,cell,horse)=>findings.find(f=>f.id===fid&&f.kind===kind&&f.currentEvent===current.event&&f.cutoffId===current.cutoffId&&f.scenarioId===scenarioId&&f.cellId===cell&&f.methodId===sc.methodId&&f.horse===horse&&f.state==='REVIEWED');
  const obs=fid=>observations.find(o=>o.id===fid);
  const validObs=(o,h)=>o&&o.horse===h&&o.cutoffId===current.cutoffId&&o.starterBound===true&&refs(o.starterCountRefs)&&id(o.revisionId)&&id(o.measureId)&&o.status==='FINISHED'&&validContext(o.context)&&positive(o.elapsedMs);
  const cells=sc.cells.map(c=>{
   const joint=find(c.jointId,'JOINT_CELL',c.id,null);
   if(!joint||!Array.isArray(joint.horses)||joint.horses.length!==possible.length||uniq(joint.horses).length!==possible.length||!possible.every(r=>joint.horses.includes(r.horse))||joint.competitionId!==sc.competitionId||!id(joint.assumption)||!refs(joint.refs))return {id:c.id,state:'HELD',holds:['JOINT_FEASIBILITY_UNBOUND'],runners:possible.map(r=>unknown(r.horse,['JOINT_FEASIBILITY_UNBOUND']))};
   const runners=possible.map(r=>{
    const hs=observations.filter(o=>o.horse===r.horse),rr=arr(c.responses).filter(x=>x?.horse===r.horse),response=rr.length===1?find(rr[0].findingId,'TRANSFER_METHOD',c.id,r.horse):null;
    if(r.status!=='ACTIVE'||!response||response.jointId!==joint.id)return unknown(r.horse,['STATUS_OR_TRANSFER_UNBOUND']);
    const target={...r.context,competitionId:sc.competitionId};
    if(!validContext(target))return unknown(r.horse,['TARGET_CONTEXT_UNBOUND']);
    const cover=find(response.coverageId,'COUNTER_COVERAGE',c.id,r.horse),entries=arr(cover?.entries);
    if(!cover||!hs.length||entries.length!==hs.length||hs.some(o=>entries.filter(e=>e.observationId===o.id).length!==1))return unknown(r.horse,['COUNTER_COVERAGE_UNBOUND']);
    const reasons=[],relevance=[];
    for(const o of hs){const e=entries.find(x=>x.observationId===o.id),f=find(e?.findingId,'RELEVANCE',c.id,r.horse);if(!f||f.observationId!==o.id||!o.refs.every(v=>f.refs.includes(v))||!['APPLICABLE','PROVEN_NONCOMPARABLE','COUNTER','UNKNOWN'].includes(f.relevance)){reasons.push('RELEVANCE_UNBOUND');continue;}relevance.push(f);if(['COUNTER','UNKNOWN'].includes(f.relevance))reasons.push('COUNTER_OR_UNKNOWN');}
    const applicable=new Set(relevance.filter(f=>f.relevance==='APPLICABLE').map(f=>f.observationId)),paths=[],observed=[];
    for(const p of arr(response.paths)){
     const anchor=obs(p.anchorId),a=obs(p.fromId),b=obs(p.toId);
     if(![anchor,a,b].every(o=>validObs(o,r.horse)&&applicable.has(o.id))||anchor.measureId!==a.measureId||!sameContext(anchor.context,a.context)||!sameContext(b.context,target)){reasons.push('PATH_ANCHOR_OR_JOINT_CONTEXT_UNBOUND');continue;}
     const d=observedContrast(a,b);if(!d){reasons.push('OBSERVED_CONTRAST_UNBOUND');continue;}observed.push(d);
     const method=find(p.applicabilityId,'JOINT_CONTRAST_APPLICABILITY',c.id,r.horse),uncertainty=find(p.residualId,'TRANSFER_RESIDUAL_BOUND',c.id,r.horse);
     const ids=[anchor.id,a.id,b.id],covers=f=>f&&Array.isArray(f.observationIds)&&f.observationIds.length===3&&ids.every(x=>f.observationIds.includes(x))&&f.jointId===joint.id&&f.measureId===anchor.measureId&&[anchor,a,b].every(o=>[...o.refs,...o.starterCountRefs].every(v=>f.refs.includes(v)));
     if(!covers(method)||!covers(uncertainty)||!interval(uncertainty.residualMs)||uncertainty.applicabilityId!==method.id||!id(uncertainty.calibrationId)){reasons.push('TRANSFER_RESIDUAL_OR_APPLICABILITY_UNBOUND');continue;}
     const bounds=translate(anchor.elapsedMs,d.deltaMs,uncertainty.residualMs);if(!bounds){reasons.push('INVALID_DERIVED_BOUNDS');continue;}
     paths.push({anchor:anchor.id,contrast:d,bounds,findingIds:[method.id,uncertainty.id],refs:uniq([...anchor.refs,...d.refs,...method.refs,...uncertainty.refs])});
    }
    if(!paths.length)reasons.push('NO_EVIDENCED_TRANSFER_PATH');
    if(response.quantity!=='WHOLE_RACE_ELAPSED_MS' || response.finishSupported!==true)reasons.push('FINISH_OR_MEASURE_UNBOUND');
    if(reasons.length)return unknown(r.horse,reasons,observed);
    return {horse:r.horse,state:'CONDITIONAL_RESEARCH_BOUND',bounds:envelope(paths.map(p=>p.bounds)),observed,paths,findingIds:uniq([response.id,cover.id,...relevance.map(f=>f.id),...paths.flatMap(p=>p.findingIds)]),affirmativeRefs:uniq([...r.refs,...response.refs,...cover.refs,...relevance.flatMap(f=>f.refs),...paths.flatMap(p=>p.refs)])};
   });
   const routes=runners.map(subject=>{const rivals=runners.filter(r=>r.horse!==subject.horse),behind=rivals.filter(r=>positive(subject.bounds)&&positive(r.bounds)&&subject.bounds[1]<r.bounds[0]),upper=positive(subject.bounds)?1+rivals.length-behind.length:null;
    return {horse:subject.horse,elapsedRankUpper:upper,winSufficient:upper===1,placeSufficient:upper!==null&&upper<=3&&runners.length>=3,officialOutcome:'HELD',findingIds:upper===null?[]:uniq([joint.id,...subject.findingIds,...behind.flatMap(r=>r.findingIds)]),refs:upper===null?[]:uniq([...joint.refs,...subject.affirmativeRefs,...behind.flatMap(r=>r.affirmativeRefs)])};});
   return {id:c.id,state:'CONDITIONAL_CELL_REVIEW',assumption:joint.assumption,runners,routes};
  });
  return freeze({state:'RESEARCH_REVIEW',scenarioId,cells,scope:'SEPARATE_JOINT_CELLS_NOT_MIXED_OR_PROBABILISTIC',affirmativeRefs:[],formalGrade:null,officialOutcome:'HELD'});
 };
}

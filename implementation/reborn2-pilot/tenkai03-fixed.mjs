// Tenkai03 independent research. No admission, official criterion, forecast or grade.
const arr=x=>Array.isArray(x)?x:[];
const id=x=>typeof x==='string'&&x.length>0;
const unique=x=>[...new Set(x)];
const refs=x=>Array.isArray(x)&&x.length>0&&x.every(id)&&unique(x).length===x.length;
const integer=Number.isSafeInteger;
const interval=x=>Array.isArray(x)&&x.length===2&&x.every(integer)&&x[0]>0&&x[0]<=x[1];
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const frozen=x=>!x||typeof x!=='object'||Object.isFrozen(x)&&Object.values(x).every(frozen);
const dimensions=['surface','distanceM','going','classRuleId','courseVersion','direction','firstCornerM','straightM','geometryId','gate','weightG','competition'];
const core=['surface','distanceM','going','classRuleId','courseVersion','weightG','competition'];
const same=(a,b)=>typeof a===typeof b&&a===b;
// Generic closed interval relation; no empirically chosen threshold.
export function compareBounds(subject,rival){
 if(!interval(subject)||!interval(rival))return 'UNKNOWN';
 return subject[1]<rival[0]?'BEHIND':rival[1]<subject[0]?'AHEAD':'MAY_BE_AHEAD_OR_TIED';
}
export function rankUpperBound(subject,rivals){
 if(!interval(subject)||!Array.isArray(rivals))return null;
 return 1+rivals.filter(r=>compareBounds(subject,r)!=='BEHIND').length;
}
// Exact equality only clears the change ledger, not applicability itself.
export function inspectShifts(past,current,transfer){
 return dimensions.map(key=>{
  const a=past?.[key],b=current?.[key],known=x=>['distanceM','firstCornerM','straightM','gate','weightG'].includes(key)?integer(x)&&x>=0&&(!['distanceM','gate','weightG'].includes(key)||x>0):id(x);
  const proof=transfer?.findings?.filter(f=>f.dimension===key&&same(f.from,a)&&same(f.to,b)&&id(f.id)&&refs(f.refs)&&f.state==='APPLICABLE');
  return {dimension:key,from:a??null,to:b??null,state:!known(a)||!known(b)?'UNKNOWN':same(a,b)?'UNCHANGED':proof?.length===1?'CHANGE_REVIEWED':'CHANGE_UNRESOLVED',findingId:proof?.length===1?proof[0].id:null};
 });
}
// Observed benefit and overcoming a documented obstacle can coexist; neither inferred from finish or ordinal gain.
export function classifyExperience(findings){
 const f=arr(findings),valid=k=>f.filter(q=>q.kind===k&&q.state==='OBSERVED'&&id(q.id)&&refs(q.refs));
 const advantage=valid('ADVANTAGE'),adversity=valid('ADVERSITY'),response=valid('MEASURED_RECOVERY');
 const linked=response.filter(r=>adversity.some(a=>a.id===r.adversityId&&a.event===r.event&&a.horse===r.horse));
 return {advantage:advantage.length?'OBSERVED':'UNKNOWN',adversity:adversity.length?'OBSERVED':'UNKNOWN',overcame:linked.length?'OBSERVED_RESPONSE_NOT_CAUSAL_PROOF':'UNKNOWN',findingIds:unique([...advantage,...adversity,...linked].map(f=>f.id))};
}
// Codex32 must supply a PRIVATE lookup of the identical graph-issued scope and findings.
// This factory cannot establish authenticity, policy approval, or actual joint physical feasibility itself.
export function createConditionReviewer(readIssued){
 if(typeof readIssued!=='function')throw Error('PRIVATE_ISSUER_REQUIRED');
 return (scope,horse,scenarioId)=>{
  const held=(reasons,details={})=>freeze({state:'HELD',reasons:unique(reasons),...details,affirmativeRefs:[],formalGrade:null});
  if(!scope||readIssued(scope)!==scope||!frozen(scope))return held(['ISSUER_UNBOUND']);
  const {current,field,findings,scenarios,histories}=scope;
  if(!current||!id(current.event)||!id(current.cutoffId)||!refs(current.refs)||!integer(current.declaredCount)||!refs(current.declaredCountRefs)||!Array.isArray(field)||field.length!==current.declaredCount||!Array.isArray(findings)||!Array.isArray(scenarios)||!Array.isArray(histories))return held(['SCOPE_SCHEMA_UNBOUND']);
  if(field.some(r=>!id(r?.horse)||!refs(r.refs)||!['ACTIVE','UNKNOWN','CANCELLED','EXCLUDED'].includes(r.status))||unique(field.map(r=>r.horse)).length!==field.length||findings.some(f=>!id(f?.id)||!refs(f.refs))||unique(findings.map(f=>f.id)).length!==findings.length)return held(['IDENTITY_OR_DEPENDENCY_UNBOUND']);
  const possible=field.filter(r=>!['CANCELLED','EXCLUDED'].includes(r.status));
  const own=possible.find(r=>r.horse===horse),sc=scenarios.filter(s=>s.id===scenarioId&&s.horse===horse);
  if(own?.status!=='ACTIVE'||sc.length!==1||!refs(sc[0].refs))return held(['SUBJECT_OR_SCENARIO_UNBOUND']);
  const scenario=sc[0],bound=f=>f.currentEvent===current.event&&f.cutoffId===current.cutoffId&&f.scenarioId===scenarioId;
  const lookup=(fid,kind,h)=>findings.find(f=>f.id===fid&&f.kind===kind&&f.horse===h&&bound(f)&&f.state==='REVIEWED');
  const joint=lookup(scenario.jointId,'JOINT_SCENARIO',horse);
  if(!joint||!id(scenario.competitionId)||!Array.isArray(joint.horses)||joint.horses.length!==possible.length||unique(joint.horses).length!==possible.length||!possible.every(r=>joint.horses.includes(r.horse))||!id(joint.assumption)||!id(joint.methodId))return held(['JOINT_SCENARIO_UNBOUND']);
  const reviews=possible.map(r=>{
   const responseIds=arr(scenario.responses).filter(x=>x.horse===r.horse),response=responseIds.length===1?lookup(responseIds[0].findingId,'JOINT_TRANSFER',r.horse):null;
   if(!response||r.status!=='ACTIVE')return {horse:r.horse,holds:['TRANSFER_OR_STATUS_UNKNOWN'],bounds:null,refs:[],findingIds:[]};
   const hs=histories.filter(h=>h.horse===r.horse),events=unique(hs.map(h=>h.event));
   const coverage=lookup(response.coverageId,'COUNTER_COVERAGE',r.horse);
   const reasons=[],changes=[];
   const required=unique([...core,...arr(response.requiredDimensions)]);
   const auxiliary=dimensions.filter(k=>!required.includes(k));
   const policy=lookup(response.dimensionPolicyId,'DIMENSION_POLICY',r.horse);
   if(!policy||policy.methodId!==response.methodId||!Array.isArray(policy.requiredDimensions)||!Array.isArray(policy.auxiliaryDimensions)||policy.requiredDimensions.length!==required.length||!required.every(k=>policy.requiredDimensions.includes(k))||required.some(k=>!dimensions.includes(k))||policy.auxiliaryDimensions.length!==auxiliary.length||!auxiliary.every(k=>policy.auxiliaryDimensions.includes(k)))reasons.push('CLAIM_DIMENSION_POLICY_UNBOUND');
   const dependencies=arr(response.dependencyIds).map(fid=>findings.find(f=>f.id===fid&&bound(f)&&f.state==='REVIEWED'));
   if(!Array.isArray(response.dependencyIds)||dependencies.some(f=>!f))reasons.push('TRANSFER_FINDING_DEPENDENCY_UNBOUND');
   if(!coverage||!events.length||events.length!==hs.length||!Array.isArray(coverage.events)||coverage.events.length!==events.length||!events.every(e=>coverage.events.filter(x=>x.event===e).length===1))reasons.push('HISTORICAL_COVERAGE_UNBOUND');
   for(const h of hs){
    const entry=coverage?.events?.find(x=>x.event===h.event),review=entry?lookup(entry.findingId,'RESPONSE_RELEVANCE',r.horse):null;
    if(!review||review.event!==h.event||!refs(h.refs)||!h.refs.every(v=>review.refs.includes(v))||!['ANCHOR','PROVEN_NONCOMPARABLE','COUNTER','UNKNOWN'].includes(review.relevance)){reasons.push('RELEVANCE_UNBOUND');continue;}
    if(review.relevance==='COUNTER'||review.relevance==='UNKNOWN')reasons.push('RELEVANT_COUNTER_OR_UNKNOWN');
    if(review.relevance!=='ANCHOR')continue;
    const shifts=arr(response.shiftIds).map(fid=>lookup(fid,'CONDITION_CHANGE',r.horse)).filter(f=>f&&f.event===h.event);
    const result=inspectShifts(h.conditions,{...r.conditions,competition:scenario.competitionId},{findings:shifts.map(f=>({...f,state:f.applicability}))}).map(x=>({...x,essential:required.includes(x.dimension)}));
    changes.push({event:h.event,dimensions:result,experience:classifyExperience(findings.filter(f=>bound(f)&&f.horse===r.horse&&f.event===h.event))});
    if(h.starterBound!==true||!refs(h.starterCountRefs)||!h.revisionId||result.some(x=>x.essential&&['UNKNOWN','CHANGE_UNRESOLVED'].includes(x.state)))reasons.push('ANCHOR_CONDITIONS_OR_DENOMINATOR_UNBOUND');
   }
   if(!changes.length)reasons.push('NO_APPLICABLE_ANCHOR');
   if(response.jointId!==joint.id||!id(response.methodId)||response.quantity!=='ELAPSED_MS_CONDITIONAL_ON_FINISH'||!interval(response.bounds)||response.finishSupported!==true)reasons.push('JOINT_TRANSFER_BOUND_UNESTABLISHED');
   const findingIds=unique([response.id,coverage?.id,policy?.id,...dependencies.map(f=>f?.id),...arr(coverage?.events).map(x=>x.findingId),...changes.flatMap(x=>x.dimensions.filter(y=>y.essential).map(y=>y.findingId))].filter(id));
   return {horse:r.horse,holds:unique(reasons),changes,bounds:reasons.length?null:response.bounds,findingIds,refs:reasons.length?[]:unique([...r.refs,...hs.flatMap(h=>h.refs??[]),...hs.flatMap(h=>h.starterCountRefs??[]),...findings.filter(f=>findingIds.includes(f.id)).flatMap(f=>f.refs)])};
  });
  const subject=reviews.find(r=>r.horse===horse),rivals=reviews.filter(r=>r.horse!==horse);
  if(!subject?.bounds)return held(['SUBJECT_CONDITIONAL_ABILITY_UNBOUND'],{reviews});
  const upper=rankUpperBound(subject.bounds,rivals.map(r=>r.bounds));
  const routes=[['WIN',1],['PLACE',3]].map(([kind,limit])=>{
   const support=upper!==null&&upper<=limit&&possible.length>=limit;
   // Unknown rivals are conservatively counted as possibly ahead. No need to beat all rivals for PLACE.
   const used=[subject,...rivals.filter(r=>r.bounds&&compareBounds(subject.bounds,r.bounds)==='BEHIND')];
   return {kind,state:support?'CONDITIONAL_RESEARCH_SUPPORT':'HELD',rankUpperBound:upper,holds:support?[]:['RANK_BOUND_INSUFFICIENT'],findingIds:support?unique([joint.id,...used.flatMap(r=>r.findingIds)]):[],affirmativeRefs:support?unique([...current.refs,...current.declaredCountRefs,...field.flatMap(r=>r.refs),...scenario.refs,...joint.refs,...used.flatMap(r=>r.refs)]):[],formalGrade:null};
  });
  return freeze({state:'RESEARCH_REVIEW',scope:'CONDITIONAL_BOUND_NOT_FORECAST_OR_ADMISSION',horse,scenarioId,assumption:joint.assumption,reviews,routes,formalGrade:null});
 };
}

// Coverage and EYE review distinguish computation, historical support,
// conditional current hypotheses and formal admission. No grading here.
import assert from 'node:assert/strict';
const uniq=x=>[...new Set(x)].sort();
const eq=(a,b)=>JSON.stringify(uniq(a))===JSON.stringify(uniq(b));
const items=[...Array.from({length:100},(_,i)=>'RANK'+String(i+1).padStart(2,'0')),...Array.from({length:15},(_,i)=>'EYE'+String(i+1).padStart(2,'0'))];
const expectedAxes=['A','B','C','D','E'];
const routeKinds=new Set(['WIN','PLACE']);
const possible=x=>!['CANCELLED','EXCLUDED'].includes(x.status);
const arr=x=>Array.isArray(x)?x:[];
export function verifyAnalysisCoverage(on,off,roster){
 assert(on.sourceGraphDigest===off.sourceGraphDigest&&on.eyeEnabled===true&&off.eyeEnabled===false,'ON_OFF_INPUT_SCOPE');
 const ids=roster.map(h=>h.horseId),field=roster.filter(possible).map(h=>h.horseId);
 assert(new Set(ids).size===ids.length,'ROSTER_DUPLICATE');
 const summaries=[];
 for(const out of [off,on]){
  assert(out.runners.length===ids.length&&eq(out.runners.map(h=>h.horse),ids),'ALL_RUNNERS');
  assert(out.realAdmission===false&&out.publicationAllowed===false&&out.persistenceAllowed===false,'PRIVATE_ONLY');
  for(const h of out.runners){
   assert(h.items.length===115&&eq(h.items.map(i=>i.item),items),'ALL_115_ITEMS');
   assert(h.axes.length===5&&eq(h.axes.map(a=>a.axis),expectedAxes),'ALL_FIVE_AXES');
   assert(h.formalGrade===null&&h.candidateGrade==='UNASSESSED','NO_FORMAL_GRADE');
   const d=h.decisionEvidence?.integratedDecision;
   if(d){
    assert(d.field.length===field.length&&eq(d.field.map(x=>x.horse),field),'ALL_POSSIBLE_FIELD');
    const rivals=field.filter(x=>x!==h.horse);
    assert(d.relative.length===rivals.length&&eq(d.relative.map(x=>x.rival),rivals),'ALL_POSSIBLE_RIVALS');
    for(const r of d.routes)assert(routeKinds.has(r.kind)&&Array.isArray(r.holds)&&r.field.length===field.length&&eq(r.field.map(x=>x.horse),field),'ROUTE_FIELD_AND_HOLDS');
   }
   summaries.push({eyeEnabled:out.eyeEnabled,horse:h.horse,allItems:true,allAxes:true,rivalReview:d?'ALL_POSSIBLE_RIVALS_REVIEWED_NOT_ALL_RESOLVED':'HELD_NO_INTEGRATED_REVIEW',currentHolds:d?.currentHolds??['NO_CURRENT_APPLICABILITY_REVIEW'],strictWin:h.winPaths.length,strictPlace:h.placePaths.length,formalGrade:null,unapprovedCandidateGrade:h.unapprovedCandidateGrade});
  }
 }
 return summaries;
}
// Review each actual ON/OFF route and retain exact references. Other scenarios
// are not automatic vetoes; unknown relevance is held. This does not adopt
// a new SABC rule or assert predictive efficacy.
export function reviewEyeCounterScope(on,off,links){
 const sides=[['ON',on],['OFF',off]],reviews=[],candidates=[];
 for(const link of links)for(const path of link.paths)candidates.push({link,path,linked:true});
 for(const f of arr(on.feedback)){
  if(candidates.some(x=>x.link.commonFindingId===f.findingId))continue;
  const paths=[...arr(on.winPaths),...arr(on.placePaths),...arr(on.counterPaths)].filter(p=>p.eyeId===f.eyeId&&p.commonFindingId===f.findingId);
  const link={eye:f.eye,commonFindingId:f.findingId};
  if(paths.length)for(const path of paths)candidates.push({link,path,linked:false});
  else reviews.push({eye:f.eye,commonFindingId:f.findingId,state:'NO_EXACT_LINKED_ROUTE',holds:['EYE_DISCOVERY_NOT_A_CURRENT_ROUTE'],refs:arr(f.refs),formalEffect:false});
 }
 for(const {link,path,linked} of candidates){
  const reasons=linked?[]:['EXACT_POSITIVE_EYE_LINK_NOT_ESTABLISHED'],counterReview=[],relevantCommon=[];
  for(const [side,h] of sides){
   for(const p of arr(h.counterPaths)){
    const relevant=!p.scenario||!p.kind||p.scenario===path.scenario&&(p.kind===path.kind||path.kind==='WIN'&&p.kind==='PLACE');
    counterReview.push({side,kind:p.kind??null,scenario:p.scenario??null,mode:p.mode??null,state:p.state??null,refs:arr(p.refs),disposition:relevant?'RELEVANT_COUNTER_HELD':'OTHER_ROUTE_RETAINED'});
    if(relevant)reasons.push('RELEVANT_ROUTE_COUNTER_'+side);
   }
   const d=h.decisionEvidence?.integratedDecision;
   if(!d){reasons.push('NO_INTEGRATED_REVIEW_'+side);continue;}
   for(const hold of arr(d.currentHolds))reasons.push(hold);
   for(const rival of arr(d.relative))if(['HELD','COUNTER','MIXED'].includes(rival.strictState)||['HELD','COUNTER','MIXED'].includes(rival.reportedState)){
    relevantCommon.push({side,kind:'RIVAL',rival:rival.rival,state:rival.strictState,reportedState:rival.reportedState,refs:arr(rival.refs)});reasons.push('RIVAL_COMPARISON_REQUIRES_ADJUDICATION');
   }
   const mode=path.mode==='LATE_ORDINAL_RECOVERY'?'EYE03_REPORTED_RECOVERY':path.scenario?.replace(/^ORDINAL_/,'');
   const routes=arr(d.routes).filter(r=>r.kind===path.kind&&r.mode===mode);
   for(const r of routes){
    for(const h of arr(r.holds))reasons.push(h);
    for(const c of arr(r.counter))relevantCommon.push({side,kind:'HISTORICAL_ROUTE_COUNTER',event:c.event,holds:arr(c.holds),refs:arr(c.refs)});
    if(arr(r.counter).length)reasons.push('HISTORICAL_ROUTE_COUNTER_REQUIRES_ADJUDICATION');
   }
   if(side==='ON'&&!routes.some(r=>r.gradeEligible))reasons.push('NO_CURRENT_ELIGIBLE_ROUTE');
   for(const axis of arr(h.axes).filter(a=>['A','B','C','D'].includes(a.axis)&&['HELD','MIXED','COUNTER'].includes(a.state))){relevantCommon.push({side,kind:'COMMON_AXIS',axis:axis.axis,state:axis.state,refs:arr(axis.refs)});reasons.push('COMMON_AXIS_REQUIRES_ADJUDICATION');}
  }
  reviews.push({eye:link.eye,commonFindingId:link.commonFindingId,path,relatedCounters:counterReview,commonReview:relevantCommon,holds:uniq(reasons),state:reasons.length?'CURRENT_EFFECT_HELD':'LINKED_CANDIDATE_REQUIRES_INDEPENDENT_ADJUDICATION',formalEffect:false});
 }
 for(const f of arr(on.decisionEvidence?.integratedDecision?.eyeFeedback))reviews.push({scope:'REPORTED_DISCOVERY_ONLY',state:'CURRENT_EFFECT_HELD',holds:['PARTIAL_REPORTED_EYE_NOT_STRICT_PATH'],discovery:f,formalEffect:false});
 return reviews;
}

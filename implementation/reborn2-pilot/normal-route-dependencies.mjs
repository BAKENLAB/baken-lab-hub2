// Explicit finding dependencies and claim-specific research handoff.
// Not the SABC decision policy: the dedicated SABC team owns that policy.
const list=x=>Array.isArray(x)?x:[];
const ids=x=>[...new Set(list(x).filter(v=>typeof v==='string'&&v.length))].sort();
const subset=(a,b)=>a.every(x=>b.includes(x));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const allItems=[...Array.from({length:100},(_,i)=>'RANK'+String(i+1).padStart(2,'0')),...Array.from({length:15},(_,i)=>'EYE'+String(i+1).padStart(2,'0'))];
export const requiredFieldItems=Object.freeze(['RANK65','RANK66','RANK69','RANK70']);
export function inspectRequiredFieldLinks({links,items,scenario,close}){
 const ls=list(links),errors=[];
 if(ls.length!==requiredFieldItems.length||!same(ids(ls.map(l=>l?.item)),requiredFieldItems)||new Set(ls.map(l=>l?.findingId)).size!==ls.length)errors.push('REQUIRED_FIELD_FINDING_SET_NOT_EXACT');
 for(const l of ls){
  if(!l||!requiredFieldItems.includes(l.item)||typeof l.findingId!=='string'||!l.findingId.length){errors.push('FIELD_FINDING_ID_OR_ITEM_UNBOUND');continue;}
  const fs=list(items.get(l.item)?.findings).filter(f=>f.id===l.findingId),f=fs[0];
  if(fs.length!==1||!f||f.type!=='COMMON_PAIR_REANALYSIS_'+l.item||f.value?.scenario!==scenario||!ids(f.refs).length||!same(ids(f.refs),ids(l.refs)))errors.push('FIELD_FINDING_PAYLOAD_UNBOUND:'+l.item);
  else try{if(!same(ids(close(f.refs)),ids(f.refs)))errors.push('FIELD_FINDING_ANCESTRY_UNBOUND:'+l.item);}catch{errors.push('FIELD_FINDING_ANCESTRY_UNBOUND:'+l.item);}
 }
 return {state:errors.length?'HELD':'BOUND',defects:ids(errors)};
}
export function buildRouteDependencyReview({horse,items,routes,axes,close,refs,issued}){
 const trace=new Map(allItems.map(item=>[item,{item,state:items.get(item)?.state??'UNAVAILABLE',uses:[],reason:items.get(item)?.reason??null}]));
 const review=routes.map(r=>{
  const dependencies=[],defects=[],routeKey=r.kind+'|'+r.scenario,all=ids(r.refs),positive=ids(r.affirmativeRefs),counter=ids(r.counterRefs),diagnostic=ids(r.diagnosticRefs);
  const add=(item,id,purpose,predicate)=>{
   const candidates=list(items.get(item)?.findings).filter(f=>f.id===id),f=candidates[0];
   if(candidates.length!==1||!f||!predicate(f)||!ids(f.refs).length){defects.push('FINDING_UNBOUND:'+item+':'+purpose);return;}
   const rs=ids(f.refs);
   try{if(!same(ids(close(rs)),rs))defects.push('FINDING_ANCESTRY_NOT_CLOSED:'+item);}catch{defects.push('FINDING_ANCESTRY_UNBOUND:'+item);}
   // RANK99/100 is a downstream aggregate containing both scenarios;
   // its per-route payload is verified separately, not an upstream vote.
   if(purpose!=='OPERATIVE_ROUTE_OUTPUT'&&!subset(rs,all))defects.push('FINDING_ROUTE_REFERENCE_MISMATCH:'+item);
   const use={item,findingId:id,purpose,refs:rs,affirmativeDependency:purpose!=='OPERATIVE_ROUTE_OUTPUT'&&r.state==='SUPPORT'&&subset(rs,positive),counterDependency:purpose!=='OPERATIVE_ROUTE_OUTPUT'&&counter.length>0&&subset(rs,counter)};
   dependencies.push(use);trace.get(item)?.uses.push({routeKey,...use});
  };
  const fieldReview=inspectRequiredFieldLinks({links:r.interactionFindings,items,scenario:r.scenario,close});
  if(r.state==='SUPPORT')defects.push(...fieldReview.defects);
  for(const f of list(r.interactionFindings).filter(x=>x&&requiredFieldItems.includes(x.item)))add(f.item,f.findingId,'FIELD_CONDITIONS',x=>x.type==='COMMON_PAIR_REANALYSIS_'+f.item&&x.value?.scenario===r.scenario&&same(ids(x.refs),ids(f.refs)));
  if(r.state==='SUPPORT'&&['RANK65','RANK66','RANK69','RANK70'].some(i=>!dependencies.some(d=>d.item===i&&d.purpose==='FIELD_CONDITIONS'&&d.affirmativeDependency)))defects.push('REQUIRED_FIELD_FINDINGS_UNBOUND');
  for(const rival of list(r.relative))for(const c of list(rival.common)){
   add('RANK36',c.commonFindingId,'VERIFIED_RELATIVE_COMPARISON',x=>x.type==='COMMON_TWO_EVENT_VERIFIED_REANALYSIS'&&x.value?.scenario===r.scenario&&x.value?.comparison?.rival===rival.rival&&same(x.value?.comparison?.events,c.events)&&x.value?.comparison?.peer===c.peer&&x.value?.comparison?.order===c.order&&same(ids(x.refs),ids(c.refs)));
  }
  for(const c of list(r.commonReturns)){
   const f=list(items.get(c.item)?.findings).find(x=>x.id===c.findingId);
   add(c.item,c.findingId,'EYE_COMMON_REANALYSIS',x=>x.type==='EYE_RECALCULATED_'+c.item&&!!x.value?.eyeId);
   if(f?.value?.eyeId)add(c.eye,f.value.eyeId,'EYE_ORIGINAL_DISCOVERY',x=>subset(ids(x.refs),ids(f.refs)));
  }
  const target=r.kind==='WIN'?'RANK100':'RANK99',operative=list(items.get(target)?.findings).filter(f=>f.type==='COMMON_REANALYZED_'+r.kind+'_RESPONSE'&&list(f.value?.routes).some(q=>q.scenario===r.scenario&&q.state===r.state&&same(ids(q.refs),all)&&same(ids(q.affirmativeRefs),positive)));
  if(operative.length===1)add(target,operative[0].id,'OPERATIVE_ROUTE_OUTPUT',()=>true);
  else if(r.state!=='HELD')defects.push('OPERATIVE_ROUTE_NOT_BOUND');
  try{if(!same(ids(close(all)),all))defects.push('ROUTE_ANCESTRY_NOT_CLOSED');}catch{defects.push('ROUTE_ANCESTRY_UNBOUND');}
  if(r.state==='SUPPORT'&&(!positive.length||r.holds.length||!subset(positive,all)||positive.some(x=>diagnostic.includes(x))))defects.push('AFFIRMATIVE_ROUTE_DEPENDENCY_UNPROVEN');
  if(r.state!=='SUPPORT'&&positive.length)defects.push('HELD_OR_ADVERSE_ROUTE_HAS_AFFIRMATIVE_REFS');
  // Historical ordinal evidence is a separately verified descriptive
  // dependency; it cannot grant present-day affirmative or counter status.
  const historicalDependencies=[];
  for(const m of list(r.historicalMechanism?.findings)){
   const fs=list(items.get('RANK70')?.findings).filter(f=>f.id===m.findingId),f=fs[0];
   let closed=false;try{closed=!!f&&ids(f.refs).length>0&&same(ids(close(f.refs)),ids(f.refs));}catch{}
   if(fs.length!==1||!closed||f.type!=='COMMON_HISTORICAL_ORDINAL_MECHANISM'||f.value?.event!==m.event||f.value?.horse!==horse||f.value?.scenario!==r.scenario||!same(ids(f.refs),ids(m.refs))){defects.push('HISTORICAL_MECHANISM_LINK_UNBOUND');continue;}
   const use={item:'RANK70',findingId:m.findingId,purpose:'HISTORICAL_RESPONSE_MECHANISM',refs:ids(f.refs),affirmativeDependency:false,counterDependency:false,sourceBound:f.value.sourceBound===true};
   historicalDependencies.push(use);trace.get('RANK70').uses.push({routeKey,...use});
  }
  const conditions={mode:r.mode,subjectRole:r.scenario,fieldCoverage:r.field.map(x=>({horse:x.horse,status:x.status,roleCandidates:x.roles})),historicalTemplateEvents:r.globalField.coherentEvents,requiredCommonFindings:requiredFieldItems,fieldReview,independentTransfer:{state:r.independentReview.state,review:r.independentReview.byKind?.find(x=>x.kind===r.kind)??null,tenkaiReview:r.tenkai?.routes?.find(x=>x.kind===r.kind)??null,conditionTransfer:r.conditionTransfer??null}};
  return {routeKey,kind:r.kind,scenario:r.scenario,state:r.state,researchStrength:r.state==='SUPPORT'&&defects.length?'NOT_ESTABLISHED':r.state==='SUPPORT'?'CONDITIONAL_REPORTED_RESPONSE_ONLY':r.state==='COUNTER'||r.state==='MIXED'?'ADVERSE_OR_MIXED_EVIDENCE':'NOT_ESTABLISHED',conditions,dependencyState:defects.length?'HELD':'BOUND_REVIEWED_REFERENCES',defects:ids(defects),dependencies,historicalDependencies,historicalMechanism:r.historicalMechanism??null,affirmativeRefs:defects.length?[]:positive,counterRefs:counter,diagnosticRefs:diagnostic,observedResponses:r.events,observedCounters:r.counter,relevantCounters:r.relevantCounters,uncertainty:ids(r.holds),relative:r.relative.map(x=>({rival:x.rival,state:x.state,commonFindingIds:list(x.common).map(q=>q.commonFindingId),refs:x.refs})),formalGrade:null};
 });
 const coverage=[...trace.values()].map(x=>({...x,findings:list(items.get(x.item)?.findings).map(f=>{let closed=false;try{closed=ids(f.refs).length>0&&same(ids(close(ids(f.refs))),ids(f.refs));}catch{}return {id:f.id,type:f.type,refs:ids(f.refs),closed,routeLinked:x.uses.some(u=>u.findingId===f.id)};}),consumptionState:x.uses.length?'EXPLICIT_ROUTE_FINDING_LINK':'NOT_PROVEN_ROUTE_CONSUMED'}));
 const completeSlots=allItems.every(id=>items.has(id))&&items.size===115;
 const globalHolds=ids([...(!completeSlots?['FULL_115_SLOT_INVENTORY_UNBOUND']:[]),...(coverage.some(x=>x.consumptionState==='NOT_PROVEN_ROUTE_CONSUMED')?['FULL_COMMON_EYE_DEPENDENCY_CLOSURE_UNPROVEN']:[]),...(!issued?['RACE_SCOPE_UNBOUND']:[]),...(review.some(r=>r.defects.length)?['ROUTE_DEPENDENCY_REVIEW_HELD']:[])]);
 return {schema:'REBORN2_CODEX34_SABC_RESEARCH_HANDOFF_3',horse,raceScope:issued?.registry.scope.event??null,allFieldIdentity:issued?.inventory.possible.map(r=>r.horse)??[],axes:axes.map(a=>({axis:a.axis,state:a.evidenceState??a.state,currentApplicability:a.currentApplicability,refs:a.refs,independentVote:false})),routes:review,itemConsumption:coverage,completeSlots,globalHolds,fieldReadiness:'NOT_ATTESTED',stage2Approval:'NOT_APPROVED',candidateGrade:null,formalGrade:null,publicationAllowed:false,persistenceAllowed:false,scope:'EVIDENCE_AND_ROUTE_STRENGTH_HANDOFF_NOT_SABC_DECISION'};
}

// Diagnostic primary analysis reducer. It consumes returned common-item
// claims and re-evaluates scenario-specific evidence; no formal grade policy.
import assert from 'node:assert/strict';
import {checkpointGrid} from './normal-eye-rules.mjs';
import {intervalRelation,uniq,validResponseRank} from './normal-eye-response.mjs';
import {reviewFieldInteractions} from './normal-field-interactions.mjs';
import {prepareFieldInventory,reconcileFieldTemplates,reviewCurrentHypothesis,validateRaceEvidence,bindHistoryToRegistry} from './normal-global-field.mjs';
import {reviewTenkaiIntegration} from './normal-transfer-bridge.mjs';
import {reviewConditionTransfer} from './normal-condition-transfer.mjs';
import {buildRouteDependencyReview,inspectRequiredFieldLinks} from './normal-route-dependencies.mjs';
const arr=x=>Array.isArray(x)?x:[];
const active=x=>!['CANCELLED','EXCLUDED'].includes(x.status);
const state=(s,c)=>s&&c?'MIXED':s?'SUPPORT':c?'COUNTER':'HELD';
const interval=field=>{
 const f=field.filter(active);
 return {min:f.filter(x=>x.status==='ACTIVE'&&x.roles.length===1&&x.roles[0]==='FORWARD').length,max:f.filter(x=>x.status!=='ACTIVE'||!x.roles.length||x.roles.includes('FORWARD')).length,n:f.length,unknown:f.filter(x=>x.status!=='ACTIVE'||!x.roles.length).map(x=>x.horse),refs:uniq(f.flatMap(x=>x.refs??[]))};
};
export function recomputePrimaryAnalysis({horse,field,history,current,claims,items,comparisons,baseline,rosterBound,currentHolds=[],close,refs,emit,pairEvidence=null,eventRegistry=null,raceEvidence=null,historicalReview=[]}){
 const issued=raceEvidence?validateRaceEvidence(raceEvidence,current):null,inventory=issued?.inventory??prepareFieldInventory({field,pairEvidence}),verifiedRegistry=issued?.registry??null;
 const binding=verifiedRegistry?bindHistoryToRegistry({history,horse,current,registry:verifiedRegistry,close}):{valid:history,held:[]};
 const byEvent=new Map(history.map(x=>[x.event,x])),validEvents=new Set(binding.valid.map(x=>x.event)),possible=inventory.possible,own=possible.find(x=>x.horse===horse);
 const fieldRange=interval(possible),holds=uniq([...currentHolds,...(issued?.rejected.length?['PAIR_REGISTRY_MISMATCH']:[]),...(issued?.conflicts.length?['RACE_WIDE_EVIDENCE_CONFLICT']:[]),...(inventory.duplicates.length?['DUPLICATE_ROSTER_ID']:[]),...(!rosterBound?['CURRENT_ROSTER_UNVERIFIED']:[]),...(own?.status!=='ACTIVE'?['SUBJECT_STATUS_UNVERIFIED']:[]),...fieldRange.unknown.map(h=>'FIELD_ROLE_OR_STATUS_UNRESOLVED:'+h)]);
 const priorRANK36=items.has('RANK36')?[...items.get('RANK36').findings]:[];
 if(issued&&items.has('RANK36')){const item=items.get('RANK36');item.findings=[];item.state='HELD';item.reason='VERIFIED_TWO_EVENT_COMPARISON_REQUIRED';}
 const supportedItems=[];
 for(const c of claims){
  const f=items.get(c.commonItem)?.findings.find(x=>x.id===c.commonFindingId);
  assert(f&&f.type==='EYE_RECALCULATED_'+c.commonItem&&f.value&&Array.isArray(f.value.support)&&Array.isArray(f.value.counter),'COMMON_RETURN_NOT_BOUND');
  const eyeFinding=items.get(c.eye)?.findings.find(x=>x.id===f.value.eyeId);
  assert(eyeFinding&&eyeFinding.refs.every(r=>f.refs.includes(r)),'EYE_COMMON_RETURN_CHAIN');
  assert(c.refs.length&&c.refs.every(r=>f.refs.includes(r)),'COMMON_RETURN_DEPENDENCY');
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  if(c.responses.length){
   const matched=f.value.support.find(q=>q.scenario===c.scenario&&eq(q.refs,c.refs)&&eq(q.applicable.filter(e=>!q.responseEvents.length||q.responseEvents.includes(e)),c.responses.map(z=>z.event)));
   assert(matched,'COMMON_RETURN_RESPONSE_SCOPE');
   for(const z of c.responses){const h=byEvent.get(z.event);assert(h&&z.finish===h.finish&&(z.count===undefined||z.count===h.count)&&(z.starterBound===undefined||z.starterBound===h.starterBound)&&(z.status===undefined||z.status===h.status)&&eq(z.holds,matched.holds)&&eq(z.refs,h.responseRefs??h.refs),'COMMON_RESPONSE_CONTENT');}
  }else assert(c.counters.length,'EMPTY_COMMON_CLAIM');
  assert(c.counters.every(q=>f.value.counter.some(z=>eq(q,z))),'COMMON_RETURN_COUNTER_CONTENT');
  supportedItems.push({item:c.commonItem,id:f.id,refs:f.refs});
 }
 const reviewed=[];
 for(const role of ['FORWARD','OTHER']){
  const scenario='ORDINAL_'+role,local=claims.filter(c=>c.scenario===scenario);
  const globalField=reconcileFieldTemplates({horse,role,inventory});
  const interaction=reviewFieldInteractions({horse,role,inventory});
  const hypothesis=reviewCurrentHypothesis({field:possible,horse,role,history,current,comparisons,globalField,eventRegistry,verifiedRegistry,closeHistory:close});
  const interactionFindings=[];
  const indirectVerified=hypothesis.rivals.flatMap(r=>r.indirect.map(x=>({...x,rival:r.rival})));
  const indirectFindings=[];
  // Each validated comparison has its own common finding dependency.
  if(items.has('RANK36'))for(const x of indirectVerified){
   const f=emit('RANK36','COMMON_TWO_EVENT_VERIFIED_REANALYSIS',{scenario,comparison:x},x.refs,['NOT_TRANSITIVE_CURRENT_ORDER'],'CONDITIONAL_HYPOTHESIS');
   if(f&&f.type==='COMMON_TWO_EVENT_VERIFIED_REANALYSIS'&&f.value?.comparison===x&&typeof f.id==='string'&&f.id.length&&f.refs.length&&x.refs.every(r=>f.refs.includes(r)))indirectFindings.push({item:'RANK36',findingId:f.id,comparison:x,refs:f.refs});
  }
  // Operative common analysis of actual pair relationships. Prior EYE
  // claims remain traceable; these findings are used by the same routes.
  if(inventory.evidenceSupplied&&interaction.refs.length){
   const sameRole=interaction.pairs.filter(p=>p.roleOptions[0].some(r=>p.roleOptions[1].includes(r)));
   const adjacent=interaction.pairs.filter(p=>p.adjacent&&p.horses.includes(horse));
   const data=[
    ['RANK65',{scenario,pairs:sameRole,globalTemplates:globalField.templates,currentHypothesis:hypothesis,holds:uniq([...interaction.holds,...globalField.holds])}],
    ['RANK66',{scenario,adjacent,globalTemplates:globalField.templates,currentHypothesis:hypothesis,holds:uniq([...interaction.holds,...globalField.holds]),scope:'ADJACENT_ROLE_CANDIDATES_NOT_ACTUAL_SANDWICH'}],
    ['RANK69',{scenario,forwardPairs:interaction.forwardPairs,observedPairResponses:interaction.pairs.filter(p=>p.history.length),globalTemplates:globalField.templates,currentHypothesis:hypothesis,holds:uniq([...interaction.holds,...globalField.holds]),scope:'NO_PHYSICAL_PACE_PREDICTION'}],
    ['RANK70',{scenario,pairs:interaction.pairs.map(p=>({horses:p.horses,history:p.history,holds:p.holds})),globalTemplates:globalField.templates,currentHypothesis:hypothesis,holds:uniq([...interaction.holds,...globalField.holds]),scope:'NO_DETERMINISTIC_CURRENT_ORDER'}]
   ];
   for(const [id,value] of data)if(items.has(id)){
    const f=emit(id,'COMMON_PAIR_REANALYSIS_'+id,value,refs(interaction.refs,globalField.refs,hypothesis.refs),['OBSERVED_RELATIONS_NOT_SIMULTANEOUS_TACTICAL_PROOF'],'CONDITIONAL_HYPOTHESIS');
    if(f)interactionFindings.push({item:id,findingId:f.id,refs:f.refs});
   }
  }
  const historicalAdverse=historicalReview.filter(z=>z.state==='HISTORICAL_COUNTER'&&(!z.role||z.role===role)&&z.holds.length);
  const sourcePaths=baseline.filter(p=>p.scenario===scenario);
  const supportEvents=uniq([...sourcePaths.flatMap(p=>arr(p.events).map(x=>x.event)),...local.flatMap(c=>c.responses.map(x=>x.event))]);
  const candidateEvents=uniq([...supportEvents,...sourcePaths.flatMap(p=>arr(p.counter).map(x=>x.event)),...local.flatMap(c=>c.counters.flatMap(q=>arr(q.responseEvents??q.events??[q.newer,q.older]).filter(Boolean)))]);
  const missingEvents=candidateEvents.filter(id=>!byEvent.has(id));
  const eventReview=[];
  for(const event of candidateEvents){
   const z=byEvent.get(event);if(!z)continue;
   const c=local.filter(q=>q.responses.some(r=>r.event===event)),rs=c.flatMap(q=>q.responses.filter(r=>r.event===event));
   const profile=z.profile?interval(z.profile):null;
   const grid=checkpointGrid(z),contextMatch=Object.keys(current.context).length>0&&Object.keys(current.context).every(k=>current.context[k]!=null&&z.context[k]===current.context[k])&&z.venue===current.venue;
   const relation=intervalRelation(fieldRange,profile);
   const template=globalField.templates.find(t=>t.event===event&&t.state==='COHERENT_HISTORICAL_TEMPLATE');
   const witness=template?.assignments.find(r=>r.horse===horse);
   const templateBound=!!witness&&template.grid===grid&&template.count===z.count&&witness.finish===z.finish&&witness.role===z.role&&JSON.stringify(witness.positions)===JSON.stringify(z.positions);
   const er=uniq([...(!validEvents.has(event)?['RESPONSE_HISTORY_REGISTRY_MISMATCH']:[]),...(!templateBound?['RESPONSE_GLOBAL_TEMPLATE_NOT_BOUND']:[]),...(!grid?['CHECKPOINT_GRID_OR_STARTER_COUNT_UNBOUND']:[]),...(z.role!==role||!own?.roles.includes(role)?['SUBJECT_ROLE_UNBOUND']:[]),...(!contextMatch?['CURRENT_CONTEXT_NOT_EXACT']:[]),...(relation!=='OVERLAP'?['HISTORICAL_FIELD_COMPOSITION_'+relation]:[]),...rs.flatMap(r=>r.holds)]);
   eventReview.push({event,finish:z.finish,count:z.count,starterBound:z.starterBound,status:z.status,grid,role,contextMatch,composition:relation,templateBound,holds:uniq([...er,...(!validResponseRank(z)?['INVALID_RESPONSE_RANK']:[])]),commonItems:c.map(q=>q.commonItem),refs:close(refs(z.responseRefs??z.refs,z.contextRefs,profile?.refs,template?.refs,current.refs,c.map(q=>q.refs)))});
  }
  // Re-evaluate each possible rival using only actual comparisons relevant
  // to the observed response role and exact-context event. No inferred order
  // from opponent's later performance or EYE membership.
  const relative=possible.filter(q=>q.horse!==horse).map(q=>{
   const original=comparisons.find(c=>c.rival===q.horse);
   const conflictEvents=new Set(globalField.conflictLedger.map(g=>g.event));
   const direct=arr(hypothesis.rivals.find(r=>r.rival===q.horse)?.direct).filter(d=>eventReview.some(z=>z.event===d.event&&z.contextMatch&&!z.holds.length));
   const common=indirectFindings.filter(f=>f.comparison.rival===q.horse&&eventReview.some(z=>z.event===f.comparison.events[0]&&z.contextMatch&&!z.holds.length)).map(f=>({...f.comparison,commonFindingId:f.findingId,refs:f.refs}));
   const all=[...direct,...common],s=all.some(d=>d.order==='SUPPORT'),c=all.some(d=>d.order==='COUNTER');
   return {rival:q.horse,status:q.status,roles:q.roles,state:q.status!=='ACTIVE'||!q.roles.length?'HELD':state(s,c),historicalState:original?.historicalState??original?.state??'HELD',direct,common,refs:close(refs(q.refs,all.map(d=>d.refs)))};
  });
  const counters=local.flatMap(c=>c.counters.map(q=>({...q,commonItem:c.commonItem})));
  // Independent-history transfer adjudication: review every actual response
  // and its competing field rather than demand a prior meeting with today's
  // entire field. This does not claim a forecast of pace from ordinal ranks.
  const independentReview=reviewIndependentTransfer({horse,role,history:binding.valid,field:possible,fieldRange,hypothesis,eventReview,relative,indirectFindings,historicalAdverse,counters,verifiedRegistry,issued,current,close,refs});
  const tenkai=reviewTenkaiIntegration({issued,current,horse,role,history:binding.valid,indirectFindings,field:possible});
  const conditionTransfer=reviewConditionTransfer({issued,current,horse,role,history:binding.valid,indirectFindings});
  // A named rival's observed relative-order changes are a mechanism of
  // the past response, not a current ordering claim. Keep these links
  // separate from affirmative and adverse current route dependencies.
  const ordinalLedger=arr(conditionTransfer.tenkai06?.ledger).filter(m=>m.horse===horse&&m.state==='OBSERVED_ORDINAL_MECHANISM'&&binding.valid.some(z=>z.event===m.event&&z.role===role));
  const mechanismFindings=[];
  for(const m of ordinalLedger){
   const value={scenario,event:m.event,horse,checkpointRank:m.checkpointRank,grid:m.grid,finish:m.finish,netGain:m.netGain,gained:m.gained,lost:m.lost,keptAhead:m.keptAhead,keptBehind:m.keptBehind,currentRivalsNotObserved:m.currentRivalsNotObserved,claims:m.claims,sourceBound:m.sourceBound,scope:'HISTORICAL_ORDINAL_RESPONSE_NOT_CURRENT_ABILITY'};
   if(items.has('RANK70')){
    const f=emit('RANK70','COMMON_HISTORICAL_ORDINAL_MECHANISM',value,m.refs,['CURRENT_TRANSFER_UNPROVEN',...(!m.sourceBound?['INDEPENDENT_SOURCE_STARTER_COUNT_UNBOUND']:[])],'CONDITIONAL_HYPOTHESIS');
    if(f&&f.type==='COMMON_HISTORICAL_ORDINAL_MECHANISM'&&f.value===value&&m.refs.every(r=>f.refs.includes(r)))mechanismFindings.push({item:'RANK70',findingId:f.id,event:m.event,refs:f.refs,sourceBound:m.sourceBound});
   }
  }


  for(const kind of ['WIN','PLACE']){
   const qualifies=z=>validResponseRank(z)&&(kind==='WIN'?z.finish===1:z.finish<=3);
   const applicable=eventReview.filter(z=>!z.holds.length),positive=applicable.filter(z=>qualifies(z)&&supportEvents.includes(z.event)),negative=applicable.filter(z=>validResponseRank(z)&&!qualifies(z));
   const grids=uniq(positive.map(z=>z.grid));
   const repeated=grids.some(g=>new Set(positive.filter(z=>z.grid===g).map(z=>z.event)).size>=2);
   const inherited=baseline.filter(p=>p.scenario===scenario&&p.kind===kind&&['COUNTER','MIXED'].includes(p.state));
   // Unknown relevance stays held. Counter discovery is not automatically
   // a counter of finishing position; use actual event outcome for the kind.
   const relevantCounters=counters.filter(q=>arr(q.responseEvents??q.events).some(id=>negative.some(z=>z.event===id)));
   const unresolvedCounters=counters.filter(q=>!relevantCounters.includes(q));
   const ahead=relative.filter(r=>['COUNTER','MIXED'].includes(r.state));
   const adverse=negative.length>0||relevantCounters.length>0||inherited.length>0||(kind==='WIN'&&ahead.length>0);
   const unresolved=relative.filter(r=>r.state==='HELD');
   const routeHolds=uniq([...holds,...interaction.holds,...globalField.holds,...hypothesis.holds,...(!globalField.coherentEvents.length?[...independentReview.byKind.find(r=>r.kind===kind).holds,...conditionTransfer.routes.find(r=>r.kind===kind).holds]:[]),...(inspectRequiredFieldLinks({links:interactionFindings,items,scenario,close}).state!=='BOUND'?['COMMON_FIELD_REANALYSIS_NOT_BOUND']:[]),...historicalAdverse.map(z=>'HISTORICAL_COUNTER_APPLICABILITY_UNRESOLVED:'+z.responseEvent),...missingEvents.map(id=>'RESPONSE_EVENT_UNBOUND:'+id),...(!own?.roles.includes(role)?['SUBJECT_ROLE_NOT_SUPPORTED']:[]),...unresolved.map(r=>'RIVAL_COMPARISON_UNRESOLVED:'+r.rival),...unresolvedCounters.map(()=> 'EYE_COUNTER_RELEVANCE_UNRESOLVED'),...eventReview.filter(z=>z.holds.length&&(!validResponseRank(z)||!qualifies(z))).map(z=>'ADVERSE_RESPONSE_APPLICABILITY_UNRESOLVED:'+z.event),...(!repeated&&!adverse?['REPEATED_COMPARABLE_RESPONSE_NOT_ESTABLISHED']:[])]);
   const historicalMechanism={state:'HISTORICAL_REVIEW_ONLY',kind,observations:ordinalLedger.map(m=>({event:m.event,checkpointRank:m.checkpointRank,finish:m.finish,sourceBound:m.sourceBound,claim:m.claims.find(c=>c.kind===kind),reversedRivals:m.gained.filter(q=>q.currentRival).map(q=>q.horse),maintainedAhead:m.keptAhead.filter(q=>q.currentRival).map(q=>q.horse),lostRivals:m.lost.filter(q=>q.currentRival).map(q=>q.horse),unobservedRivals:m.currentRivalsNotObserved,findingId:mechanismFindings.find(f=>f.event===m.event)?.findingId??null})),findings:mechanismFindings,applicability:'HELD_CURRENT_TRANSFER_NOT_ESTABLISHED',affirmativeRefs:[],currentCounterRefs:[]};
   const routeState=routeHolds.length?'HELD':state(repeated,adverse);
   // Decision dependencies can include adverse and held facts; never use
   // their union as an affirmative dependency set for current ability.
   const affirmativeRefs=routeState==='SUPPORT'?close(refs(current.refs,positive.map(z=>z.refs),relative.filter(r=>r.state==='SUPPORT').map(r=>r.refs),interactionFindings.map(f=>f.refs))):[];
   reviewed.push({kind,scenario,mode:'COMMON_REANALYSIS_RESPONSE',state:routeState,events:positive,counter:negative,holds:routeHolds,field:possible,relative,interaction,globalField,hypothesis,independentReview,tenkai,conditionTransfer,historicalMechanism,affirmativeRefs,diagnosticRefs:uniq([...inventory.diagnosticRefs,...(issued?.diagnosticRefs??[]),...(issued?.rejected??[]).flatMap(x=>arr(x.original?.refs)),...binding.held.flatMap(x=>arr(x.original?.refs))]),counterRefs:close(refs(negative.map(z=>z.refs),relevantCounters.map(z=>z.refs),inherited.map(z=>z.refs),relative.filter(r=>['COUNTER','MIXED'].includes(r.state)).flatMap(r=>[...r.direct,...r.common].filter(d=>d.order==='COUNTER').map(d=>d.refs)))),indirectFindings,interactionFindings,historicalAdverse,commonReturns:local.map(c=>({item:c.commonItem,findingId:c.commonFindingId,eye:c.eye})),unresolvedCounters,relevantCounters,fieldProfileComparisons:eventReview.map(z=>({event:z.event,state:z.composition,holds:z.holds,refs:z.refs})),refs:close(refs(current.refs,fieldRange.refs,interaction.refs,globalField.refs,hypothesis.refs,interactionFindings.map(f=>f.refs),historicalAdverse.map(z=>z.refs),eventReview.map(z=>z.refs),relative.map(z=>z.refs),inherited.map(p=>p.refs),counters.map(q=>q.refs))),gradeEligible:false,scope:'DIAGNOSTIC_CONDITIONAL_NOT_FORMAL_GRADE'});
  }
 }
 const winPaths=reviewed.filter(p=>p.kind==='WIN'&&p.state==='SUPPORT'),placePaths=reviewed.filter(p=>p.kind==='PLACE'&&p.state==='SUPPORT'),counterPaths=reviewed.filter(p=>['MIXED','COUNTER'].includes(p.state));
 const matched=reviewed.filter(p=>p.kind==='PLACE').flatMap(p=>p.events),adverse=reviewed.filter(p=>p.kind==='PLACE').flatMap(p=>p.counter);
 const applicableRoutes=reviewed.filter(p=>own?.roles.includes(p.scenario.slice(8)));
 const rel=applicableRoutes.flatMap(p=>p.relative);
 const relative=possible.filter(x=>x.horse!==horse).map(x=>{
  const scenarioReview=applicableRoutes.filter(p=>p.kind==='PLACE').map(p=>({scenario:p.scenario,...p.relative.find(r=>r.rival===x.horse)}));
  const states=scenarioReview.map(r=>r.state),historical=comparisons.find(c=>c.rival===x.horse);
  return {rival:x.horse,status:x.status,strictState:'HELD',reportedState:x.status!=='ACTIVE'||!states.length||states.includes('HELD')?'HELD':state(states.some(s=>['SUPPORT','MIXED'].includes(s)),states.some(s=>['COUNTER','MIXED'].includes(s))),historicalState:historical?.historicalState??historical?.state??'HELD',scenarioReview,refs:close(refs(x.refs,scenarioReview.map(r=>r.refs)))};
 });
 const ax=(axis,s,rs,reason)=>({axis,state:s,evidenceState:s,refs:close(refs(rs)),reason});
 const axes=[
 ax('A',state(new Set(matched.map(z=>z.event)).size>=2,adverse.length>0),[matched.map(z=>z.refs),adverse.map(z=>z.refs)],'REVIEWED_COMPARABLE_RESPONSE_AND_COUNTER'),
 ax('B',holds.length?'HELD':matched.some(z=>z.contextMatch)?'SUPPORT':'HELD',reviewed.map(p=>p.refs),'EXACT_CONTEXT_AND_DECLARATION_APPLICABILITY'),
 ax('C',rel.some(r=>r.state==='HELD')?'HELD':state(rel.some(r=>['SUPPORT','MIXED'].includes(r.state)),rel.some(r=>['COUNTER','MIXED'].includes(r.state))),rel.map(r=>r.refs),'SCENARIO_SPECIFIC_ALL_RIVAL_COMPARISON'),
 ax('D',state(winPaths.length>0||placePaths.length>0,counterPaths.length>0),reviewed.map(p=>p.refs),'RECOMPUTED_RESPONSE_PATH_AND_FIELD_CONDITIONS'),
 ax('E',!claims.length?'HELD':state(claims.some(c=>c.responses.some(z=>!z.holds.length)),claims.some(c=>c.counters.length)),supportedItems.map(x=>x.refs),'COMMON_REANALYSIS_SUPPORT_COUNTER_AND_HOLDS_NOT_EXTRA_VOTE')];
 // Evidence-level support is not a vote for current ability. A held
 // route cannot be overridden by five supportive local observations.
 const supported=reviewed.filter(p=>p.state==='SUPPORT');
 const synthesis={state:supported.length?'CONDITIONAL_REPORTED_PERFORMANCE_SUPPORT':'HELD',supportedRoutes:supported.map(p=>({kind:p.kind,scenario:p.scenario})),heldRoutes:reviewed.filter(p=>p.state==='HELD').map(p=>({kind:p.kind,scenario:p.scenario,holds:p.holds})),counterRoutes:reviewed.filter(p=>['MIXED','COUNTER'].includes(p.state)).map(p=>({kind:p.kind,scenario:p.scenario,state:p.state})),formalGrade:null,fieldFeasibility:!inventory.evidenceSupplied?'HELD_PAIR_INPUT_NOT_SUPPLIED':supported.length?'HISTORICAL_TEMPLATE_BOUND_NOT_CURRENT_CERTIFIED':'HELD',allRouteHolds:uniq(reviewed.flatMap(p=>p.holds)),scope:'ROUTE_CONJUNCTION_NOT_AXIS_VOTE'};
 for(const a of axes){a.currentApplicability=a.axis==='D'?(supported.length?'CONDITIONAL_ROUTE_EXISTS_NOT_CERTIFIED':'HELD_NO_SUPPORTED_CURRENT_ROUTE'):'LOCAL_EVIDENCE_NOT_CURRENT_ADJUDICATION';a.scope='INDIVIDUAL_EVIDENCE_NOT_OVERALL_ABILITY';}
 // Replace the operative route items rather than append a contradictory
 // path claim. Retain prior item contents in caller's baseline snapshot.
 for(const [item,kind,paths] of [['RANK99','PLACE',placePaths],['RANK100','WIN',winPaths]]){
  const i=items.get(item);i.findings=[];i.state='HELD';i.reason='RECOMPUTED_CURRENT_RESPONSE_HELD';
  const routes=reviewed.filter(p=>p.kind===kind);
  if(routes.some(p=>p.state!=='HELD'))emit(item,'COMMON_REANALYZED_'+kind+'_RESPONSE',{paths,routes},routes.map(p=>p.refs),['CONDITIONAL_RESEARCH_NOT_GRADE'],'CONDITIONAL_HYPOTHESIS');
 }
 const dependencyReview=buildRouteDependencyReview({horse,items,routes:reviewed,axes,close,refs,issued});
 return {axes,synthesis,dependencyReview,raceEvidence:issued,priorRANK36,winPaths,placePaths,counterPaths,routes:reviewed,relative,field:possible,fieldRange,holds,commonReturns:supportedItems,currentAbility:winPaths.length||placePaths.length?'CONDITIONAL_REPORTED_PERFORMANCE_SUPPORT':'HELD',formalGrade:null,scope:'PRIMARY_PRIVATE_RESEARCH_ANALYSIS_NOT_ADOPTED_SABC'};
}

export function reviewIndependentTransfer({horse,role,history,field,fieldRange,hypothesis,eventReview,relative,indirectFindings,historicalAdverse,counters,verifiedRegistry,issued,current,close,refs}){
 const holds=[],responses=[];
 if(!verifiedRegistry||!issued)holds.push('INDEPENDENT_EVENT_REGISTRY_NOT_ISSUED');
 // Historical field profiles are measured from each rival's earlier
 // observed roles; they do not identify a physical current pace.
 for(const h of history.filter(z=>z.role===role)){
  const q=eventReview.find(z=>z.event===h.event);
  const profileComplete=Array.isArray(h.profile)&&h.profile.filter(active).length===h.count&&new Set(h.profile.map(x=>x.horse)).size===h.profile.length&&h.profile.some(x=>x.horse===horse);
  const p=profileComplete?interval(h.profile):null,relation=intervalRelation(fieldRange,p);
  const contextMatch=Object.keys(current.context).length>0&&Object.keys(current.context).every(k=>current.context[k]!=null&&h.context?.[k]===current.context[k])&&current.venue===h.venue;
  const grid=checkpointGrid(h);
  const comparable=!!grid&&contextMatch&&validResponseRank(h)&&relation==='OVERLAP';
  const refsFor=close(refs(h.refs,h.responseRefs,h.contextRefs,p?.refs));
  const holdsFor=uniq([...(!contextMatch?['EXACT_CONTEXT_UNBOUND']:[]),...(!grid?['CHECKPOINT_UNBOUND']:[]),...(relation!=='OVERLAP'?['COMPETITOR_PROFILE_'+relation]:[]),...(!validResponseRank(h)?['RANK_UNBOUND']:[]),...(!profileComplete?['PRIOR_COMPETITOR_PROFILE_INCOMPLETE']:[]),...(!q?['COMMON_RESPONSE_NOT_BOUND']:[])]);
  responses.push({event:h.event,finish:h.finish,grid,profileRelation:relation,contextMatch,state:!comparable||holdsFor.length?'HELD':h.finish<=3?'OBSERVED_CONDITIONAL_SUPPORT':'OBSERVED_CONDITIONAL_COUNTER',holds:holdsFor,refs:refsFor});
 }
 const individuals=hypothesis.alternative.individualResponses.map(x=>({horse:x.horse,roles:field.find(h=>h.horse===x.horse)?.roles??[],events:uniq(x.observations.map(r=>r.event)),observations:x.observations,held:!x.observations.length}));
 const rivalReview=hypothesis.rivals.map(r=>{
  const common=indirectFindings.filter(f=>f.comparison.rival===r.rival);
  const comparisons=[...r.direct,...common.map(f=>({...f.comparison,findingId:f.findingId}))];
  return {rival:r.rival,state:!comparisons.length?'HELD':state(comparisons.some(d=>d.order==='SUPPORT'),comparisons.some(d=>d.order==='COUNTER')),comparisons,heldAlternatives:[...r.directReviews,...r.indirectReviews].filter(d=>d.state==='HELD').map(d=>d.reason),refs:close(refs(comparisons.map(d=>d.refs)))};
 });
 const support=responses.filter(r=>r.state==='OBSERVED_CONDITIONAL_SUPPORT'),counter=responses.filter(r=>r.state==='OBSERVED_CONDITIONAL_COUNTER');
 if(new Set(support.map(r=>r.event)).size<2)holds.push('REPEATED_INDEPENDENT_COMPETITIVE_RESPONSE_UNBOUND');
 if(individuals.some(x=>x.held))holds.push('INDIVIDUAL_COMPARABLE_RESPONSE_UNBOUND');
 if(rivalReview.some(r=>r.state==='HELD'))holds.push('RELATIVE_COMPETITION_UNBOUND');
 if(rivalReview.some(r=>r.heldAlternatives.length))holds.push('RELATIVE_ALTERNATIVE_UNRESOLVED');
 if(responses.some(r=>r.state==='HELD'))holds.push('PAST_RESPONSE_APPLICABILITY_UNRESOLVED');
 if(historicalAdverse.length||counters.length)holds.push('RELATED_COUNTER_REVIEW_REQUIRED');
 // The present graph supplies ordinal and role observations, not an
 // independently established simultaneous competitive-transfer mechanism.
 // Do not convert profile overlap or pair rank direction into that proof.
 holds.push('SIMULTANEOUS_COMPETITIVE_TRANSFER_MECHANISM_UNPROVEN');
 const adverse=counter.length>0||rivalReview.some(r=>['COUNTER','MIXED'].includes(r.state));
 const byKind=['WIN','PLACE'].map(kind=>{const eligible=responses.filter(r=>r.state!=='HELD'),success=eligible.filter(r=>kind==='WIN'?r.finish===1:r.finish<=3),failure=eligible.filter(r=>kind==='WIN'?r.finish!==1:r.finish>3);return {kind,state:'HELD',observedSuccess:success,observedCounter:failure,unresolved:responses.filter(r=>r.state==='HELD'),holds:uniq([...holds,...(!success.length?['NO_COMPARABLE_OBSERVED_RESPONSE_FOR_KIND']:[]),...(failure.length?['OBSERVED_RESPONSE_COUNTER_APPLICABILITY_REVIEW']:[])]),counterRefs:close(refs(failure.map(r=>r.refs))),affirmativeRefs:[],scope:'OBSERVATIONS_NOT_SIMULTANEOUS_TRANSFER'};});
 return {state:'HELD',byKind,evidenceState:state(support.length>0,adverse),support,counter,responses,individuals,rivalReview,holds:uniq(holds),affirmativeRefs:[],counterRefs:close(refs(counter.map(r=>r.refs),rivalReview.flatMap(r=>r.comparisons.filter(d=>d.order==='COUNTER').map(d=>d.refs)))),scope:'INDEPENDENT_HISTORY_COMPETITIVE_RESPONSE_REVIEW_NOT_CURRENT_CERTIFICATION'};
}

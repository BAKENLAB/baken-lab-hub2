// SABC02 research only. No grade issuance, source admission, persistence or ranking.
import {isDeepStrictEqual as eq} from 'node:util';
export const BASE='d3a2ef3b2d0c0d17d085155de88fa490c1ff57f2';
const arr=x=>Array.isArray(x)?x:[];
const ids=x=>[...new Set(arr(x).filter(v=>typeof v==='string'&&v.length))].sort();
const subset=(a,b)=>a.every(x=>b.includes(x));
const refsEqual=(a,b)=>eq(ids(a),ids(b));
const itemIDs=[...Array.from({length:100},(_,i)=>'RANK'+String(i+1).padStart(2,'0')),...Array.from({length:15},(_,i)=>'EYE'+String(i+1).padStart(2,'0'))];
const key=r=>r.kind+'|'+r.scenario;
export const T='SUPPORTED', F='REFUTED', U='UNRESOLVED';
const tri=x=>[T,F,U].includes(x)?x:U;
export const and=(...a)=>a.some(x=>tri(x)===F)?F:a.length&&a.every(x=>tri(x)===T)?T:U;
export const or=(...a)=>a.some(x=>tri(x)===T)?T:a.length&&a.every(x=>tri(x)===F)?F:U;
// Claim-specific materiality. A missing or unreviewed impact is NOT a refutation.
// Invariance must be independently established in the upstream verifier, not a boolean from raw data.
export function unknownImpact({dependency,admissibleAlternatives,invarianceReview}={}){
 if(dependency===F&&invarianceReview===T)return 'NONMATERIAL_PROVEN';
 if(dependency===T&&admissibleAlternatives===T&&invarianceReview===F)return 'MATERIAL';
 if(admissibleAlternatives===T&&invarianceReview===T)return 'NONMATERIAL_PROVEN';
 return 'IMPACT_UNRESOLVED';
}
// Technical logic over reviewed claim states only; not a race input or authorization.
// An affirmative blocker must target a necessary premise; failure to prove support is not a blocker.
export function routeCriterion(p={}){
 const core=and(p.pastAbility,p.currentApplicability,p.relativeConnection,p.mechanism,p.feasibility,p.noUnresolvedBlockingCounter,p.essentialUnknownBound);
 return {upper:and(core,p.upperReach),win:and(core,p.winReach,p.competitiveWinQuality),strongWin:and(core,p.winReach,p.competitiveWinQuality,p.strongRelativeSuperiority,p.principalPlausible,p.alternativeResilience),limitedUpper:and(core,p.upperReach,p.limitedWinQuality),affirmativeBlock:and(p.affirmativeCounter,p.counterTargetsNecessaryPremise,p.counterCurrentApplicability,p.noSurvivingRepair)};
}
// Owner-reviewable logical specification. No numeric score, quota or vote.
// coverage=review of plausible scenario set, not number of recorded modes.
export function boundaryFormula({paths=[],wholeField=U,essentialIntegrity=U,coverage=U,globalUnknownBound=U,globalCounterClear=U}={}){
 const p=arr(paths).map(routeCriterion),global=and(wholeField,essentialIntegrity,globalUnknownBound,globalCounterClear); // clear of unresolved judgment-wide contradiction, not absence of disadvantage
 const strong=or(...p.map(x=>x.strongWin)),win=or(...p.map(x=>x.win)),upper=or(...p.map(x=>x.upper)),limited=or(...p.map(x=>x.limitedUpper));
 const allAffirmativeBlocked=p.length?and(...p.map(x=>x.affirmativeBlock)):U;
 const noSurvivingUpper=upper===T?F:upper===F?T:U;
 // S can be a single principal path with independently reviewed alternative resilience.
 // B can include conditional victory; limitedWinQuality must be affirmative, not absent A/S proof.
 // C needs coverage and affirmative blocked upper paths, not failure to show a winner.
 const noCompetitiveWin=win===T?F:win===F?T:U;
 const conflicts=p.some(x=>(x.win===T&&x.limitedUpper===T)||(x.upper===T&&x.affirmativeBlock===T));
 // Different routes can be strong and limited without contradiction. B must not hide a competitive A route.
 const states=conflicts?{S:U,A:U,B:U,C:U}:{S:and(global,coverage,strong),A:and(global,win),B:and(global,limited,noCompetitiveWin),C:and(global,coverage,noSurvivingUpper,allAffirmativeBlocked)};
 return {...states,boundaryConflict:conflicts,scope:'PROPOSED_CRITERIA_LOGIC_ONLY',candidateGrade:null,formalGrade:null};
}
function find(index,item,id){return arr(index.get(item)?.findings).find(f=>f?.id===id);}
function localReview(primary,items,horse){
 const rows=items instanceof Map?[...items].map(([item,v])=>({...v,item})):arr(items);
 const index=new Map(rows.map(i=>[i?.item,i]));
 const holds=[];
 if(primary?.scope!=='PRIMARY_PRIVATE_RESEARCH_ANALYSIS_NOT_ADOPTED_SABC'||primary?.formalGrade!==null)holds.push('PRIMARY_CONTRACT_UNVERIFIED');
 if(rows.length!==115||index.size!==115||!itemIDs.every(i=>index.has(i)))holds.push('FULL_115_ITEM_COVERAGE_UNVERIFIED');
 const axes=arr(primary?.axes);if(!eq(axes.map(x=>x.axis),['A','B','C','D','E'])||axes.some(x=>!['SUPPORT','COUNTER','MIXED','HELD','UNKNOWN','NEUTRAL','NOT_APPLICABLE'].includes(x.state)))holds.push('FIVE_AXES_UNVERIFIED');
 const routes=arr(primary?.routes),routeKeys=routes.map(key);if(!routes.length||new Set(routeKeys).size!==routes.length)holds.push('ROUTE_INVENTORY_UNVERIFIED');
 const trace=new Map(itemIDs.map(i=>[i,{item:i,state:index.get(i)?.state??'MISSING',uses:[]}]));
 const use=(item,f,why)=>{if(f)trace.get(item)?.uses.push({findingId:f.id,refs:ids(f.refs),why});};
 const local=routes.map(r=>{
  const problems=[],a=ids(r.affirmativeRefs),d=ids(r.diagnosticRefs),all=ids(r.refs),rh=ids(r.holds);
  const isSupport=r.state==='SUPPORT',target=r.kind==='WIN'?'RANK100':r.kind==='PLACE'?'RANK99':null;
  if(!target||!['SUPPORT','COUNTER','MIXED','HELD','NEUTRAL'].includes(r.state))problems.push('ROUTE_SHAPE');
  if(a.some(x=>d.includes(x))||!subset(a,all)||(!isSupport&&a.length)||(isSupport&&(!a.length||rh.length)))problems.push('AFFIRMATIVE_CLOSURE');
  const operative=arr(index.get(target)?.findings).find(f=>f?.type==='COMMON_REANALYZED_'+r.kind+'_RESPONSE'&&arr(f.value?.routes).some(q=>q===r||eq(q,r)));
  if(r.state!=='HELD'&&!operative)problems.push('OPERATIVE_ROUTE_UNBOUND');
  if(operative){if(!subset(all,ids(operative.refs)))problems.push('OPERATIVE_ROUTE_REFS_UNBOUND');use(target,operative,'OPERATIVE_ROUTE');}
  const interaction=arr(r.interactionFindings).map(q=>{const f=find(index,q.item,q.findingId);const valid=!!f&&f.type==='COMMON_PAIR_REANALYSIS_'+q.item&&f.value?.scenario===r.scenario&&refsEqual(f.refs,q.refs)&&subset(ids(f.refs),all);if(!valid)problems.push('FIELD_FINDING_UNBOUND:'+q.item);else use(q.item,f,'SCENARIO_FIELD');return {item:q.item,id:q.findingId,valid};});
  if(isSupport&&['RANK65','RANK66','RANK69','RANK70'].some(i=>!interaction.some(q=>q.item===i&&q.valid)))problems.push('FIELD_FINDINGS_INCOMPLETE');
  const indirect=[];
  for(const rel of arr(r.relative))for(const c of arr(rel.common)){
   const q=arr(r.indirectFindings).find(q=>q.findingId===c.commonFindingId&&q.item==='RANK36');const f=find(index,'RANK36',c.commonFindingId);
   // The relative entry is the verified comparison with only finding ID and closed refs added.
   const {commonFindingId,...rest}=c;const expected=q?{...q.comparison,refs:q.refs}:null;
   const valid=!!q&&!!f&&f.type==='COMMON_TWO_EVENT_VERIFIED_REANALYSIS'&&f.value?.scenario===r.scenario&&eq(f.value?.comparison,q.comparison)&&eq(rest,expected)&&q.comparison.rival===rel.rival&&refsEqual(f.refs,q.refs)&&refsEqual(c.refs,q.refs)&&subset(ids(q.comparison.refs),ids(f.refs))&&subset(ids(f.refs),all)&&(!isSupport||c.order!=='SUPPORT'||subset(ids(f.refs),a));
   indirect.push({rival:rel.rival,findingId:c.commonFindingId,valid,order:c.order});if(!valid)problems.push('RANK36_OPERATIVE_LINK_UNBOUND:'+rel.rival);else use('RANK36',f,'OPERATIVE_RELATIVE');
  }
  const eye=arr(r.commonReturns).map(q=>{const f=find(index,q.item,q.findingId),e=find(index,q.eye,f?.value?.eyeId);const valid=!!f&&!!e&&f.type==='EYE_RECALCULATED_'+q.item&&[...arr(f.value?.support),...arr(f.value?.counter)].some(s=>s.scenario===r.scenario);const bound=!!valid&&ids(e.refs).length>0&&subset(ids(e.refs),ids(f.refs))&&subset(ids(f.refs),all);if(!bound)problems.push('EYE_RETURN_UNBOUND:'+q.eye);else{use(q.item,f,'EYE_COMMON_RETURN');use(q.eye,e,'EYE_REANALYSIS');}return {eye:q.eye,item:q.item,id:q.findingId,valid:bound,independentVote:false};});
  const rivals=arr(r.relative),expected=arr(primary?.field).filter(x=>x.horse!==horse).map(x=>x.horse).sort();
  if(isSupport&&(!expected.length||!eq(rivals.map(x=>x.rival).sort(),expected)||rivals.some(x=>x.state==='HELD')))problems.push('RIVAL_COVERAGE_UNBOUND');
  // Only historical conditional support. Neither a co-race template nor an indirect relation certifies current superiority.
  const localSupport=isSupport&&!problems.length;
  return {key:key(r),kind:r.kind,scenario:r.scenario,state:r.state,localSupport,refs:all,affirmativeRefs:localSupport?a:[],counterRefs:ids(r.counterRefs),diagnosticRefs:d,holds:rh,problems:ids(problems),interaction,indirect,eye,relative:rivals.map(x=>({rival:x.rival,state:x.state,direct:arr(x.direct).length,indirect:arr(x.common).length})),templateEvents:ids(r.globalField?.coherentEvents),independentTransfer:r.independentReview?.state??'UNKNOWN',counterScope:r.counterRefs?.length?'ROUTE_EVIDENCE_ONLY_NOT_GLOBAL_BLOCK':'NO_AFFIRMATIVE_BLOCK_ESTABLISHED',strength:'HISTORICAL_CONDITIONAL_ONLY',unknownImpact:rh.length?'IMPACT_UNRESOLVED':'CURRENT_SCENARIO_SENSITIVITY_UNVERIFIED'};
 });
 if(local.some(r=>r.problems.length))holds.push('ROUTE_DEPENDENCY_AUDIT_FAILED');
 holds.push(...ids(primary?.holds));
 return {horse,axes:axes.map(a=>({axis:a.axis,state:a.state,refs:ids(a.refs),independentVote:false})),local,holds:ids(holds),itemConsumption:[...trace.values()].map(t=>({...t,consumptionState:t.uses.length?'DEPENDENCY_REVIEWED_NOT_ALL_CONSUMPTION':'NOT_PROVEN_CONSUMED'}))};
}
// No caller assertion of admission can grant readiness. Whole-field evidence identity is checked only in memory.
// validateRaceEvidence must be the pinned upstream native verifier; even successful check is not source approval.
export function reviewWholeField({runners=[],current,validateRaceEvidence}={}){
 const input=arr(runners),results=input.map(r=>localReview(r.primary,r.items,r.horse));
 const shared=input[0]?.primary?.raceEvidence,roster=arr(shared?.inventory?.possible).map(r=>r.horse).sort();
 const holds=[];let issued=false;
 if(shared&&typeof validateRaceEvidence==='function')try{issued=validateRaceEvidence(shared,current)===shared;}catch{}
 if(!issued)holds.push('SHARED_ISSUER_NOT_VERIFIED');
 if(!roster.length||!eq(input.map(r=>r.horse).sort(),roster)||new Set(roster).size!==roster.length)holds.push('WHOLE_FIELD_SUBJECTS_UNBOUND');
 if(!input.every(x=>x.primary?.raceEvidence===shared&&arr(x.primary?.routes).length&&arr(x.primary?.routes).every(r=>r.globalField?.inventory===shared?.inventory&&r.interaction?.inventory===shared?.inventory)))holds.push('WHOLE_FIELD_INVENTORY_NOT_IDENTICAL');
 if(results.some(r=>r.holds.length))holds.push('SUBJECT_GLOBAL_HOLD_PRESENT');
 // These are outstanding real-source/decision requirements, not conditions the caller can override.
 holds.push('SOURCE_AND_STAGE2_NOT_APPROVED','FULL_COMMON100_CONSUMPTION_NOT_ATTESTED','CURRENT_SCENARIO_STRENGTH_AND_SENSITIVITY_NOT_ATTESTED');
 const inventoryObserved=!holds.includes('WHOLE_FIELD_SUBJECTS_UNBOUND')&&!holds.includes('WHOLE_FIELD_INVENTORY_NOT_IDENTICAL');
 return {schema:'REBORN2_SABC02_STAGE2_REVIEW_0.2',base:BASE,issuerObserved:issued,wholeFieldInventoryObserved:inventoryObserved,globalHolds:ids(holds),fieldReadiness:'HELD',runners:results.map(r=>{
  // Feed the actual reviewed historical evidence, never upgrade it to a current prediction.
  const claims=r.local.map(p=>({route:p.key,pastAbility:p.localSupport?T:U,relativeConnection:p.localSupport&&p.relative.every(x=>x.state!=='HELD')?T:U,currentApplicability:U,mechanism:U,feasibility:U,noUnresolvedBlockingCounter:U,essentialUnknownBound:U,upperReach:U,winReach:U,competitiveWinQuality:U,strongRelativeSuperiority:U,principalPlausible:U,alternativeResilience:U,limitedWinQuality:U,affirmativeCounter:U,counterTargetsNecessaryPremise:U,counterCurrentApplicability:U,noSurvivingRepair:U,refs:p.affirmativeRefs,counterRefs:p.counterRefs}));
  return {...r,localReviewAvailable:r.local.some(p=>p.localSupport),decisionReadiness:'HELD',claimStates:claims,criteria:boundaryFormula({paths:claims,wholeField:issued&&inventoryObserved?T:U}),candidateGrade:null,formalGrade:null,assessment:'UNASSESSED'};
 }),ranking:null,formal:false,publicationAllowed:false,persistenceAllowed:false};
}
export function reviewNormalStage2(normal,current,validateRaceEvidence){return reviewWholeField({current,validateRaceEvidence,runners:arr(normal?.runners).map(h=>({horse:h.horse,items:h.items,primary:h.decisionEvidence?.integratedDecision?.primaryResearch}))});}
// Native replay of the observed compact projection: explicitly not proof of raw dependency closure.
export function reviewRecordedProjection(p){
 const local=arr(p.routes).filter(r=>r.state==='SUPPORT'&&arr(r.affirm).length&&!arr(r.holds).length).map(r=>r.key);
 const holds=['PROJECTION_NOT_RAW_EVIDENCE','SOURCE_AND_STAGE2_NOT_APPROVED','CURRENT_STRENGTH_UNVERIFIED'];if(p.items!==115)holds.push('FULL_115_ITEM_COVERAGE_UNVERIFIED');if(!p.registry)holds.push('SHARED_ISSUER_NOT_VERIFIED');holds.push(...arr(p.global));
 return {local,fieldReadiness:'HELD',globalHolds:ids(holds),criteria:boundaryFormula(),candidateGrade:null,formalGrade:null,assessment:'UNASSESSED'};
}

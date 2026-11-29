// Codex33 integration: exact specialist functions, no invented transfer measures.
import {inspectShifts,createConditionReviewer} from './tenkai03-fixed.mjs';
import {createAbilityDeriver} from './tenkai04-fixed.mjs';
import {observedRoutes} from './tenkai06.mjs';
import {reviewHistoricalMechanisms,exactNonemptySet} from './tenkai07.mjs';
import {reviewTenkai05Projection} from './normal-tenkai05-bridge.mjs';
import {validateRaceEvidence,registryEvents} from './normal-global-field.mjs';
const arr=x=>Array.isArray(x)?x:[];
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const uniq=x=>[...new Set(x)].sort();
// Explicit source literals; no conversion of class text to rule identity,
// checkpoint ordinal to speed, or missing measurements to point intervals.
const conditions=e=>({surface:e.context?.surfaceLiteral,distanceM:e.context?.distanceM,going:e.context?.goingLiteral,direction:e.context?.directionLiteral,classRuleId:e.classRuleId,courseVersion:e.courseVersion,firstCornerM:e.firstCornerM,straightM:e.straightM,geometryId:e.courseGeometryId,gate:e.gate,weightG:e.weightG,competition:e.competitionId});
export function reviewConditionTransfer({issued,current,horse,role,history,indirectFindings,close=null,declaredField=null}){
 if(!issued)return freeze({state:'HELD',scope:'CODEX33_TRANSFER_NOT_ISSUED',changes:[],routes:['WIN','PLACE'].map(kind=>({kind,state:'HELD',holds:['TRANSFER_RACE_SCOPE_UNBOUND'],affirmativeRefs:[]})),formalGrade:null});
 validateRaceEvidence(issued,current);
 const events=registryEvents(issued.registry,current);
 const possible=issued.inventory.possible;
 const tenkai05=reviewTenkai05Projection({current,events,field:possible});
 const tenkai06=observedRoutes({current,events,field:possible,blockedEvents:issued.blockedEvents});
 const full=Array.isArray(declaredField)&&exactNonemptySet(possible.map(r=>r.horse),declaredField.filter(r=>!['CANCELLED','EXCLUDED'].includes(r.status)).map(r=>r.horse))&&possible.every(r=>declaredField.find(q=>q.horse===r.horse)?.status===r.status);
 const tenkai07=reviewHistoricalMechanisms({current,field:full?declaredField:possible,events:registryEvents(issued.originalRegistry??issued.registry,current),blockedEvents:issued.blockedEvents,close});
 const tenkai07RegistryScope={declaredFieldSupplied:full,usableEventIds:events.map(e=>e.event),diagnostics:arr(issued.originalRegistry?.diagnostics).map(d=>({event:d.event,reason:d.reason})),sourceAuthority:'NOT_ATTESTED'};
 const own=possible.find(r=>r.horse===horse);
 const target=conditions({...current,...{gate:own?.gate,weightG:own?.weightG}});
 // Actual individual past/current contrasts, separately from causal shifts.
 const changes=history.flatMap(h=>{
  const e=events.find(e=>e.event===h.event),r=e?.rows.find(r=>r.horse===horse);
  if(!r)return [];
  const dims=inspectShifts(conditions({...e,gate:r.gate,weightG:r.weightG}),target,null);
  return [{horse,event:e.event,finish:r.finish,status:r.status,dimensions:dims,reportedClass:{past:e.context.classLiteral,current:current.context.classLiteral,ruleEquivalence:'UNREVIEWED'},refs:uniq([...e.refs,...r.refs,...current.refs]),scope:'OBSERVED_CONDITION_COMPARISON_NOT_CAUSAL_EFFECT'}];
 });
 // A current declared roster is not necessarily identical to possible
 // starters. The private specialist reviewer must not infer the declaration.
 const declared=Number.isSafeInteger(current.declaredCount)?current.declaredCount:null;
 const field=possible.map(r=>({horse:r.horse,status:r.status,conditions:conditions({...current,gate:r.gate,weightG:r.weightG}),context:conditions({...current,gate:r.gate,weightG:r.weightG}),refs:r.refs}));
 const base={current:{event:current.event,cutoffId:current.cutoff,declaredCount:declared,declaredCountRefs:arr(current.declaredCountRefs),refs:current.refs},field,findings:[],scenarios:[]};
 const histories=events.flatMap(e=>e.rows.filter(r=>field.some(q=>q.horse===r.horse)).map(r=>({event:e.event,horse:r.horse,conditions:conditions({...e,gate:r.gate,weightG:r.weightG}),starterBound:e.starterBound,starterCountRefs:arr(e.starterCountRefs),revisionId:e.revisionId,refs:uniq([...e.refs,...r.refs])})));
 // These registries do not contain source-verified elapsed uncertainty,
 // residual calibration, joint scenario findings or complete declared roster.
 // No observations or joint scenarios synthesized to satisfy the interfaces.
 const c3=freeze(structuredClone({...base,histories}));
 const c4=freeze(structuredClone({...base,observations:[]}));
 const scenarioId='ORDINAL_'+role;
 const three=createConditionReviewer(x=>x===c3?c3:null)(c3,horse,scenarioId);
 const four=createAbilityDeriver(x=>x===c4?c4:null)(c4,scenarioId);
 const unknown=uniq(changes.flatMap(r=>r.dimensions.filter(d=>d.state==='UNKNOWN'||d.state==='CHANGE_UNRESOLVED').map(d=>d.dimension)));
 const holds=uniq([...arr(three.reasons),...arr(four.reasons),'MEASURED_CONDITION_RESPONSE_AND_RESIDUAL_UNBOUND','JOINT_PHYSICAL_SCENARIO_UNBOUND','OFFICIAL_OUTCOME_APPLICABILITY_UNBOUND','TENKAI03_04_CONTRACT_NOT_ADOPTED',...(issued.conflicts.length?['RACE_WIDE_EVIDENCE_CONFLICT']:[])]);
 return freeze({state:'HELD',scope:'CODEX33_TENKAI03_04_RESEARCH_REVIEW',scenarioId,changes,unknownDimensions:unknown,relativeFindingIds:indirectFindings.map(f=>f.findingId),conditionReview:three,abilityReview:four,tenkai05,tenkai06,tenkai07,tenkai07RegistryScope,conditionalElapsedBounds:null,logicalRankUpper:null,routes:['WIN','PLACE'].map(kind=>({kind,state:'HELD',holds,affirmativeRefs:[],logicalSufficiency:null,officialOutcome:'HELD'})),formalGrade:null});
}

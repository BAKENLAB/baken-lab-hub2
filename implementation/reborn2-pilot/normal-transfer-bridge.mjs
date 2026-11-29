// Integration boundary for the exact audited Tenkai02 module. No new
// transfer thresholds, measured values, permissions, or grade policy.
import {auditDetached,createTransferReviewer} from './tenkai02-fixed.mjs';
import {validateRaceEvidence,registryEvents} from './normal-global-field.mjs';
import {uniq} from './normal-eye-response.mjs';
const list=x=>Array.isArray(x)?x:[];
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
// Only existing values are projected. A null/absent measure remains unknown.
// This is a private research adapter, NOT a new source authorization.
export function reviewTenkaiIntegration({issued,current,horse,role,history,indirectFindings,field}){
 const scenarioId='ORDINAL_'+role,missing=[],present=[];
 if(!issued)return freeze({state:'HELD',scope:'TENKAI02_NOT_ISSUED',holds:['TENKAI_RACE_SCOPE_UNBOUND'],routes:['WIN','PLACE'].map(kind=>({kind,state:'HELD',holds:['TENKAI_RACE_SCOPE_UNBOUND'],affirmativeRefs:[]})),formalGrade:null});
 validateRaceEvidence(issued,current);
 const events=registryEvents(issued.registry,current);
 const sourceCurrent={...current,cutoffAt:current.cutoff};
 const candidates=issued.inventory.possible;
 const findings=indirectFindings.map(f=>({id:f.findingId,item:'RANK36',horse,rival:f.comparison.rival,events:f.comparison.events,peer:f.comparison.peer,order:f.comparison.order,refs:f.refs}));
 // Current graph contract does not yet supply an approved simultaneous
 // measured scenario. Do not turn historical ordinal or leader lap into
 // the individual section/gap/load vector requested by Tenkai.
 const scope=freeze(structuredClone({current:sourceCurrent,field:candidates,events,findings,scenarios:[]}));
 const reviewer=createTransferReviewer(x=>x===scope?scope:null);
 const raw=reviewer(scope,horse,scenarioId);
 const audit=auditDetached({field:candidates,horse,current:sourceCurrent,history,eventRegistry:events,pairEvidence:issued.inventory.canonicalWitnesses,comparison:findings[0]??null});
 const add=(key,ok)=>{(ok?present:missing).push(key);};
 add('CURRENT_DECLARED_COUNT',Number.isSafeInteger(current.declaredCount)&&current.declaredCount>0&&list(current.declaredCountRefs).length>0);
 add('INDEPENDENT_HISTORICAL_STARTER_COUNT',events.length>0&&events.every(e=>Number.isSafeInteger(e.starterCount)&&e.starterCount===e.count&&list(e.starterCountRefs).length>0));
 add('SOURCE_CLASS_AND_EFFECTIVE_RULE',!!current.classRuleId&&events.length>0&&events.every(e=>e.classRuleId));
 add('EXACT_CURRENT_START_AND_HISTORICAL_TIMES',!!current.startAt&&events.length>0&&events.every(e=>e.startAt));
 add('EVENT_REVISION_AND_ROW_IDENTITY',events.length>0&&events.every(e=>e.revisionId&&e.rows.every(r=>r.rowId)));
 add('COURSE_GEOMETRY_GATE_WEIGHT',!!current.courseGeometryId&&candidates.every(r=>r.gate!=null&&r.weightG!=null));
 add('MEASURED_INDIVIDUAL_COMPETITIVE_LOAD',events.length>0&&events.every(e=>list(e.sectionDistancesM).length&&list(e.leaderSectionMs).length&&list(e.leaderGapMm).length&&e.rows.every(r=>list(r.sectionMs).length)));
 add('SOURCE_BOUND_PRE_EVENT_ROLE_PROFILES',events.length>0&&events.every(e=>list(e.priorProfiles).length===e.count));
 add('CURRENT_SIMULTANEOUS_TRANSFER_ASSUMPTION',false);
 const blockers=uniq([...missing.map(k=>'TENKAI_MISSING_'+k),...list(raw.reasons),...audit.holds,...(issued.conflicts.length?['RACE_WIDE_EVIDENCE_CONFLICT']:[])]);
 // Tenkai02 is a partial proposal; even a future locally positive output
 // is not adopted before Main review of claim-specific WIN/PLACE contract.
 const routes=['WIN','PLACE'].map(kind=>{
  const r=list(raw.routes).find(q=>q.kind===kind);
  return {kind,state:'HELD',reviewState:r?.state??'HELD',holds:uniq([...blockers,...list(r?.holds),'TENKAI_TRANSFER_CONTRACT_NOT_ADOPTED']),findingIds:list(r?.findingIds),affirmativeRefs:[],formalGrade:null};
 });
 return freeze({state:'HELD',scope:'TENKAI02_FIXED_EXECUTED_NOT_ADOPTED',version:'59f76bfa77680e988ce34dc4e59c03c7d6fed038',scenarioId,reviewState:raw.state,reviewReasons:list(raw.reasons),present,missing,holds:uniq(routes.flatMap(r=>r.holds)),audit,raw,routes,formalGrade:null});
}

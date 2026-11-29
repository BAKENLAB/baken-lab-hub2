// Tenkai07 research: preserve exact historical pair mechanisms; do not infer source authority.
import {observedRoutes} from './tenkai06.mjs';
const arr=x=>Array.isArray(x)?x:[];
const id=x=>typeof x==='string'&&x.length>0;
const integer=Number.isSafeInteger;
const refs=x=>Array.isArray(x)&&x.length>0&&x.every(id)&&new Set(x).size===x.length;
const unique=x=>[...new Set(x)];
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const key=(event,horse)=>JSON.stringify([event,horse]);
export function exactNonemptySet(expected,actual){
 if(!Array.isArray(expected)||!expected.length||!Array.isArray(actual)||!actual.length||!expected.every(id)||!actual.every(id)||unique(expected).length!==expected.length||unique(actual).length!==actual.length)return false;
 const set=new Set(actual);return set.size===expected.length&&expected.every(x=>set.has(x));
}
const fields=['surfaceLiteral','distanceM','goingLiteral','directionLiteral','classLiteral'];
const sameLiteral=(a,b)=>a?.venue===b?.venue&&id(a?.venue)&&fields.every(k=>a.context?.[k]!=null&&a.context[k]===b.context?.[k]);
const compare=(past,now,numeric=false)=>{
 const valid=x=>numeric?integer(x)&&x>0:id(x);
 if(!valid(past)||!valid(now))return {past:past??null,current:now??null,state:'UNKNOWN',delta:null};
 const delta=numeric&&integer(now-past)?now-past:null;
 return {past,current:now,state:past===now?'SAME_REPORTED_VALUE':'CHANGED_REPORTED_VALUE',delta};
};
// Course coordinates must have physical definitions and lineage, not just matching CORNER labels.
// This is a comparison of supplied measured coordinates, not certification of the mapper or its originals.
export function compareCheckpoint(past,now){
 const valid=p=>p&&id(p.event)&&id(p.courseVersion)&&id(p.geometryId)&&id(p.pathId)&&id(p.checkpointId)&&id(p.direction)&&id(p.surface)&&id(p.clockDefinitionId)&&integer(p.fromStartM)&&integer(p.toFinishM)&&p.fromStartM>0&&p.toFinishM>0&&integer(p.distanceM)&&p.fromStartM+p.toFinishM===p.distanceM&&refs(p.refs);
 if(!valid(past)||!valid(now))return {state:'PHYSICAL_POINT_UNBOUND',refs:[]};
 const differences=['courseVersion','geometryId','pathId','checkpointId','direction','surface','clockDefinitionId','fromStartM','toFinishM','distanceM'].filter(k=>past[k]!==now[k]);
 return {state:differences.length?'PHYSICAL_COORDINATES_DIFFER':'REPORTED_PHYSICAL_COORDINATES_MATCH',differences,fromStartDeltaM:now.fromStartM-past.fromStartM,toFinishDeltaM:now.toFinishM-past.toFinishM,refs:unique([...past.refs,...now.refs]),authority:'NOT_SOURCE_AUTHENTICATION'};
}
function resolveEvidence(ids,close){
 if(!refs(ids)||typeof close!=='function')return {state:'REFERENCE_CLOSURE_UNCHECKED',refs:[]};
 try{const closed=close(ids);if(!refs(closed)||!ids.every(x=>closed.includes(x)))return {state:'REFERENCE_CLOSURE_UNBOUND',refs:[]};return {state:'REFERENCE_CLOSURE_RESOLVED_NOT_AUTHENTICATED',refs:closed};}catch{return {state:'REFERENCE_CLOSURE_UNBOUND',refs:[]};}
}
// All supplied historical events, including changed-context observations, remain visible.
// Do not require the same horses to have competed simultaneously; absent rivals remain unknown.
export function reviewHistoricalMechanisms({current,field,events,blockedEvents=[],close=null}){
 const invalid=reason=>freeze({state:'UNBOUND',reason,expected:[],actual:[],missing:[],runners:[],affirmativeRefs:[],formalGrade:null});
 if(!current||!id(current.event)||!Array.isArray(field)||!field.length||!Array.isArray(events)||!events.length||field.some(r=>!id(r?.horse)||!['ACTIVE','UNKNOWN','CANCELLED','EXCLUDED'].includes(r.status)||!refs(r.refs))||unique(field.map(r=>r.horse)).length!==field.length||events.some(e=>!id(e?.event)||e.event===current.event||!Array.isArray(e.rows)||e.rows.some(r=>!id(r?.horse)))||unique(events.map(e=>e.event)).length!==events.length)return invalid('FIELD_OR_EVENT_UNIVERSE_UNBOUND');
 const possible=field.filter(r=>!['CANCELLED','EXCLUDED'].includes(r.status)),horses=possible.map(r=>r.horse);
 if(!horses.length)return invalid('EMPTY_POSSIBLE_ROSTER');
 const expected=unique(events.flatMap(e=>e.rows.filter(r=>horses.includes(r.horse)).map(r=>key(e.event,r.horse))));
 if(!expected.length)return invalid('EMPTY_HISTORICAL_TARGET_UNIVERSE');
 const records=[],rejected=[];
 for(const e of events){
  if(blockedEvents.includes(e.event)){rejected.push({event:e.event,reason:'CONFLICT_QUARANTINED'});continue;}
  // Extract historical mechanism under its OWN reported context, not by relabeling it as today's condition.
  const historical=observedRoutes({current:{...current,venue:e.venue,context:e.context},field,events:[e]});
  const target=unique(e.rows.filter(r=>horses.includes(r.horse)).map(r=>key(e.event,r.horse)));
  const observed=historical.ledger.filter(r=>r.state==='OBSERVED_ORDINAL_MECHANISM');
  if(!target.length)continue;
  if(!exactNonemptySet(target,observed.map(r=>key(r.event,r.horse)))){rejected.push({event:e.event,reason:'HISTORICAL_MECHANISM_SET_INCOMPLETE',expected:target,actual:observed.map(r=>key(r.event,r.horse)),diagnostics:historical.ledger});continue;}
  for(const m of observed){
   const old=e.rows.find(r=>r.horse===m.horse),now=possible.find(r=>r.horse===m.horse);
   const conditions={literalContext:sameLiteral(e,current)?'SAME_REPORTED_LITERALS':'DIFFERENT_OR_UNKNOWN_LITERALS',distance:compare(e.context?.distanceM,current.context?.distanceM,true),weightG:compare(old.weightG,now.weightG,true),courseVersion:compare(e.courseVersion,current.courseVersion),geometry:compare(e.courseGeometryId,current.courseGeometryId),classRule:compare(e.classRuleId,current.classRuleId),competitionLoad:compare(old.competitionLoadId,now.competitionLoadId)};
   const nowPoints=arr(current.checkpoints).filter(p=>p.horse===m.horse&&p.event===current.event),pastPoint=old.lastCheckpoint;
   const cp=compareCheckpoint(pastPoint?.event===e.event&&pastPoint?.horse===m.horse?pastPoint:null,nowPoints.length===1?nowPoints[0]:null);
   const pairConditions=possible.filter(q=>q.horse!==m.horse).map(q=>{const rival=e.rows.find(x=>x.horse===q.horse);const w=[old.weightG,rival?.weightG,now.weightG,q.weightG];const valid=w.every(x=>integer(x)&&x>0);const prior=valid?w[0]-w[1]:null,latest=valid?w[2]-w[3]:null;const delta=valid&&integer(latest-prior)?latest-prior:null;return {rival:q.horse,relativeWeightG:{past:prior,current:latest,delta,state:delta===null?'UNKNOWN':'REPORTED_DIFFERENCE_ONLY'},opponentLevel:'UNPROVEN_WITHOUT_REVIEWED_CLASS_AND_RELATIVE_FORM',historicalPairPresent:!!rival};});
   const evidence=resolveEvidence(m.refs,close);
   records.push({...m,structuralCountBound:m.sourceBound,sourceBound:false,sourceAuthority:'NOT_AUTHENTICATED_BY_THIS_REVIEW',conditions,pairConditions,checkpoint:cp,evidence,currentApplicability:'NOT_ESTABLISHED'});
  }
 }
 const actual=records.map(r=>key(r.event,r.horse));
 const runners=horses.map(horse=>{const rows=records.filter(r=>r.horse===horse),rivals=horses.filter(h=>h!==horse).map(rival=>({rival,reversals:rows.filter(r=>r.gained.some(p=>p.horse===rival)).map(r=>r.event),maintained:rows.filter(r=>r.keptAhead.some(p=>p.horse===rival)).map(r=>r.event),lost:rows.filter(r=>r.lost.some(p=>p.horse===rival)).map(r=>r.event),remainedBehind:rows.filter(r=>r.keptBehind.some(p=>p.horse===rival)).map(r=>r.event),unobserved:rows.filter(r=>r.currentRivalsNotObserved.includes(rival)).map(r=>r.event)}));
  return {horse,observedEvents:rows.map(r=>r.event),rivals,claims:['WIN','PLACE'].map(kind=>({kind,success:rows.filter(r=>r.claims.some(c=>c.kind===kind&&c.observed==='SUCCESS')).map(r=>r.event),counter:rows.filter(r=>r.claims.some(c=>c.kind===kind&&c.observed==='COUNTER')).map(r=>r.event),currentSupport:'NOT_ESTABLISHED'}))};});
 return freeze({state:exactNonemptySet(expected,actual)?'HISTORICAL_TARGET_SET_ACCOUNTED':'HISTORICAL_TARGET_SET_INCOMPLETE',expected,actual,missing:expected.filter(k=>!actual.includes(k)),rejected,roster:{declaredCount:current.declaredCount??null,supplied:field.length,possible:horses,declaredCountStructuralMatch:integer(current.declaredCount)&&current.declaredCount===field.length&&refs(current.declaredCountRefs)},records,runners,affirmativeRefs:[],formalGrade:null});
}

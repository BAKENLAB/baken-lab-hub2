// Scoped evidence dispatch. Typed comparisons consume only a module-issued
// result of original-byte and source-binding verification. No source rights
// or runtime approval granted by this module. No self-asserted VERIFIED flag.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {epochMicros} from './exact-time.mjs';
import {verifyEvidenceGraph} from './work33-graph-guard.mjs';
const verified=new WeakSet();
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const shapes={INCIDENT:'incident',GEOMETRY:'geometry',CLASS_RULE:'classRule',TRANSFER:'transfer',INCIDENT_CONDITION:'incidentCondition'};
const RELEASE=null; // Exact separately reviewed source classes/pins absent.
export const isVerifiedScopedEye=x=>x!==null&&typeof x==='object'&&verified.has(x);
const exact=(x,k)=>assert(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===k.split(' ').sort().join('|'),'SCOPED_SCHEMA');
const deepFreeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(deepFreeze);Object.freeze(x);}return x;};
export function verifyScopedRecord(record,graph,original){
 exact(record,'role eventId horseId publishedAt capturedAt sourceDigest locator value rootId');
 assert(Object.hasOwn(shapes,record.role)&&hex(record.sourceDigest)&&hex(record.rootId),'SCOPED_ROLE_HASH');
 const event=graph.events.find(e=>e.eventId===record.eventId);
 assert(event,'SCOPED_EVENT');const cut=epochMicros(graph.cutoff),pub=epochMicros(record.publishedAt),cap=epochMicros(record.capturedAt);
 assert(cut!==null&&pub!==null&&cap!==null&&pub<=cap&&cap<=cut,'SCOPED_TIME');
 assert(original&&hash(original)===record.sourceDigest,'SCOPED_ORIGINAL_DIGEST');
 assert(typeof record.locator==='string'&&/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(record.locator),'SCOPED_LOCATOR');
 let x=original;for(const k of record.locator.split('.')){assert(!['__proto__','constructor','prototype'].includes(k)&&x&&Object.hasOwn(x,k),'SCOPED_PATH');x=x[k];}
 assert(hash(x)===hash(record.value),'SCOPED_VALUE');
 const root=graph.roots.find(n=>n.id===record.rootId);
 assert(root&&root.kind==='DIAGNOSTIC_SCOPED_SOURCE'&&hash([root.kind,root.payload,root.depends])===root.id&&hash(root.payload)===hash({...record,rootId:undefined}),'SCOPED_GRAPH_BINDING');
 assert(root.depends.includes(event.eventRoot),'SCOPED_EVENT_ROOT');
 if(record.horseId!==null){const r=event.rows.find(r=>r.nativeId===record.horseId);assert(r&&root.depends.includes(r.observations.no.evidenceId),'SCOPED_HORSE_ROOT');}
 if(record.role==='INCIDENT'){exact(record.value,'kind affectedPhase officialDocumentId');assert(event.role==='HISTORICAL_RESULT'&&record.horseId!==null&&Object.values(record.value).every(x=>typeof x==='string'&&x.length),'INCIDENT_LITERAL');}
 if(record.role==='INCIDENT_CONDITION'){exact(record.value,'incidentEvent incidentKind scenario mechanism requiredField historicalValue absentValue');assert(event.role==='TARGET_CARD'&&record.horseId!==null&&graph.events.some(e=>e.eventId===record.value.incidentEvent&&e.role==='HISTORICAL_RESULT')&&['ORDINAL_FORWARD','ORDINAL_OTHER'].includes(record.value.scenario)&&['surfaceLiteral','distanceM','goingLiteral','directionLiteral','classLiteral'].includes(record.value.requiredField)&&typeof record.value.mechanism==='string'&&record.value.mechanism.length&&record.value.historicalValue!==record.value.absentValue,'INCIDENT_CONDITION_ROLE');}
 if(record.role==='GEOMETRY'){exact(record.value,'shapeId effectiveFrom effectiveTo surface distanceM');const a=epochMicros(record.value.effectiveFrom),b=epochMicros(record.value.effectiveTo),d=epochMicros(event.nativeRaceIdentity.dateJst+'T00:00:00+09:00');assert(record.horseId===null&&a!==null&&b!==null&&d!==null&&a<=d&&d<b&&record.value.shapeId&&record.value.surface===event.observations.surfaceLiteral?.value&&record.value.distanceM===event.observations.distanceM?.value,'GEOMETRY_EFFECTIVE');}
 if(record.role==='CLASS_RULE'){exact(record.value,'fromEvent toEvent relation effectiveFrom effectiveTo ruleId');const a=epochMicros(record.value.effectiveFrom),b=epochMicros(record.value.effectiveTo);assert(record.horseId===null&&record.value.toEvent===record.eventId&&graph.events.some(e=>e.eventId===record.value.fromEvent&&e.role==='HISTORICAL_RESULT')&&event.role==='TARGET_CARD'&&['LOWER_COMPETITION_LEVEL','HIGHER_COMPETITION_LEVEL','SAME_LEVEL'].includes(record.value.relation)&&a!==null&&b!==null&&a<=cut&&cut<b,'CLASS_EFFECTIVE');}
 if(record.role==='TRANSFER'){exact(record.value,'fromEvent toEvent kind');assert(record.horseId!==null&&event.role==='TARGET_CARD'&&record.value.toEvent===event.eventId&&graph.events.some(e=>e.eventId===record.value.fromEvent&&e.role==='HISTORICAL_RESULT'&&e.rows.some(r=>r.nativeId===record.horseId))&&typeof record.value.kind==='string'&&record.value.kind.length,'TRANSFER_BINDING');}
 return deepFreeze(structuredClone(record));
}
// Future producer must supply separately admitted original source bytes and
// exact record roots. Existing Work33 graph has no such source roles. Gate
// remains shut before reading any extension. No arbitrary extra supplied by
// computeNormalDiagnostic caller.
export function dispatchScopedEye({graph,horse,history,current,comparisons,originals,records}){
 assert(RELEASE!==null,'SCOPED_SOURCE_ADMISSION_NOT_INSTALLED');
 const bound=records.map(r=>{assert(RELEASE.sourceDigests.includes(r.sourceDigest),'SCOPED_SOURCE_PIN');return verifyScopedRecord(r,graph,originals[r.sourceDigest]);});
 const out={};
 const geometry=bound.filter(r=>r.role==='GEOMETRY').map(r=>({event:r.eventId,shapeId:r.value.shapeId,effective:true,refs:[r.rootId]}));
 if(geometry.some(r=>r.event===current.event))out.EYE08={geometries:geometry,refs:geometry.flatMap(r=>r.refs)};
 const rule=bound.find(r=>r.role==='CLASS_RULE'&&r.eventId===current.event),transfer=bound.find(r=>r.role==='TRANSFER'&&r.horseId===horse&&r.eventId===current.event&&r.value.fromEvent===rule?.value.fromEvent);
 if(rule&&transfer)out.EYE14={rule:{...rule.value,effective:true},transfer:{verified:true},currentRivals:comparisons.map(c=>c.rival),rivalRelations:comparisons.flatMap(c=>c.direct.map(d=>({rival:c.rival,event:d.event,order:d.order,refs:d.refs}))),refs:[rule.rootId,transfer.rootId]};
 const incident=bound.find(r=>r.role==='INCIDENT'&&r.horseId===horse&&r.eventId===history[0]?.event);
 const condition=bound.find(r=>r.role==='INCIDENT_CONDITION'&&r.horseId===horse&&r.value.incidentEvent===incident?.eventId&&r.value.incidentKind===incident?.value.kind);
 if(incident&&condition){const z=history.find(x=>x.event===incident.eventId),c=condition.value,k=c.requiredField;
  // The approved condition relation is a bounded mechanism claim; merely
  // not reporting the same incident does not establish its removal.
  const alternatives=history.filter(h=>h.event!==z?.event&&h.context[k]===c.absentValue&&h.role===c.scenario.slice(8));
  if(z?.context[k]===c.historicalValue&&current.context[k]===c.absentValue&&alternatives.length)out.EYE06={incident:{event:incident.eventId,kind:incident.value.kind,official:true},removal:{explicitMechanism:c.mechanism,scenario:c.scenario,state:'MECHANISM_ABSENT_IN_CONDITIONAL_SCENARIO'},comparableResponses:alternatives.map(h=>({event:h.event,scenario:c.scenario})),refs:[incident.rootId,condition.rootId]};
 }
 for(const e of Object.values(out)){deepFreeze(e);verified.add(e);}
 return out;
}
export function scopedInputForNormal({packet,horse,history,current,comparisons}){
 if(RELEASE===null)return null;
 // Admission pins must be installed by separate reviewed release; this
 // branch does not infer originals or permit arbitrary caller extensions.
 return dispatchScopedEye({graph:packet,horse,history,current,comparisons,originals:RELEASE.originals,records:RELEASE.records});
}

// The original Work33 closure is verified BEFORE this separate extension
// is attached. Never modify the original source pin or reinterpret held data.
export function prepareScopedGraph(packet){
 if(RELEASE===null)return packet;
 assert(RELEASE.baseGraphDigest===hash(packet),'SCOPED_BASE_GRAPH_PIN');
 const graph={...packet,roots:[...packet.roots,...RELEASE.roots]};
 const nodes=verifyEvidenceGraph(graph);
 const allowed=new Set(RELEASE.records.map(r=>r.rootId));
 assert(allowed.size===RELEASE.records.length&&RELEASE.roots.length===allowed.size&&RELEASE.roots.every(r=>allowed.has(r.id)&&r.kind==='DIAGNOSTIC_SCOPED_SOURCE'),'SCOPED_ROOT_INVENTORY');
 const base=new Set(packet.roots.map(r=>r.id));
 for(const record of RELEASE.records){
  assert(RELEASE.sourceDigests.includes(record.sourceDigest),'SCOPED_SOURCE_PIN');
  verifyScopedRecord(record,graph,RELEASE.originals[record.sourceDigest]);
  assert(nodes.get(record.rootId).depends.length&&nodes.get(record.rootId).depends.every(id=>base.has(id)),'SCOPED_ORIGINAL_DEPENDENCIES');
 }
 return deepFreeze(graph);
}

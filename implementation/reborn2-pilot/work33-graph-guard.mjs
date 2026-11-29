// Integrity of a typed projected graph, not authentication of a provider.
// Must be called after exact private input and source-use admission.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validSourceValue} from './normal-value-contract.mjs';
import {epochMicros} from './exact-time.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const event=x=>typeof x==='string'&&/^(JRA|NAR)-\d{2}-\d{8}-\d{2}$/.test(x);
const horse=(e,h)=>typeof h==='string'&&(e.startsWith('JRA-')?/^\d{10}$/:/^\d{11}$/).test(h);
export function verifyEvidenceGraph(graph){
 assert(Array.isArray(graph?.roots)&&graph.roots.length,'EMPTY_GRAPH');
 const nodes=new Map(),cut=epochMicros(graph.cutoff);assert(cut!==null,'GRAPH_CUTOFF');
 for(const n of graph.roots){
  assert(n&&hex(n.id)&&!nodes.has(n.id)&&typeof n.kind==='string'&&n.kind.startsWith('DIAGNOSTIC_')&&n.payload&&typeof n.payload==='object'&&Array.isArray(n.depends),'INVALID_OR_DUPLICATE_ROOT');
  assert(n.depends.every(hex)&&new Set(n.depends).size===n.depends.length&&JSON.stringify(n.depends)===JSON.stringify([...n.depends].sort()),'ROOT_DEPENDENCY_FORMAT');
  assert.equal(hash([n.kind,n.payload,n.depends]),n.id,'ROOT_HASH');
  const p=n.payload;if(p.eventId!==undefined){assert(event(p.eventId),'ROOT_EVENT');if(p.horseId!==undefined&&p.horseId!==null)assert(horse(p.eventId,p.horseId),'ROOT_HORSE');}
  if(n.kind==='DIAGNOSTIC_SOURCE_FIELD'){
   const r=p.root?.original,b=r?.binding,at=epochMicros(r?.observedAt);
   assert(r&&hex(r.pin)&&hex(r.packetDigest)&&typeof r.pointer==='string'&&r.pointer.length&&at!==null&&at<=cut&&b&&b.event===p.eventId,'SOURCE_ROOT_BINDING');
   if(p.horseId!==null)assert(b.horseId===p.horseId,'SOURCE_ROOT_OWNER');
   assert(validSourceValue(p.field,p.root.unit,p.root.sourceValue),'SOURCE_VALUE_UNIT');
   assert(n.depends.length>0,'SOURCE_PARENT_REQUIRED');
  }
  nodes.set(n.id,n);
 }
 const active=new Set(),seen=new Set();
 function visit(id){assert(!active.has(id),'GRAPH_CYCLE');if(seen.has(id))return;const n=nodes.get(id);assert(n,'GRAPH_MISSING_DEPENDENCY');active.add(id);for(const d of n.depends)visit(d);active.delete(id);seen.add(id);}
 for(const id of nodes.keys())visit(id);
 const parents=[...nodes.values()].filter(n=>n.kind==='DIAGNOSTIC_STAGE1_PACKET');
 for(const n of nodes.values())if(n.kind==='DIAGNOSTIC_SOURCE_FIELD'){
  const seen=new Set();function ancestry(id){if(seen.has(id))return;seen.add(id);nodes.get(id).depends.forEach(ancestry);}n.depends.forEach(ancestry);
  assert(parents.length===1&&parents[0].payload.digest===n.payload.root.original.pin&&seen.has(parents[0].id),'SOURCE_PACKET_ANCESTRY');
 }
 // If graph has observations, validate their exact owner, field and value.
 if(graph.events!==undefined){assert(Array.isArray(graph.events),'EVENT_LIST');for(const e of graph.events){
  assert(event(e.eventId)&&nodes.has(e.eventRoot),'EVENT_ROOT');
  for(const [owner,x] of [[null,e],...e.rows.map(r=>[r.nativeId,r])])for(const [k,o] of Object.entries(x.observations)){
   const n=nodes.get(o.evidenceId);assert(n&&n.payload.eventId===e.eventId&&n.payload.horseId===owner,'OBSERVATION_OWNER');
   if(k==='no'){assert(n.kind==='DIAGNOSTIC_ROW_IDENTITY'&&n.payload.horseNo===o.value,'ROW_NUMBER');continue;}
   assert(n.payload.field===k&&JSON.stringify(n.payload.value)===JSON.stringify(o.value),'OBSERVATION_VALUE_FIELD');
   assert(n.depends.length,'EMPTY_OBSERVATION_DEPENDENCY');
  }
 }}
 return nodes;
}

// Work47 sidecar verification; no new DIAGNOSTIC_SOURCE_FIELD admitted.
import {validateWork47EventValue} from './normal-value-contract.mjs';
import {createHash as work47Hash} from 'node:crypto';
const work47Digest=x=>work47Hash('sha256').update(JSON.stringify(x)).digest('hex');
export function verifyWork47EventGraph(graph,projection){
 const nodes=verifyEvidenceGraph(graph);
 if(projection?.schema!=='WORK47_HELD_EVENT_PROJECTION_1'||projection.cutoff!==graph.cutoff||!Array.isArray(projection.rows)||!projection.rows.length)throw Error('WORK47_PROJECTION_SCOPE');
 const {digest,...body}=projection;if(work47Digest(body)!==digest||['analysisAllowed','formalAdmission','publicationAllowed','persistenceAllowed'].some(k=>body[k]!==false))throw Error('WORK47_PROJECTION_DIGEST_OR_FLAGS');
 const events=new Map();for(const e of graph.events){if(events.has(e.eventId))throw Error('WORK47_DUPLICATE_EVENT');events.set(e.eventId,e);}
 const ids=new Set(),bindings=[];for(const row of projection.rows){const p=row.source,m=p?.material,e=events.get(p?.eventId),root=nodes.get(e?.eventRoot);
 if(!p||p.kind!=='WORK46_HELD_EVENT_SOURCE_1'||p.owner!==null||p.mappingState!=='UNREVIEWED_PROPOSAL'||!m||!validateWork47EventValue(m.field,m.unit,m.semantic,m.value)||row.id!==work47Digest(p)||ids.has(row.id)||['analysisAllowed','formalAdmission','publicationAllowed','persistenceAllowed'].some(k=>row[k]!==false))throw Error('WORK47_SOURCE_ROOT');
 if(!e||root?.kind!=='DIAGNOSTIC_EVENT_IDENTITY'||root.payload.id!==p.eventId||root.payload.role!==e.role||(p.sourceRole!=='CLASS_RULE'&&p.sourceRole!==e.role))throw Error('WORK47_EVENT_OWNER');ids.add(row.id);
 const b={kind:'WORK47_HELD_EVENT_BINDING_1',event:p.eventId,field:m.field,owner:null,depends:[e.eventRoot,row.id].sort()};bindings.push(Object.freeze({...b,depends:Object.freeze(b.depends),id:work47Digest(b)}));}
 return Object.freeze({schema:'WORK47_HELD_BINDINGS_1',projectionDigest:digest,bindings:Object.freeze(bindings),analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false});
}

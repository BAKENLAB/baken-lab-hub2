// Work33 exact-source dependency verification. No acquisition, I/O, or approval.
// It proves correspondence with the admitted original packet, NOT provider authenticity.
import assert from 'node:assert/strict';
import {digest} from './work33-typed-projection.mjs';
import {verifyEvidenceGraph} from './work33-graph-guard.mjs';
import {epochMicros} from './exact-time.mjs';
import {matchingTacticalSources} from './work33-lineage.mjs';
import {validSourceValue as validFieldValue} from './normal-value-contract.mjs';
const eq=(a,b)=>digest(a)===digest(b);
const own=(x,k)=>x!==null&&typeof x==='object'&&Object.hasOwn(x,k);
const fieldMap={distance:['distanceM','m'],current_distance:['distanceM','m'],surface:['surfaceLiteral','literal'],current_surface:['surfaceLiteral','literal'],going:['goingLiteral','literal'],current_going:['goingLiteral','literal'],direction:['directionLiteral','literal'],current_direction:['directionLiteral','literal'],lap:['leaderLapSlots','s_race_level_200m_segments'],finish:['finish','ordinal'],clock:['finishClockLiteral','s'],final600:['final600Ms','s'],weight:['weightG','kg'],current_weight:['weightG','kg'],bodyWeight:['bodyWeightKg','kg'],current_weight_body:['bodyWeightKg','kg'],bodyWeightDelta:['bodyWeightDeltaKg','kg'],current_body_weight_delta:['bodyWeightDeltaKg','kg'],sex_age:['sexAge','literal'],current_sex_age:['sexAge','literal'],positions:['cornerPositionsLiteral','ordinal_sequence_labeled'],labels:['cornerPositionsLiteral','corner_labels'],ordinalUnlabeled:['cornerPositionsLiteral','ordinal_sequence_unlabeled']};
const raceFields=new Set(['distanceM','surfaceLiteral','goingLiteral','directionLiteral','leaderLapSlots']);
const rowFields=new Set(['finish','finishClockLiteral','final600Ms','weightG','bodyWeightKg','bodyWeightDeltaKg','sexAge','cornerPositionsLiteral','status','displayName']);
const statuses=new Set(['ACTIVE','UNKNOWN','CANCELLED','EXCLUDED','FINISHED','DID_NOT_FINISH','DISQUALIFIED']);
const codes={佐賀:'32',船橋:'19',園田:'27',高知:'31',大井:'20',川崎:'21',浦和:'18',名古屋:'24',笠松:'23',金沢:'22',門別:'36',盛岡:'10',水沢:'11',姫路:'28',札幌:'01',函館:'02',福島:'03',新潟:'04',東京:'05',中山:'06',中京:'07',京都:'08',阪神:'09',小倉:'10'};
const eventId=(c,r)=>(c==='JRA'?'JRA':'NAR')+'-'+codes[r.track]+'-'+r.raceDate.replaceAll('-','')+'-'+String(r.raceNo).padStart(2,'0');
const cutTime=(s,c)=>{const x=epochMicros(s);return x!==null&&x<=c;};
export function exactPath(obj,path){
 assert(typeof path==='string'&&path.length<=512&&/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(path),'SOURCE_PATH_FORMAT');
 let v=obj;for(const k of path.split('.')){assert(!['__proto__','prototype','constructor'].includes(k)&&own(v,k),'SOURCE_PATH_MISSING:'+path);v=v[k];}return v;
}
const validSeq=(v,max,len)=>Array.isArray(v)&&v.length>=2&&v.length<=len&&v.every(n=>Number.isInteger(n)&&n>=1&&n<=max);
function convert(field,v){
 if(field==='finishClockLiteral'){const n=Math.round(v*1000);return Math.floor(n/60000)+':'+String(Math.floor(n%60000/1000)).padStart(2,'0')+'.'+String(n%1000).padStart(3,'0');}
 if(['final600Ms','weightG'].includes(field))return Math.round(v*1000);
 if(field==='cornerPositionsLiteral')return v.join(',');
 return v;
}
export function validateSourceValue(key,field,unit,value){
 const m=fieldMap[key];assert(m&&m[0]===field&&m[1]===unit,'SOURCE_FIELD_OR_UNIT');
 assert(validFieldValue(field,unit,value),'SHARED_SOURCE_VALUE_CONTRACT');
 if(key==='labels'){assert(validSeq(value,4,4)&&value.every((n,i)=>i===0||n>value[i-1]),'LABEL_VALUE');return null;}
 if(['positions','ordinalUnlabeled'].includes(key))assert(validSeq(value,24,8),'ORDINAL_VALUE');
 const ranges={distanceM:[600,5000,true],finish:[1,24,true],finishClockLiteral:[20,1200,false],final600Ms:[20,90,false],weightG:[40,80,false],bodyWeightKg:[250,800,true],bodyWeightDeltaKg:[-100,100,true]};
 if(ranges[field]){const [lo,hi,i]=ranges[field];assert(Number.isFinite(value)&&value>=lo&&value<=hi&&(!i||Number.isInteger(value)),'SOURCE_VALUE_RANGE');}
 if(field==='leaderLapSlots')assert(Array.isArray(value)&&value.length>0&&value.length<=25&&value.every(n=>Number.isFinite(n)&&n>=3&&n<=40),'LAP_VALUES');
 if(field==='surfaceLiteral')assert(['芝','ダート','障害','芝・ダート','芝ダート'].includes(value),'SURFACE_VALUE');
 if(field==='goingLiteral')assert(['良','稍重','重','不良'].includes(value),'GOING_VALUE');
 if(field==='directionLiteral')assert(['右','左','直線','右・左','右回り','左回り','右外','左外','右内','左内'].includes(value),'DIRECTION_VALUE');
 if(field==='sexAge')assert(typeof value==='string'&&value.length>0&&value.length<=40,'SEX_AGE_VALUE');
 return convert(field,value);
}
export function verifySourceClosure(graph,projection,supply,graphHeld=[]){
 const {digest:sd,...body}=supply;
 assert(sd===digest(body)&&sd===projection.sourceDigest,'SOURCE_PACKET_PIN');
 assert(graph.cutoff===supply.target.cutoff,'SOURCE_CUTOFF');
 const cut=epochMicros(graph.cutoff),post=epochMicros(supply.target.post);assert(cut!==null&&post!==null&&cut<post,'SOURCE_TIME');
 const nodes=verifyEvidenceGraph(graph),target=graph.target.eventId;
 assert(target===eventId(supply.target.circuit,supply.target),'TARGET_EVENT_FROM_ORIGINAL');
 const base=[...nodes.values()].filter(n=>n.kind==='DIAGNOSTIC_STAGE1_PACKET');
 assert(base.length===1&&base[0].payload.digest===sd&&base[0].payload.projectionDigest===digest(projection)&&base[0].payload.cutoff===graph.cutoff&&base[0].depends.length===0,'PROJECTION_PIN');
 const links=new Map();
 for(const l of projection.sourceLinks){
  assert(!links.has(l.path),'DUPLICATE_SOURCE_LINK');
  const raw=exactPath(supply,l.path);assert(raw&&digest(raw)===l.factDigest,'FACT_CONTENT_HASH');
  assert(eq(l.rootDigests,[raw.root,...(raw.corroboratingRoots??[])].map(digest)),'FACT_ROOT_LINKS');
  links.set(l.path,l);
 }
 // Bind each usable path to the recorded event and row, not merely to a
 // self-asserted binding object. Held/reference paths are never usable.
 const location=path=>{
  let m;
  if((m=/^(history|cancelled)\.\d+/.exec(path))||(m=/^archive\.\d+\.rows\.\d+/.exec(path))){const row=exactPath(supply,m[0]);return {path:m[0],row,event:row.event,horseId:row.horseId,pastNo:row.pastNo};}
  if((m=/^archive\.\d+\.(?:context|sourceContext)\./.exec(path))){const p=m[0].split('.').slice(0,2).join('.'),row=exactPath(supply,p);return {path:p,row,event:row.event,horseId:null,pastNo:null};}
  if((m=/^(?:roster|current\.byHorse)\.\d+/.exec(path))){const row=exactPath(supply,m[0]);return {path:m[0],row,event:target,horseId:row.horseId,pastNo:null};}
  throw Error('SOURCE_PATH_NOT_ADMITTED:'+path);
 };
 function checkBinding(r,l){assert(r.pin===sd&&r.binding&&r.binding.event===l.event&&r.binding.horseId===l.horseId&&r.binding.pastNo===l.pastNo,'PROJECTED_OWNER');
  assert(cutTime(r.observedAt,cut),'PROJECTED_TIME');}
 function rawRoot(r,l){
  checkBinding(r,l);
  const raw=exactPath(supply,r.pointer);assert(raw&&typeof raw==='object'&&digest(raw)===r.packetDigest,'ORIGINAL_ROOT_HASH');
  assert(r.observedAt===(raw.observedAt??raw.availableBy),'ORIGINAL_ROOT_TIME');
  for(const [key,v] of Object.entries({sourcePin:raw.pin??raw.snapshotId??null,sourceRef:raw.sourceRef??null,sourceRow:raw.index??raw.projectionRow??raw.pointer??raw.line??raw.sourceLocator?.projectionIndex??null,sourcePastNo:raw.pastNo??raw.sourceLocator?.pastNo??null,pairKey:digest(Object.fromEntries(Object.entries(raw).filter(([k])=>k!=='sourceField')))}))assert(eq(r.binding[key],v),'ORIGINAL_BINDING:'+key);
  if(raw.horseId!==undefined&&raw.horseId!==null)assert(raw.horseId===l.horseId&&r.binding.sourceHorseId===raw.horseId,'ORIGINAL_HORSE');
  if(raw.pastNo!==undefined&&l.pastNo!==null)assert(raw.pastNo===l.pastNo,'ORIGINAL_PAST_NO');
  return raw;
 }
 const events=new Map(),rows=new Map(),values=new Map();
 for(const e of graph.events){assert(!events.has(e.eventId),'DUPLICATE_EVENT');events.set(e.eventId,e);
  const id=e.nativeRaceIdentity,m=/^(JRA|NAR)-(\d{2})-(\d{4})(\d{2})(\d{2})-(\d{2})$/.exec(e.eventId);
  assert(m&&id.nativeId===e.eventId&&id.issuer===m[1]&&id.venueId===m[2]&&id.dateJst===m[3]+'-'+m[4]+'-'+m[5]&&id.raceNo===+m[6],'EVENT_IDENTITY');
  assert(e.eventId===target?e.role==='TARGET_CARD':e.role==='HISTORICAL_RESULT'&&id.dateJst<supply.target.raceDate,'EVENT_ROLE');
  const n=nodes.get(e.eventRoot);assert(n.kind==='DIAGNOSTIC_EVENT_IDENTITY'&&eq(n.payload,{id:e.eventId,...id,role:e.role})&&eq(n.depends,[base[0].id]),'EVENT_ROOT_IDENTITY');
  const no=new Set();for(const r of e.rows){const key=e.eventId+'|'+r.nativeId,num=r.observations.no.value;assert(!rows.has(key)&&!no.has(num)&&Number.isInteger(num)&&num>=1&&num<=24,'ROW_IDENTITY_UNIQUE');rows.set(key,r);no.add(num);}
 }
 assert(events.has(target),'MISSING_TARGET');
 const card=events.get(target);assert(card.rows.length===supply.roster.length&&supply.roster.every(h=>rows.get(target+'|'+h.horseId)?.observations.no.value===h.no),'TARGET_ROSTER_BOUND');
 const matchingRow=(p,l)=>{assert(l.event===p.eventId&&(p.horseId===null?raceFields.has(p.field):l.horseId===p.horseId),'SOURCE_FACT_OWNER');if(p.horseId!==null&&l.pastNo!==null)assert(rows.get(p.eventId+'|'+p.horseId)?.observations.no.value===l.pastNo,'SOURCE_FACT_NUMBER');};
 const roleKeys=new Set(['DIAGNOSTIC_STAGE1_PACKET','DIAGNOSTIC_EVENT_IDENTITY','DIAGNOSTIC_ROW_SOURCE_IDENTITY','DIAGNOSTIC_ROW_IDENTITY','DIAGNOSTIC_SOURCE_FIELD','DIAGNOSTIC_OBSERVATION','DIAGNOSTIC_UNAVAILABLE_FIELD','DIAGNOSTIC_HELD_SOURCE_CONFLICT','DIAGNOSTIC_PEER_SOURCE_FIELD','DIAGNOSTIC_PEER_FOLLOWUP_WITNESS','DIAGNOSTIC_HISTORICAL_PEER_FINISH_WITNESS','DIAGNOSTIC_RACE_LEVEL_LAP_WITNESS']);
 for(const n of nodes.values()){
  assert(roleKeys.has(n.kind),'UNRECOGNIZED_GRAPH_ROLE');
  const p=n.payload;
  if(n.kind==='DIAGNOSTIC_ROW_SOURCE_IDENTITY'){const l=location(p.root.pointer);rawRoot(p.root,l);assert(l.event===p.eventId&&l.horseId===p.horseId&&(l.pastNo??l.row.no)===p.horseNo&&eq(n.depends,[events.get(p.eventId).eventRoot]),'ROW_SOURCE_BINDING');}
  if(n.kind==='DIAGNOSTIC_ROW_IDENTITY'){assert(n.depends.length&&n.depends.every(d=>{const x=nodes.get(d);return ['DIAGNOSTIC_ROW_SOURCE_IDENTITY','DIAGNOSTIC_ROW_IDENTITY'].includes(x.kind)&&x.payload.eventId===p.eventId&&x.payload.horseId===p.horseId&&x.payload.horseNo===p.horseNo;}),'ROW_ID_DEPENDENCY');}
  if(n.kind!=='DIAGNOSTIC_SOURCE_FIELD')continue;
  const r=p.root.original,l=location(r.pointer);matchingRow(p,l);let v,key,unit;
  if(p.field==='status'||p.field==='displayName'){
   key=p.field==='status'?'status':'name';v=l.row[key];unit='literal';
   if(r.statusBasis){const b=r.statusBasis,identity=exactPath(supply,b.identityPointer);assert(b.rowDigest===digest(l.row)&&b.identityDigest===digest(identity)&&r.packetDigest===digest({rowDigest:b.rowDigest,status:l.row.status,identityRoot:b.identityDigest})&&r.pointer===l.path+'.status'&&b.identityPointer.startsWith(l.path+'.'),'STATUS_DERIVATION');rawRoot({...r,pointer:b.identityPointer,packetDigest:b.identityDigest},l);}
   else {assert(l.path.startsWith('roster.')&&r.pointer===l.path+'.identityRoot','ROSTER_LITERAL_SOURCE');rawRoot(r,l);}
   assert(p.field==='status'?statuses.has(v):typeof v==='string'&&v.length>0,'ROSTER_LITERAL');values.set(n.id,v);
  }else{
   rawRoot(r,l);const m=/^(.*)\.(root|corroboratingRoots\.\d+)$/.exec(r.pointer);assert(m&&links.has(m[1]),'ADMITTED_FACT_LINK');
   const f=exactPath(supply,m[1]);key=m[1].split('.').at(-1);v=f.value;unit=f.unit;
   if(m[1].startsWith('current.'))assert(f.scope===(raceFields.has(p.field)?'CURRENT_RACE':'CURRENT_RUNNER')&&f.horseId===(raceFields.has(p.field)?null:p.horseId),'CURRENT_FACT_ROLE');
   const converted=validateSourceValue(key,p.field,unit,v);values.set(n.id,converted);
   if(key==='labels'||key==='positions'||key==='ordinalUnlabeled'){
    const tag=JSON.parse(p.root.rowPointer);if(key==='labels')assert(tag.sourceRole==='LABEL'&&eq(tag.cornerLabels,v)&&!tag.unlabeledCorroboration,'LABEL_ROLE');
    else if(tag.sourceRole==='POSITION')assert(key==='positions'&&!tag.unlabeledCorroboration,'POSITION_ROLE');
    else assert(tag.unlabeledCorroboration===true&&!tag.cornerLabels,'UNLABELED_ROLE');
   }
  }
  assert(eq(p.root.sourceValue,v)&&p.root.unit===unit,'SOURCE_LITERAL_CONTENT');
  assert(n.depends.some(id=>id===events.get(p.eventId).eventRoot),'SOURCE_EVENT_DEPENDENCY');
  if(p.horseId!==null)assert(n.depends.some(id=>{const d=nodes.get(id);return d.kind==='DIAGNOSTIC_ROW_IDENTITY'&&d.payload.eventId===p.eventId&&d.payload.horseId===p.horseId;}),'SOURCE_ROW_DEPENDENCY');
 }
 for(const n of nodes.values())if(n.kind==='DIAGNOSTIC_OBSERVATION'){
  const p=n.payload,d=n.depends.map(x=>nodes.get(x));
  assert(d.length&&d.every(x=>x.kind==='DIAGNOSTIC_SOURCE_FIELD'&&x.payload.eventId===p.eventId&&x.payload.horseId===p.horseId&&x.payload.field===p.field),'OBSERVATION_SOURCE_ROLE');
  const measured=d.filter(x=>values.get(x.id)!==null);
  assert(measured.length&&measured.every(x=>eq(values.get(x.id),p.value)),'OBSERVATION_SOURCE_VALUE');
  if(p.field==='cornerPositionsLiteral'){
   const tagged=d.map(x=>({x,t:JSON.parse(x.payload.root.rowPointer),r:x.payload.root.original}));
   for(const a of tagged.filter(q=>q.t.sourceRole)){
    const other=a.t.sourceRole==='POSITION'?'LABEL':'POSITION';
    assert(tagged.some(b=>b.t.sourceRole===other&&a.t.pairedRootDigest===b.r.packetDigest&&b.t.pairedRootDigest===a.r.packetDigest&&a.r.binding.pairKey===b.r.binding.pairKey&&eq(a.t.cornerLabels,b.t.cornerLabels)),'OBSERVATION_CORNER_RECIPROCAL');
   }
  }
 }
 // Peer and lap values have separate producer records; verify them instead
 // of treating their roots as ordinary horse-numbered finish observations.
 for(const n of nodes.values())if(n.kind==='DIAGNOSTIC_PEER_SOURCE_FIELD'||n.kind==='DIAGNOSTIC_RACE_LEVEL_LAP_WITNESS'){
  const p=n.payload,r=p.root,raw=exactPath(supply,r.pointer);assert(r.pin===sd&&digest(raw)===r.packetDigest&&r.observedAt===(raw.observedAt??raw.availableBy)&&cutTime(r.observedAt,cut),'AUX_ROOT_HASH_TIME');
  const original=exactPath(supply,r.pointer.replace(/\.root$/,''));
  if(n.kind==='DIAGNOSTIC_PEER_SOURCE_FIELD'){
   assert(/^local\.peers\.\d+\.root$/.test(r.pointer)&&p.horseId===original.peerId&&p.field==='finish','PEER_RAW_OWNER');
   const prior=p.eventId===eventId('LOCAL',original.priorRace)&&r.binding.event===p.eventId,follow=p.eventId===eventId('LOCAL',original.followupRace)&&r.followupSourceRef===raw.followupSourceRef&&r.followupObservedAt===raw.followupObservedAt&&cutTime(r.followupObservedAt,cut);
   assert((prior||follow)&&p.value===(prior?original.priorFinish:original.followupFinish),'PEER_RAW_VALUE');
   assert(n.depends.length===1&&n.depends[0]===events.get(p.eventId).eventRoot,'PEER_EVENT_ROOT');
  }else{
   assert(/^local\.laps\.\d+\.root$/.test(r.pointer)&&p.eventId===r.binding.event&&p.eventId===eventId('LOCAL',original.event)&&eq(p.segments,original.segments)&&p.individualHorseSectionals===false&&p.distanceM===original.segments.at(-1).to_m&&Math.abs(p.winnerTimeSeconds-original.segments.reduce((s,x)=>s+x.seconds,0))<1e-9,'LAP_RAW_VALUE');
   assert(n.depends.includes(events.get(p.eventId).eventRoot)&&n.depends.includes(events.get(p.eventId).observations.distanceM.evidenceId),'LAP_EVENT_DISTANCE_DEPENDENCY');
  }
 }
 // Bind auxiliary derived comparisons to the exact prior/followup finish
 // witnesses and subject finish, not just any valid DAG ancestors.
 for(const n of nodes.values()){
  const p=n.payload;
  if(n.kind==='DIAGNOSTIC_HELD_SOURCE_CONFLICT')assert(projection.conflicts.some(x=>x.sourceDigest===p.sourceDigest&&x.event===p.eventId&&(p.horseId===null||x.horseId===p.horseId)),'CONFLICT_LEDGER');
  if(!['DIAGNOSTIC_PEER_FOLLOWUP_WITNESS','DIAGNOSTIC_HISTORICAL_PEER_FINISH_WITNESS'].includes(n.kind))continue;
  const ds=n.depends.map(id=>nodes.get(id)),pr=ds.filter(x=>x.kind==='DIAGNOSTIC_PEER_SOURCE_FIELD'&&x.payload.eventId===p.eventId&&x.payload.horseId===p.peerId&&x.payload.value===p.peerPriorFinish),fr=ds.filter(x=>x.kind==='DIAGNOSTIC_PEER_SOURCE_FIELD'&&x.payload.eventId===p.followupEventId&&x.payload.horseId===p.peerId&&x.payload.value===p.peerFollowupFinish);
  const subj=rows.get(p.eventId+'|'+p.horseId),f=subj?.observations.finish;
  assert(pr.length===1&&fr.length===1&&pr[0].payload.root.pointer===fr[0].payload.root.pointer&&f?.state==='REPORTED_DIAGNOSTIC_FACT'&&f.value===p.subjectFinish&&n.depends.includes(f.evidenceId)&&n.depends.includes(subj.observations.no.evidenceId),'PEER_DERIVED_FINISH_DEPENDENCIES');
  const raw=exactPath(supply,pr[0].payload.root.pointer.replace(/\.root$/,''));
  assert(supply.roster.find(h=>h.no===raw.currentNo)?.horseId===p.horseId&&p.sourceIndex===raw.root.index,'PEER_DERIVED_SUBJECT');
  if(n.kind==='DIAGNOSTIC_PEER_FOLLOWUP_WITNESS'){
   const prior=subj.observations.cornerPositionsLiteral;
   assert(prior?.state==='REPORTED_DIAGNOSTIC_FACT'&&n.depends.includes(prior.evidenceId),'PEER_PRIOR_CORNER');
   const pin=raw.root.pin??raw.root.snapshotId;
   const pRefs=matchingTacticalSources({eventId:p.eventId,row:subj,nodes,time:raw.root.observedAt,snapshotPin:pin});
   assert(pRefs.length&&pRefs.every(id=>n.depends.includes(id)),'PEER_PRIOR_EXACT_TACTICAL_ROOTS');
   const later=events.get(p.followupEventId).rows.filter(r=>r.observations.cornerPositionsLiteral?.state==='REPORTED_DIAGNOSTIC_FACT'&&n.depends.includes(r.observations.cornerPositionsLiteral.evidenceId)&&n.depends.includes(r.observations.no.evidenceId));
   assert(later.length&&p.strictSameSubjectWitness===later.some(r=>r.nativeId===p.horseId),'PEER_FOLLOWUP_CORNER');
   for(const r of later){const ids=matchingTacticalSources({eventId:p.followupEventId,row:r,nodes,time:raw.root.followupObservedAt,snapshotPin:pin});assert(ids.length&&ids.every(id=>n.depends.includes(id)),'PEER_FOLLOWUP_EXACT_TACTICAL_ROOTS');}
  }
 }
 const coverage=verifyOriginalFactCoverage(supply,projection,graph,nodes,links,graphHeld);
 return {schema:'WORK33_ORIGINAL_PACKET_CLOSURE_2',roots:nodes.size,sourceFields:values.size,sourceLinks:links.size,coverage,scope:'PROJECTED_PACKET_CORRESPONDENCE_ONLY_NOT_PROVIDER_AUTHENTICATION'};
}

// Independently enumerate all original fact slots, not just producer's
// selected sourceLinks. Each root must be used or have a specific hold.
export function verifyOriginalFactCoverage(supply,projection,graph,nodes,links,graphHeld){
 const inventory=[];
 const add=(fs,path,owner)=>{assert(fs&&typeof fs==='object'&&!Array.isArray(fs),'FACT_INVENTORY_SHAPE');for(const [key,f] of Object.entries(fs))inventory.push({path:path+'.'+key,key,f,...owner});};
 for(const k of ['history','cancelled'])for(const [i,r] of supply[k].entries())add(r.facts,k+'.'+i+'.facts',{event:r.event,horse:r.horseId,status:r.status});
 for(const [i,a] of supply.archive.entries()){
  for(const k of ['rows','unboundRows'])for(const [j,r] of a[k].entries())add(r.facts,'archive.'+i+'.'+k+'.'+j+'.facts',{event:a.event,horse:r.horseId,status:r.status});
  for(const k of ['context','sourceContext'])add(a[k],'archive.'+i+'.'+k,{event:a.event,horse:null,status:null});
 }
 for(const [i,r] of supply.current.byHorse.entries())add(r.facts,'current.byHorse.'+i+'.facts',{event:graph.target.eventId,horse:r.horseId,status:null});
 const active=new Set(),unavailable=new Set();
 function trace(id,set){if(set.has(id))return;assert(nodes.has(id),'COVERAGE_MISSING_ROOT');set.add(id);nodes.get(id).depends.forEach(d=>trace(d,set));}
 for(const e of graph.events)for(const r of [e,...e.rows])for(const o of Object.values(r.observations))trace(o.evidenceId,o.state==='REPORTED_DIAGNOSTIC_FACT'?active:unavailable);
 const byPath=new Map();
 for(const n of nodes.values())if(n.kind==='DIAGNOSTIC_SOURCE_FIELD'){
  const p=n.payload.root.original.pointer;const xs=byPath.get(p)??[];xs.push(n.id);byPath.set(p,xs);
 }
 const holds=[...projection.held,...graphHeld],ledger=[];
 for(const x of inventory){
  const link=links.get(x.path);assert(link&&link.factDigest===digest(x.f),'ORIGINAL_FACT_OMITTED:'+x.path);
  const pointers=[x.path+'.root',...(x.f.corroboratingRoots??[]).map((_,i)=>x.path+'.corroboratingRoots.'+i)];
  const explicit=holds.filter(h=>h.path===x.path&&h.sourceDigest===digest(x.f)&&['UNMAPPED_CLAIM_HELD','UNBOUND_OR_NONPERFORMANCE_FACT'].includes(h.reason));
  const conflicts=projection.conflicts.filter(c=>c.event===x.event&&c.fields.includes(x.key)&&(c.horseId===x.horse||raceFields.has(fieldMap[x.key]?.[0])));
  const roots=pointers.map(path=>{
   const ns=byPath.get(path)??[],a=ns.filter(id=>active.has(id)),b=ns.filter(id=>unavailable.has(id));
   const named=holds.filter(h=>Array.isArray(h.sourcePaths)&&h.sourcePaths.includes(path));
   if(a.length){assert(!explicit.length&&!conflicts.length,'HELD_FACT_USED:'+path);return {path,state:'OBSERVATION_DEPENDENCY',refs:a};}
   if(b.length)return {path,state:'CONFLICT_OR_REVISION_HELD',refs:b};
   if(explicit.length||conflicts.length||named.length)return {path,state:'EXPLICITLY_HELD',reasons:uniqCoverage([...explicit.map(h=>h.reason),...conflicts.map(()=> 'SOURCE_CONFLICT'),...named.map(h=>h.reason)])};
   throw Error('ORIGINAL_ROOT_WITHOUT_USE_OR_HOLD:'+path);
  });
  ledger.push({path:x.path,field:x.key,event:x.event,horse:x.horse,roots});
 }
 return {originalFactSlots:inventory.length,rootSlots:ledger.reduce((n,x)=>n+x.roots.length,0),ledger,scope:'MAPPED_FACT_INVENTORY_NOT_ALL_PROVIDER_MATERIALS'};
}
const uniqCoverage=x=>[...new Set(x)].sort();

// Work47: rederive every proposed source from original bytes; retain old closure.
import {projectWork47EventSources} from './work33-typed-projection.mjs';
import {verifyWork47EventGraph} from './work33-graph-guard.mjs';
export function verifyWork47SourceClosure(graph,projection,supply,graphHeld,originals,proposed){
 const legacy=verifySourceClosure(graph,projection,supply,graphHeld);
 const rebuilt=projectWork47EventSources(originals,graph.cutoff);
 if(JSON.stringify(rebuilt)!==JSON.stringify(proposed))throw Error('WORK47_ORIGINAL_REPROJECTION_MISMATCH');
 const bound=verifyWork47EventGraph(graph,rebuilt);
 return Object.freeze({schema:'WORK47_HELD_SOURCE_CLOSURE_1',legacyRootSlots:legacy.rootSlots,proposalDigest:rebuilt.digest,bindingCount:bound.bindings.length,analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false});
}

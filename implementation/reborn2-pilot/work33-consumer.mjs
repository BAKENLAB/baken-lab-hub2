// Codex18 private consumer candidate, not an admission authority.
// No data is read from disk/network by this module, no output is persisted.
// The actual runtime release remains disabled until a separately reviewed
// version pins source-use authorization and normal admission.
// Do NOT change this constant in an operator script or accept caller booleans.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectWork33,digest} from './work33-typed-projection.mjs';
import {verifyEvidenceGraph} from './work33-graph-guard.mjs';
import {verifySourceClosure} from './work33-source-closure.mjs';
import {auditAllEye} from './work33-eye15-audit.mjs';
import {reviewEyeCounterScope,verifyAnalysisCoverage} from './work33-analysis-review.mjs';
import {pairedOrdinalRoots,matchingTacticalSources,mergeStatusEntries,checkEyeClaimLink} from './work33-lineage.mjs';
// Same hash semantics as the pinned adapter, without loading its fixture/runtime dependencies before approval.
const sha=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
// Fixed gate. A future independently reviewed entry must provide a pinned
// release, not an operator option or caller-provided approval.
const APPROVED_RELEASE=null;
const expected=[
 {scope:'佐賀 5R 2026-11-28',circuit:'LOCAL',cutoff:'2026-11-28T14:55:00+09:00',post:'2026-11-28T17:00:00+09:00',subjects:7,history:34,bytes:1668487,packet:'8f09d7d3ee279251c3b733639c8db56cbf8c6fe7a27fb4a88af5e8d53dfd5c95',integration:'4ec4f3788753d2ff744ed06cc5c88b1d01a3275bcaecbdc949d56d33aef0c539',serialized:'7e5cbed1ab289c32c12dfd644ae66261fb077b66afd008af0e3d1ced69cc6215'},
 {scope:'佐賀 8R 2026-11-22',circuit:'LOCAL',cutoff:'2026-11-22T07:16:53.433Z',post:'2026-11-22T10:10:00Z',subjects:12,history:29,bytes:890001,packet:'05ee918550201e306c95b0551bed69c1d0edfaa1a58e8345c6732de611f8d259',integration:'725d56071981ec622de64ce2f58c4ef0629e379b414d11bcfc4489e8beaa2da7',serialized:'b9319044c0f31f66638d96198f76a17ef7b8c2906242688bb80524529cac5ae3'},
 {scope:'東京 9R 2026-11-23',circuit:'JRA',cutoff:'2026-11-23T05:19:59.999Z',post:'2026-11-23T05:20:00Z',subjects:12,history:48,bytes:3652807,packet:'a4e0572a105cfef508de90267dc15c3c16117ecd8be88066f68b3676f63d30ed',integration:'20996f13248420320cea040cfb0337e376c62bf2adf4396e978a65b990ffb648',serialized:'060eec9fa9770001b0746c922dc68a3b165794e5011400c531ffcf0cdb4f7b26'}
];
const uniq=a=>[...new Set(a)].sort(),canonicalEqual=(a,b)=>digest(a)===digest(b);
const hashBytes=x=>createHash('sha256').update(x).digest('hex');
const observed='REPORTED_DIAGNOSTIC_FACT';
const codes={佐賀:'32',船橋:'19',園田:'27',高知:'31',大井:'20',川崎:'21',浦和:'18',名古屋:'24',笠松:'23',金沢:'22',門別:'36',盛岡:'10',水沢:'11',姫路:'28',札幌:'01',函館:'02',福島:'03',新潟:'04',東京:'05',中山:'06',中京:'07',京都:'08',阪神:'09',小倉:'10'};
function verify(actual){
 assert(actual?.supply&&Array.isArray(actual.subjectItems)&&Array.isArray(actual.held),'ACTUAL_PACKET_REQUIRED');
 const s=actual.supply,t=s.target,p=expected.find(x=>x.packet===s.digest);assert(p,'WORK33_CANONICAL_PIN');
 assert.equal(t.circuit,p.circuit);assert.equal(t.cutoff,p.cutoff);assert.equal(t.post,p.post);assert.equal(t.track+' '+t.raceNo+'R '+t.raceDate,p.scope);
 assert.equal(s.roster.length,p.subjects);assert.equal(s.history.length,p.history);assert.equal(actual.subjectItems.length,p.subjects*115);
 const {digest:sd,...body}=s;assert.equal(digest(body),p.packet);assert.equal(actual.digest,p.integration);assert.equal(digest({supply:s,subjectItems:actual.subjectItems,held:actual.held}),p.integration);
 const serial=JSON.stringify(s);assert.equal(Buffer.byteLength(serial),p.bytes);assert.equal(hashBytes(serial),p.serialized);
 assert.equal(digest(JSON.parse(serial)),digest(s));for(const k of ['formalAdmission','publicationAllowed','persistenceAllowed'])assert.equal(s[k],false);
 // The producer's index/summary are not features. No traversal or copying
 // of arbitrary derived values to NORMAL; recompute all item outputs.
 return s;
}
function toGraph(p,{resolveCornerSources,assertTargetOutcomeIsolation}){
 const t=p.target,target=(t.circuit==='JRA'?'JRA':'NAR')+'-'+codes[t.track]+'-'+t.raceDate.replaceAll('-','')+'-'+String(t.raceNo).padStart(2,'0');
 const roots=new Map(),events=new Map(),pending=new Map(),held=[...p.held];
 const add=(kind,payload,depends=[])=>{const k='DIAGNOSTIC_'+kind,d=uniq(depends),id=sha([k,payload,d]);assert(d.every(q=>roots.has(q)),'DEPENDENCY_ORDER');roots.set(id,{id,kind:k,payload,depends:d});return id;};
 const base=add('STAGE1_PACKET',{digest:p.sourceDigest,projectionDigest:digest(p),scope:'WORK33_TYPED_PRIVATE_PROJECTION',cutoff:t.cutoff,formal:false});
 const ev=(id,role='HISTORICAL_RESULT')=>{
  if(events.has(id))return events.get(id);
  const m=/^(JRA|NAR)-(\d{2})-(\d{4})(\d\d)(\d\d)-(\d\d)$/.exec(id);assert(m);
  const dateJst=m[3]+'-'+m[4]+'-'+m[5];assert(role==='TARGET_CARD'?id===target:dateJst<t.raceDate,'TARGET_OR_LATER');
  const identity={issuer:m[1],nativeId:id,venueId:m[2],dateJst,raceNo:+m[6]};
  const e={eventId:id,role,nativeRaceIdentity:identity,eventRoot:add('EVENT_IDENTITY',{id,...identity,role},[base]),observations:{},rows:[]};events.set(id,e);return e;
 };
 const card=ev(target,'TARGET_CARD');
 const rr=(e,id,no,source)=>{
  const old=e.rows.find(x=>x.nativeId===id||x.observations.no.value===no);
  const witness=add('ROW_SOURCE_IDENTITY',{eventId:e.eventId,horseId:id,horseNo:no,root:source},[e.eventRoot]);
  if(old){assert.equal(old.nativeId,id);assert.equal(old.observations.no.value,no);const prior=old.observations.no.evidenceId;const ref=add('ROW_IDENTITY',{eventId:e.eventId,horseId:id,horseNo:no},[prior,witness]);old.observations.no.evidenceId=ref;return old;}
  const ref=add('ROW_IDENTITY',{eventId:e.eventId,horseId:id,horseNo:no},[witness]);
  const row={nativeId:id,observations:{no:{state:observed,value:no,evidenceId:ref}}};e.rows.push(row);return row;
 };
 const sourceNode=(e,r,k,x,unit,extra,sourceValue)=>add('SOURCE_FIELD',{eventId:e.eventId,horseId:r?.nativeId??null,field:k,root:{original:x,rowPointer:JSON.stringify(extra),unit,sourceValue},state:'REPORTED',reason:'TYPED_REPORTED_NOT_NATIVE_CERTIFIED'},[e.eventRoot,r?.observations.no.evidenceId??base]);
 const sources=(e,r,k,f,extra={})=>uniq([f.root,...(f.corroboratingRoots??[])].map(x=>sourceNode(e,r,k,x,f.unit,extra,f.value)));
 const queue=(e,r,k,f,v,extra={},explicitRefs=null)=>{
  if(f.value===undefined)f={...f,value:v};
  const key=JSON.stringify([e.eventId,r?.nativeId??null,k]),a=pending.get(key)??{e,r,k,entries:[]};a.entries.push({value:v,refs:explicitRefs??sources(e,r,k,f,extra),labels:extra.cornerLabels??null});pending.set(key,a);
 };
 const contextMap={distance:'distanceM',surface:'surfaceLiteral',going:'goingLiteral',direction:'directionLiteral',lap:'leaderLapSlots'};
 const runnerMap={finish:'finish',clock:'finishClockLiteral',final600:'final600Ms',weight:'weightG',bodyWeight:'bodyWeightKg',bodyWeightDelta:'bodyWeightDeltaKg',sex_age:'sexAge'};
 const clock=n=>{const ms=Math.round(n*1000);return Math.floor(ms/60000)+':'+String(Math.floor(ms%60000/1000)).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');};
 const convert=(k,v)=>k==='clock'?clock(v):['final600','weight','current_weight'].includes(k)?Math.round(v*1000):v;
 const fields=(e,r,f)=>{
  for(const [k,x] of Object.entries(f)){if(contextMap[k])queue(e,null,contextMap[k],x,x.value);else if(r&&runnerMap[k])queue(e,r,runnerMap[k],x,convert(k,x.value));}
  if(!r)return;
  const a=f.positions,b=f.labels,u=f.ordinalUnlabeled;
  if(a&&b&&a.value.length===b.value.length&&a.value.length>=2){
   const pairs=pairedOrdinalRoots(a,b);
   if(pairs.length){
    const labelled=uniq(pairs.flatMap(({position,label})=>[sourceNode(e,r,'cornerPositionsLiteral',position,a.unit,{cornerLabels:b.value,pairedRootDigest:label.packetDigest,sourceRole:'POSITION'},a.value),sourceNode(e,r,'cornerPositionsLiteral',label,b.unit,{cornerLabels:b.value,pairedRootDigest:position.packetDigest,sourceRole:'LABEL'},b.value)]));
    const rest=[a.root,...a.corroboratingRoots].filter(x=>!pairs.some(q=>q.position.packetDigest===x.packetDigest)).map(x=>sourceNode(e,r,'cornerPositionsLiteral',x,a.unit,{unlabeledCorroboration:true},a.value));
    const unusedLabels=[b.root,...b.corroboratingRoots].filter(x=>!pairs.some(q=>q.label.packetDigest===x.packetDigest));
    if(unusedLabels.length)held.push({event:e.eventId,horse:r.nativeId,reason:'UNPAIRED_LABEL_ROOTS',sourcePaths:unusedLabels.map(x=>x.pointer),sourceDigest:digest(unusedLabels)});
    queue(e,r,'cornerPositionsLiteral',a,a.value.join(','),{cornerLabels:b.value},uniq([...labelled,...rest]));
   }else {queue(e,r,'cornerPositionsLiteral',a,a.value.join(','),{unlabeledCorroboration:true});held.push({event:e.eventId,horse:r.nativeId,reason:'POSITION_LABEL_SOURCE_PAIR_UNBOUND',sourcePaths:[b.root,...b.corroboratingRoots].map(x=>x.pointer),sourceDigest:digest([a,b])});}
  }
  else if(a||b)held.push({event:e.eventId,horse:r.nativeId,field:'cornerPositionsLiteral',reason:'CHECKPOINT_PAIR_UNBOUND',sourcePaths:[a,b].filter(Boolean).flatMap(x=>[x.root,...x.corroboratingRoots].map(r=>r.pointer)),sourceDigest:digest([a??null,b??null])});
  if(u&&u.value.length>=2)queue(e,r,'cornerPositionsLiteral',u,u.value.join(','),{unlabeledCorroboration:true});
  else if(u)held.push({event:e.eventId,horse:r.nativeId,field:'cornerPositionsLiteral',reason:'ORDINAL_SEQUENCE_TOO_SHORT',sourcePaths:[u.root,...u.corroboratingRoots].map(r=>r.pointer)});
 };
 const roster=p.roster.map(h=>{const r=rr(card,h.horseId,h.no,h.identityRoot);queue(card,r,'status',{root:h.identityRoot,unit:'literal'},h.status);if(h.name)queue(card,r,'displayName',{root:h.identityRoot,unit:'literal'},h.name);return {horseId:h.horseId,horseNo:h.no,displayName:h.name??null,status:h.status};});
 // Install all admitted history/archive identities first so every later
 // observation depends on the complete corroborated identity node.
 const histories=[...p.history,...p.cancelled];
 for(const h of histories){const e=ev(h.event),src=h.root??Object.values(h.facts)[0]?.root;if(src)rr(e,h.horseId,h.pastNo,src);}
 for(const a of p.archive){const e=ev(a.event);for(const h of a.rows){const src=h.root??Object.values(h.facts)[0]?.root;if(src)rr(e,h.horseId,h.pastNo,src);}}
 const historyFields=(e,r,h)=>{fields(e,r,h.facts);if(h.statusRoot)queue(e,r,'status',{root:h.statusRoot,unit:'literal'},h.status);};
 for(const h of histories){const e=ev(h.event),r=e.rows.find(x=>x.nativeId===h.horseId);if(r)historyFields(e,r,h);else held.push({event:h.event,horse:h.horseId,reason:'NO_ADMITTED_HISTORY_ROOT'});}
 for(const a of p.archive){const e=ev(a.event);fields(e,null,a.context);for(const h of a.rows){const r=e.rows.find(x=>x.nativeId===h.horseId);if(r)historyFields(e,r,h);else held.push({event:h.event,horse:h.horseId,reason:'NO_ADMITTED_ARCHIVE_ROOT'});}}
 const cr={current_distance:'distanceM',current_surface:'surfaceLiteral',current_going:'goingLiteral',current_direction:'directionLiteral'},ch={current_weight:'weightG',current_weight_body:'bodyWeightKg',current_body_weight_delta:'bodyWeightDeltaKg',current_sex_age:'sexAge'};
 for(const h of p.current.byHorse){const r=card.rows.find(x=>x.nativeId===h.horseId);assert(r);for(const [k,f] of Object.entries(h.facts)){const field=cr[k]??ch[k];assert(field,'UNMAPPED_PROJECTED_CURRENT');queue(card,cr[k]?null:r,field,f,convert(k,f.value));}}
 const block=new Map();
 for(const c of p.conflicts)for(const field of c.fields){const k=contextMap[field]??runnerMap[field]??(field==='status'?'status':null)??(['positions','labels','ordinalUnlabeled'].includes(field)?'cornerPositionsLiteral':null);if(!k)continue;
  const e=events.get(c.event),subject=contextMap[field]?null:c.horseId,r=subject?e?.rows.find(x=>x.nativeId===subject):null;if(!e||subject&&!r)continue;
  const key=JSON.stringify([c.event,subject,k]),a=pending.get(key)??{e,r,k,entries:[]};pending.set(key,a);const ref=add('HELD_SOURCE_CONFLICT',{eventId:c.event,horseId:subject,field:k,sourceDigest:c.sourceDigest},[e.eventRoot,r?.observations.no.evidenceId??base]);block.set(key,uniq([...(block.get(key)??[]),ref]));
 }
 // Current condition observations from different source revisions cannot
 // be combined into a single coherent current declaration.
 const raceContext=[...pending.values()].filter(a=>a.e===card&&a.r===null);
 const versions=new Set();let versionUnbound=false;
 for(const a of raceContext)for(const ref of a.entries.flatMap(z=>z.refs)){
  const r=roots.get(ref)?.payload.root.original,b=r?.binding;
  if(!b?.sourcePin||!b.sourceRef||!r.observedAt)versionUnbound=true;
  else versions.add(JSON.stringify([b.sourcePin,b.sourceRef,r.observedAt]));
 }
 const revisionHold=versionUnbound||versions.size>1;
 for(const [key,a] of pending){
  const dest=a.r?a.r.observations:a.e.observations,subject=a.r?.nativeId??null,refs=uniq([...a.entries.flatMap(z=>z.refs),...(block.get(key)??[])]);
  const status=a.k==='status'?mergeStatusEntries(a.entries):null;
  if(status?.unknownRefs.length&&status.value!=='UNKNOWN')held.push({event:a.e.eventId,horse:subject,field:'status',reason:'UNKNOWN_STATUS_SOURCE_NOT_ASSERTION_OF_KNOWN_STATUS',refs:status.unknownRefs});
  let reason=block.has(key)?'UPSTREAM_SOURCE_CONFLICT':status?status.conflict?'HISTORICAL_STATUS_CONFLICT':null:!a.entries.every(z=>canonicalEqual(z.value,a.entries[0].value))?'OBSERVED_VALUE_CONFLICT':null;
  if(!reason&&a.e===card&&a.r===null&&revisionHold)reason='CURRENT_DECLARATION_REVISION_NOT_BOUND';
  if(!reason&&a.k==='cornerPositionsLiteral'&&a.entries.length){const c=resolveCornerSources(a.entries.flatMap(z=>z.refs.map(ref=>({ref,labels:z.labels}))),a.entries[0].value.split(',').length);if(c.state==='LABEL_CONFLICT')reason='CORNER_LABEL_CONFLICT';}
  if(reason){const ref=add('UNAVAILABLE_FIELD',{eventId:a.e.eventId,horseId:subject,field:a.k,state:'CONFLICT',value:null,reason},refs);dest[a.k]={state:'CONFLICT',value:null,evidenceId:ref,reason};held.push({event:a.e.eventId,horse:subject,field:a.k,reason});continue;}
  assert(a.entries.length);const value=status?status.value:a.entries[0].value,ref=add('OBSERVATION',{eventId:a.e.eventId,horseId:subject,field:a.k,state:'REPORTED',value},status?status.refs:refs);dest[a.k]={state:observed,value,evidenceId:ref};
 }
 // A conflicting or explicit non-finish status may not coexist with an
 // admitted historical finish/clock or ordinal performance claim.
 for(const e of events.values())if(e.role==='HISTORICAL_RESULT')for(const r of e.rows){
  const st=r.observations.status;if(!st||st.state!== 'CONFLICT'&&!['CANCELLED','EXCLUDED','DID_NOT_FINISH','DISQUALIFIED'].includes(st.value))continue;
  for(const k of ['finish','finishClockLiteral','final600Ms','cornerPositionsLiteral']){
   const f=r.observations[k];if(!f||f.state!==observed)continue;
   const reason='HISTORICAL_STATUS_PERFORMANCE_CONFLICT',ref=add('UNAVAILABLE_FIELD',{eventId:e.eventId,horseId:r.nativeId,field:k,state:'CONFLICT',value:null,reason},[f.evidenceId,st.evidenceId]);
   r.observations[k]={state:'CONFLICT',value:null,evidenceId:ref,reason};held.push({event:e.eventId,horse:r.nativeId,field:k,reason});
  }
 }
 const lid=z=>'NAR-'+codes[z.track]+'-'+z.raceDate.replaceAll('-','')+'-'+String(z.raceNo).padStart(2,'0');
 for(const z of p.local.peers){
  const a=events.get(lid(z.priorRace)),b=events.get(lid(z.followupRace)),h=roster.find(x=>x.horseNo===z.currentNo),r=a?.rows.find(x=>x.nativeId===h?.horseId),f=r?.observations.finish;
  if(!a||!b||!h||f?.state!==observed){held.push({reason:'PEER_SUBJECT_FINISH_OR_EVENT_UNBOUND',sourceDigest:digest(z)});continue;}
  // Never turn the peer witness into a fabricated numbered starter.
  const pr=add('PEER_SOURCE_FIELD',{eventId:a.eventId,horseId:z.peerId,field:'finish',value:z.priorFinish,root:z.root},[a.eventRoot]);
  const fr=add('PEER_SOURCE_FIELD',{eventId:b.eventId,horseId:z.peerId,field:'finish',value:z.followupFinish,root:z.root},[b.eventRoot]);
  const deps=[pr,fr,f.evidenceId,r.observations.no.evidenceId];
  const priorCorner=r.observations.cornerPositionsLiteral;
  const matching=(e,q,ts)=>matchingTacticalSources({eventId:e.eventId,row:q,nodes:roots,time:ts,snapshotPin:z.root.binding?.sourcePin});
  const priorRefs=matching(a,r,z.root.observedAt);
  const laterRows=b.rows.map(q=>({q,refs:matching(b,q,z.root.followupObservedAt)})).filter(x=>x.refs.length);
  const tactical=priorRefs.length>0&&laterRows.length>0;
  const value={eventId:a.eventId,followupEventId:b.eventId,horseId:h.horseId,peerId:z.peerId,subjectFinish:f.value,peerPriorFinish:z.priorFinish,peerFollowupFinish:z.followupFinish,sourceIndex:z.root.index};
  if(tactical){add('PEER_FOLLOWUP_WITNESS',{...value,strictSameSubjectWitness:laterRows.some(({q})=>q.nativeId===h.horseId),ordinalConflictInPriorWitness:false,scope:'REPORTED_PEER_HISTORY_NOT_CLASS_CERTIFIED'},[...deps,priorCorner.evidenceId,...priorRefs,...laterRows.flatMap(({q,refs})=>[q.observations.no.evidenceId,q.observations.cornerPositionsLiteral.evidenceId,...refs])]);}
  else{add('HISTORICAL_PEER_FINISH_WITNESS',{...value,scope:'HISTORICAL_REPORTED_FINISH_ONLY_NO_TACTICAL_OR_GRADE_EFFECT'},deps);held.push({event:a.eventId,horse:h.horseId,reason:'PEER_TACTICAL_CORNER_LINEAGE_HELD',sourceDigest:digest(z)});}
 }
 for(const z of p.local.laps){const e=events.get(lid(z.event)),d=e?.observations.distanceM;if(d?.state!==observed||z.segments.at(-1).to_m!==d.value){held.push({reason:'LAP_DISTANCE_UNBOUND',sourceDigest:digest(z)});continue;}const total=z.segments.reduce((n,q)=>n+q.seconds,0);add('RACE_LEVEL_LAP_WITNESS',{eventId:e.eventId,distanceM:d.value,segments:z.segments,winnerTimeSeconds:total,root:z.root,individualHorseSectionals:false},[e.eventRoot,d.evidenceId]);}
 const packet={scope:'PRIVATE_REPORTED_FACT_GRAPH_ONLY',target:{eventId:target},cutoff:t.cutoff,events:[...events.values()],roots:[...roots.values()]};
 assertTargetOutcomeIsolation(packet);
 verifyEvidenceGraph(packet);
 return {packet,roster,held,sourceLinks:p.sourceLinks};
}
// Compare actual claim semantics, not just counts or evidence-ID changes.
// Keep all counters and do not claim a benefit from a mere added reference.
function compareEye(on,off,graph){
 assert.equal(on.sourceGraphDigest,off.sourceGraphDigest,'EYE_GRAPH_CHANGED');
 const changes=[];
 for(const a of on.runners){const b=off.runners.find(q=>q.horse===a.horse);assert(b);const items=[];
  const value=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(value):Object.fromEntries(Object.entries(x).filter(([k])=>!['id','eyeId','findingId','commonFindingId','refs','directRefs','evidenceId','eyeFeedback'].includes(k)).map(([k,v])=>[k,value(v)]));
  for(const x of a.items){if(!x.item.startsWith('RANK'))continue;const y=b.items.find(q=>q.item===x.item);assert(y);const f=z=>uniq(z.findings.map(q=>digest(value({type:q.type,state:q.state,value:q.value,limits:q.limits??[]}))));const u=f(x),v=f(y);if(!canonicalEqual(u,v))items.push({item:x.item,added:u.filter(q=>!v.includes(q)),removed:v.filter(q=>!u.includes(q))});}
  const paths=z=>value({win:z.winPaths,place:z.placePaths,counter:z.counterPaths,axes:z.axes,applicability:z.currentAbility?.applicability});
  const strict=z=>value({win:z.baselineSnapshot?.winPaths??z.winPaths,place:z.baselineSnapshot?.placePaths??z.placePaths,counter:z.baselineSnapshot?.counterPaths??z.counterPaths});
  const addedSupported=[...a.winPaths,...a.placePaths].filter(p=>![...b.winPaths,...b.placePaths].some(q=>canonicalEqual(value(p),value(q))));
  const feedback=a.feedback??[],affected=new Set(items.map(x=>x.item));
  const linked=feedback.flatMap(f=>{const link=checkEyeClaimLink({feedback:f,on:a,off:b,addedSupported,affected,graph});return link?[link]:[];});
  changes.push({horse:a.horse,commonClaims:items,semanticPathOrAxisChanged:!canonicalEqual(paths(a),paths(b)),strictPathChanged:!canonicalEqual(strict(a),strict(b)),primaryResearchPathChanged:!canonicalEqual(value({win:a.winPaths,place:a.placePaths,counter:a.counterPaths,axes:a.axes}),value({win:b.winPaths,place:b.placePaths,counter:b.counterPaths,axes:b.axes})),conditionalResponseChanged:!canonicalEqual(value(a.currentAbility?.conditionalResponse??null),value(b.currentAbility?.conditionalResponse??null)),strictGradeBefore:b.baselineDiagnosticGrade?.grade??b.unapprovedCandidateGrade,strictGradeAfter:a.baselineDiagnosticGrade?.grade??a.unapprovedCandidateGrade,strictFeedback:feedback,partialFeedback:a.decisionEvidence?.integratedDecision?.eyeFeedback??[],supportedPathLinkedFeedback:linked,routeCounterReview:reviewEyeCounterScope(a,b,linked),scope:'DIAGNOSTIC_CHANGE_NOT_CERTIFIED_CURRENT_BENEFIT'});
 }
 return changes;
}
// Complete computation path is coded but deliberately inaccessible in this
// release. Only a future independently reviewed version can pin approval
// and the required exact runtime/dependency configuration.
export async function runWork33Consumer(actual){
 assert(APPROVED_RELEASE!==null,'SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED');
 // A release approval must cover internal computation of this exact scope,
 // no transfer, export, persistence, network or production authority.
 const {verifyApprovedExecution}=await import('./work-common-contract.mjs');
 await verifyApprovedExecution(APPROVED_RELEASE);
 const s=verify(actual);
 assert(APPROVED_RELEASE.supplyPins.includes(s.digest),'SCOPE_NOT_APPROVED');
 // A future approved release must add and independently verify a complete
 // transitive dependency lock and isolated runtime policy before import.
 const projection=projectWork33(s);
 const {resolveCornerSources}=await import('./stage1-input-guard.mjs');
 const {assertTargetOutcomeIsolation}=await import('./normal-target-isolation.mjs');
 const {computeNormalDiagnostic}=await import('./normal-engine.mjs');
 const g=toGraph(projection,{resolveCornerSources,assertTargetOutcomeIsolation});
 const sourceClosure=verifySourceClosure(g.packet,projection,s,g.held);
 const {prepareScopedGraph}=await import('./normal-eye-scoped.mjs');
 const analysisGraph=prepareScopedGraph(g.packet);
 const off=computeNormalDiagnostic(analysisGraph,g.roster,{eyeEnabled:false}),on=computeNormalDiagnostic(analysisGraph,g.roster,{eyeEnabled:true});
 for(const o of [on,off]){assert.equal(o.runners.length,s.roster.length);assert(o.runners.every(h=>h.items.length===115&&h.formalGrade===null));assert.equal(o.publicationAllowed,false);assert.equal(o.persistenceAllowed,false);}
 const coverage=verifyAnalysisCoverage(on,off,g.roster);
 const eye=compareEye(on,off,analysisGraph);
 const eye15=on.runners.map(h=>({horse:h.horse,items:auditAllEye(h,off.runners.find(x=>x.horse===h.horse),analysisGraph,eye.find(x=>x.horse===h.horse).routeCounterReview)}));
 // Private in-memory result ONLY; the approved source operator must not
 // serialize or export it under the current false flags.
 return {scope:'PRIVATE_RETROSPECTIVE_DIAGNOSTIC_ONLY',on,off,eye,eye15,coverage,sourceClosure,held:g.held,sourceLinks:g.sourceLinks,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false};
}

// Work47 migration entry. Same disabled release as original; never calls NORMAL.
import {projectWork47EventSources} from './work33-typed-projection.mjs';
import {verifyWork47SourceClosure} from './work33-source-closure.mjs';
import {prepareHeldRaceLedger} from '../reborn2-work47/support/source-ledger.mjs';
export async function prepareWork47HeldSupply(actual,originals){
 assert(APPROVED_RELEASE!==null,'WORK47_SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED');
 const {verifyApprovedExecution}=await import('./work-common-contract.mjs');await verifyApprovedExecution(APPROVED_RELEASE);
 const s=verify(actual);assert(APPROVED_RELEASE.supplyPins.includes(s.digest),'SCOPE_NOT_APPROVED');
 const projection=projectWork33(s);const {resolveCornerSources}=await import('./stage1-input-guard.mjs');const {assertTargetOutcomeIsolation}=await import('./normal-target-isolation.mjs');
 const g=toGraph(projection,{resolveCornerSources,assertTargetOutcomeIsolation});
 const proposed=projectWork47EventSources(originals,g.packet.cutoff);
 const closure=verifyWork47SourceClosure(g.packet,projection,s,g.held,originals,proposed);
 const ledger=prepareHeldRaceLedger(g.packet,originals);
 return Object.freeze({schema:'WORK47_HELD_MATERIAL_SUPPLY_1',closure,ledger,analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false});
}

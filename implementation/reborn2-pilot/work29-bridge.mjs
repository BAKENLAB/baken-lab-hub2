// Codex15 Stage1 -> existing NORMAL private diagnostic bridge.
// No native admission, no new scoring or relaxation. Exact Work29 supply only;
// separate actual overlapping source reconstruction is not a Work29 replay.
import assert from 'node:assert/strict';
import {sha} from './adapter.mjs';
import {computeNormalDiagnostic} from './normal-engine.mjs';
import {assertTargetOutcomeIsolation} from './work11-original-replay.mjs';
import {validateStage1Supply,resolveCornerSources} from './stage1-input-guard.mjs';
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
const pins=new Set(['670d8ffaa89a584f695982fb4dc7361afcfef1792a531b51036f0c5cdbeecb4c','54086598591800da0fea70c86bb21a4ef41c2ce1fa61d417dfae48d56124a87c','d2553c28eee8db8aace7ee943a7e11dfc79fe9660b08362a41cd9115733b7b7c']);
const P='5d364d4cc8c7843167390b1400058e85c8579f3dbc732084d7cee4b25ee97e17',W='c5c812ada7aad222bf5408053e31ca0a5a5f6da8d4b7f928ed0b059515541654';
const codes={佐賀:'32',船橋:'19',園田:'27',高知:'31',大井:'20',川崎:'21',浦和:'18',名古屋:'24',金沢:'22',門別:'36',盛岡:'10',水沢:'11',笠松:'23',姫路:'28',札幌:'01',函館:'02',福島:'03',新潟:'04',東京:'05',中山:'06',中京:'07',京都:'08',阪神:'09',小倉:'10'};
const eid=(c,t,d,n)=>(c==='JRA'?'JRA':'NAR')+'-'+codes[t]+'-'+d.replaceAll('-','')+'-'+String(n).padStart(2,'0');
const uniq=a=>[...new Set(a)].sort(),same=(a,b)=>canonical(a)===canonical(b),integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b,finite=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const state='REPORTED_DIAGNOSTIC_FACT';
function graph(s,mode){
 const inputValidation=validateStage1Supply(s);
 assert.equal(s.schema,'REBORN2_STAGE1_STORED_FACT_SUPPLY_1');assert.equal(s.scope,'PRIVATE_PARTIAL_CANDIDATE_NOT_NATIVE');
 for(const k of ['formalAdmission','publicationAllowed','persistenceAllowed'])assert.equal(s[k],false);
 const {digest,...body}=s;assert.equal(sha(canonical(body)),digest,'STAGE1_CANONICAL_DIGEST');
 const t=s.target,cut=Date.parse(t.cutoff),post=Date.parse(t.post);
 assert.ok(Number.isFinite(cut)&&Number.isFinite(post)&&cut<post&&['JRA','LOCAL'].includes(t.circuit)&&codes[t.track]&&/^\d{4}-\d{2}-\d{2}$/.test(t.raceDate)&&integer(t.raceNo,1,14));
 const targetId=eid(t.circuit,t.track,t.raceDate,t.raceNo),idPattern=t.circuit==='JRA'?/^\d{10}$/:/^\d{11}$/;
 assert.ok(s.roster.length>0&&new Set(s.roster.map(h=>h.no)).size===s.roster.length&&new Set(s.roster.map(h=>h.horseId)).size===s.roster.length);
 if(t.expectedCount!==undefined)assert.equal(t.expectedCount,s.roster.length);
 const before=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&Date.parse(x)<=cut;
 const rootOK=r=>r&&before(r.observedAt??r.availableBy)&&['createdAt','updatedAt','followupObservedAt'].every(k=>r[k]===undefined||before(r[k]))&&Boolean(r.sourceRef||r.pin||r.zipSha256||r.rowId||r.snapshotId||r.archiveRaceId);
 const roots=new Map(),events=new Map(),pending=new Map(),held=[],mapped=new Set();
 const add=(kind,payload,depends=[])=>{const k='DIAGNOSTIC_'+kind,d=uniq(depends),id=sha([k,payload,d]);assert.ok(d.every(q=>roots.has(q)));roots.set(id,{id,kind:k,payload,depends:d});return id;};
 const supplyRoot=add('STAGE1_PACKET',{digest,mode,cutoff:t.cutoff,formal:false});
 const event=(id,role='HISTORICAL_RESULT')=>{
  if(events.has(id))return events.get(id);
  const m=/^(JRA|NAR)-(\d{2})-(\d{4})(\d{2})(\d{2})-(\d{2})$/.exec(id);assert.ok(m&&m[1]===(t.circuit==='JRA'?'JRA':'NAR'));
  const dateJst=m[3]+'-'+m[4]+'-'+m[5];assert.ok(role==='TARGET_CARD'?id===targetId&&dateJst===t.raceDate:dateJst<t.raceDate,'TARGET_OR_LATER_HISTORY');
  const nativeRaceIdentity={issuer:m[1],nativeId:id,venueId:m[2],dateJst,raceNo:Number(m[6])};
  const e={eventId:id,role,nativeRaceIdentity,eventRoot:add('EVENT_IDENTITY',{id,...nativeRaceIdentity,role},[supplyRoot]),observations:{},rows:[]};events.set(id,e);return e;
 };
 const card=event(targetId,'TARGET_CARD'),roster=[];
 const source=(e,h,k,f,extra={})=>add('SOURCE_FIELD',{eventId:e.eventId,horseId:h?.nativeId??null,field:k,root:{rowPointer:JSON.stringify(extra),original:f.root,sourceField:f.sourceField??f.root?.sourceField??k,unit:f.unit,tier:f.tier??null},state:'REPORTED',reason:'WORK29_CANDIDATE_NOT_NATIVE_OR_CERTIFIED'},[e.eventRoot,h?.observations.no.evidenceId??supplyRoot]);
 function row(e,id,no,root){
  assert.ok(idPattern.test(id)&&integer(no,1,24)&&rootOK(root),'ROW_IDENTITY_OR_TIME');
  const existing=e.rows.find(r=>r.nativeId===id||r.observations.no.value===no);
  if(existing){assert.equal(existing.nativeId,id);assert.equal(existing.observations.no.value,no);return existing;}
  const ref=add(e.role==='TARGET_CARD'?'TARGET_ROSTER_ROW':'HISTORICAL_ROW_IDENTITY',{eventId:e.eventId,horseId:id,horseNo:no,root},[e.eventRoot]);
  const r={nativeId:id,observations:{no:{state,value:no,evidenceId:ref}}};e.rows.push(r);return r;
 }
 const queue=(e,r,k,f,value,extra={})=>{
  if(!rootOK(f?.root)||value===null||value===undefined){held.push({event:e.eventId,horse:r?.nativeId??null,field:k,reason:'VALUE_UNIT_OR_SOURCE_HELD'});return;}
  const key=JSON.stringify([e.eventId,r?.nativeId??null,k]);const a=pending.get(key)??{e,r,k,list:[]};a.list.push({value,ref:source(e,r,k,f,k==='cornerPositionsLiteral'&&!extra.cornerLabels?{...extra,unlabeledCorroboration:true}:extra)});pending.set(key,a);mapped.add(k);
 };
 const literal=f=>typeof f?.value==='string'&&f.value.trim()&&f.unit==='literal'?f.value:null;
 const number=(f,unit,a,b,whole=false)=>f?.unit===unit&&(whole?integer(f.value,a,b):finite(f.value,a,b))?f.value:null;
 const weight=f=>{const n=number(f,'kg',40,80);return n===null?null:Math.round(n*1000);};
 const clock=f=>{const n=number(f,'s',20,1200);if(n===null)return null;const ms=Math.round(n*1000);return Math.floor(ms/60000)+':'+String(Math.floor(ms%60000/1000)).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');};
 const context=(e,facts)=>{for(const [a,b] of [['distance','distanceM'],['surface','surfaceLiteral'],['going','goingLiteral'],['direction','directionLiteral']])if(facts[a])queue(e,null,b,facts[a],a==='distance'?number(facts[a],'m',600,5000,true):literal(facts[a]));
  // Class titles, rules, reported counts and unclassified archive rows
  // remain held; never turn coverage or a field length into declaredCount.
  if(facts.classLiteral)held.push({event:e.eventId,field:'classLiteral',reason:'CLASS_RULE_AND_LITERAL_SEMANTICS_NOT_CERTIFIED',source:rootOK(facts.classLiteral.root)?source(e,null,'classLiteral',facts.classLiteral):null});
  if(facts.lap){const f=facts.lap;if(f.unit==='s_race_level_200m_segments'&&Array.isArray(f.value)&&f.value.length&&f.value.every(x=>finite(x,3,40)))queue(e,null,'leaderLapSlots',f,f.value);else held.push({event:e.eventId,field:'lap',reason:'LAP_UNIT_OR_RECONCILIATION_HELD'});}
 };
 const historical=(e,r,f)=>{for(const [a,b,convert] of [['finish','finish',x=>number(x,'ordinal',1,24,true)],['clock','finishClockLiteral',clock],['final600','final600Ms',x=>{const n=number(x,'s',20,90);return n===null?null:Math.round(n*1000);}],['weight','weightG',weight],['bodyWeight','bodyWeightKg',x=>number(x,'kg',250,800,true)],['bodyWeightDelta','bodyWeightDeltaKg',x=>number(x,'kg',-100,100,true)],['sex_age','sexAge',literal],['equipment','equipmentLiteral',literal]])if(f[a])queue(e,r,b,f[a],convert(f[a]));
  const a=f.positions,b=f.labels,u=f.ordinalUnlabeled,seq=x=>Array.isArray(x)&&x.length>=2&&x.every(n=>integer(n,1,24));
  if(a&&b&&a.unit==='ordinal_sequence_labeled'&&b.unit==='corner_labels'&&seq(a.value)&&Array.isArray(b.value)&&b.value.length===a.value.length&&b.value.every((n,i)=>integer(n,1,4)&&(!i||n>b.value[i-1]))&&rootOK(b.root)){
   const v={...a,root:{...a.root,labelsRoot:b.root}};queue(e,r,'cornerPositionsLiteral',v,a.value.join(','),{cornerLabels:b.value});
   if(u&&u.unit==='ordinal_sequence_unlabeled'&&seq(u.value))queue(e,r,'cornerPositionsLiteral',u,u.value.join(','));
  }else if(u&&u.unit==='ordinal_sequence_unlabeled'&&seq(u.value))queue(e,r,'cornerPositionsLiteral',u,u.value.join(','));
 };
 for(const h of s.roster){assert.ok(['ACTIVE','CANCELLED','EXCLUDED','UNKNOWN'].includes(h.status));const r=row(card,h.horseId,h.no,h.identityRoot);
  queue(card,r,'status',{root:h.identityRoot,unit:'literal',tier:'REPORTED_ROSTER_STATUS'},h.status);
  if(typeof h.name==='string'&&h.name)queue(card,r,'displayName',{root:h.identityRoot,unit:'literal'},h.name);
  roster.push({horseId:h.horseId,horseNo:h.no,status:h.status,displayName:h.name??null});
 }
 const byNo=new Map(roster.map(h=>[h.horseNo,h]));
 for(const h of s.current?.byHorse??[]){const own=byNo.get(h.no);assert.ok(own&&own.horseId===h.horseId);const r=card.rows.find(q=>q.nativeId===h.horseId);
  for(const [k,f] of Object.entries(h.facts)){assert.ok(f.scope==='CURRENT_RACE'?f.horseId===null:f.scope==='CURRENT_RUNNER'&&f.horseId===h.horseId);assert.ok(same(f.target,{circuit:t.circuit,raceDate:t.raceDate,track:t.track,raceNo:t.raceNo}));
   const raceMap={current_distance:['distanceM',x=>number(x,'m',600,5000,true)],current_surface:['surfaceLiteral',literal],current_going:['goingLiteral',literal],current_direction:['directionLiteral',literal]}, runnerMap={current_weight:['weightG',weight],current_weight_body:['bodyWeightKg',x=>number(x,'kg',250,800,true)],current_body_weight_delta:['bodyWeightDeltaKg',x=>number(x,'kg',-100,100,true)],current_equipment:['equipmentLiteral',literal],current_sex_age:['sexAge',literal]};
   const a=raceMap[k]??runnerMap[k];if(a){assert.equal(f.scope,raceMap[k]?'CURRENT_RACE':'CURRENT_RUNNER');queue(card,raceMap[k]?null:r,a[0],f,a[1](f));}
   else if(k!=='current_date')held.push({event:targetId,horse:f.horseId,field:k,reason:'NO_APPROVED_NORMAL_OBSERVATION_MAPPING'});
  }
 }
 for(const h of s.history){const own=byNo.get(h.currentNo);assert.ok(own&&own.horseId===h.horseId);const e=event(h.event);const root=Object.values(h.facts??{}).find(f=>rootOK(f.root))?.root;
  if(!root){held.push({event:h.event,horse:h.horseId,reason:'NO_BOUND_HISTORY_ROOT'});continue;}const r=row(e,h.horseId,h.pastNo,root);context(e,h.facts);historical(e,r,h.facts);
 }
 for(const a of s.archive){const e=event(a.event);context(e,a.sourceContext??a.context??{});for(const h of a.rows){if(!h.horseId||!rootOK(h.root)){held.push({event:a.event,reason:'ARCHIVE_ROW_IDENTITY_HELD'});continue;}const r=row(e,h.horseId,h.pastNo,h.root);historical(e,r,h.facts??{});}}
 // Source conflicts are never overwritten by another channel.
 const blocked=new Set();
 for(const z of s.conflicts??[]){if(z.fact&&z.key){const [ev,no,id]=z.key.split('|');const k={finish:'finish',clock:'finishClockLiteral',final600:'final600Ms',distance:'distanceM',surface:'surfaceLiteral',going:'goingLiteral',direction:'directionLiteral',positions:'cornerPositionsLiteral',labels:'cornerPositionsLiteral',ordinalUnlabeled:'cornerPositionsLiteral',weight:'weightG'}[z.fact];if(k)blocked.add(JSON.stringify([ev,['distanceM','surfaceLiteral','goingLiteral','directionLiteral'].includes(k)?null:id,k]));}
  if(z.reason?.includes('ORDINAL')&&z.key){const [ev,no,id]=z.key.split('|');blocked.add(JSON.stringify([ev,id,'cornerPositionsLiteral']));}
  if(z.reason?.includes('ORDINAL')&&z.event&&z.horseId)blocked.add(JSON.stringify([z.event,z.horseId,'cornerPositionsLiteral']));
 }
 for(const [key,a] of pending){const dest=a.r?a.r.observations:a.e.observations,subject=a.r?.nativeId??null,refs=uniq(a.list.map(x=>x.ref));
  if(blocked.has(key)||!a.list.every(x=>same(x.value,a.list[0].value))){const ref=add('UNAVAILABLE_FIELD',{eventId:a.e.eventId,horseId:subject,field:a.k,state:'CONFLICT',value:null,reason:'STAGE1_SOURCE_CONFLICT'},refs);dest[a.k]={state:'CONFLICT',value:null,evidenceId:ref,reason:'STAGE1_SOURCE_CONFLICT'};continue;}
  // Same numeric sequence with incompatible labelled checkpoints is a
  // convention conflict. All matching labelled AND unlabeled sources remain.
  if(a.k==='cornerPositionsLiteral'){
   const c=resolveCornerSources(refs.map(id=>({ref:id,labels:JSON.parse(roots.get(id).payload.root.rowPointer).cornerLabels??null})),a.list[0].value.split(',').length);
   if(c.state==='LABEL_CONFLICT'){const reason='STAGE1_CORNER_LABEL_CONFLICT',ref=add('UNAVAILABLE_FIELD',{eventId:a.e.eventId,horseId:subject,field:a.k,state:'CONFLICT',value:null,reason},c.deps);dest[a.k]={state:'CONFLICT',value:null,evidenceId:ref,reason};held.push({event:a.e.eventId,horse:subject,field:a.k,reason});continue;}
  }
  const ref=add('OBSERVATION',{eventId:a.e.eventId,horseId:subject,field:a.k,state:'REPORTED',value:a.list[0].value},refs);dest[a.k]={state,value:a.list[0].value,evidenceId:ref};
 }
 // Explicitly preserve conflict even when the upstream supply removed both ordinals.
 for(const z of s.conflicts??[]){if(!z.reason?.includes('ORDINAL'))continue;const ev=z.event??z.key?.split('|')[0],id=z.horseId??z.key?.split('|')[2],e=events.get(ev),r=e?.rows.find(q=>q.nativeId===id);if(!r||r.observations.cornerPositionsLiteral?.state==='CONFLICT')continue;
  const deps=[e.eventRoot,r.observations.no.evidenceId];if(rootOK(z.cardRoot)&&rootOK(z.storedRoot)){deps.push(source(e,r,'cornerPositionsLiteral',{root:z.cardRoot,unit:'ordinal_sequence_unlabeled',tier:'CONFLICT_CARD'}));deps.push(source(e,r,'cornerPositionsLiteral',{root:z.storedRoot,unit:'ordinal_sequence_labeled',tier:'CONFLICT_STORED'}));}
  const ref=add('UNAVAILABLE_FIELD',{eventId:ev,horseId:id,field:'cornerPositionsLiteral',state:'CONFLICT',value:null,reason:'STAGE1_SOURCE_CONFLICT',cardValue:z.cardValue??null,storedValue:z.storedValue??null},deps);r.observations.cornerPositionsLiteral={state:'CONFLICT',value:null,evidenceId:ref,reason:'STAGE1_SOURCE_CONFLICT'};
 }
 // No invented peer horse number, no peer-as-subject substitution.
 const localId=z=>eid('LOCAL',z.track,z.raceDate,z.raceNo);
 for(const z of s.local?.peers??[]){const a=events.get(localId(z.priorRace)),b=events.get(localId(z.followupRace)),h=byNo.get(z.currentNo),r=a?.rows.find(q=>q.nativeId===h?.horseId),f=r?.observations.finish;
  if(!a||!b||!h||f?.state!==state||!rootOK(z.root)||!before(z.root.followupObservedAt)||!/^\d{11}$/.test(z.peerId)||z.peerId===h.horseId||a.nativeRaceIdentity.dateJst>=b.nativeRaceIdentity.dateJst||!integer(z.priorFinish,1,24)||!integer(z.followupFinish,1,24)){held.push({reason:'PEER_EVENT_OR_ID_TIME_HELD'});continue;}
  const priorCorner=r.observations.cornerPositionsLiteral;
  const explicit=(ev,q)=>{const f=q.observations.cornerPositionsLiteral;if(!f)return false;const n=roots.get(f.evidenceId);return f.state==='CONFLICT'||n?.depends.some(id=>{const x=roots.get(id);return x?.kind==='DIAGNOSTIC_SOURCE_FIELD'&&Array.isArray(JSON.parse(x.payload.root.rowPointer).cornerLabels);});};
  const followupRows=b.rows.filter(q=>explicit(b,q));
  const priorOK=priorCorner&&(priorCorner.state==='CONFLICT'||explicit(a,r));
  if(!priorOK||!followupRows.length||z.strictSameSubjectWitness===true&&!followupRows.some(q=>q.nativeId===h.horseId)){
   // The preceding typed Stage1 guard and exact input pin bind the peer
   // result locators and chronology. Do not discard that historical
   // relation merely because a separate tactical checkpoint claim fails.
   const pr=add('PEER_SOURCE_FIELD',{eventId:a.eventId,horseId:z.peerId,field:'finish',value:z.priorFinish,root:z.root},[a.eventRoot]);
   const fr=add('PEER_SOURCE_FIELD',{eventId:b.eventId,horseId:z.peerId,field:'finish',value:z.followupFinish,root:z.root},[b.eventRoot]);
   const deps=[pr,fr,f.evidenceId,r.observations.no.evidenceId];
   if(priorCorner?.evidenceId)deps.push(priorCorner.evidenceId);
   deps.push(...followupRows.flatMap(q=>[q.observations.no.evidenceId,q.observations.cornerPositionsLiteral.evidenceId]));
   add('HISTORICAL_PEER_FINISH_WITNESS',{eventId:a.eventId,followupEventId:b.eventId,horseId:h.horseId,peerId:z.peerId,subjectFinish:f.value,peerPriorFinish:z.priorFinish,peerFollowupFinish:z.followupFinish,scope:'HISTORICAL_REPORTED_FINISH_ONLY_NO_TACTICAL_OR_GRADE_EFFECT',sourceIndex:z.root.index},deps);
   held.push({event:a.eventId,horse:h.horseId,reason:'PEER_TACTICAL_CORNER_LINEAGE_HELD'});continue;
  }
  const pr=add('PEER_SOURCE_FIELD',{eventId:a.eventId,horseId:z.peerId,field:'finish',value:z.priorFinish,root:z.root},[a.eventRoot]);
  const fr=add('PEER_SOURCE_FIELD',{eventId:b.eventId,horseId:z.peerId,field:'finish',value:z.followupFinish,root:z.root},[b.eventRoot]);
  add('PEER_FOLLOWUP_WITNESS',{eventId:a.eventId,followupEventId:b.eventId,horseId:h.horseId,peerId:z.peerId,subjectFinish:f.value,peerPriorFinish:z.priorFinish,peerFollowupFinish:z.followupFinish,strictSameSubjectWitness:z.strictSameSubjectWitness??null,ordinalConflictInPriorWitness:!!z.ordinalConflictInPriorWitness||r.observations.cornerPositionsLiteral?.state==='CONFLICT',sourceIndex:z.root.index,scope:'REPORTED_PEER_HISTORY_NOT_CLASS_CERTIFIED'},[pr,fr,f.evidenceId,r.observations.no.evidenceId,priorCorner.evidenceId,...followupRows.flatMap(q=>[q.observations.no.evidenceId,q.observations.cornerPositionsLiteral.evidenceId])]);
 }
 for(const z of s.local?.laps??[]){const e=events.get(localId(z.event));let d=0,total=0;const valid=e&&rootOK(z.root)&&Array.isArray(z.segments)&&z.segments.length&&z.segments.every(q=>{if(q.from_m!==d||!finite(q.seconds,1,100)||q.to_m<=d)return false;d=q.to_m;total+=q.seconds;return Math.abs(total-q.cumulative_seconds)<0.051;});
  if(!valid||e.observations.distanceM?.value!==d){held.push({reason:'RACE_LEVEL_LAP_HELD'});continue;}
  add('RACE_LEVEL_LAP_WITNESS',{eventId:e.eventId,distanceM:d,segments:z.segments,winnerTimeSeconds:total,root:z.root,individualHorseSectionals:false},[e.eventRoot,e.observations.distanceM.evidenceId]);
 }
 const packet={scope:'PRIVATE_REPORTED_FACT_GRAPH_ONLY',target:{eventId:targetId},cutoff:t.cutoff,events:[...events.values()],roots:[...roots.values()]};assertTargetOutcomeIsolation(packet);
 return {packet,roster,held,mapped:[...mapped].sort(),post:t.post,digest,mode,inputValidation};
}
function execute(g,eyeEnabled){const out=computeNormalDiagnostic(g.packet,g.roster,{eyeEnabled});assert.ok(out.runners.every(h=>h.formalGrade===null));return {...out,stage1:{digest:g.digest,mode:g.mode,mapped:g.mapped,held:g.held,inputValidation:g.inputValidation,post:g.post,analysisAt:new Date().toISOString(),timing:'RETROSPECTIVE_ONLY_NO_PROSPECTIVE_CLAIM'},publicationAllowed:false,persistenceAllowed:false};}
export function runWork29Supply(s,{eyeEnabled=true}={}){assert.ok(pins.has(s?.digest),'WORK29_FULL_SUPPLY_PIN_REQUIRED_NOT_RECEIPT');return execute(graph(s,'EXACT_WORK29_SUPPLY'),eyeEnabled);}
export function buildOverlapInput(p,w){
 assert.equal(sha(p),P);assert.equal(sha(w),W);assert.equal(p.target.targetOutcomeIncluded,false);assert.ok(['marketUsed','oddsIncluded','popularityIncluded','claimStarted','predictionSaved','frozenModified'].every(k=>p.guards[k]===false)&&p.guards.rankingEffect==='NONE_UNTIL_REVIEWED'&&Object.values(w.guards).every(x=>x===false));
 const t={circuit:'LOCAL',raceDate:p.target.raceDate,track:p.target.track,raceNo:p.target.raceNo,post:p.target.scheduledPost,cutoff:w.latestDbCheckAt,expectedCount:p.roster.length};
 const baseRoot={pin:P,sourceRef:p.source.raceCardUrl,observedAt:p.capture.renderedDomObservedAt},fact=(value,unit,root,tier='REPORTED_CARD_NOT_ORIGINAL')=>({value,unit,root,tier});
 const roster=p.roster.map((h,i)=>({no:h.no,horseId:h.horseId,status:h.status,name:h.name,identityRoot:{...baseRoot,pointer:'/roster/'+i}}));
 const history=[],cancelled=[],conflicts=[],current=new Map();
 const sec=x=>{const m=typeof x==='string'&&/^(\d+):(\d\d)\.(\d+)$/.exec(x);return m?60*Number(m[1])+Number(m[2])+Number('0.'+m[3]):null;};
 const parseEvent=x=>{const m=/^NAR-(\d\d)-(\d{4})(\d\d)(\d\d)-(\d\d)$/.exec(x);assert.ok(m);return {track:Object.keys(codes).find(k=>codes[k]===m[1]),raceDate:m[2]+'-'+m[3]+'-'+m[4],raceNo:Number(m[5])};};
 for(const [i,h] of p.latestFiveDisplayed.entries())for(const [j,z] of h.runs.entries()){
  const own=roster.find(q=>q.horseId===h.horseId),event=eid('LOCAL',z.track,z.date,z.raceNo),root={...baseRoot,pointer:'/latestFiveDisplayed/'+i+'/runs/'+j,horseId:h.horseId,event,pastNo:z.pastHorseNo};
  const r={event,horseId:h.horseId,currentNo:own.no,pastNo:z.pastHorseNo,status:z.status==='CANCELLED'?'CANCELLED':'FINISHED',facts:{}};
  if(z.status==='CANCELLED'){cancelled.push(r);continue;}
  for(const [k,v,u] of [['distance',z.distanceM,'m'],['going',z.going,'literal'],['finish',z.finish,'ordinal'],['clock',sec(z.time),'s'],['final600',z.final3f,'s']])if(v!==null&&v!==undefined)r.facts[k]=fact(v,u,root);
  const c=w.cornerEvidence.find(q=>q.eventId===event&&q.horseId===h.horseId&&q.pastHorseNo===z.pastHorseNo);
  if(c?.matchState==='CONFLICT')conflicts.push({event,horseId:h.horseId,pastNo:z.pastHorseNo,reason:'ORDINAL_CONFLICT',cardValue:z.corners,storedValue:c.positions,cardRoot:root,storedRoot:{pin:W,sourceRef:c.sourceRef,observedAt:c.sourceCheckedAt,pointer:c.sourcePointer}});
  else if(c?.matchState==='MATCH'){assert.deepEqual(c.positions,z.corners);const rr={pin:W,sourceRef:c.sourceRef,observedAt:c.sourceCheckedAt,pointer:c.sourcePointer};r.facts.positions=fact(c.positions,'ordinal_sequence_labeled',rr,'STORED_MATCH');r.facts.labels=fact(c.cornerLabels,'corner_labels',rr,'STORED_MATCH');}
  else if(Array.isArray(z.corners)&&z.corners.length>=2)r.facts.ordinalUnlabeled=fact(z.corners,'ordinal_sequence_unlabeled',root);
  const e=w.historicalEvents.find(q=>q.eventId===event),m=e?.storedOfficialResult?.metadata;
  if(m&&m.distanceM===z.distanceM&&m.going===z.going&&['芝','ダート'].includes(m.surface)){r.facts.surface=fact(m.surface,'literal',{pin:W,sourceRef:e.sourceRef,observedAt:e.storedOfficialResult.createdAt},'REPORTED_STORED_METADATA');}
  history.push(r);
 }
 for(const h of p.roster){const r=w.currentRoster.rows.find(q=>q.horseId===h.horseId);assert.ok(r&&r.numberNameWeightStatusMatch&&r.weightKg===h.carriedKg);
  const root={pin:W,sourceRef:p.source.raceCardUrl,observedAt:w.latestObservedCardAt,pointer:'/currentRoster/rows/'+(h.no-1)};
  const f={current_date:fact(t.raceDate,'date',baseRoot),current_distance:fact(p.target.distanceM,'m',baseRoot),current_surface:fact(p.target.surface,'literal',baseRoot),current_going:fact(p.target.going,'literal',baseRoot),current_direction:fact(p.target.direction,'literal',baseRoot),current_class_literal_partial:fact(p.target.classLiteral,'literal',baseRoot),current_weight:fact(h.carriedKg,'kg',root)};
  current.set(h.no,f);
 }
 const peers=w.peerFollowups.map(z=>({currentNo:z.subjectHorseNo,peerId:z.peerHorseId,priorRace:parseEvent(z.priorEventId),followupRace:parseEvent(z.followupEventId),priorFinish:z.peerPriorFinish,followupFinish:z.peerFollowupFinish,strictSameSubjectWitness:z.strictSameSubjectWitness,ordinalConflictInPriorWitness:z.ordinalConflictInPriorWitness,root:{pin:W,snapshotId:w.snapshot.id,index:z.index,sourceRef:z.sourceRef,followupSourceRef:z.followupSourceRef,observedAt:z.sourceCheckedAt,followupObservedAt:z.followupCheckedAt}}));
 const laps=w.raceLevelLaps.map(z=>({event:parseEvent(z.eventId),segments:z.segments.map(a=>({from_m:a.fromM,to_m:a.toM,seconds:a.seconds,cumulative_seconds:a.cumulativeSeconds})),root:{pin:W,snapshotId:w.snapshot.id,index:z.index,sourceRef:z.sourceRef,observedAt:z.sourceCheckedAt}}));
 return {input:{target:t,roster,history,archive:[],local:{peers,laps},cancelled,conflicts},current};
}
// Private operator uses the fixed Work18 makeSupply and Work27 attachUnified
// (verify source bytes independently before invoking). No caller-provided
// digest permits entry to runWork29Supply; this is distinct overlap scope.
export function runOverlap(p,w,{makeSupply,attachUnified,eyeEnabled=true}){
 const {input,current}=buildOverlapInput(p,w);
 const s=attachUnified(makeSupply(input),current,{refs:[],classAudit:[],archiveAudit:null});
 assert.equal(s.digest,'7dc978ce4c3e4d2546e57cd5b31a87bc8b0b6c04be1fc7482878ade5d803012e','EXACT_REAL_OVERLAP_SUPPLY_PIN');
 return execute(graph(s,'WORK29_LAYER_REAL_SAGA5_OVERLAP_NOT_FULL_REPLAY'),eyeEnabled);
}

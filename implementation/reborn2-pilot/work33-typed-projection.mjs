// Codex18 — Work33 source-specific typed projection. Research only.
// No read/write/network, no authority grant. Invoked exclusively inside the
// separately reviewed consumer, after exact producer pins and source rights.
import assert from 'node:assert/strict';
import {epochMicros} from './exact-time.mjs';
import {createHash} from 'node:crypto';
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
export const digest=x=>createHash('sha256').update(canon(x)).digest('hex');
const ok=(x,m)=>{if(!x)throw Error(m)};
const words=s=>s.split(' ').filter(Boolean);
const record=(x,allow,p,required='')=>{ok(x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x)),'OBJECT:'+p);const a=new Set(words(allow));for(const k of Object.keys(x))ok(a.has(k),'UNKNOWN_FIELD:'+p+'.'+k);for(const k of words(required))ok(Object.hasOwn(x,k),'MISSING_FIELD:'+p+'.'+k);return x;};
const array=(x,p)=>{ok(Array.isArray(x),'ARRAY:'+p);return x};
const text=(x,p,blank=false)=>ok(typeof x==='string'&&(blank||x.length>0)&&x.length<=2048&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(x),'TEXT:'+p);
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const gitPin=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x);
const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const time=x=>epochMicros(x)!==null;
const instant=x=>{const n=epochMicros(x);ok(n!==null,'TIME_FORMAT');return n;};
const JRA={札幌:'01',函館:'02',福島:'03',新潟:'04',東京:'05',中山:'06',中京:'07',京都:'08',阪神:'09',小倉:'10'};
const LOCAL={盛岡:'10',水沢:'11',浦和:'18',船橋:'19',大井:'20',川崎:'21',金沢:'22',笠松:'23',名古屋:'24',園田:'27',姫路:'28',高知:'31',佐賀:'32',門別:'36'};
const eventId=(t,track,d,no)=>(t.circuit==='JRA'?'JRA':'NAR')+'-'+(t.circuit==='JRA'?JRA:LOCAL)[track]+'-'+d.replaceAll('-','')+'-'+String(no).padStart(2,'0');
const statuses=['ACTIVE','UNKNOWN','CANCELLED','EXCLUDED','FINISHED','DID_NOT_FINISH','DISQUALIFIED'];
const rawHistory='date track distance surface direction going classLiteral finish clock final600 ordinalUnlabeled positions labels weight bodyWeight bodyWeightDelta draw marginLiteral reportedWinnerGap reportedMarginRaw sire dam damsire pedigreeLiteral sex_age cornerGroups lap equipment';
const histMapped=new Set(words('distance surface direction going finish clock final600 ordinalUnlabeled positions labels weight bodyWeight bodyWeightDelta sex_age lap'));
const context='date track distance surface direction going classLiteral lap';
const currentRace=words('current_date current_distance current_class current_class_literal_partial current_surface current_going current_direction current_weather');
const currentRunner=words('current_weight current_weight_body current_jockey current_equipment current_draw_reported current_sex_age current_body_weight_delta current_trainer_name');
const curMapped=new Set(words('current_distance current_surface current_going current_direction current_weight current_weight_body current_body_weight_delta current_sex_age'));
const fieldUnits={
 date:['date','YYYYMMDD'],track:['literal'],distance:['m'],surface:['literal'],direction:['literal'],going:['literal'],classLiteral:['literal'],finish:['ordinal'],clock:['s'],final600:['s'],ordinalUnlabeled:['ordinal_sequence_unlabeled'],positions:['ordinal_sequence_labeled'],labels:['corner_labels'],weight:['kg'],bodyWeight:['kg'],bodyWeightDelta:['kg'],draw:['ordinal'],marginLiteral:['NAR_LITERAL','JRA_LITERAL','literal_not_winner_gap'],reportedWinnerGap:['s_reported_card_reference_winner_or_second'],reportedMarginRaw:['s_stored_label_semantics_held'],sire:['literal'],dam:['literal'],damsire:['literal'],pedigreeLiteral:['names'],sex_age:['literal'],cornerGroups:['group_index_not_ordinal'],lap:['s_race_level_200m_segments'],equipment:['literal_not_absence','literal'],
 current_date:['date'],current_distance:['m'],current_class:['class_literal'],current_class_literal_partial:['literal_not_verified_class_level'],current_surface:['literal'],current_going:['literal'],current_direction:['literal'],current_weather:['literal'],current_weight:['kg'],current_weight_body:['kg'],current_jockey:['name_literal_not_person_ID'],current_equipment:['literal_not_absence'],current_draw_reported:['ordinal_unverified_origin'],current_sex_age:['literal'],current_body_weight_delta:['kg'],current_trainer_name:['name_literal_not_person_ID']
};
const numeric={distance:[600,5000,true],current_distance:[600,5000,true],finish:[1,24,true],clock:[20,1200],final600:[20,90],weight:[40,80],current_weight:[40,80],bodyWeight:[250,800,true],current_weight_body:[250,800,true],bodyWeightDelta:[-100,100,true],current_body_weight_delta:[-100,100,true],draw:[1,8,true],current_draw_reported:[1,8,true],reportedWinnerGap:[-120,120],reportedMarginRaw:[-120,120]};
const rootKeys='pin digest sourceRef observedAt availableBy createdAt updatedAt followupObservedAt pointer event horseId pastNo priorEvent projectionRow sourceField sourceKind kind rowId index snapshotId archiveRaceId projectionSha sourceTimeSemantics sourceLocator zipSha256 member line sourceColumn horseRef followupSourceRef witness labelsRoot packetDigest table exactOwnRow tier sourceRefSemantics sourceTable identityBasis identityWitness';
const sourceFields=new Set(words(rawHistory+' '+currentRace.join(' ')+' '+currentRunner.join(' ')+' race_class_detail class_name turn halon_times corner_positions margin finishers.time finishers.finish metadata.distance metadata.surface metadata.going タイム 競馬場 競走年月日 距離 芝ダート区分 回り 馬場 条件 着順 負担重量 馬体重 馬体重増減 枠番 上がり3F 着差 父馬名 母馬名 母父馬名 父馬名/母馬名/母父馬名 性 コーナー名称/通過順'));
function sourceRef(ref){
 if(typeof ref!=='string')return null;
 const j=/^\/JRADB\/accessS\.html\?CNAME=pw01sde(?:01|10)(\d\d)\d{4}\d\d\d\d(\d\d)(\d{8})\/[a-fA-F0-9]{2}$/.exec(ref);
 if(j)return {event:'JRA-'+j[1]+'-'+j[3]+'-'+j[2],role:'RESULT'};
 const h=/^\/JRADB\/accessU\.html\?CNAME=pw01dud(?:00|10)(\d{10})\/[a-fA-F0-9]{2}$/.exec(ref);if(h)return {horseId:h[1],role:'HORSE'};
 try{const u=new URL(ref);if(u.protocol!=='https:'||u.hostname!=='www.keiba.go.jp'||u.port||u.username||u.password||u.hash)return null;const q=u.searchParams;
 const k=/^\/KeibaWeb\/TodayRaceInfo\/(DebaTable|RaceMarkTable)$/.exec(u.pathname);
 if(k&&[...q].length===3&&/^\d\d$/.test(q.get('k_babaCode')??'')&&/^\d{4}\/\d\d\/\d\d$/.test(q.get('k_raceDate')??'')&&/^\d{1,2}$/.test(q.get('k_raceNo')??''))return {event:'NAR-'+q.get('k_babaCode')+'-'+q.get('k_raceDate').replaceAll('/','')+'-'+q.get('k_raceNo').padStart(2,'0'),role:k[1]==='DebaTable'?'CARD':'RESULT'};
 }catch{}return null;
}
export function projectWork33(s){
 record(s,'schema scope target roster history archive local cancelled conflicts held formalAdmission publicationAllowed persistenceAllowed current reference sourceContextSupplement individualSupplement work32IndividualSupplement work33IndividualSupplement digest','s','schema scope target roster history archive local cancelled conflicts held formalAdmission publicationAllowed persistenceAllowed current reference sourceContextSupplement individualSupplement work32IndividualSupplement work33IndividualSupplement digest');
 ok(s.schema==='REBORN2_STAGE1_STORED_FACT_SUPPLY_1'&&s.scope==='PRIVATE_PARTIAL_CANDIDATE_NOT_NATIVE'&&hash(s.digest)&&['formalAdmission','publicationAllowed','persistenceAllowed'].every(k=>s[k]===false),'SCOPE');
 const {digest:inputDigest,...body}=s;ok(digest(body)===inputDigest,'CANONICAL');
 const t=record(s.target,'circuit track raceDate raceNo post cutoff expectedCount rosterTier','target','circuit track raceDate raceNo post cutoff expectedCount');
 ok(['JRA','LOCAL'].includes(t.circuit)&&date(t.raceDate)&&int(t.raceNo,1,14)&&int(t.expectedCount,1,24)&&time(t.cutoff)&&time(t.post)&&instant(t.cutoff)<instant(t.post),'TARGET');
 const codes=t.circuit==='JRA'?JRA:LOCAL,cut=instant(t.cutoff);ok(Object.hasOwn(codes,t.track),'CIRCUIT_TRACK');
 const target=eventId(t,t.track,t.raceDate,t.raceNo),horse=x=>typeof x==='string'&&(t.circuit==='JRA'?/^\d{10}$/:/^\d{11}$/).test(x);
 const before=x=>time(x)&&instant(x)<=cut;
 const prior=e=>{const m=typeof e==='string'&&/^(JRA|NAR)-(\d\d)-(\d{4})(\d\d)(\d\d)-(\d\d)$/.exec(e);return !!(m&&m[1]===(t.circuit==='JRA'?'JRA':'NAR')&&Object.values(codes).includes(m[2])&&date(m[3]+'-'+m[4]+'-'+m[5])&&m[3]+m[4]+m[5]<t.raceDate.replaceAll('-','')&&int(+m[6],1,14));};
 const race=(x,p)=>{record(x,'track raceDate raceNo',p,'track raceDate raceNo');ok(Object.hasOwn(codes,x.track)&&date(x.raceDate)&&int(x.raceNo,1,14),'RACE:'+p);const e=eventId(t,x.track,x.raceDate,x.raceNo);ok(prior(e),'PRIOR:'+p);return e;};
 const roster=new Map(),held=[],sourceLinks=[],seen=new Set();
 const hold=(path,reason,x)=>{held.push({path,reason,sourceDigest:digest(x)});};
 function root(r,p,b={},depth=0){
  ok(depth<12,'ROOT_DEPTH');record(r,rootKeys,p);const ts=r.observedAt??r.availableBy;ok(before(ts),'ROOT_TIME:'+p);
  for(const k of ['createdAt','updatedAt','followupObservedAt','observedAt','availableBy'])if(r[k]!==undefined)ok(before(r[k]),'ROOT_TIME:'+p+'.'+k);
  for(const k of ['digest','projectionSha','zipSha256','packetDigest'])if(r[k]!==undefined)ok(hash(r[k]),'ROOT_HASH:'+p+'.'+k);
  for(const k of ['pin','snapshotId','rowId','archiveRaceId'])if(r[k]!==undefined)ok(uuid(r[k])||hash(r[k])||k==='pin'&&gitPin(r[k]),'ROOT_ID:'+p+'.'+k);
  for(const k of ['index','projectionRow','line'])if(r[k]!==undefined)ok(int(r[k],k==='line'?2:0,10000000),'ROOT_INDEX:'+p);
  if(r.sourceField!==undefined)ok(sourceFields.has(r.sourceField),'ROOT_FIELD:'+p);
  if(r.sourceColumn!==undefined)ok(sourceFields.has(r.sourceColumn),'ROOT_COLUMN:'+p);
  if(r.event!==undefined)ok((r.event===target||prior(r.event))&&(!b.event||r.event===b.event||b.roster===true&&prior(r.event)),'ROOT_EVENT:'+p);
  if(r.pastNo!==undefined)ok(int(r.pastNo,1,24)&&(!b.pastNo||r.pastNo===b.pastNo),'ROOT_PAST_NO:'+p);
  if(r.horseId!==undefined)ok(horse(r.horseId)&&(!b.horseId||r.horseId===b.horseId),'ROOT_HORSE:'+p);
  let tuple=null;if(r.priorEvent!==undefined){ok(Array.isArray(r.priorEvent)&&r.priorEvent.length===3,'PRIOR_TUPLE');tuple=race({track:r.priorEvent[0],raceDate:r.priorEvent[1],raceNo:r.priorEvent[2]},p+'.priorEvent');ok(!b.event||tuple===b.event||b.roster===true,'PRIOR_TUPLE_OWNER');}
  const locator=r.sourceRef===undefined?null:sourceRef(r.sourceRef);
  if(r.sourceRef!==undefined){ok(locator,'SOURCE_LOCATOR:'+p);if(locator.event){ok(locator.event===target||prior(locator.event),'SOURCE_EVENT:'+p);if(b.event&&locator.event!==b.event)ok((locator.event===target&&locator.role==='CARD'&&(tuple===b.event||r.event===b.event||r.identityWitness!==undefined))||b.roster===true&&prior(locator.event),'SOURCE_BINDING:'+p);}if(locator.horseId&&b.horseId)ok(locator.horseId===b.horseId,'SOURCE_HORSE:'+p);}
  if(r.horseRef!==undefined){const h=sourceRef(r.horseRef);ok(h?.role==='HORSE'&&(!b.horseId||h.horseId===b.horseId),'HORSE_LOCATOR:'+p);}
  if(r.followupSourceRef!==undefined){const f=sourceRef(r.followupSourceRef);ok(f?.role==='RESULT'&&prior(f.event)&&(!b.followup||f.event===b.followup),'FOLLOWUP_LOCATOR:'+p);}
  if(r.sourceKind==='OPERATOR_SUPPLIED_NAR_CSV'){ok(hash(r.zipSha256)&&typeof r.member==='string'&&/^[^/\\]+_(?:horselist|racelist)\.csv$/.test(r.member)&&int(r.line,2,10000000)&&sourceFields.has(r.sourceColumn)&&before(r.availableBy),'CSV_ROOT:'+p);}
  else ok(Boolean(locator||r.pin||r.rowId||r.archiveRaceId||r.snapshotId||r.table==='public.lab_course_jra_transfer_v1'),'ROOT_LOCATOR:'+p);
  if(r.sourceTable!==undefined)ok(r.sourceTable==='public.official_results','SOURCE_TABLE:'+p);
  if(r.table!==undefined)ok(r.table==='public.lab_course_jra_transfer_v1','REFERENCE_TABLE:'+p);
  if(r.identityBasis!==undefined)ok(['EXISTING_ID_EVENT_PASTNO_AND_NAME_WITNESS','NO_EXACT_ID_WITNESS'].includes(r.identityBasis),'IDENTITY_BASIS:'+p);
  if(r.sourceLocator!==undefined){const z=record(r.sourceLocator,'archiveRaceId pastNo projectionIndex horseRef',p+'.sourceLocator','archiveRaceId pastNo projectionIndex horseRef');ok(uuid(z.archiveRaceId)&&int(z.pastNo,1,24)&&int(z.projectionIndex,0,1000)&&(!b.pastNo||z.pastNo===b.pastNo),'LOCATOR_ROW');if(z.horseRef!==null){const h=sourceRef(z.horseRef);ok(h?.role==='HORSE'&&(!b.horseId||h.horseId===b.horseId),'LOCATOR_HORSE');}}
  for(const k of ['witness','labelsRoot','exactOwnRow','identityWitness'])if(r[k]!==undefined&&r[k]!==null)root(r[k],p+'.'+k,b,depth+1);
  for(const k of ['pointer','sourceKind','kind','tier','sourceTimeSemantics','sourceRefSemantics'])if(r[k]!==undefined)text(r[k],p+'.'+k);
  // Do not copy arbitrary raw metadata to the engine. The immutable parent
  // digest + exact JSON path + root digest retain the source dependency.
  return {pin:inputDigest,observedAt:ts,pointer:p,packetDigest:digest(r),binding:{event:b.event??null,horseId:b.horseId??null,pastNo:b.pastNo??null,sourcePin:r.pin??r.snapshotId??null,sourceRef:r.sourceRef??null,sourceEvent:locator?.event??tuple??r.event??null,sourceHorseId:r.horseId??locator?.horseId??null,sourcePastNo:r.pastNo??r.sourceLocator?.pastNo??null,sourceRow:r.index??r.projectionRow??r.pointer??r.line??r.sourceLocator?.projectionIndex??null,pairKey:digest(Object.fromEntries(Object.entries(r).filter(([k])=>k!=='sourceField')))}};
 }
 function val(k,v,u,p){
  ok(fieldUnits[k]?.includes(u),'UNIT:'+p);
  if(numeric[k]){const [a,b,i]=numeric[k];ok(num(v,a,b)&&(!i||Number.isInteger(v)),'NUMERIC:'+p);return;}
  if(k==='date'||k==='current_date'){ok(u==='date'?date(v):typeof v==='string'&&/^\d{8}$/.test(v)&&date(v.slice(0,4)+'-'+v.slice(4,6)+'-'+v.slice(6)),'DATE:'+p);return;}
  if(['positions','labels','ordinalUnlabeled','lap'].includes(k)){ok(Array.isArray(v)&&v.length>0&&v.length<=(k==='lap'?25:8)&&v.every((n,i)=>k==='lap'?num(n,3,40):int(n,1,k==='labels'?4:24)&&(k!=='labels'||i===0||n>v[i-1])),'SEQUENCE:'+p);return;}
  if(k==='cornerGroups'){for(const z of array(v,p)){record(z,'slot label group groupSize',p,'slot label group groupSize');ok(int(z.slot,1,8)&&int(z.group,1,24)&&int(z.groupSize,1,24),'GROUP');text(z.label,p);}return;}
  if(k==='pedigreeLiteral'){ok(Array.isArray(v)&&v.length===3,'PEDIGREE');v.forEach(x=>text(x,p));return;}
  text(v,p);if(['surface','current_surface'].includes(k))ok(['芝','ダート','障害','芝・ダート','芝ダート'].includes(v),'SURFACE:'+p);
  if(['direction','current_direction'].includes(k))ok(['右','左','直線','右・左','右回り','左回り','右外','左外','右内','左内'].includes(v),'DIRECTION:'+p);
  if(['going','current_going'].includes(k))ok(['良','稍重','重','不良'].includes(v),'GOING:'+p);
 }
 function fact(f,k,p,b,cur=false){
  record(f,'value unit root tier sourceField sourceView corroboratingRoots scope horseId target',p,'value unit root');val(k,f.value,f.unit,p);
  if(f.sourceField!==undefined)ok(sourceFields.has(f.sourceField),'SOURCE_FIELD:'+p);if(f.sourceView!==undefined)ok(['HISTORY','ARCHIVE_EXACT_ROW','ARCHIVE_CONTEXT'].includes(f.sourceView),'SOURCE_VIEW:'+p);
  if(f.tier!==undefined)text(f.tier,p+'.tier');
  if(cur){record(f.target,'circuit raceDate track raceNo',p+'.target','circuit raceDate track raceNo');ok(Object.keys(f.target).every(k=>f.target[k]===t[k]),'CURRENT_TARGET');ok(f.scope===(currentRace.includes(k)?'CURRENT_RACE':'CURRENT_RUNNER')&&f.horseId===(f.scope==='CURRENT_RACE'?null:b.horseId),'CURRENT_SCOPE');}
  else ok(f.scope===undefined&&f.target===undefined&&f.horseId===undefined,'HISTORICAL_SCOPE');
  const aliases={date:['競走年月日'],track:['競馬場'],distance:['距離','metadata.distance'],surface:['芝ダート区分','metadata.surface'],direction:['回り','turn'],going:['馬場','metadata.going'],classLiteral:['条件','class_name','race_class_detail'],finish:['着順','finishers.finish'],clock:['タイム','finishers.time'],final600:['上がり3F'],ordinalUnlabeled:['corner_positions'],weight:['負担重量'],bodyWeight:['馬体重'],bodyWeightDelta:['馬体重増減'],draw:['枠番'],marginLiteral:['着差','margin'],sire:['父馬名'],dam:['母馬名'],damsire:['母父馬名'],pedigreeLiteral:['父馬名/母馬名/母父馬名'],sex_age:['性'],cornerGroups:['コーナー名称/通過順'],lap:['halon_times']};
  const validField=x=>x===undefined||x===k||(aliases[k]??[]).includes(x);
  ok(validField(f.sourceField),'FACT_SOURCE_FIELD_SEMANTICS:'+p);
  for(const r of [f.root,...array(f.corroboratingRoots??[],p+'.corroboratingRoots')]){
   ok(validField(r.sourceField)&&validField(r.sourceColumn),'ROOT_FIELD_SEMANTICS:'+p);
   if(r.sourceTable==='public.official_results'&&b.horseId)ok(r.identityBasis==='EXISTING_ID_EVENT_PASTNO_AND_NAME_WITNESS'&&r.identityWitness,'RESULT_ID_WITNESS:'+p);
  }
  const primary=root(f.root,p+'.root',b),others=array(f.corroboratingRoots??[],p+'.corroboratingRoots').map((r,i)=>root(r,p+'.corroboratingRoots.'+i,b));
  const all=[primary,...others];const r={value:f.value,unit:f.unit,root:primary,tier:'WORK33_TYPED_REPORTED_CANDIDATE',corroboratingRoots:all};
  if(cur)Object.assign(r,{scope:f.scope,horseId:f.horseId,target:{...f.target}});
  sourceLinks.push({path:p,rootDigests:all.map(x=>x.packetDigest),factDigest:digest(f)});
  return r;
 }
 function facts(fs,allowed,p,b,cur=false,admit=true){record(fs,allowed,p);const out={};for(const [k,f] of Object.entries(fs)){const z=fact(f,k,p+'.'+k,b,cur);if(admit&&(cur?curMapped:histMapped).has(k))out[k]=z;else hold(p+'.'+k,admit?'UNMAPPED_CLAIM_HELD':'UNBOUND_OR_NONPERFORMANCE_FACT',f);}return out;}
 for(const [i,h] of array(s.roster,'roster').entries()){record(h,'no horseId name status identityRoot tier','roster.'+i,'no horseId status identityRoot');ok(int(h.no,1,24)&&horse(h.horseId)&&!roster.has(h.no)&&![...roster.values()].some(r=>r.horseId===h.horseId)&&['ACTIVE','UNKNOWN','CANCELLED','EXCLUDED'].includes(h.status),'ROSTER');if(h.name!==undefined)text(h.name,'name');if(h.tier!==undefined)text(h.tier,'tier');const rr=root(h.identityRoot,'roster.'+i+'.identityRoot',{event:target,horseId:h.horseId,roster:true});roster.set(h.no,{no:h.no,horseId:h.horseId,name:h.name??null,status:h.status,identityRoot:rr});}
 ok(roster.size===t.expectedCount,'RECORDED_ROSTER_COUNT');if(t.rosterTier!==undefined)text(t.rosterTier,'rosterTier');
 function run(h,p,archive=false,admit=true){
  record(h,archive?'event pastNo horseId status facts root name identityWitness tier':'event horseId currentNo pastNo status facts',p,'event horseId pastNo status facts');
  ok(prior(h.event)&&int(h.pastNo,1,24)&&statuses.includes(h.status)&&(archive?(admit?horse(h.horseId):h.horseId===null):horse(h.horseId)&&roster.get(h.currentNo)?.horseId===h.horseId),'RUN:'+p);
  const b={event:h.event,horseId:h.horseId,pastNo:h.pastNo};
  if(h.name!==undefined)text(h.name,p+'.name');if(h.tier!==undefined)text(h.tier,p+'.tier');
  if(h.identityWitness!==undefined&&h.identityWitness!==null)root(h.identityWitness,p+'.identityWitness',b);
  const rr=h.root?root(h.root,p+'.root',b):null;
  const permitted=admit&&!['CANCELLED','EXCLUDED','DID_NOT_FINISH','DISQUALIFIED'].includes(h.status);
  const f=facts(h.facts,rawHistory,p+'.facts',b,false,permitted);
  if(!permitted){hold(p,'UNBOUND_OR_NONPERFORMANCE_ROW',h);if(!admit)return null;}
  const first=Object.entries(h.facts)[0];
  const identity=rr??(first?root(first[1].root,p+'.facts.'+first[0]+'.root',b):null);
  const statusRoot=identity?{...identity,pointer:p+'.status',statusBasis:{identityPointer:identity.pointer,identityDigest:identity.packetDigest,rowDigest:digest(h)},packetDigest:digest({rowDigest:digest(h),status:h.status,identityRoot:identity.packetDigest})}:null;
  // Unknown starter classification does not erase an independently bound historical finish/clock fact. Never infer ACTIVE or a complete field from it.
  if(h.status==='UNKNOWN')hold(p,'STARTER_STATUS_UNKNOWN_NOT_FULL_FIELD',h);
  return {event:h.event,pastNo:h.pastNo,horseId:h.horseId,...(archive?{}:{currentNo:h.currentNo}),status:h.status,statusRoot,facts:f,...(identity?{root:identity}:{})};
 }
 const history=[];for(const [i,h] of array(s.history,'history').entries()){const p='history.'+i,z=run(h,p);const key=h.event+'|'+h.horseId+'|'+h.pastNo;ok(!seen.has(key),'DUPLICATE_HISTORY');seen.add(key);if(z)history.push(z);}
 const cancelled=[];for(const [i,h] of array(s.cancelled,'cancelled').entries()){ok(['CANCELLED','EXCLUDED'].includes(h.status),'CANCELLED_STATUS');const z=run(h,'cancelled.'+i,false,true);cancelled.push(z);}
 const archive=[];const archiveEvents=new Set();
 function heldArchiveRow(z,p){record(z,'event pastNo root reason rawProjection',p,'event pastNo root reason rawProjection');ok(prior(z.event)&&int(z.pastNo,1,24)&&z.reason==='IDENTITY_OR_ROW_BOUNDARY_HELD','HELD_ROW');root(z.root,p+'.root',{event:z.event,pastNo:z.pastNo});const h=record(z.rawProjection,'pastNo horseId horseRef finish clock final600 ordinalUnlabeled draw weight bodyWeight bodyWeightDelta',p+'.rawProjection');ok(h.pastNo===z.pastNo&&(h.horseId===null||horse(h.horseId)),'HELD_RAW_ID');if(h.horseRef!==null){const r=sourceRef(h.horseRef);ok(r?.horseId===h.horseId,'HELD_RAW_REF');}for(const k of Object.keys(numeric))if(Object.hasOwn(h,k)&&h[k]!==null)ok(Number.isFinite(h[k]),'HELD_RAW_NUM');ok(Array.isArray(h.ordinalUnlabeled)&&h.ordinalUnlabeled.every(n=>n===null||int(n,1,24)),'HELD_RAW_ORDINAL');hold(p,'SOURCE_HELD_IDENTITY',z);}
 for(const [i,e] of array(s.archive,'archive').entries()){const p='archive.'+i;record(e,'event reportedCount rawRowCount sourceRawRowCount rows unboundRows context sourceContext recordedFullFinishField explicitStarterClassification reportedArchiveComplete sourceHeldRows sourceLimit',p,'event rows unboundRows context sourceContext recordedFullFinishField explicitStarterClassification rawRowCount');ok(prior(e.event)&&!archiveEvents.has(e.event)&&e.recordedFullFinishField===false&&e.explicitStarterClassification===false,'ARCHIVE_SCOPE');archiveEvents.add(e.event);ok(int(e.rawRowCount,0,24)&&e.rows.length+e.unboundRows.length===e.rawRowCount,'ARCHIVE_RECORDED_ROWS');
  for(const k of ['reportedCount','sourceRawRowCount'])if(e[k]!==undefined)ok(int(e[k],0,24),'ARCHIVE_COUNT');
  if(e.reportedArchiveComplete!==undefined)ok(e.reportedArchiveComplete===false,'ARCHIVE_COMPLETENESS');
  if(e.sourceLimit!==undefined)text(e.sourceLimit,p+'.sourceLimit');
  const rows=[],nos=new Set(),ids=new Set();for(const [kind,list] of [['rows',e.rows],['unboundRows',e.unboundRows]])for(const [j,h] of array(list,p+'.'+kind).entries()){ok(h.event===e.event&&!nos.has(h.pastNo),'ARCHIVE_ROW_EVENT');nos.add(h.pastNo);if(kind==='rows'){ok(!ids.has(h.horseId),'ARCHIVE_DUPLICATE_ID');ids.add(h.horseId);}const z=run(h,p+'.'+kind+'.'+j,true,kind==='rows');if(z)rows.push(z);}
  for(const [j,z] of array(e.sourceHeldRows??[],p+'.sourceHeldRows').entries())heldArchiveRow(z,p+'.sourceHeldRows.'+j);
  const a=facts(e.context,context,p+'.context',{event:e.event}),b=facts(e.sourceContext,context,p+'.sourceContext',{event:e.event});
  for(const k of Object.keys(a))ok(!b[k]||canon([a[k].value,a[k].unit])===canon([b[k].value,b[k].unit]),'ARCHIVE_CONTEXT_CONFLICT');
  const merged={...a};for(const [k,v] of Object.entries(b)){
   const x=merged[k];if(!x){merged[k]=v;continue;}
   const roots=[x.root,...x.corroboratingRoots,v.root,...v.corroboratingRoots];
   merged[k]={...x,corroboratingRoots:[...new Map(roots.map(r=>[canon(r),r])).values()]};
  }
  archive.push({event:e.event,rows,context:merged});
 }
 record(s.current,'schema byHorse held formal','current','schema byHorse held formal');ok(s.current.schema==='STAGE1_CURRENT_CONTEXT_CANDIDATE_1'&&s.current.formal===false,'CURRENT');
 const byHorse=[],curr=new Set();for(const [i,h] of array(s.current.byHorse,'current.byHorse').entries()){const p='current.byHorse.'+i;record(h,'no horseId facts',p,'no horseId facts');ok(roster.get(h.no)?.horseId===h.horseId&&!curr.has(h.no),'CURRENT_OWNER');curr.add(h.no);byHorse.push({no:h.no,horseId:h.horseId,facts:facts(h.facts,[...currentRace,...currentRunner].join(' '),p+'.facts',{event:target,horseId:h.horseId,roster:true},true)});}
 ok(curr.size===roster.size,'CURRENT_COUNT');
 for(const [i,z] of array(s.current.held,'current.held').entries()){record(z,'no key reason','current.held.'+i,'no key reason');ok(roster.has(z.no)&&fieldUnits[z.key]&&['CURRENT_SOURCE_OR_VALUE_HELD','CURRENT_DATE_MISMATCH'].includes(z.reason),'CURRENT_HELD');hold('current.held.'+i,z.reason,z);}
 const local={peers:[],laps:[]};
 record(s.local,'peers laps','local','peers laps');if(t.circuit==='JRA')ok(s.local.peers.length===0&&s.local.laps.length===0,'JRA_LOCAL_MIX');
 for(const [i,z] of array(s.local.peers,'local.peers').entries()){const p='local.peers.'+i;record(z,'currentNo peerId priorRace followupRace priorFinish followupFinish root tier',p,'currentNo peerId priorRace followupRace priorFinish followupFinish root');const a=race(z.priorRace,p+'.priorRace'),b=race(z.followupRace,p+'.followupRace');ok(z.priorRace.raceDate<z.followupRace.raceDate&&roster.has(z.currentNo)&&horse(z.peerId)&&z.peerId!==roster.get(z.currentNo).horseId&&int(z.priorFinish,1,24)&&int(z.followupFinish,1,24),'PEER');const rr=root(z.root,p+'.root',{event:a,followup:b});ok(sourceRef(z.root.sourceRef)?.event===a&&sourceRef(z.root.followupSourceRef)?.event===b&&before(z.root.followupObservedAt),'PEER_SOURCE');if(z.tier!==undefined)text(z.tier,p+'.tier');local.peers.push({currentNo:z.currentNo,peerId:z.peerId,priorRace:z.priorRace,followupRace:z.followupRace,priorFinish:z.priorFinish,followupFinish:z.followupFinish,root:{...rr,sourceRef:z.root.sourceRef,followupSourceRef:z.root.followupSourceRef,followupObservedAt:z.root.followupObservedAt,index:z.root.index}});}
 for(const [i,z] of array(s.local.laps,'local.laps').entries()){const p='local.laps.'+i;record(z,'event segments root tier',p,'event segments root');const ev=race(z.event,p+'.event'),rr=root(z.root,p+'.root',{event:ev});let end=0,seconds=0;for(const q of array(z.segments,p+'.segments')){record(q,'from_m to_m seconds distance_m cumulative_seconds',p+'.segment','from_m to_m seconds distance_m cumulative_seconds');ok(q.from_m===end&&int(q.to_m,end+1,5000)&&q.distance_m===q.to_m-end&&num(q.seconds,1,100),'LAP_SEGMENT');end=q.to_m;seconds+=q.seconds;ok(Math.abs(seconds-q.cumulative_seconds)<0.051,'LAP_SUM');}ok(end>0&&sourceRef(z.root.sourceRef)?.event===ev,'LAP_SOURCE');if(z.tier!==undefined)text(z.tier,p+'.tier');local.laps.push({event:z.event,segments:z.segments,root:rr});}
 // Explicit conflict suppression, including context values and all ordinal variants.
 const conflicts=[];for(const [i,z] of array(s.conflicts,'conflicts').entries()){const p='conflicts.'+i;record(z,'key fact reason evidence statuses event pastNo horseId label storedPosition csvGroupOrdinalBounds status witness csvSha',p);
  let e=z.event,id=z.horseId,no=z.pastNo,cn=null;if(z.key){const q=z.key.split('|');ok(q.length===4,'CONFLICT_KEY');[e,cn,id,no]=q;no=Number(no);ok(roster.get(Number(cn))?.horseId===id,'CONFLICT_OWNER');}
  ok(prior(e)&&horse(id)&&int(no,1,24),'CONFLICT_ID');if(z.fact!==undefined)ok(words(rawHistory).includes(z.fact),'CONFLICT_FIELD');
  if(z.evidence!==undefined)for(const [j,f] of array(z.evidence,p+'.evidence').entries()){const k=z.fact??(f.unit==='ordinal_sequence_labeled'?'positions':'ordinalUnlabeled');fact(f,k,p+'.evidence.'+j,{event:e,horseId:id,pastNo:no});}
  if(z.statuses!==undefined)ok(Array.isArray(z.statuses)&&z.statuses.every(x=>statuses.includes(x)),'CONFLICT_STATUS');
  if(z.witness!==undefined)root(z.witness,p+'.witness',{event:e,horseId:id,pastNo:no});
  if(z.csvSha!==undefined)ok(hash(z.csvSha),'CSV_HASH');if(z.label!==undefined)ok(int(z.label,1,4)&&int(z.storedPosition,1,24)&&(z.csvGroupOrdinalBounds===null||Array.isArray(z.csvGroupOrdinalBounds)&&z.csvGroupOrdinalBounds.length===2&&z.csvGroupOrdinalBounds.every(x=>int(x,1,24))),'CORNER_GROUP_CONFLICT');
  ok(['STATUS_CONFLICT','SOURCE_VALUE_OR_UNIT_CONFLICT','LABELLED_UNLABELLED_ORDINAL_CONFLICT'].includes(z.reason)||z.status==='CORNER_SEMANTICS_OR_SOURCE_CONFLICT_HELD','CONFLICT_REASON');
  const ks=z.reason==='STATUS_CONFLICT'?['status',...words(rawHistory)]:z.fact&& !['positions','labels','ordinalUnlabeled'].includes(z.fact)?[z.fact]:['positions','labels','ordinalUnlabeled'];
  for(const h of [...history,...archive.flatMap(a=>a.rows)].filter(h=>h.event===e&&h.horseId===id&&h.pastNo===no))for(const k of ks)if(h.facts[k])delete h.facts[k];
  // A race context conflict cannot be settled by another row.
  if(ks.some(k=>words(context).includes(k))){for(const a of archive.filter(a=>a.event===e))for(const k of ks)delete a.context[k];for(const h of history.filter(h=>h.event===e))for(const k of ks.filter(k=>words(context).includes(k)))delete h.facts[k];}
  conflicts.push({event:e,horseId:id,pastNo:no,fields:ks,sourceDigest:digest(z)});hold(p,'SOURCE_CONFLICT',z);
 }
 // Held and reference structures are validated and retained as separate
 // provenance digests, never passed as performance or current conditions.
 for(const [i,z] of array(s.held,'held').entries()){record(z,'no currentNo event reason','held.'+i,'event reason');ok(prior(z.event),'HELD_EVENT');text(z.reason,'held.reason');hold('held.'+i,'COMMON_HELD',z);}
 const ref=record(s.reference,'schema rows relations classAudit archiveAudit formal','reference','schema rows relations classAudit archiveAudit formal');ok(ref.schema==='STAGE1_REFERENCE_CANDIDATE_1'&&ref.formal===false,'REFERENCE');
 for(const [i,z] of array(ref.rows,'reference.rows').entries()){const p='reference.rows.'+i;record(z,'no event pastNo horseId key value unit root status',p,'no event pastNo horseId key value unit root status');ok(roster.get(z.no)?.horseId===z.horseId&&prior(z.event)&&int(z.pastNo,1,24),'REFERENCE_OWNER');root(z.root,p+'.root',{event:z.event,horseId:z.horseId,pastNo:z.pastNo});if(z.key==='pedigree_candidate'){ok(z.unit==='stored_csv_literals_not_certified_official_pedigree'&&z.status==='CONDITIONAL_ID_MATCH','PEDIGREE_SCOPE');facts(z.value,'sire dam damsire pedigreeLiteral',p+'.value',{event:z.event,horseId:z.horseId,pastNo:z.pastNo},false,false);}
 else if(z.key==='equipment'){ok(z.unit==='literal_not_absence'&&z.status==='EXACT_OWN_ARCHIVE_LITERAL','EQUIPMENT_SCOPE');text(z.value,p+'.value');}
 else if(z.key==='course_transfer_reference'){ok(z.unit==='observed_aggregate_not_geometry_or_effect'&&z.status==='REFERENCE_ONLY','TRANSFER_SCOPE');const v=record(z.value,'sourceCourseKey targetCourseKey runners top3 baselineN baselineRate ratio reliability precision trainingFrom trainingTo',p+'.value');ok(int(v.runners,1,100000)&&int(v.top3,0,v.runners)&&int(v.baselineN,1,100000)&&num(v.baselineRate,0,1)&&num(v.ratio,0,100)&&date(v.trainingFrom)&&date(v.trainingTo)&&v.trainingFrom<=v.trainingTo&&v.trainingTo<t.raceDate,'REFERENCE_TRAINING');for(const k of ['sourceCourseKey','targetCourseKey','reliability','precision'])text(v[k],p+'.'+k);}
 else throw Error('UNKNOWN_REFERENCE_KIND');hold(p,'REFERENCE_NOT_INDIVIDUAL_ABILITY',z);}
 for(const [i,z] of array(ref.relations,'reference.relations').entries()){const p='reference.relations.'+i;record(z,'event first second status',p,'event first second status');ok(prior(z.event)&&z.status==='PARTIAL_SAME_EVENT_PAIR_NOT_COMPLETE_FIELD','RELATION_SCOPE');for(const k of ['first','second']){const a=record(z[k],'horseId pastNo finish',p+'.'+k,'horseId pastNo finish');ok(horse(a.horseId)&&int(a.pastNo,1,24),'RELATION_ID');fact(a.finish,'finish',p+'.'+k+'.finish',{event:z.event,horseId:a.horseId,pastNo:a.pastNo});}ok(z.first.horseId!==z.second.horseId&&z.first.pastNo!==z.second.pastNo,'RELATION_PAIR');hold(p,'RELATION_RECOMPUTED_FROM_BOUND_FACTS_ONLY',z);}
 for(const [i,z] of array(ref.classAudit,'reference.classAudit').entries()){const p='reference.classAudit.'+i;record(z,'no event pastNo original detail archivedClass raceName reason originalRoot archiveRoot archiveSurface',p,'no event pastNo original reason originalRoot archiveRoot');ok(roster.has(z.no)&&prior(z.event)&&int(z.pastNo,1,24),'CLASS_OWNER');for(const k of ['original','detail','archivedClass','raceName','reason','archiveSurface'])if(z[k]!==undefined)text(z[k],p+'.'+k,true);root(z.originalRoot,p+'.originalRoot',{event:z.event,horseId:roster.get(z.no).horseId,pastNo:z.pastNo});root(z.archiveRoot,p+'.archiveRoot',{event:z.event});hold(p,'CLASS_REFERENCE_OR_CONFLICT_HELD',z);}
 if(ref.archiveAudit!==null){const a=record(ref.archiveAudit,'raw accepted heldRows lapHeld personHeld own sourceProjectionPins projectionLimit','archiveAudit');for(const k of ['raw','accepted','own'])ok(int(a[k],0,100000),'ARCHIVE_AUDIT_COUNT');record(a.sourceProjectionPins,'first.tsv second.tsv ref.tsv','projectionPins');for(const x of Object.values(a.sourceProjectionPins))ok(hash(x),'PROJECTION_PIN');text(a.projectionLimit,'projectionLimit');for(const [i,z] of array(a.heldRows,'archiveAudit.heldRows').entries())heldArchiveRow(z,'archiveAudit.heldRows.'+i);for(const [i,z] of array(a.lapHeld,'lapHeld').entries()){record(z,'event reason rawLiteral root','lapHeld.'+i);ok(prior(z.event)&&z.reason==='LAP_NOT_RECONCILED_OR_WINNER_UNBOUND','LAP_HELD');text(z.rawLiteral,'lapHeld.rawLiteral');root(z.root,'lapHeld.root',{event:z.event});hold('lapHeld.'+i,z.reason,z);}for(const [i,z] of array(a.personHeld,'personHeld').entries()){record(z,'no event pastNo key literal reason root','personHeld.'+i);ok(roster.has(z.no)&&prior(z.event)&&int(z.pastNo,1,24)&&['jockeyRef','trainerRef'].includes(z.key)&&['','#'].includes(z.literal)&&['PLACEHOLDER_NOT_PERSON_ID','MISSING_PERSON_ID'].includes(z.reason),'PERSON_HELD');root(z.root,'personHeld.root',{event:z.event,horseId:roster.get(z.no).horseId,pastNo:z.pastNo});hold('personHeld.'+i,z.reason,z);}}
 const scoped=record(s.sourceContextSupplement,'schema references byHorse formal','scoped');ok(scoped.schema==='WORK30_SCOPED_REFERENCE_1'&&scoped.formal===false,'SCOPED');
 const refIds=new Set();for(const [i,z] of array(scoped.references,'scoped.references').entries()){const p='scoped.references.'+i;record(z,'key scope value sources limit status id',p);const {id,...v}=z;ok(hash(id)&&digest(v)===id&&!refIds.has(id)&&z.status==='SCOPED_REFERENCE_NOT_FORMAL_ITEM_EVIDENCE','SCOPED_HASH');refIds.add(id);text(z.scope,p+'.scope');text(z.limit,p+'.limit');for(const q of array(z.sources,p+'.sources')){record(q,'url section edition observedOn historicalAvailability rightsStatus',p+'.source');ok(/^https:\/\/(?:www\.jra\.go\.jp|www\.sagakeiba\.net|www\.keiba\.go\.jp)\//.test(q.url)&&date(q.observedOn)&&q.historicalAvailability==='EDITION_OR_DATED_CONTEXT_NOT_PRESTART_CAPTURE'&&q.rightsStatus==='REUSE_AND_PUBLICATION_SCOPE_UNCONFIRMED','SCOPED_SOURCE');text(q.section,p);text(q.edition,p);}
  if(z.key==='course_geometry'){const a=record(z.value,'track surface distanceM direction firstCornerApproxM straightM elevationRangeM railVersion circuitLengthM straightTotalM straightToFinishM firstCornerM',p+'.value');ok(a.track===t.track,'GEOMETRY_TRACK');for(const [k,x] of Object.entries(a))if(['track','surface','direction','railVersion'].includes(k)){if(x!==null)text(x,p+'.'+k);}else ok(x===null||num(x,0,5000),'GEOMETRY_VALUE');}
  else if(z.key==='class_rule'){const a=record(z.value,'classLiteral maxCollectedPrizeJPY qualification basis bandsJPY',p+'.value');for(const k of ['classLiteral','qualification','basis'])if(a[k]!==undefined)text(a[k],p+'.'+k);if(a.maxCollectedPrizeJPY!==undefined)ok(int(a.maxCollectedPrizeJPY,0,1000000000),'RULE_AMOUNT');if(a.bandsJPY!==undefined){record(a.bandsJPY,'A1 A2 B C1 C2',p+'.bands');for(const b of Object.values(a.bandsJPY)){record(b,'min maxExclusive',p+'.band');for(const n of Object.values(b))ok(int(n,0,1000000000),'RULE_BAND');}}}
  else if(z.key==='margin_semantics'){const a=record(z.value,'dimension displayUnits notWinnerTimeGap',p+'.value');text(a.dimension,p);ok(a.notWinnerTimeGap===true&&Array.isArray(a.displayUnits)&&a.displayUnits.every(x=>typeof x==='string'),'MARGIN_REFERENCE');}
  else throw Error('UNKNOWN_SCOPED_REFERENCE');hold(p,'POST_CUTOFF_GENERAL_REFERENCE_NOT_FACT',z);}
 const seenRef=new Set();for(const h of array(scoped.byHorse,'scoped.byHorse')){record(h,'no horseId referenceIds','scoped.byHorse');ok(roster.get(h.no)?.horseId===h.horseId&&!seenRef.has(h.no)&&Array.isArray(h.referenceIds)&&h.referenceIds.every(x=>refIds.has(x)),'SCOPED_OWNER');seenRef.add(h.no);}ok(seenRef.size===roster.size,'SCOPED_DENOMINATOR');
 for(const layer of ['individualSupplement','work32IndividualSupplement','work33IndividualSupplement']){const z=record(s[layer],'schema events sourceRows boundRows unboundRows newFacts corroborated held missingClock completeFields acceptedNewFields heldAfterIntegration formal'+(layer==='work33IndividualSupplement'?' heldEvents':''),layer);ok(z.schema==='WORK31_STORED_RESULT_WITNESS_1'&&z.formal===false&&z.completeFields===0,'INDIVIDUAL_SCOPE');for(const k of ['events','sourceRows','boundRows','unboundRows','missingClock'])ok(int(z[k],0,100000),'INDIVIDUAL_COUNT');ok(z.sourceRows===z.boundRows+z.unboundRows,'INDIVIDUAL_ROW_COUNT');
  for(const k of ['newFacts','corroborated','acceptedNewFields','heldAfterIntegration'])for(const [i,f] of array(z[k],layer+'.'+k).entries()){record(f,'event pastNo no horseId key',layer+'.'+k+'.'+i);ok(prior(f.event)&&int(f.pastNo,1,24)&&roster.get(f.no)?.horseId===f.horseId&&['finish','clock','distance','surface','going'].includes(f.key),'SUPPLEMENT_ID');if(k==='acceptedNewFields'||k==='corroborated'){const h=s.history.find(x=>x.event===f.event&&x.horseId===f.horseId&&x.pastNo===f.pastNo&&x.currentNo===f.no),a=s.archive.find(x=>x.event===f.event)?.rows.find(x=>x.horseId===f.horseId&&x.pastNo===f.pastNo);const x=h?.facts[f.key],y=a?.facts[f.key];ok(x&&y&&canon([x.value,x.unit])===canon([y.value,y.unit])&&[x.root,...(x.corroboratingRoots??[])].some(r=>canon(r)===canon(y.root)),'SUPPLEMENT_LINEAGE');ok(y.root.sourceTable==='public.official_results'&&y.root.identityBasis==='EXISTING_ID_EVENT_PASTNO_AND_NAME_WITNESS'&&y.root.event===f.event&&y.root.pastNo===f.pastNo,'SUPPLEMENT_SOURCE');}}
  ok(array(z.held,layer+'.held').length===0&&z.heldAfterIntegration.length===0,'UNSUPPORTED_INDIVIDUAL_HELD');if(layer==='work33IndividualSupplement')for(const [i,e] of array(z.heldEvents,layer+'.heldEvents').entries()){record(e,'event rowId observedAt source nonfinishCount reason sourceProjectionSHA256',layer+'.heldEvents.'+i);const ts=e.observedAt.replace(' ','T').replace(/\+00$/,'+00:00');ok(prior(e.event)&&uuid(e.rowId)&&before(ts)&&e.source==='NAR_OFFICIAL_RACEMARK'&&int(e.nonfinishCount,1,24)&&e.reason==='NONFINISH_DETAILS_NOT_IN_PROJECTION'&&hash(e.sourceProjectionSHA256),'SUPPLEMENT_HELD_EVENT');hold(layer+'.heldEvents.'+i,e.reason,e);}
 }
 // The projection contains no unbound individual or reference values.
 // Every exclusion has an immutable path/digest in the private ledger.
 return {schema:'WORK33_TYPED_PROJECTION_DRAFT_1',sourceDigest:inputDigest,target:{circuit:t.circuit,raceDate:t.raceDate,track:t.track,raceNo:t.raceNo,cutoff:t.cutoff,post:t.post,expectedCount:t.expectedCount},roster:[...roster.values()],history,archive,local,cancelled,conflicts,current:{byHorse},held,sourceLinks,formal:false};
}

// Work47 versioned held event projection; never a Work33 admitted fact.
import {prepareEventMaterial as work47Prepare} from '../reborn2-work47/support/source-ledger.mjs';
import {validateWork47EventValue} from './normal-value-contract.mjs';
import {createHash as work47Hash} from 'node:crypto';
export function projectWork47EventSources(originals,cutoff){
 if(!Array.isArray(originals)||!originals.length||originals.length>256)throw Error('WORK47_ORIGINALS_REQUIRED');
 const rows=originals.map(x=>{const r=work47Prepare(x,cutoff),m=r.source.material;if(!validateWork47EventValue(m.field,m.unit,m.semantic,m.value))throw Error('WORK47_EVENT_TYPE');return r;});
 if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('WORK47_DUPLICATE_SOURCE');
 const body={schema:'WORK47_HELD_EVENT_PROJECTION_1',cutoff,rows,analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false};
 return Object.freeze({...body,rows:Object.freeze(rows),digest:work47Hash('sha256').update(JSON.stringify(body)).digest('hex')});
}

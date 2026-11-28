// Codex16 fail-closed input boundary for Stage1 candidates. No grading policy.
import assert from 'node:assert/strict';
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const check=(x,msg)=>{if(!x)throw Error(msg);};
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const str=x=>typeof x==='string'&&x.length>0;
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const keys=(x,allow,path,required=[])=>{
 check(obj(x),'OBJECT:'+path);const set=new Set(allow.split(' ').filter(Boolean));
 for(const k of Object.keys(x))check(set.has(k),'UNAPPROVED_KEY:'+path+'.'+k);
 for(const k of required)check(Object.hasOwn(x,k),'MISSING_KEY:'+path+'.'+k);
};
const arr=(x,path)=>{check(Array.isArray(x),'ARRAY:'+path);return x;};
const scalar=(v,path)=>check(v===null||typeof v==='boolean'||typeof v==='string'||Number.isFinite(v),'SCALAR:'+path);
const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const time=x=>typeof x==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(x)&&Number.isFinite(Date.parse(x));
const eventRE=/^(JRA|NAR)-(\d\d)-(\d{4})(\d\d)(\d\d)-(\d\d)$/;
const ids={佐賀:'32',船橋:'19',園田:'27',高知:'31',大井:'20',川崎:'21',浦和:'18',名古屋:'24',笠松:'23',金沢:'22',門別:'36',盛岡:'10',水沢:'11',姫路:'28',札幌:'01',函館:'02',福島:'03',新潟:'04',東京:'05',中山:'06',中京:'07',京都:'08',阪神:'09',小倉:'10'};
const currentRace='current_date current_distance current_class current_class_literal_partial current_surface current_going current_direction current_weather';
const currentRunner='current_weight current_weight_body current_jockey current_equipment current_draw_reported current_sex_age current_body_weight_delta current_trainer_name';
const historyKeys='date track distance surface direction going classLiteral finish clock final600 ordinalUnlabeled positions labels weight bodyWeight bodyWeightDelta draw marginLiteral reportedWinnerGap reportedMarginRaw sire dam damsire pedigreeLiteral sex_age cornerGroups lap equipment';
const contextKeys='date track distance surface direction going classLiteral lap';
const numberUnits={distance:['m',600,5000,true],current_distance:['m',600,5000,true],clock:['s',20,1200],final600:['s',20,90],weight:['kg',40,80],current_weight:['kg',40,80],bodyWeight:['kg',250,800,true],current_weight_body:['kg',250,800,true],bodyWeightDelta:['kg',-100,100,true],current_body_weight_delta:['kg',-100,100,true],finish:['ordinal',1,24,true],draw:['ordinal',1,8,true],current_draw_reported:['ordinal_unverified_origin',1,8,true]};
function value(k,v,u,path){
 check(str(u),'UNIT:'+path);
 if(numberUnits[k]){const [unit,a,b,whole]=numberUnits[k];check(u===unit&&Number.isFinite(v)&&v>=a&&v<=b&&(!whole||Number.isInteger(v)),'NUMERIC_UNIT:'+path);return;}
 if(['positions','labels','ordinalUnlabeled','cornerGroups','lap'].includes(k)){
  const unit={positions:'ordinal_sequence_labeled',labels:'corner_labels',ordinalUnlabeled:'ordinal_sequence_unlabeled',cornerGroups:'group_index_not_ordinal',lap:'s_race_level_200m_segments'}[k];check(u===unit&&Array.isArray(v)&&v.length>0&&v.every(n=>k==='lap'?Number.isFinite(n)&&n>=3&&n<=40:int(n,1,k==='labels'?4:24)),'SEQUENCE_UNIT:'+path);return;
 }
 // Date and literals only; an embedded object or JSON metadata is not a fact.
 if(k==='date'||k==='current_date'){check((u==='date'&&date(v))||(u==='YYYYMMDD'&&typeof v==='string'&&/^\d{8}$/.test(v)),'DATE_UNIT:'+path);return;}
 check((typeof v==='string'&&v.length>0&&!/^[\s]*[\[{]/.test(v))||(typeof v==='number'&&Number.isFinite(v)&&['reportedWinnerGap','reportedMarginRaw'].includes(k)),'LITERAL:'+path);
 check(['literal','literal_not_winner_gap','literal_not_absence','s','seconds','name','name_literal','date','reported_gap_seconds','literal_not_official_id','literal_not_certified'].includes(u),'LITERAL_UNIT:'+path);
}
function sourceEvent(ref){if(typeof ref!=='string')return null;
 const j=/^(?:\/JRADB\/accessS\.html\?CNAME=)?pw01sde(?:01|10)(\d{2})\d{4}\d{2}\d{2}(\d{2})(\d{8})\/[0-9A-Fa-f]{2}$/.exec(ref);
 if(j)return 'JRA-'+j[1]+'-'+j[3]+'-'+j[2];
 const n=/^https:\/\/www\.keiba\.go\.jp\/KeibaWeb\/TodayRaceInfo\/(DebaTable|RaceMarkTable)\?([^#]+)$/.exec(ref);
 if(!n)return null;const pairs=n[2].split('&').map(q=>q.split('='));if(pairs.length!==3||pairs.some(q=>q.length!==2))return null;
 const p=Object.fromEntries(pairs.map(([k,v])=>[k,decodeURIComponent(v)]));if(Object.keys(p).length!==3||!/^\d\d$/.test(p.k_babaCode??'')||!/^\d{4}\/\d\d\/\d\d$/.test(p.k_raceDate??'')||!/^\d{1,2}$/.test(p.k_raceNo??''))return null;
 return 'NAR-'+p.k_babaCode+'-'+p.k_raceDate.replaceAll('/','')+'-'+p.k_raceNo.padStart(2,'0');
}
export function validateStage1Supply(s){
 keys(s,'schema scope target roster history archive local cancelled conflicts held formalAdmission publicationAllowed persistenceAllowed current reference digest','s',['schema','scope','target','roster','history','archive','local','cancelled','conflicts','held','formalAdmission','publicationAllowed','persistenceAllowed','current','reference','digest']);
 check(s.schema==='REBORN2_STAGE1_STORED_FACT_SUPPLY_1'&&s.scope==='PRIVATE_PARTIAL_CANDIDATE_NOT_NATIVE'&&s.formalAdmission===false&&s.publicationAllowed===false&&s.persistenceAllowed===false&&hash(s.digest),'SUPPLY_SCOPE');
 const t=s.target;keys(t,'circuit raceDate track raceNo post cutoff expectedCount','target',['circuit','raceDate','track','raceNo','post','cutoff']);
 check(['JRA','LOCAL'].includes(t.circuit)&&date(t.raceDate)&&ids[t.track]&&int(t.raceNo,1,14)&&time(t.post)&&time(t.cutoff)&&Date.parse(t.cutoff)<Date.parse(t.post),'TARGET');
 const circuit=t.circuit==='JRA'?'JRA':'NAR',target=circuit+'-'+ids[t.track]+'-'+t.raceDate.replaceAll('-','')+'-'+String(t.raceNo).padStart(2,'0'),cut=Date.parse(t.cutoff),pattern=t.circuit==='JRA'?/^\d{10}$/:/^\d{11}$/;
 const horse=x=>typeof x==='string'&&pattern.test(x),before=x=>time(x)&&Date.parse(x)<=cut;
 const prior=x=>{const m=typeof x==='string'&&eventRE.exec(x);return !!(m&&m[1]===circuit&&date(m[3]+'-'+m[4]+'-'+m[5])&&m[3]+m[4]+m[5]<t.raceDate.replaceAll('-','')&&int(Number(m[6]),1,14));};
 const root=(r,path,binding={})=>{
  keys(r,'pin sourceRef observedAt availableBy createdAt updatedAt followupObservedAt pointer event horseId pastNo sourceField sourceKind kind rowId index snapshotId archiveRaceId projectionSha sourceTimeSemantics sourceLocator zipSha256 member line sourceColumn horseRef followupSourceRef witness labelsRoot packetDigest table exactOwnRow','root:'+path);
  check(before(r.observedAt??r.availableBy)&&['createdAt','updatedAt','followupObservedAt'].every(k=>r[k]===undefined||before(r[k])),'ROOT_TIME:'+path);
  check(Boolean(r.sourceRef||r.pin||r.zipSha256||r.rowId||r.snapshotId||r.archiveRaceId),'ROOT_LOCATOR:'+path);
  for(const k of ['pin','projectionSha','zipSha256','packetDigest'])if(r[k]!==undefined)check(hash(r[k]),'ROOT_DIGEST:'+path+'.'+k);
  for(const [k,v] of Object.entries(r))if(!['sourceLocator','witness','labelsRoot','exactOwnRow'].includes(k))scalar(v,path+'.'+k);
  if(r.event!==undefined)check(r.event===binding.event||(!binding.event&&prior(r.event)),'ROOT_EVENT:'+path);
  if(r.horseId!==undefined&&binding.horseId!==undefined)check(r.horseId===binding.horseId,'ROOT_HORSE:'+path);
  if(r.pastNo!==undefined&&binding.pastNo!==undefined)check(r.pastNo===binding.pastNo,'ROOT_PAST_NO:'+path);
  if(r.sourceRef!==undefined){const ev=sourceEvent(r.sourceRef);const hp=typeof r.sourceRef==='string'&&/^(?:\/JRADB\/accessU\.html\?CNAME=pw01dud(?:00|10)\d{10}\/[0-9A-Fa-f]{2}|https:\/\/www\.keiba\.go\.jp\/KeibaWeb\/DataRoom\/HorseMarkInfo\?k_lineageLoginCode=\d{11})$/.test(r.sourceRef);
   check(ev===target||prior(ev)||hp,'SOURCE_REF:'+path);
   if(binding.event&&ev)check(ev===binding.event||ev===target&&r.pin&&typeof r.pointer==='string'&&r.pointer.startsWith('/latestFiveDisplayed/'),'SOURCE_EVENT:'+path);
  }
  if(r.followupSourceRef!==undefined)check(prior(sourceEvent(r.followupSourceRef)),'FOLLOWUP_SOURCE:'+path);
  if(r.sourceLocator){keys(r.sourceLocator,'archiveRaceId pastNo projectionIndex horseRef','sourceLocator:'+path);for(const [k,v] of Object.entries(r.sourceLocator))scalar(v,path+'.'+k);if(binding.pastNo!==undefined)check(r.sourceLocator.pastNo===binding.pastNo,'LOCATOR_PAST_NO:'+path);}
  for(const k of ['witness','labelsRoot','exactOwnRow'])if(r[k]!==undefined)root(r[k],path+'.'+k,binding);
 };
 const fact=(f,k,path,binding,cur=false)=>{
  keys(f,'value unit root tier sourceField sourceView corroboratingRoots scope horseId target','fact:'+path,['value','unit','root']);value(k,f.value,f.unit,path);root(f.root,path,binding);
  for(const q of ['tier','sourceField','sourceView'])if(f[q]!==undefined)scalar(f[q],path+'.'+q);
  if(f.corroboratingRoots!==undefined)for(const r of arr(f.corroboratingRoots,path+'.corroboratingRoots'))root(r,path,binding);
  if(cur){keys(f.target,'circuit raceDate track raceNo','fact.target:'+path,['circuit','raceDate','track','raceNo']);for(const k of Object.keys(f.target))check(f.target[k]===t[k],'CURRENT_TARGET:'+path);check(f.scope===(currentRace.split(' ').includes(k)?'CURRENT_RACE':'CURRENT_RUNNER')&&f.horseId===(f.scope==='CURRENT_RACE'?null:binding.horseId),'CURRENT_SCOPE:'+path);}
  else check(f.scope===undefined&&f.target===undefined&&f.horseId===undefined,'PAST_SCOPE:'+path);
 };
 const factMap=(f,allowed,path,binding,cur=false)=>{keys(f,allowed,path);for(const [k,v] of Object.entries(f))fact(v,k,path+'.'+k,binding,cur);};
 const roster=new Map();for(const [i,h] of arr(s.roster,'roster').entries()){keys(h,'no horseId status name identityRoot tier','roster.'+i,['no','horseId','status','identityRoot']);check(int(h.no,1,24)&&horse(h.horseId)&&!roster.has(h.no)&&![...roster.values()].includes(h.horseId)&&['ACTIVE','CANCELLED','EXCLUDED','UNKNOWN'].includes(h.status),'ROSTER');roster.set(h.no,h.horseId);root(h.identityRoot,'roster.'+i,{event:target,horseId:h.horseId});if(h.name!==undefined)check(str(h.name),'ROSTER_NAME');if(h.tier!==undefined)scalar(h.tier,'roster.tier');}
 check(roster.size>0&&(t.expectedCount===undefined||t.expectedCount===roster.size),'ROSTER_COUNT');
 const run=(h,path,archive=false)=>{keys(h,archive?'event horseId pastNo status facts root tier':'event horseId currentNo pastNo status facts root tier','run:'+path,['event','horseId','pastNo','facts']);check(prior(h.event)&&horse(h.horseId)&&int(h.pastNo,1,24)&&(archive||roster.get(h.currentNo)===h.horseId),'RUN_BINDING:'+path);if(h.status!==undefined)check(['ACTIVE','FINISHED','UNKNOWN','CANCELLED','EXCLUDED','DNF','DISQUALIFIED'].includes(h.status),'RUN_STATUS:'+path);
  const b={event:h.event,horseId:h.horseId,pastNo:h.pastNo};if(h.root!==undefined)root(h.root,path,b);if(h.tier!==undefined)scalar(h.tier,path+'.tier');factMap(h.facts,historyKeys,path+'.facts',b);
 };
 for(const [i,h] of arr(s.history,'history').entries())run(h,'history.'+i);
 for(const [i,h] of arr(s.cancelled,'cancelled').entries())run(h,'cancelled.'+i);
 for(const [i,a] of arr(s.archive,'archive').entries()){keys(a,'event rows context sourceContext rawRowCount sourceRawRowCount sourceHeldRows unboundRows nonFinisherCount recordedFullFinishField explicitStarterClassification reportedArchiveComplete reportedFullField reportedCount invalid','archive.'+i,['event','rows']);check(prior(a.event),'ARCHIVE_EVENT');
  for(const [j,h] of arr(a.rows,'archive.rows').entries()){check(h.event===a.event,'ARCHIVE_ROW_EVENT');run(h,'archive.'+i+'.rows.'+j,true);}
  for(const k of ['context','sourceContext'])if(a[k]!==undefined)factMap(a[k],contextKeys,'archive.'+i+'.'+k,{event:a.event});
  for(const k of ['rawRowCount','sourceRawRowCount','nonFinisherCount','recordedFullFinishField','explicitStarterClassification','reportedArchiveComplete','reportedFullField','reportedCount','invalid'])if(a[k]!==undefined)scalar(a[k],'archive.'+i+'.'+k);
  // Untyped held archive payloads must be excluded by an audited source-specific
  // projection before admission. A nonempty unknown structure fails closed.
  for(const k of ['sourceHeldRows','unboundRows'])if(a[k]!==undefined)check(arr(a[k],k).length===0,'UNSUPPORTED_HELD_ARCHIVE_SCHEMA:'+k);
 }
 keys(s.current,'schema byHorse held formal','current',['schema','byHorse','held','formal']);check(s.current.schema==='STAGE1_CURRENT_CONTEXT_CANDIDATE_1'&&s.current.formal===false,'CURRENT_SCHEMA');
 const seen=new Set();for(const [i,h] of arr(s.current.byHorse,'current.byHorse').entries()){keys(h,'no horseId facts','current.byHorse.'+i,['no','horseId','facts']);check(roster.get(h.no)===h.horseId&&!seen.has(h.no),'CURRENT_ID');seen.add(h.no);factMap(h.facts,currentRace+' '+currentRunner,'current.byHorse.'+i+'.facts',{event:target,horseId:h.horseId},true);}check(seen.size===roster.size,'CURRENT_DENOMINATOR');
 const race=(z,path)=>{keys(z,'track raceDate raceNo',path,['track','raceDate','raceNo']);check(ids[z.track]&&date(z.raceDate)&&int(z.raceNo,1,14),'RACE_TUPLE');const e=circuit+'-'+ids[z.track]+'-'+z.raceDate.replaceAll('-','')+'-'+String(z.raceNo).padStart(2,'0');check(prior(e),'PRIOR_RACE');return e;};
 if(s.local!==null){keys(s.local,'peers laps','local',['peers','laps']);check(circuit==='NAR','LOCAL_CIRCUIT');
  for(const [i,z] of arr(s.local.peers,'peers').entries()){keys(z,'currentNo peerId priorRace followupRace priorFinish followupFinish strictSameSubjectWitness ordinalConflictInPriorWitness root tier','peer.'+i,['currentNo','peerId','priorRace','followupRace','priorFinish','followupFinish','root']);const a=race(z.priorRace,'peer.prior'),b=race(z.followupRace,'peer.followup');check(z.priorRace.raceDate<z.followupRace.raceDate&&roster.has(z.currentNo)&&horse(z.peerId)&&z.peerId!==roster.get(z.currentNo)&&int(z.priorFinish,1,24)&&int(z.followupFinish,1,24),'PEER_BINDING');root(z.root,'peer.'+i,{event:a});check(sourceEvent(z.root.followupSourceRef)===b&&before(z.root.followupObservedAt),'PEER_FOLLOWUP_BINDING');for(const k of ['strictSameSubjectWitness','ordinalConflictInPriorWitness'])if(z[k]!==undefined)check(typeof z[k]==='boolean','PEER_FLAG');if(z.tier!==undefined)scalar(z.tier,'peer.tier');}
  for(const [i,z] of arr(s.local.laps,'laps').entries()){keys(z,'event segments root tier','lap.'+i,['event','segments','root']);const e=race(z.event,'lap.event');root(z.root,'lap.'+i,{event:e});let d=0,total=0;for(const q of arr(z.segments,'lap.segments')){keys(q,'from_m to_m seconds cumulative_seconds distance_m','lap.segment',['from_m','to_m','seconds','cumulative_seconds']);check(q.from_m===d&&int(q.to_m,d+1,5000)&&Number.isFinite(q.seconds)&&q.seconds>0&&(q.distance_m===undefined||q.distance_m===q.to_m-d),'LAP_SEGMENT');d=q.to_m;total+=q.seconds;check(Number.isFinite(q.cumulative_seconds)&&Math.abs(total-q.cumulative_seconds)<0.051,'LAP_SUM');}check(d>0,'LAP_EMPTY');if(z.tier!==undefined)scalar(z.tier,'lap.tier');}
 }
 for(const [i,z] of arr(s.conflicts,'conflicts').entries()){keys(z,'event horseId pastNo reason cardValue storedValue cardRoot storedRoot','conflict.'+i,['event','horseId','pastNo','reason','cardValue','storedValue','cardRoot','storedRoot']);check(prior(z.event)&&horse(z.horseId)&&int(z.pastNo,1,24)&&z.reason==='ORDINAL_CONFLICT','CONFLICT_TYPE');for(const k of ['cardValue','storedValue'])check(Array.isArray(z[k])&&z[k].every(x=>int(x,1,24)),'CONFLICT_ORDINAL');root(z.cardRoot,'conflict.card',{event:z.event,horseId:z.horseId,pastNo:z.pastNo});root(z.storedRoot,'conflict.stored',{event:z.event,horseId:z.horseId,pastNo:z.pastNo});}
 // Reference/held shapes not yet audited against full private packets: reject,
 // rather than copy arbitrary nested metadata into an admitted graph.
 for(const [a,p] of [[s.held,'held'],[s.current.held,'current.held']])check(arr(a,p).length===0,'UNSUPPORTED_HELD_SCHEMA:'+p);
 keys(s.reference,'schema rows relations classAudit archiveAudit formal','reference',['schema','rows','relations','classAudit','archiveAudit','formal']);check(s.reference.schema==='STAGE1_REFERENCE_CANDIDATE_1'&&s.reference.formal===false,'REFERENCE_SCOPE');for(const k of ['rows','relations','classAudit'])check(arr(s.reference[k],'reference.'+k).length===0,'UNSUPPORTED_REFERENCE_SCHEMA:'+k);check(s.reference.archiveAudit===null,'UNSUPPORTED_ARCHIVE_AUDIT_SCHEMA');
 return {target,subjects:roster.size,history:s.history.length,scope:'TYPED_CANDIDATE_ONLY'};
}
// All equal position literals do not imply equal checkpoint conventions.
export function resolveCornerSources(sources,len){
 check(Array.isArray(sources)&&sources.length>0&&int(len,2,8),'CORNER_SOURCES');
 const all=sources.map(x=>{keys(x,'ref labels','cornerSource',['ref','labels']);check(str(x.ref),'CORNER_REF');if(x.labels!==null)check(Array.isArray(x.labels)&&x.labels.length===len&&x.labels.every((v,i)=>int(v,1,4)&&(!i||v>x.labels[i-1])),'CORNER_LABELS');return x;});
 const deps=[...new Set(all.map(x=>x.ref))].sort(),explicit=all.filter(x=>x.labels!==null);
 const variants=[...new Set(explicit.map(x=>JSON.stringify(x.labels)))];
 return {state:variants.length>1?'LABEL_CONFLICT':variants.length===1?'EXPLICIT':'UNLABELED',labels:variants.length===1?JSON.parse(variants[0]):null,deps,explicitRefs:[...new Set(explicit.map(x=>x.ref))].sort()};
}

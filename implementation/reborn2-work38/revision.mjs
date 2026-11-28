// Diagnostic only. No authority, network, persistence, or analysis admission.
import {createHash} from 'node:crypto';
import {epochMicros,before,compareTimes} from './exact-time.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const eq=(a,b)=>canon(a)===canon(b);
const req=(ok,why)=>{if(!ok)throw Error(why);};
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const exact=(x,keys)=>plain(x)&&eq(Object.keys(x).sort(),[...keys].sort());
const str=(x,n=4096)=>typeof x==='string'&&x.length<=n;
const hash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const local={'門別':'36','盛岡':'10','水沢':'11','浦和':'18','船橋':'19','大井':'20','川崎':'21','金沢':'22','笠松':'23','名古屋':'24','園田':'27','姫路':'28','高知':'31','佐賀':'32'};
export function checkTarget(t){
 const keys=['circuit','raceDate','track','raceNo','cutoff','post'],extra=['raceName','surface','distance'];
 req(plain(t)&&keys.every(k=>Object.hasOwn(t,k))&&Object.keys(t).every(k=>keys.includes(k)||extra.includes(k)),'TARGET_KEYS');
 req((t.circuit==='LOCAL'&&Object.hasOwn(local,t.track))||(t.circuit==='JRA'&&['札幌','函館','福島','新潟','東京','中山','中京','京都','阪神','小倉'].includes(t.track)),'TARGET_TRACK');
 req(int(t.raceNo,1,12)&&typeof t.raceDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(t.raceDate),'TARGET_EVENT');
 const start=epochMicros(t.raceDate+'T00:00:00+09:00'),p=epochMicros(t.post),c=epochMicros(t.cutoff);
 req(start!==null&&p!==null&&c!==null&&c<p&&p>=start&&p<start+86400000000n,'TARGET_TIME');
 if(t.circuit==='JRA')req(extra.every(k=>Object.hasOwn(t,k)),'JRA_EXPECTED_CONDITIONS');
 if(Object.hasOwn(t,'raceName'))req(str(t.raceName,200)&&t.raceName.trim(),'RACE_NAME');
 if(Object.hasOwn(t,'surface'))req(['芝','ダート'].includes(t.surface),'SURFACE');
 if(Object.hasOwn(t,'distance'))req(int(t.distance,600,5000),'DISTANCE');return t;
}
function url(ref,hosts,path){req(str(ref)&&ref.startsWith('https://')&&!/\s/.test(ref),'URL');let u;try{u=new URL(ref);}catch{throw Error('URL');}req(hosts.includes(u.hostname)&&u.host===u.hostname&&!u.username&&!u.password&&!u.hash&&u.protocol==='https:'&&u.pathname===path&&new Set(u.searchParams.keys()).size===u.searchParams.size,'SOURCE_URL');return u.searchParams;}
function sourceURL(ref,t){if(t.circuit==='LOCAL'){const q=url(ref,['www.keiba.go.jp'],'/KeibaWeb/TodayRaceInfo/DebaTable');req(q.size===3&&q.get('k_babaCode')===local[t.track]&&q.get('k_raceDate')===t.raceDate.replaceAll('-','/')&&q.get('k_raceNo')===String(t.raceNo),'SOURCE_EVENT');}else{const q=url(ref,['www.jra.go.jp','jra.jp','sp.jra.jp'],'/JRADB/accessD.html');req(q.size===1&&q.get('CNAME')&&!/\s/.test(q.get('CNAME')),'CARD_REF');}}
function identity(ref,id,t){if(t.circuit==='LOCAL'){const q=url(ref,['www.keiba.go.jp'],'/KeibaWeb/DataRoom/HorseMarkInfo');req([...q.keys()].every(k=>['k_lineageLoginCode','k_activeCode'].includes(k))&&/^\d{11}$/.test(id)&&q.get('k_lineageLoginCode')===id,'PROFILE_ID');}else{const q=url(ref,['www.jra.go.jp','jra.jp','sp.jra.jp'],'/JRADB/accessU.html');const m=/^(?:pw|sw)01dud(?:00|10)(\d{10})\/[0-9A-Fa-f]{2}$/.exec(q.get('CNAME')??'');req(q.size===1&&m&&m[1]===id,'PROFILE_ID');}}
export function validateObservation(x,t){checkTarget(t);
 req(exact(x,['schema','target','source','rows','conditions','holds','observedRowsHaveLinks','rowIdentityObservationReady','formalAdmission','publicationAllowed','persistenceAllowed'])&&x.schema==='WORK38_CURRENT_CARD_OBSERVATION_1'&&eq(x.target,t),'OBSERVATION_SCHEMA');
 for(const k of ['rowIdentityObservationReady','formalAdmission','publicationAllowed','persistenceAllowed'])req(x[k]===false,'AUTHORITY');
 const s=x.source;req(exact(s,['sourceRef','rawSha256','observedAt'])&&hash(s.rawSha256)&&before(s.observedAt,t),'SOURCE_TIME_HASH');sourceURL(s.sourceRef,t);
 req(Array.isArray(x.rows)&&x.rows.length>0&&x.rows.length<=24&&Array.isArray(x.conditions)&&Array.isArray(x.holds),'ROWS');
 const nos=new Set(),ids=new Set(),loc=new Set();
 for(const r of x.rows){req(exact(r,['no','name','horseId','profileRef','status','root'])&&int(r.no,1,24)&&!nos.has(r.no)&&str(r.name,200)&&['UNKNOWN','CANCELLED','EXCLUDED'].includes(r.status),'ROW');nos.add(r.no);
  const a=r.root;req(exact(a,['sourceRef','observedAt','rawSha256','rowIndex','horseCellIndex','sourceKind','event','role','statusLocator'])&&a.sourceRef===s.sourceRef&&a.rawSha256===s.rawSha256&&a.observedAt===s.observedAt&&eq(a.event,t)&&a.role==='CURRENT_RUNNER'&&a.sourceKind==='OFFLINE_HTML_CELL_OBSERVATION_NOT_AUTHENTICATED_CAPTURE'&&int(a.rowIndex,0,100000)&&int(a.horseCellIndex,0,1000)&&!loc.has(a.rowIndex),'ROW_DEPENDENCY');loc.add(a.rowIndex);
  const z=a.statusLocator;req(exact(z,['kind','cellIndices'])&&z.kind==='BOUNDED_CURRENT_STATUS_TEXT'&&Array.isArray(z.cellIndices)&&z.cellIndices.every(i=>int(i,0,1000))&&new Set(z.cellIndices).size===z.cellIndices.length&&(r.status==='UNKNOWN'||z.cellIndices.length>0),'STATUS_LOCATOR');
  if(r.horseId===null)req(r.profileRef===null,'MISSING_ID');else{req(str(r.horseId)&&r.name&&!ids.has(r.horseId),'DUPLICATE_OR_EMPTY_ID');identity(r.profileRef,r.horseId,t);ids.add(r.horseId);}
 }
 req(x.observedRowsHaveLinks===x.rows.every(r=>r.horseId!==null),'LINK_COUNT');
 const conditionKeys=new Set();for(const f of x.conditions){req(exact(f,['key','value','unit','selector'])&&!conditionKeys.has(f.key)&&t.circuit==='JRA','CONDITION');conditionKeys.add(f.key);const expected={current_surface:[t.surface,'literal','.race_title .cell.course'],current_distance:[t.distance,'m','.race_title .cell.course'],current_race_name:[t.raceName,'literal','.race_name']}[f.key];req(expected&&eq([f.value,f.unit,f.selector],expected),'CONDITION_DEPENDENCY');}
 const general=new Set(['INDEPENDENT_DECLARED_DENOMINATOR_REQUIRED','CORRECTION_STREAM_REQUIRED','CAPTURE_AND_SOURCE_USE_PERMISSION_REQUIRED','NORMAL_ADMISSION_REQUIRED']);const rowReasons=new Set(['CONFLICTING_STATUS','ROW_CELL_LINK_MISSING_OR_AMBIGUOUS','NAME_NOT_VERIFIED','POSITIVE_CURRENT_STATUS_NOT_PROVEN']);
 for(const h of x.holds)req(typeof h==='string'?general.has(h):exact(h,['no','reason'])&&nos.has(h.no)&&rowReasons.has(h.reason),'HOLD_SCHEMA');
 for(const reason of general)req(x.holds.includes(reason),'REQUIRED_HOLD');
 for(const r of x.rows){if(r.horseId===null)req(x.holds.some(h=>h?.no===r.no&&h.reason==='ROW_CELL_LINK_MISSING_OR_AMBIGUOUS'),'MISSING_ID_HOLD');if(r.status==='UNKNOWN')req(x.holds.some(h=>h?.no===r.no&&h.reason==='POSITIVE_CURRENT_STATUS_NOT_PROVEN'),'STATUS_HOLD');if(!r.name)req(x.holds.some(h=>h?.no===r.no&&h.reason==='NAME_NOT_VERIFIED'),'NAME_HOLD');}
 return x;
}
export function inspectRevisions(entries,t){checkTarget(t);req(Array.isArray(entries),'REVISIONS');let prev=null;const changes=[],held=[];
 for(const [index,e] of entries.entries()){req(exact(e,['observation','previousRawSha256']),'REVISION_ENTRY');const x=validateObservation(e.observation,t);req(e.previousRawSha256===(prev?.source.rawSha256??null),'PARENT');if(prev){req(compareTimes(prev.source.observedAt,x.source.observedAt)<0,'TIME_ORDER');const old=new Map(prev.rows.map(r=>[r.no,r])),cur=new Map(x.rows.map(r=>[r.no,r]));const root={index,previousRawSha256:prev.source.rawSha256,currentRawSha256:x.source.rawSha256};
  for(const [no,r] of old){const n=cur.get(no);if(!n){held.push({...root,no,reason:'MISSING_ROW_NOT_CANCELLATION'});continue;}for(const key of ['horseId','profileRef','name','status'])if(r[key]!==n[key])changes.push({...root,no,key,from:r[key],to:n[key],state:'CHANGE_OBSERVED_NOT_AUTHORIZED_CORRECTION'});}
  for(const [no] of cur)if(!old.has(no))held.push({...root,no,reason:'ADDED_ROW_REQUIRES_OFFICIAL_CORRECTION'});
  for(const key of new Set([...prev.conditions,...x.conditions].map(f=>f.key))){const a=prev.conditions.find(f=>f.key===key),b=x.conditions.find(f=>f.key===key);if(!eq(a??null,b??null))held.push({...root,key,reason:'CURRENT_CONDITION_CHANGE_REQUIRES_AUTHORITY'});}
 }prev=x;}
 return {schema:'WORK38_REVISION_DIAGNOSTIC_1',target:t,observations:entries.length,changes,held:[...held,'INDEPENDENT_PROVIDER_STREAM_COMPLETENESS_REQUIRED','DECLARED_ROSTER_AND_ACTIVE_STATUS_REQUIRED','PROFILE_ORIGINAL_CORROBORATION_REQUIRED','PERMISSION_AND_NORMAL_ADMISSION_REQUIRED'],revisionContinuityChecked:entries.length>0,independentStatusReady:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false,digest:sha(canon(entries))};
}
// This envelope is intentionally not REBORN2_STAGE1_STORED_FACT_SUPPLY_1.
// Codex contract must classify it as held/unrecognized, never performance facts.
export function diagnosticHandoff(entries,t){const r=inspectRevisions(entries,t);return {schema:'WORK38_CAPTURE_DIAGNOSTIC_1',revision:r,analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false,holds:['SOURCE_AUTHENTICATION_AND_RIGHTS_REQUIRED','NORMAL_TYPED_ADMISSION_AND_REVIEWED_RUNTIME_REQUIRED']};}

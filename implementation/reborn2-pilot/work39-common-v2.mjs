// Work39 v2 metadata contract candidate. No acquisition or fact admission.
// Legacy millisecond-only and supplementary observations remain held.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {epochMicros} from './exact-time.mjs';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const exact=(x,k)=>assert(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===k.split(' ').sort().join('|'),'METADATA_SHAPE');
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const time=x=>{const n=epochMicros(x);assert(n!==null,'METADATA_TIME');return n;};
const uncertainty=x=>{assert(Number.isSafeInteger(x)&&x>=0,'INTEGER_MICROSECOND_UNCERTAINTY');return BigInt(x);};
export function inspectWork39CommonV2(x){
 exact(x,'schema event revision cutoff documents roster digest');
 assert(x.schema==='REBORN2_WORK_CODEX_COMMON_MATERIAL_2','METADATA_SCHEMA');
 const {digest,...body}=x;assert(hex(digest)&&hash(body)===digest,'METADATA_DIGEST');
 const e=x.event;exact(e,'circuit date trackCode raceNo providerId');
 assert(['JRA','LOCAL'].includes(e.circuit)&&typeof e.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(e.date)&&epochMicros(e.date+'T00:00:00Z')!==null&&Number.isInteger(e.raceNo)&&e.raceNo>=1&&e.raceNo<=12,'EVENT_ID');
 const venues=e.circuit==='JRA'?['01','02','03','04','05','06','07','08','09','10']:['10','11','18','19','20','21','22','23','24','27','28','31','32','36'];assert(venues.includes(e.trackCode),'TRACK_ID');
 const event=(e.circuit==='JRA'?'JRA':'NAR')+'-'+e.trackCode+'-'+e.date.replaceAll('-','')+'-'+String(e.raceNo).padStart(2,'0');
 assert(e.providerId===null||typeof e.providerId==='string'&&e.providerId.length>0,'PROVIDER_ID_LITERAL_ONLY');
 const r=x.revision;exact(r,'id parentDigest eventId sourceDocumentId capturedAt publishedAt updatedAt scheduledPost fields');
 assert(hex(r.id)&&(r.parentDigest===null||hex(r.parentDigest))&&r.eventId===event,'REVISION_IDENTITY');
 exact(r.fields,'name surface distanceM courseVariant className weather going');
 for(const k of ['name','courseVariant','className','weather','going'])assert(r.fields[k]===null||typeof r.fields[k]==='string','REVISION_LITERAL');
 assert(r.fields.surface===null||['芝','ダート','障害'].includes(r.fields.surface),'SURFACE');
 assert(r.fields.distanceM===null||Number.isInteger(r.fields.distanceM)&&r.fields.distanceM>=600&&r.fields.distanceM<=5000,'DISTANCE');
 const c=x.cutoff;exact(c,'at startLower uncertaintyMicros');
 const cut=time(c.at),start=time(c.startLower),post=time(r.scheduledPost);assert(cut+uncertainty(c.uncertaintyMicros)<start&&start<=post,'CUTOFF_ORDER');
 const held=new Set(['SOURCE_RIGHTS_NOT_ESTABLISHED','ORIGINAL_BYTES_NOT_AUTHENTICATED','INDEPENDENT_ROSTER_NOT_ESTABLISHED','CORRECTION_STREAM_NOT_CERTIFIED','PROVIDER_ID_NOT_AUTHENTICATED']);
 function chronology(p,u,a){const at=time(a);const pt=p===null?null:time(p),ut=u===null?null:time(u);assert((pt===null||pt<=at)&&(ut===null||ut<=at)&&(pt===null||ut===null||pt<=ut),'SOURCE_CHRONOLOGY');if(pt===null||ut===null)held.add('SOURCE_PUBLICATION_OR_UPDATE_TIME_UNKNOWN');return at;}
 const revisionTime=chronology(r.publishedAt,r.updatedAt,r.capturedAt);assert(revisionTime<=cut,'REVISION_AFTER_CUTOFF');
 const docs=new Map();assert(Array.isArray(x.documents)&&x.documents.length>0,'DOCUMENTS');
 for(const d of x.documents){
  exact(d,'id role eventId revisionId capturedAt publishedAt updatedAt uncertaintyMicros sha256 permissionRef');
  assert(typeof d.id==='string'&&d.id.length>0&&!docs.has(d.id)&&hex(d.sha256)&&['TARGET_CARD','HISTORICAL_RESULT','PROFILE','COURSE_CONTEXT'].includes(d.role),'DOCUMENT_ID_ROLE');
  const at=chronology(d.publishedAt,d.updatedAt,d.capturedAt);assert(at+uncertainty(d.uncertaintyMicros)<=cut,'DOCUMENT_AFTER_CUTOFF');
  if(d.role==='TARGET_CARD')assert(d.eventId===event&&d.revisionId===r.id,'TARGET_DOCUMENT_REVISION');
  if(d.role==='HISTORICAL_RESULT'){assert(typeof d.eventId==='string'&&/^(JRA|NAR)-\d\d-\d{8}-\d\d$/.test(d.eventId)&&d.eventId!==event&&d.eventId.slice(7,15)<e.date.replaceAll('-',''),'TARGET_OR_LATER_RESULT');}
  assert(d.permissionRef===null||typeof d.permissionRef==='string','PERMISSION_REFERENCE_ONLY');docs.set(d.id,d);
 }
 const declaration=docs.get(r.sourceDocumentId);assert(declaration?.role==='TARGET_CARD'&&declaration.eventId===event&&declaration.revisionId===r.id&&time(declaration.capturedAt)===revisionTime,'DECLARATION_DOCUMENT');
 const numbers=new Set(),ids=new Set();assert(Array.isArray(x.roster)&&x.roster.length>0&&x.roster.length<=24,'ROSTER');
 for(const q of x.roster){exact(q,'no displayName nativeId profileDocumentId status sourceLocator');
  assert(Number.isInteger(q.no)&&q.no>=1&&q.no<=24&&!numbers.has(q.no),'ROSTER_NO');numbers.add(q.no);
  assert(q.displayName===null||typeof q.displayName==='string'&&q.displayName.trim().length>0,'NAME_LITERAL');if(q.displayName===null)held.add('NAME_CELL_UNBOUND');
  assert(['ACTIVE','CANCELLED','EXCLUDED','UNKNOWN'].includes(q.status),'STATUS_LITERAL');
  if(q.nativeId===null){assert(q.profileDocumentId===null,'MISSING_PROFILE_NOT_ID');held.add('IDENTITY_INCOMPLETE');}else{assert(typeof q.nativeId==='string'&&(e.circuit==='JRA'?/^\d{10}$/:/^\d{11}$/).test(q.nativeId)&&!ids.has(q.nativeId)&&docs.get(q.profileDocumentId)?.role==='PROFILE','PROFILE_LOCATOR');ids.add(q.nativeId);}
  exact(q.sourceLocator,'documentId rowIndex numberColumn nameColumn statusColumn');const loc=q.sourceLocator;
  assert(loc.documentId===r.sourceDocumentId&&['rowIndex','numberColumn','nameColumn'].every(k=>Number.isSafeInteger(loc[k])&&loc[k]>=0)&&(loc.statusColumn===null||Number.isSafeInteger(loc.statusColumn)&&loc.statusColumn>=0),'ROW_LOCATOR');
  if(loc.statusColumn===null)assert(q.status==='UNKNOWN','NO_STATUS_INFERENCE');
  if(q.status==='UNKNOWN')held.add('STATUS_INCOMPLETE');
 }
 return {schema:'WORK39_COMMON_V2_DIAGNOSTIC_ONLY',event,revisionId:r.id,rosterRows:x.roster.length,holds:[...held].sort(),analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false};
}
export function compareWork39V2(previous,current){
 const a=inspectWork39CommonV2(previous),b=inspectWork39CommonV2(current);
 assert(a.event===b.event&&current.revision.parentDigest===previous.digest&&a.revisionId!==b.revisionId&&time(previous.revision.capturedAt)<time(current.revision.capturedAt),'REVISION_PREDECESSOR');
 assert(current.cutoff.at===previous.cutoff.at,'NO_SILENT_CUTOFF_CHANGE');
 return {...b,priorRevisionId:a.revisionId,changedFields:Object.keys(current.revision.fields).filter(k=>current.revision.fields[k]!==previous.revision.fields[k]),postChanged:current.revision.scheduledPost!==previous.revision.scheduledPost,holds:[...new Set([...b.holds,'REVISION_CHAIN_REVIEW_REQUIRED'])].sort()};
}

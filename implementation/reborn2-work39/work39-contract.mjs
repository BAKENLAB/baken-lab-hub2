import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

export const SCHEMA='REBORN2_WORK_CODEX_COMMON_MATERIAL_1';
export const CODEX21_MANIFEST='REBORN2_REAL_SUPPLY_MANIFEST_1';
const sha=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const hash=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const ts=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)&&new Date(x).toISOString()===x;
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(x,keys,label)=>assert.deepEqual(Object.keys(x).sort(),[...keys].sort(),label);

export function validateEventIdentity(x){
 assert.ok(plain(x));exact(x,['circuit','raceDate','trackCode','raceNo','nativeRaceId'],'EVENT_IDENTITY_KEYS');
 assert.ok(['JRA','LOCAL'].includes(x.circuit));
 assert.match(x.raceDate,/^\d{4}-\d{2}-\d{2}$/);assert.equal(new Date(x.raceDate+'T00:00:00Z').toISOString().slice(0,10),x.raceDate);
 assert.ok(typeof x.trackCode==='string'&&x.trackCode.length>0&&x.trackCode.length<=32);
 assert.ok(Number.isSafeInteger(x.raceNo)&&x.raceNo>=1&&x.raceNo<=12);
 assert.ok(typeof x.nativeRaceId==='string'&&x.nativeRaceId.length>0&&!x.nativeRaceId.startsWith('TEST:'));
 return x;
}

export function validateConditionRevision(x,event){
 assert.ok(plain(x));exact(x,['revisionId','eventNativeRaceId','sourceDocumentId','publishedAt','updatedAt','capturedAt','fields'],'CONDITION_REVISION_KEYS');
 assert.ok(typeof x.revisionId==='string'&&x.revisionId.length>0);
 assert.equal(x.eventNativeRaceId,event.nativeRaceId);
 assert.ok(typeof x.sourceDocumentId==='string'&&x.sourceDocumentId.length>0);
 assert.ok([x.publishedAt,x.updatedAt,x.capturedAt].every(ts));
 assert.ok(Date.parse(x.publishedAt)<=Date.parse(x.updatedAt)&&Date.parse(x.updatedAt)<=Date.parse(x.capturedAt),'CONDITION_REVISION_TIME_ORDER');
 assert.ok(plain(x.fields));exact(x.fields,['raceName','surface','distanceM','courseVariant','className','scheduledPost','weather','going'],'CONDITION_FIELDS');
 assert.ok(x.fields.raceName===null||typeof x.fields.raceName==='string');
 assert.ok(x.fields.surface===null||['芝','ダート'].includes(x.fields.surface));
 assert.ok(x.fields.distanceM===null||(Number.isSafeInteger(x.fields.distanceM)&&x.fields.distanceM>=600&&x.fields.distanceM<=5000));
 assert.ok(x.fields.courseVariant===null||typeof x.fields.courseVariant==='string');
 assert.ok(x.fields.className===null||typeof x.fields.className==='string');
 assert.ok(ts(x.fields.scheduledPost));
 assert.ok(x.fields.weather===null||typeof x.fields.weather==='string');
 assert.ok(x.fields.going===null||typeof x.fields.going==='string');
 return x;
}

export function validateCutoffPolicy(x,condition){
 assert.ok(plain(x));exact(x,['cutoff','startLower','scheduledPost','uncertaintyMs'],'CUTOFF_POLICY_KEYS');
 assert.ok([x.cutoff,x.startLower,x.scheduledPost].every(ts));
 assert.equal(x.scheduledPost,condition.fields.scheduledPost);
 assert.ok(Date.parse(x.cutoff)<Date.parse(x.startLower)&&Date.parse(x.startLower)<=Date.parse(x.scheduledPost),'CUTOFF_ORDER');
 assert.ok(Number.isSafeInteger(x.uncertaintyMs)&&x.uncertaintyMs>=0);
 return x;
}

export function validateRoster(rows,event){
 assert.ok(Array.isArray(rows)&&rows.length>0&&rows.length<=24);
 const numbers=new Set(),ids=new Set();
 for(const r of rows){
  exact(r,['horseNo','displayName','nativeHorseId','profileUrl','identityState','currentStatus','sourceLocator'],'ROSTER_ROW_KEYS');
  assert.ok(Number.isSafeInteger(r.horseNo)&&r.horseNo>=1&&r.horseNo<=24&&!numbers.has(r.horseNo));numbers.add(r.horseNo);
  assert.ok(typeof r.displayName==='string'&&r.displayName.trim().length>0&&r.displayName.length<=200,'DISPLAY_NAME_REQUIRED_EVEN_WITHOUT_PROFILE');
  assert.ok(['VERIFIED_PROFILE_ID','PROFILE_LINK_MISSING','PROFILE_LINK_AMBIGUOUS'].includes(r.identityState));
  assert.ok(['ACTIVE','CANCELLED','EXCLUDED','UNKNOWN'].includes(r.currentStatus));
  if(r.identityState==='VERIFIED_PROFILE_ID'){
   assert.ok(typeof r.nativeHorseId==='string'&&r.nativeHorseId.length>0&&!ids.has(r.nativeHorseId));ids.add(r.nativeHorseId);
   assert.ok(typeof r.profileUrl==='string'&&r.profileUrl.startsWith('https://'));
  }else assert.ok(r.nativeHorseId===null&&r.profileUrl===null,'UNVERIFIED_ID_MUST_NOT_BE_INVENTED');
  assert.ok(plain(r.sourceLocator));exact(r.sourceLocator,['documentId','rowIndex','horseNoColumn','horseNameColumn'],'ROSTER_LOCATOR_KEYS');
  assert.ok(typeof r.sourceLocator.documentId==='string'&&r.sourceLocator.documentId.length>0);
  for(const k of ['rowIndex','horseNoColumn','horseNameColumn'])assert.ok(Number.isSafeInteger(r.sourceLocator[k])&&r.sourceLocator[k]>=0);
 }
 return rows;
}

export function makeCommonMaterial(x){
 exact(x,['eventIdentity','conditionRevision','cutoffPolicy','sourceDocuments','roster','permissionState','custodyState'],'COMMON_INPUT_KEYS');
 const event=validateEventIdentity(x.eventIdentity),condition=validateConditionRevision(x.conditionRevision,event);
 validateCutoffPolicy(x.cutoffPolicy,condition);validateRoster(x.roster,event);
 assert.ok(Array.isArray(x.sourceDocuments)&&x.sourceDocuments.length>0);
 const docIds=new Set();
 for(const d of x.sourceDocuments){
  exact(d,['documentId','role','nativeRaceId','version','publishedAt','updatedAt','capturedAt','uncertaintyMs','sha256','sourcePermissionRef'],'SOURCE_DOCUMENT_KEYS');
  assert.ok(typeof d.documentId==='string'&&d.documentId.length>0&&!docIds.has(d.documentId));docIds.add(d.documentId);
  assert.ok(['TARGET_CARD','HISTORICAL_RESULT','COURSE_CONTEXT','PROFILE'].includes(d.role));
  assert.ok(typeof d.nativeRaceId==='string'&&d.nativeRaceId.length>0);
  if(d.role==='TARGET_CARD')assert.equal(d.nativeRaceId,event.nativeRaceId);
  if(d.role==='HISTORICAL_RESULT')assert.notEqual(d.nativeRaceId,event.nativeRaceId,'TARGET_RESULT_FORBIDDEN');
  assert.ok(Number.isSafeInteger(d.version)&&d.version>0&&hash(d.sha256));
  assert.ok([d.publishedAt,d.updatedAt,d.capturedAt].every(ts));
  assert.ok(Date.parse(d.publishedAt)<=Date.parse(d.updatedAt)&&Date.parse(d.updatedAt)<=Date.parse(d.capturedAt));
  assert.ok(Date.parse(d.capturedAt)+d.uncertaintyMs<=Date.parse(x.cutoffPolicy.cutoff),'SOURCE_AFTER_CUTOFF');
  assert.ok(typeof d.sourcePermissionRef==='string'&&d.sourcePermissionRef.length>0);
 }
 assert.ok(x.sourceDocuments.some(d=>d.role==='TARGET_CARD'));
 assert.ok(docIds.has(condition.sourceDocumentId));
 for(const r of x.roster)assert.ok(docIds.has(r.sourceLocator.documentId));
 assert.ok(['UNRESOLVED','OWNER_CONFIRMED_WRITTEN_SCOPE','INDEPENDENTLY_VERIFIED_SCOPE'].includes(x.permissionState));
 assert.ok(['UNRESOLVED','HASHED_LOCAL_BYTES','INDEPENDENTLY_VERIFIED_CUSTODY'].includes(x.custodyState));
 const held=[];
 if(x.permissionState!=='INDEPENDENTLY_VERIFIED_SCOPE')held.push('APPROVED_SOURCE_RIGHTS_AND_PROCESSING_SCOPE');
 if(x.custodyState!=='INDEPENDENTLY_VERIFIED_CUSTODY')held.push('EXTERNAL_CUSTODY_TIME_AND_COMPLETE_ASOF_INVENTORY');
 if(x.roster.some(r=>r.identityState!=='VERIFIED_PROFILE_ID'))held.push('ROSTER_IDENTITY_INCOMPLETE');
 if(x.roster.some(r=>r.currentStatus==='UNKNOWN'))held.push('CURRENT_STATUS_INCOMPLETE');
 const core={schema:SCHEMA,eventIdentity:event,conditionRevision:condition,cutoffPolicy:x.cutoffPolicy,sourceDocuments:x.sourceDocuments,roster:x.roster,permissionState:x.permissionState,custodyState:x.custodyState,holds:held,analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false};
 return {...core,digest:sha(JSON.stringify(core))};
}

export function toCodex21HeldManifest(material){
 assert.equal(material.schema,SCHEMA);assert.equal(material.analysisAllowed,false);
 const m={schema:CODEX21_MANIFEST,circuit:material.eventIdentity.circuit,race:{nativeRaceId:material.eventIdentity.nativeRaceId,scheduledPost:material.cutoffPolicy.scheduledPost,startLower:material.cutoffPolicy.startLower},cutoff:material.cutoffPolicy.cutoff,sourceDigest:material.digest,sourceDocuments:material.sourceDocuments.filter(d=>d.role!=='PROFILE'),permissionEvidence:[],custodyEvidence:[]};
 return m;
}

export function compareRevisions(previous,current){
 assert.equal(previous.schema,SCHEMA);assert.equal(current.schema,SCHEMA);
 assert.deepEqual(current.eventIdentity,previous.eventIdentity,'IMMUTABLE_EVENT_IDENTITY_CHANGED');
 assert.ok(Date.parse(previous.conditionRevision.capturedAt)<Date.parse(current.conditionRevision.capturedAt),'REVISION_NOT_MONOTONIC');
 assert.notEqual(previous.conditionRevision.revisionId,current.conditionRevision.revisionId,'REVISION_ID_REUSED');
 const changed=Object.keys(current.conditionRevision.fields).filter(k=>current.conditionRevision.fields[k]!==previous.conditionRevision.fields[k]);
 return {sameEvent:true,conditionChanged:changed,previousRevisionId:previous.conditionRevision.revisionId,currentRevisionId:current.conditionRevision.revisionId,analysisAllowed:false};
}

import assert from 'node:assert/strict';
import {makeCommonMaterial,toCodex21HeldManifest,compareRevisions} from './work39-contract.mjs';

const H='a'.repeat(64),event={circuit:'LOCAL',raceDate:'2026-11-29',trackCode:'32',raceNo:5,nativeRaceId:'LOCAL:2026-11-29:32:05'};
const doc=(id,role,race=event.nativeRaceId,captured='2026-11-29T03:00:00.000Z')=>({documentId:id,role,nativeRaceId:race,version:1,publishedAt:'2026-11-29T02:55:00.000Z',updatedAt:'2026-11-29T02:56:00.000Z',capturedAt:captured,uncertaintyMs:0,sha256:H,sourcePermissionRef:'OWNER_REVIEW_REQUIRED'});
const revision=(id,post='2026-11-29T04:10:00.000Z',captured='2026-11-29T03:00:00.000Z')=>({revisionId:id,eventNativeRaceId:event.nativeRaceId,sourceDocumentId:'card-1',publishedAt:'2026-11-29T02:55:00.000Z',updatedAt:'2026-11-29T02:56:00.000Z',capturedAt:captured,fields:{raceName:'検証対象',surface:'ダート',distanceM:1400,courseVariant:null,className:null,scheduledPost:post,weather:null,going:null}});
const input=(rev=revision('r1'),permissionState='UNRESOLVED',custodyState='HASHED_LOCAL_BYTES')=>({eventIdentity:event,conditionRevision:rev,cutoffPolicy:{cutoff:'2026-11-29T03:30:00.000Z',startLower:'2026-11-29T04:09:00.000Z',scheduledPost:rev.fields.scheduledPost,uncertaintyMs:0},sourceDocuments:[doc('card-1','TARGET_CARD')],roster:[{horseNo:1,displayName:'確認名を保持',nativeHorseId:null,profileUrl:null,identityState:'PROFILE_LINK_MISSING',currentStatus:'UNKNOWN',sourceLocator:{documentId:'card-1',rowIndex:1,horseNoColumn:0,horseNameColumn:1}}],permissionState,custodyState});
let n=0;const ok=fn=>{fn();n++;},bad=fn=>{assert.throws(fn);n++;};
let a;ok(()=>{a=makeCommonMaterial(input());assert.equal(a.roster[0].displayName,'確認名を保持');assert.equal(a.roster[0].nativeHorseId,null);assert.ok(a.holds.includes('ROSTER_IDENTITY_INCOMPLETE'));});
ok(()=>{const m=toCodex21HeldManifest(a);assert.equal(m.schema,'REBORN2_REAL_SUPPLY_MANIFEST_1');assert.deepEqual(m.permissionEvidence,[]);assert.deepEqual(m.custodyEvidence,[]);assert.equal(m.race.nativeRaceId,event.nativeRaceId);});
let b;ok(()=>{b=makeCommonMaterial(input(revision('r2','2026-11-29T04:12:00.000Z','2026-11-29T03:01:00.000Z')));const d=compareRevisions(a,b);assert.deepEqual(d.conditionChanged,['scheduledPost']);});
bad(()=>compareRevisions(a,makeCommonMaterial({...input(revision('r3','2026-11-29T04:10:00.000Z','2026-11-29T03:02:00.000Z')),eventIdentity:{...event,raceNo:6}})));
bad(()=>makeCommonMaterial({...input(),roster:[{...input().roster[0],displayName:''}]}));
bad(()=>makeCommonMaterial({...input(),roster:[{...input().roster[0],nativeHorseId:'invented'}]}));
bad(()=>makeCommonMaterial({...input(),sourceDocuments:[doc('result','HISTORICAL_RESULT')]}));
bad(()=>makeCommonMaterial({...input(),sourceDocuments:[doc('card-1','TARGET_CARD',event.nativeRaceId,'2026-11-29T03:31:00.000Z')]}));
bad(()=>makeCommonMaterial({...input(),sourceDocuments:[{...doc('card-1','TARGET_CARD'),odds:2.1}]}));
bad(()=>makeCommonMaterial({...input(),conditionRevision:{...revision('r1'),result:'WIN'}}));
ok(()=>{const z=makeCommonMaterial(input(revision('r4'),'INDEPENDENTLY_VERIFIED_SCOPE','INDEPENDENTLY_VERIFIED_CUSTODY'));assert.ok(!z.holds.includes('APPROVED_SOURCE_RIGHTS_AND_PROCESSING_SCOPE'));assert.equal(z.analysisAllowed,false);});
let codex21RuntimeChecked=false;
let codex21RuntimeBlocker=null;
if(process.argv[2]){
 try{
  const {inspectRealSupply}=await import(new URL('file://'+process.argv[2]));
  assert.equal(typeof inspectRealSupply,'function','CODEX21_ADAPTER_REQUIRED');
  ok(()=>{const z=inspectRealSupply(toCodex21HeldManifest(a));assert.equal(z.state,'HELD_REAL_ADMISSION');assert.equal(z.analysisAllowed,false);assert.equal(z.raceId,event.nativeRaceId);});
  codex21RuntimeChecked=true;
 }catch(e){
  assert.equal(e.code,'ERR_MODULE_NOT_FOUND');
  codex21RuntimeBlocker='PINNED_CODEX21_IMPORT_DEPENDENCY_MISSING';
 }
}
console.log(JSON.stringify({schema:'WORK39_TECHNICAL_RECEIPT_1',checks:n,commonEnvelopeBuilt:true,codex21HeldManifestBuilt:true,codex21RuntimeChecked,codex21RuntimeBlocker,profileMissingNameRetained:true,eventConditionSeparated:true,marketAndTargetResultRejected:true,liveAcquisitionExecuted:false,analysisInvocations:0,productionChanges:0},null,2));

// Same-runtime Work/Codex contract; no authority can be supplied by caller.
// Work33's actual integrated object is the only current candidate input.
// Work35/36 diagnostics are retained separately, never projected into facts.
import assert from 'node:assert/strict';
import {verifyCodeLock,verifyReferenceRuntime} from './verify-normal-runtime-codex20.mjs';
import {verifyLimitedReleaseEnvelope} from './work23-attestation.mjs';
export const CONTRACT='REBORN2_WORK_NORMAL_PRIVATE_HANDOFF_5';
const RELEASE=null;
export function classifySupplyEnvelope(x){
 const schema=x?.supply?.schema??x?.schema??null;
 if(schema==='WORK36_DIAGNOSTIC_ENVELOPE_1'||schema==='WORK36_HISTORICAL_GATE_1'||schema==='REBORN2_NAR_HISTORICAL_MATERIAL_1'||schema==='WORK32_SUPPLEMENT_INSPECTION_1'||['WORK37_LEGACY_HISTORICAL_QUARANTINE_1','WORK37_LEGACY_GATE_RECEIPT_1','WORK37_CURRENT_CARD_OBSERVATION_1','WORK37_REVISION_DIAGNOSTIC_1','WORK38_CURRENT_CARD_OBSERVATION_1','WORK38_REVISION_DIAGNOSTIC_1','WORK38_CAPTURE_DIAGNOSTIC_1','REBORN2_WORK_CODEX_COMMON_MATERIAL_1','REBORN2_WORK_CODEX_COMMON_MATERIAL_2','REBORN2_REAL_SUPPLY_MANIFEST_1','WORK39_CURRENT_CARD_OBSERVATION_1','WORK39_REVISION_DIAGNOSTIC_1','WORK39_CAPTURE_DIAGNOSTIC_1'].includes(schema))return {state:'HELD_DIAGNOSTIC_NOT_ANALYSIS_INPUT',schema,analysisAllowed:false};
 if(schema==='REBORN2_STAGE1_STORED_FACT_SUPPLY_1'&&x?.supply&&Array.isArray(x.subjectItems)&&Array.isArray(x.held)&&typeof x.digest==='string'&&x.supply.work33IndividualSupplement&&x.supply.formalAdmission===false&&x.supply.publicationAllowed===false&&x.supply.persistenceAllowed===false)return {state:'CANDIDATE_REQUIRES_PINNED_VERIFICATION',schema,analysisAllowed:false};
 return {state:'HELD_UNRECOGNIZED_OR_RECEIPT_ONLY',schema,analysisAllowed:false};
}
export async function verifyApprovedExecution(release){
 // No public config, env var, boolean, hash or receipt can open the gate.
 assert(RELEASE!==null&&release===RELEASE,'NO_REVIEWED_EXECUTION_RELEASE');
 // Future release must be compiled and independently reviewed with
 // source-specific rights and normal admission, exact OS custody and
 // isolation attestation, immutable runtime, lock and scope pins.
 const checked=verifyCodeLock(RELEASE.root,RELEASE.lockSHA256);
 verifyReferenceRuntime(checked.lock);
 assert.equal(RELEASE.normalAdmission,'REVIEWED_PRIVATE_DIAGNOSTIC_ONLY');
 // Limited private execution does not require actual output review or
 // Stage2 adoption before it can produce the reviewable output.
 assert.equal(RELEASE.sourceRights,'REVIEWED_EXACT_SOURCE_CLASSES');
 // OS attestation verification is intentionally not implemented or delegated
 // to a caller string. Do not remove this hold in an operator script.
 await verifyLimitedReleaseEnvelope(RELEASE.signedAttestation,RELEASE.measuredSession,RELEASE.supervisorTime);
 throw Error('INDEPENDENT_OS_ISOLATION_ATTESTATION_NOT_IMPLEMENTED');
}

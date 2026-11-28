// Code-only Codex26 interface delta. No race, packet, or authority is created.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const pins={
'exact-time.mjs':'0626fe50ff8e397494ed0ac68a0fab33a7b3ca0d41fc9e871f91e4c8572e1cc9',
'work39-common-v2.mjs':'c81c31a497a7036e92de1b3f6bb95129d12a600808e515724f3e93c6d14f99b4',
'work-common-contract.mjs':'12d879eae7d77010b5c1cd45a3b52a7cc0d0ea87af15e8c68d5eea705cd229ed',
'verify-normal-runtime-codex20.mjs':'11f81c026c9764be5e37ba62dd5d9dd8a35bf2575ab3099918f29788cb36d2af',
'work23-attestation.mjs':'774441310a34d0498e7801de74a47a91f65e88ed967bacfc4090e45361a4d458',
'normal-eye-scoped.mjs':'e378011cd5c25a70decccec0b28613ee6244ffb4104c165fd8af49432114a97a',
'work33-graph-guard.mjs':'45393ee5e0af08bd65e3745191fea6b881aee1d67978b7d5b37639fc7cd5c138',
'normal-value-contract.mjs':'3a2f0e046da4a0a6b24df55612c5e7b861a272ce09788c1cfb281d9ad6ef1781'};
const sha=b=>createHash('sha256').update(b).digest('hex');
const modules={};for(const [name,pin] of Object.entries(pins)){const url=new URL('consumer/'+name,import.meta.url);assert.equal(sha(readFileSync(url)),pin);modules[name]=await import(url.href);}
const {classifySupplyEnvelope,verifyApprovedExecution,CONTRACT}=modules['work-common-contract.mjs'];
const {scopedInputForNormal,dispatchScopedEye}=modules['normal-eye-scoped.mjs'];
const {describeScopedRequirements}=await import('./producer/scoped-candidate.mjs');
await import('./producer/bridge.mjs');
const checks=[];function check(name,f){f();checks.push(name);}
check('fixed_contract_v5',()=>assert.equal(CONTRACT,'REBORN2_WORK_NORMAL_PRIVATE_HANDOFF_5'));
check('v2_schema_only_held',()=>assert.deepEqual(classifySupplyEnvelope({schema:'REBORN2_WORK_CODEX_COMMON_MATERIAL_2'}),{state:'HELD_DIAGNOSTIC_NOT_ANALYSIS_INPUT',schema:'REBORN2_WORK_CODEX_COMMON_MATERIAL_2',analysisAllowed:false}));
check('work40_raw_observation_unrecognized_held',()=>assert.equal(classifySupplyEnvelope({schema:'WORK40_LOCATED_CARD_OBSERVATION_1'}).state,'HELD_UNRECOGNIZED_OR_RECEIPT_ONLY'));
check('scoped_candidate_unrecognized_held',()=>assert.equal(classifySupplyEnvelope({schema:'WORK40_SCOPED_CANDIDATE_1'}).analysisAllowed,false));
check('all_five_roles_still_required',()=>assert.deepEqual(describeScopedRequirements().requiredRoles,{EYE06:['INCIDENT','INCIDENT_CONDITION'],EYE08:['GEOMETRY'],EYE14:['CLASS_RULE','TRANSFER']}));
// Verify only load and refusal boundaries, not the old 33 detached race-shaped controls.
let reads=0;const unread=new Proxy({}, {get(){reads++;throw Error('UNEXPECTED_READ');}});
await assert.rejects(verifyApprovedExecution(unread),/NO_REVIEWED_EXECUTION_RELEASE/);
assert.equal(reads,0);checks.push('no_approved_release');
// Destructuring scopedInputForNormal accesses its argument shape, so use an empty object, no facts.
check('scoped_no_release',()=>assert.equal(scopedInputForNormal({}),null));
check('scoped_dispatch_refused',()=>assert.throws(()=>dispatchScopedEye({}),/SCOPED_SOURCE_ADMISSION_NOT_INSTALLED/));
console.log(JSON.stringify({schema:'WORK41_CODEX26_INTERFACE_DELTA_1',node:process.version,lockedSubset:Object.keys(modules).length,checks,passed:checks.length,actualCardInputs:0,actualScopedRecords:0,actualRaceInvocations:0,formalAdmission:false,sourceRightsEstablished:false},null,2));

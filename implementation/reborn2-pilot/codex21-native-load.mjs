import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {verifyCodeLock,verifyReferenceRuntime} from './verify-normal-runtime-codex20.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),checked=verifyCodeLock(root,'394f16c2eb3ceb5620d2fc0f4f3eb62ff88b48d946fda60afb2077454f5fa96f');
let n=0;for(const f of checked.lock.files.filter(x=>x.path.endsWith('.mjs'))){await import(pathToFileURL(resolve(root,f.path)).href);n++;}
assert.equal(n,13);
const {runWork33Consumer}=await import('./work33-consumer.mjs');
const {classifySupplyEnvelope,verifyApprovedExecution}=await import('./work-common-contract.mjs');
let reads=0;const trap=new Proxy({}, {get(){reads++;throw Error('DATA_READ');}});await assert.rejects(runWork33Consumer(trap),/SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);assert.equal(reads,0);await assert.rejects(verifyApprovedExecution({sourceRights:true,normalAdmission:true}),/NO_REVIEWED_EXECUTION_RELEASE/);
for(const schema of ['WORK36_DIAGNOSTIC_ENVELOPE_1','WORK37_LEGACY_HISTORICAL_QUARANTINE_1','WORK37_LEGACY_GATE_RECEIPT_1','WORK37_CURRENT_CARD_OBSERVATION_1','WORK37_REVISION_DIAGNOSTIC_1'])assert.equal(classifySupplyEnvelope({schema}).state,'HELD_DIAGNOSTIC_NOT_ANALYSIS_INPUT');
console.log('EXACT_TEST10');await import('./test10-detached-lineage-controls.mjs');
console.log('TYPED_TEST10');await import('./codex21-typed-controls.mjs');
const reference=process.argv.includes('--reference')?verifyReferenceRuntime(checked.lock).referenceRuntime:'NOT_CHECKED';
console.log(JSON.stringify({loadedModules:n,lockedFiles:checked.files,node:process.version,reference,closedGate:true,reads,actualRaceInvocations:0,formalAdmission:false}));

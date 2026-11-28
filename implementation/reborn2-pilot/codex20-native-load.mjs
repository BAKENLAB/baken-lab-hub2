// Native technical test only: no real packet, no race analysis, no approval.
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {verifyCodeLock,verifyReferenceRuntime} from './verify-normal-runtime-codex20.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),pin='43524b783dd08a0dd43de1b897dfb1adad729b9dc1556ec0b5720c2cb3e966c9';
const checked=verifyCodeLock(root,pin);
let n=0;for(const f of checked.lock.files.filter(x=>x.path.endsWith('.mjs'))){await import(pathToFileURL(resolve(root,f.path)).href);n++;console.log('LOADED',f.path);}
assert.equal(n,11);
const {MAP_BLOB,computeNormalDiagnostic}=await import('./normal-engine.mjs');
assert.equal(MAP_BLOB,'4a98a25b8ac6772ee78480a65d4aca22de4b1a20');assert.equal(typeof computeNormalDiagnostic,'function');
const {runWork33Consumer}=await import('./work33-consumer.mjs');
const {classifySupplyEnvelope,verifyApprovedExecution}=await import('./work-common-contract.mjs');
let reads=0;const trap=new Proxy({}, {get(){reads++;throw Error('DATA_READ');}});
await assert.rejects(runWork33Consumer(trap),/SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);assert.equal(reads,0);
await assert.rejects(verifyApprovedExecution({sourceRights:true,normalAdmission:true}),/NO_REVIEWED_EXECUTION_RELEASE/);
for(const schema of ['WORK36_DIAGNOSTIC_ENVELOPE_1','WORK36_HISTORICAL_GATE_1','REBORN2_NAR_HISTORICAL_MATERIAL_1','WORK32_SUPPLEMENT_INSPECTION_1'])assert.equal(classifySupplyEnvelope({schema}).state,'HELD_DIAGNOSTIC_NOT_ANALYSIS_INPUT');
await import('./codex20-lineage-controls.mjs');
let reference='NOT_CHECKED';if(process.argv.includes('--reference')){reference=verifyReferenceRuntime(checked.lock).referenceRuntime;}
console.log(JSON.stringify({native:true,node:process.versions.node,platform:process.platform,arch:process.arch,codeIntegrity:checked.codeIntegrity,loadedModules:n,lockedFiles:checked.files,reference,closedGate:true,inputReads:reads,formalAdmission:false,analysisInvoked:false,networkIsolation:'NOT_VERIFIED'}));

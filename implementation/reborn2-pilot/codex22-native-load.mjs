// Code-only module load and narrow semantic controls; no private input or approval.
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {verifyCodeLock,verifyReferenceRuntime} from './verify-normal-runtime-codex20.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const checked=verifyCodeLock(root,'8e6918c76e8e8c6a9543a057c77f101c51d43e9fbefbd2e054f9649abe28cdfe');
let n=0;for(const f of checked.lock.files){const b=readFileSync(resolve(root,f.path));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),f.gitBlob);if(f.path.endsWith('.mjs')){await import(pathToFileURL(resolve(root,f.path)).href);n++;}}
assert.equal(n,15);
const {runWork33Consumer}=await import('./work33-consumer.mjs');
const {classifySupplyEnvelope,verifyApprovedExecution}=await import('./work-common-contract.mjs');
let reads=0;const trap=new Proxy({}, {get(){reads++;throw Error('DATA_READ');}});await assert.rejects(runWork33Consumer(trap),/SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);assert.equal(reads,0);await assert.rejects(verifyApprovedExecution({sourceRights:true,normalAdmission:true}),/NO_REVIEWED_EXECUTION_RELEASE/);
for(const schema of ['WORK38_CURRENT_CARD_OBSERVATION_1','WORK38_REVISION_DIAGNOSTIC_1','WORK38_CAPTURE_DIAGNOSTIC_1'])assert.deepEqual(classifySupplyEnvelope({schema}),{state:'HELD_DIAGNOSTIC_NOT_ANALYSIS_INPUT',schema,analysisAllowed:false});
const {exactPath,validateSourceValue}=await import('./work33-source-closure.mjs');
assert.equal(exactPath({a:[{b:'literal'}]},'a.0.b'),'literal');
assert.throws(()=>exactPath({},'constructor.prototype'),/SOURCE_PATH_MISSING/);
assert.equal(validateSourceValue('weight','weightG','kg',56.5),56500);
assert.equal(validateSourceValue('clock','finishClockLiteral','s',73.5),'1:13.500');
assert.throws(()=>validateSourceValue('weight','weightG','s',56.5),/SOURCE_FIELD_OR_UNIT/);
assert.throws(()=>validateSourceValue('labels','cornerPositionsLiteral','corner_labels',[4,3]),/LABEL_VALUE/);
assert.throws(()=>validateSourceValue('positions','cornerPositionsLiteral','ordinal_sequence_labeled',[0,2]),/ORDINAL_VALUE/);
console.log('WORK38_HOLD_AND_SOURCE_VALUE_CONTROLS_OK');
await import('./test10-detached-lineage-controls.mjs');
await import('./codex21-typed-controls.mjs');
const reference=process.argv.includes('--reference')?verifyReferenceRuntime(checked.lock).referenceRuntime:'NOT_CHECKED';
console.log(JSON.stringify({loadedModules:n,lockedFiles:checked.files,gitBlobMatched:checked.files,node:process.version,reference,closedGate:true,reads,actualRaceInvocations:0,actualSourceClosureInvocations:0,actualEyeReviewInvocations:0,formalAdmission:false}));

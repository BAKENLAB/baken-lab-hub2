import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {verifyCodeLock} from './verify-normal-runtime-codex20.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),checked=verifyCodeLock(root,'47fc291d20e2a6f6bc3954b081aaed9a0d38fee4b439ad07668dc6b6946aaff1');
let n=0;for(const f of checked.lock.files){const b=readFileSync(resolve(root,f.path));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),f.gitBlob);if(f.path.endsWith('.mjs')){await import(pathToFileURL(resolve(root,f.path)).href);n++;}}
assert.equal(n,22);
await import('./codex25-rule-controls.mjs');
const {runWork33Consumer}=await import('./work33-consumer.mjs');let reads=0;await assert.rejects(runWork33Consumer(new Proxy({},{get(){reads++;throw Error('READ')}})),/SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);assert.equal(reads,0);
console.log(JSON.stringify({loadedModules:n,lockedFiles:checked.files,reads,actualRaceInvocations:0,actualScopedAdmission:0,formalAdmission:false}));

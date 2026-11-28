import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {verifyCodeLock} from './verify-normal-runtime-codex20.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),checked=verifyCodeLock(root,'201f31ac73f0641310ccc276f71c3af11a7b1b7a3ac4b64787d28b7a7453e46c');
let n=0;for(const f of checked.lock.files){const b=readFileSync(resolve(root,f.path));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),f.gitBlob);if(f.path.endsWith('.mjs')){await import(pathToFileURL(resolve(root,f.path)).href);n++;}}
assert.equal(n,23);
const p=resolve(root,'research/reborn2-independent-tests/probe-test12-eye-rules.mjs');
assert.equal(createHash('sha256').update(readFileSync(p)).digest('hex'),'79b6cc11332b79b8865078fc5aec9472407d88f7c69604b077ac8abaa74d3a5f');
await import('./codex26-primary-controls.mjs');
const {runWork33Consumer}=await import('./work33-consumer.mjs');let reads=0;await assert.rejects(runWork33Consumer(new Proxy({},{get(){reads++;throw Error('READ')}})),/SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);assert.equal(reads,0);
console.log(JSON.stringify({loadedModules:n,lockedFiles:checked.files,originalTest12SHA:'79b6cc11332b79b8865078fc5aec9472407d88f7c69604b077ac8abaa74d3a5f',reads,actualRaceInvocations:0,formalAdmission:false}));

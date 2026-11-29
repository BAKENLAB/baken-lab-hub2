import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {verifyCodeLock} from './verify-normal-runtime-codex20.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),checked=verifyCodeLock(root,'ae300e5f09df5a6e419a1f20cadfe194874c8480eda260869855ec71b5666bd3');
let n=0;for(const f of checked.lock.files){const b=readFileSync(resolve(root,f.path));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),f.gitBlob);if(f.path.endsWith('.mjs')){await import(pathToFileURL(resolve(root,f.path)).href);n++;}}
assert.equal(n,39);
const originalProbes=[{"name":"probe-test12-eye-rules.mjs","sha256":"79b6cc11332b79b8865078fc5aec9472407d88f7c69604b077ac8abaa74d3a5f","blob":"991473a3320cea6ecc29d6e8aa5d8ce205543c98"},{"name":"probe-test13-extra.mjs","sha256":"14e5f922c0b1d6e2dffe790a80e9712470f53dadf7194581cd23e9cbda00dc52","blob":"26d376d03e8dfcc79fb0cc9850c6bdbcf431d793"},{"name":"probe-test13-eye15-followup.mjs","sha256":"0eff86e557e113037daef6024d527fdc52e8b6621700c61b3d2978931e8f6eb5","blob":"ded396e917c821bd63edc66a1ea0e4ab95ecc47a"},{"name":"probe-test14-primary.mjs","sha256":"b4e37b3cbc65ea51be62a6bf979be77f93269901ea50b5bfafe7555a7154bb3d","blob":"e2d98459022d2edcd4461129edfdc1eeec0e0c86"},{"name":"probe-test15-pairs.mjs","sha256":"eb8f6797669521963d018c8e629f6dc8ee096f36a739cdf09ab8074a7afdd4f4","blob":"70b1b00f15adcc5a89579921e5fc581fff0456e7"},{"name":"probe-test16-global.mjs","sha256":"2d76ca7725309537f043623f4e3b80499bb18385abe1091f79182d6b571c0f19","blob":"b4141401ef4554bd443336562bb483354d72eacf"},{"name":"probe-test17-dependencies.mjs","sha256":"d49bba3eb2a1dc0c20aeee8c1dd48f8018dc80e00a8446263750f6738155d21f","blob":"e0f2dd1e98e10a5140fa75913b68afab64007d17"},{"name":"probe-test18-shared.mjs","sha256":"77b3cab6b604a6fe1c343a7724cf54622f1018e9732673a6c2e9ad0986ccef04","blob":"39ae340ea23bb26bfba87dd4a335d3fe4704c039"}];
for(const p of originalProbes){const b=readFileSync(resolve(root,'research/reborn2-independent-tests',p.name));assert.equal(createHash('sha256').update(b).digest('hex'),p.sha256);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),p.blob);}
await import('./codex33-integration-controls.mjs');
const {runWork33Consumer}=await import('./work33-consumer.mjs');let reads=0;await assert.rejects(runWork33Consumer(new Proxy({},{get(){reads++;throw Error('READ')}})),/SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);assert.equal(reads,0);
console.log(JSON.stringify({loadedModules:n,lockedFiles:checked.files,originalProbes,reads,actualRaceInvocations:0,formalAdmission:false}));

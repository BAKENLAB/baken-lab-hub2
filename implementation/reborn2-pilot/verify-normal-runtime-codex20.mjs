// Code integrity verification is not source-use or analysis approval.
// This module does not load any engine, read a race packet, or write.
import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative,isAbsolute} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function verifyCodeLock(root,expectedSHA256){
 assert(/^[a-f0-9]{64}$/.test(expectedSHA256),'LOCK_PIN_REQUIRED');
 assert(process.permission,'NODE_PERMISSION_REQUIRED');
 for(const scope of ['fs.write','child','worker','addons','wasi'])assert(!process.permission.has(scope),'EXCESS_PERMISSION:'+scope);
 const base=realpathSync(root),file=p=>{assert(typeof p==='string'&&!isAbsolute(p)&&!p.split('/').includes('..'),'LOCK_PATH');const x=resolve(base,p),real=realpathSync(x),r=relative(base,real);assert(real===x&&!r.startsWith('..')&&!isAbsolute(r),'LOCK_SYMLINK_OR_ESCAPE');return readFileSync(real);};
 const bytes=file('implementation/reborn2-pilot/normal-runtime-lock-codex31-supplement.json');assert.equal(sha(bytes),expectedSHA256,'LOCK_BYTES');const lock=JSON.parse(bytes);
 assert.equal(lock.schema,'REBORN2_NORMAL_PRIVATE_RUNTIME_LOCK_CANDIDATE_13_SUPPLEMENT');assert.equal(lock.engine,'f565e88af3404c84328a6cd035d2f21df3ea49dc');assert.equal(lock.isolation.runtimeRelease,false);
 const seen=new Set();for(const e of lock.files){assert(!seen.has(e.path));seen.add(e.path);assert.equal(sha(file(e.path)),e.sha256,'LOCKED_SOURCE:'+e.path);}
 assert.equal(seen.size,26);
 return {lock,codeIntegrity:'EXACT_LOCKED_FILES',files:seen.size,analysisAllowed:false};
}
export function verifyReferenceRuntime(lock){
 const r=lock.runtime;
 for(const [k,v] of Object.entries({node:process.versions.node,v8:process.versions.v8,openssl:process.versions.openssl,platform:process.platform,arch:process.arch}))assert.equal(v,r[k],'REFERENCE_RUNTIME:'+k);
 assert.equal(sha(readFileSync(process.execPath)),r.nodeExecutableSHA256,'NODE_EXECUTABLE_PIN');
 for(const [p,h] of Object.entries(r.linkedLibrariesSHA256))assert.equal(sha(readFileSync(p)),h,'REFERENCE_LINKED_LIBRARY:'+p);
 return {referenceRuntime:'MATCHED',networkIsolation:'NOT_VERIFIED',analysisAllowed:false};
}

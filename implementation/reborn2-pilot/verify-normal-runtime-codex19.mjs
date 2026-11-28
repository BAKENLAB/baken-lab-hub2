// Verify exact code and reference native binary before loading NORMAL.
// Does not authorize processing, import the consumer, or read race data.
import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative,isAbsolute} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
const LOCK='7810d6753d55a73cae8bf7725bd7ebd944d07b947dd5ecfc16fb34b509e8e59f';
export function verifyLockedNormal(root){
 assert(process.permission,'NODE_PERMISSION_REQUIRED');
 assert(!process.permission.has('fs.write'),'WRITE_PERMISSION_FORBIDDEN');
 for(const scope of ['child','worker','addons','wasi'])assert(!process.permission.has(scope),'EXCESS_PERMISSION:'+scope);
 const base=realpathSync(root),file=p=>{assert(typeof p==='string'&&!isAbsolute(p)&&!p.split('/').includes('..'),'LOCK_PATH');const x=resolve(base,p),real=realpathSync(x),r=relative(base,real);assert(real===x&&!r.startsWith('..')&&!isAbsolute(r),'LOCK_SYMLINK_OR_ESCAPE');return readFileSync(real);};
 const lockBytes=file('implementation/reborn2-pilot/normal-runtime-lock-codex19.json');assert.equal(sha(lockBytes),LOCK,'LOCK_BYTES');
 const lock=JSON.parse(lockBytes);
 assert.equal(lock.runtime.node,process.versions.node);assert.equal(lock.runtime.v8,process.versions.v8);assert.equal(lock.runtime.openssl,process.versions.openssl);assert.equal(lock.runtime.platform,process.platform);assert.equal(lock.runtime.arch,process.arch);
 assert.equal(sha(readFileSync(process.execPath)),lock.runtime.nodeExecutableSHA256,'NODE_EXECUTABLE_PIN');
 for(const [p,h] of Object.entries(lock.runtime.linkedLibrariesSHA256))assert.equal(sha(readFileSync(p)),h,'REFERENCE_LINKED_LIBRARY:'+p);
 const seen=new Set();
 for(const e of lock.files){assert(!seen.has(e.path));seen.add(e.path);const bytes=file(e.path);assert.equal(sha(bytes),e.sha256,'LOCKED_SOURCE:'+e.path);}
 assert.equal(seen.size,10);assert.equal(lock.isolation.runtimeRelease,false);
 // No Node22 permission flag proves OS network isolation. This function
 // cannot approve source use, a host/container image or NORMAL admission.
 return {codeIntegrity:'EXACT_LOCKED_FILES',referenceRuntime:'MATCHED',files:seen.size,networkIsolation:'NOT_VERIFIED',sourceRights:'NOT_APPROVED',normalAdmission:'NOT_APPROVED',analysisAllowed:false};
}

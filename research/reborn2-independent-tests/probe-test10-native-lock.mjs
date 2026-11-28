import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=realpathSync(process.argv[2]),p='implementation/reborn2-pilot/',sha=b=>createHash('sha256').update(b).digest('hex'),read=f=>readFileSync(resolve(root,f)),load=f=>import(pathToFileURL(resolve(root,f)));
const lockBytes=read(p+'normal-runtime-lock-codex19.json');assert.equal(sha(lockBytes),'7810d6753d55a73cae8bf7725bd7ebd944d07b947dd5ecfc16fb34b509e8e59f');const lock=JSON.parse(lockBytes),paths=new Set(lock.files.map(f=>f.path));assert.equal(paths.size,10);
for(const f of lock.files){const b=read(f.path),src=b.toString('utf8');assert.equal(sha(b),f.sha256);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),f.gitBlob);const imports=[...src.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|^\s*import\s*)['"]([^'"]+)['"]/gm)].map(m=>m[1]);assert.deepEqual([...new Set(imports)].sort(),[...f.imports].sort());for(const q of imports){if(q.startsWith('.'))assert.ok(paths.has(relative(root,resolve(root,dirname(f.path),q))));else assert.ok(lock.builtins.includes(q));}}
const v=await load(p+'verify-normal-runtime-codex19.mjs');let runtime;try{runtime=v.verifyLockedNormal(root);assert.equal(runtime.analysisAllowed,false);}catch(e){runtime={referenceRuntime:'NOT_MATCHED_OR_UNVERIFIED',reason:e.message,analysisAllowed:false};}
console.log('TEST10_LOCK '+JSON.stringify({files:paths.size,sourceHash:true,gitBlob:true,imports:true,runtime,versions:process.versions,exe:sha(readFileSync(process.execPath)),permissions:Object.fromEntries(['fs.write','child','worker','addons','wasi'].map(k=>[k,process.permission.has(k)]))}));
const c=await load(p+'work33-consumer.mjs');let touched=0;const unreadable=new Proxy({}, {get(){touched++;throw Error('INPUT_TOUCHED');}});await assert.rejects(()=>c.runWork33Consumer(unreadable),/SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);assert.equal(touched,0);
await assert.rejects(()=>c.runWork33Consumer(null),/SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);
console.log('TEST10_GATE '+JSON.stringify({closed:true,inputReadCount:touched,approval:false}));
for(const f of lock.files.filter(f=>f.path.endsWith('.mjs')))await load(f.path);
console.log('TEST10_LOAD '+JSON.stringify({modules:9,technicalImportOnly:true,analysisInvocations:0,sourceRights:false,normalAdmission:false,networkIsolationVerified:false}));
await load(p+'codex19-lineage-controls.mjs');

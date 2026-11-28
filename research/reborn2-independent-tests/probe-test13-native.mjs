import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=realpathSync(process.argv[2]),p='implementation/reborn2-pilot/',sha=b=>createHash('sha256').update(b).digest('hex'),read=f=>readFileSync(resolve(root,f)),load=f=>import(pathToFileURL(resolve(root,f)).href);
const bytes=read(p+'normal-runtime-lock-codex25.json');assert.equal(sha(bytes),'47fc291d20e2a6f6bc3954b081aaed9a0d38fee4b439ad07668dc6b6946aaff1');const lock=JSON.parse(bytes),paths=new Set(lock.files.map(f=>f.path));assert.equal(paths.size,23);
for(const f of lock.files){const b=read(f.path),s=b.toString('utf8');assert.equal(sha(b),f.sha256);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),f.gitBlob);const im=[...new Set([...s.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|^\s*import\s*)['"]([^'"]+)['"]/gm)].map(m=>m[1]))].sort();assert.deepEqual(im,[...f.imports].sort());for(const q of im){if(q.startsWith('.'))assert(paths.has(relative(root,resolve(root,dirname(f.path),q))));else assert(lock.builtins.includes(q));}}
const v=await load(p+'verify-normal-runtime-codex20.mjs');assert.equal(v.verifyCodeLock(root,sha(bytes)).analysisAllowed,false);let reference;try{reference=v.verifyReferenceRuntime(lock);}catch(e){reference={state:'REFUSED',reason:e.message};}
let modules=0;for(const f of lock.files.filter(x=>x.path.endsWith('.mjs'))){await load(f.path);modules++}assert.equal(modules,22);
const c=await load(p+'work33-consumer.mjs');let reads=0;const trap=new Proxy({}, {get(){reads++;throw Error('INPUT_READ');}});await assert.rejects(()=>c.runWork33Consumer(trap),/SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);assert.equal(reads,0);
console.log('TEST13_LOCK '+JSON.stringify({files:23,modules,hashes:true,gitBlobs:true,imports:true,reference,node:process.version,reads,actualRaceInvocations:0}));
const original=readFileSync(resolve(dirname(new URL(import.meta.url).pathname),'probe-test12-eye-rules.mjs'));console.log('TEST13_ORIGINAL '+JSON.stringify({sha256:sha(original),gitBlob:createHash('sha1').update('blob '+original.length+'\0').update(original).digest('hex')}));assert.equal(createHash('sha1').update('blob '+original.length+'\0').update(original).digest('hex'),'991473a3320cea6ecc29d6e8aa5d8ce205543c98');

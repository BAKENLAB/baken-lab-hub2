// No private data, no approval, no new racing fixture.
import assert from 'node:assert/strict';
import {createHash,createPublicKey} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {verifyCodeLock} from './verify-normal-runtime-codex20.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const checked=verifyCodeLock(root,'ebf19fc58ca3f7bf34ebd16e4303dc54c5ca225d7be18bba24bb7a5569ce8fe6');
let n=0;
for(const f of checked.lock.files){const b=readFileSync(resolve(root,f.path));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),f.gitBlob);if(f.path.endsWith('.mjs')){await import(pathToFileURL(resolve(root,f.path)).href);n++;}}
assert.equal(n,17);
const {verifyDetachedEd25519,verifyLimitedReleaseEnvelope,verifyFormalAdoptionEnvelope,trustRegistry,limitedRelease,formalAdoption}=await import('./work23-attestation.mjs');
// RFC 8032 section 7.1 TEST 1 public verification vector. It is NOT a trusted authority key.
const der=Buffer.from('302a300506032b6570032100d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a','hex');
const pem=createPublicKey({key:der,format:'der',type:'spki'}).export({type:'spki',format:'pem'});
const sig=Buffer.from('e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e0652249015555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b','hex').toString('base64');
const pin=createHash('sha256').update(der).digest('hex');
assert.equal(verifyDetachedEd25519(Buffer.alloc(0),sig,pem,pin),true);
assert.throws(()=>verifyDetachedEd25519(Buffer.from('changed'),sig,pem,pin),/SIGNATURE_INVALID/);
assert.equal(trustRegistry,null);assert.equal(limitedRelease,null);assert.equal(formalAdoption,null);
assert.throws(()=>verifyLimitedReleaseEnvelope(null,null,null),/INDEPENDENT_TRUST_AND_LIMITED_RELEASE_NOT_INSTALLED/);
assert.throws(()=>verifyFormalAdoptionEnvelope(null,null),/INDEPENDENT_FORMAL_ADOPTION_NOT_INSTALLED/);
const {runWork33Consumer}=await import('./work33-consumer.mjs');
let reads=0;const trap=new Proxy({}, {get(){reads++;throw Error('DATA_READ');}});await assert.rejects(runWork33Consumer(trap),/SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);assert.equal(reads,0);
console.log(JSON.stringify({nativeModules:n,lockedFiles:checked.files,gitBlobMatched:checked.files,standardSignatureVector:'VERIFIED',changedMessage:'REJECTED',limited:'CLOSED',formal:'CLOSED',reads,actualRaceInvocations:0,actualSourceClosureInvocations:0,actualEye15Invocations:0,formalAdmission:false,node:process.version}));

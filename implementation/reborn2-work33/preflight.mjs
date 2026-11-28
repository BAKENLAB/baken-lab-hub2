// Work33: validate the actual packet domains; evaluate only a fail-closed preflight.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
// Exact pins read from Codex15 fixed work29-bridge.mjs, blob 544b6291ec977a766b99528dce1182203527ded7.
const accepted=new Set(['670d8ffaa89a584f695982fb4dc7361afcfef1792a531b51036f0c5cdbeecb4c','54086598591800da0fea70c86bb21a4ef41c2ce1fa61d417dfae48d56124a87c','d2553c28eee8db8aace7ee943a7e11dfc79fe9660b08362a41cd9115733b7b7c']);
export function preflight(actual){const s=actual.supply,{digest,...body}=s;
 const canonical=sha(canon(body)),integrate=sha(canon({supply:s,subjectItems:actual.subjectItems,held:actual.held})),serialized=sha(JSON.stringify(s));
 assert.equal(canonical,digest);assert.equal(integrate,actual.digest);assert.equal(new Set([canonical,integrate,serialized]).size,3);
 assert.equal(s.schema,'REBORN2_STAGE1_STORED_FACT_SUPPLY_1');assert.equal(s.scope,'PRIVATE_PARTIAL_CANDIDATE_NOT_NATIVE');
 for(const k of ['formalAdmission','publicationAllowed','persistenceAllowed'])assert.equal(s[k],false);
 const blocked=['SOURCE_USE_PERMISSION_NOT_ESTABLISHED','NORMAL_ANALYSIS_ADMISSION_NOT_ESTABLISHED','RECURSIVE_TYPED_VALIDATION_NOT_APPROVED','CONSUMER_DEPENDENCY_AND_RUNTIME_ISOLATION_NOT_VERIFIED'];
 if(!accepted.has(canonical))blocked.push('CODEX15_EXACT_CANONICAL_PIN_NOT_ACCEPTED');
 // The function has no consumer callback, no analysis capability, and no approval boolean override.
 return {scope:actual.summary.scope,canonical,integrate,serialized,acceptedByFixedCodex15Pin:accepted.has(canonical),wrongDomainIntegrateAccepted:accepted.has(integrate),wrongDomainSerializedAccepted:accepted.has(serialized),blocked,consumerInvoked:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false};}

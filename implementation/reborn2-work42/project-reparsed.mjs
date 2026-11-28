// Internal held projection helper; a direct call is NOT proof of reparse or authority.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectLocatedCard,verifyLocatedProjection,inspectV2} from './producer/bridge.mjs';
import {classifySupplyEnvelope} from './consumer/work-common-contract.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const parts=[];let size=0;for await(const x of process.stdin){size+=x.length;assert(size<=64000000,'PIPE_LIMIT');parts.push(x);}
const input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts)));
assert(Array.isArray(input)&&input.length>=1&&input.length<=8,'REPARSED_CHAIN_REQUIRED');
let prev=null;const results=[];
for(const e of input){
 assert.deepEqual(Object.keys(e).sort(),['meta','observation','rawB64','rawSha256'].sort());
 const raw=Buffer.from(e.rawB64,'base64');assert.equal(raw.toString('base64'),e.rawB64,'BASE64_CANONICAL');assert.equal(sha(raw),e.rawSha256,'ORIGINAL_HASH');
 if(prev)assert.equal(e.meta.startLower,prev.cutoff.startLower,'START_LOWER_CHANGE_REQUIRES_REVIEW');
 const b=projectLocatedCard(e.observation,raw,e.meta,prev);
 const v=verifyLocatedProjection(b,e.observation,raw,e.meta,prev);const c=inspectV2(b.material).classified;
 assert.equal(c.analysisAllowed,false);assert.equal(classifySupplyEnvelope(b.material).analysisAllowed,false);
 results.push({rawSha256:e.rawSha256,observationJsDigest:b.evidence.observationDigest,materialDigest:v.metadataDigest,lineageDigest:v.lineageDigest,rows:b.material.roster.length,state:c.state});prev=b.material;
}
console.log(JSON.stringify({schema:'WORK42_INTERNAL_HELD_PROJECTION_1',results,analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false}));

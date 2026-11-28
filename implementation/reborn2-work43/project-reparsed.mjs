// Internal held projection helper; a direct call is NOT proof of reparse or authority.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectLocatedCard,verifyLocatedProjection,inspectV2} from './producer/bridge.mjs';
import {classifySupplyEnvelope} from './consumer/work-common-contract.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const parts=[];let size=0;for await(const x of process.stdin){size+=x.length;assert(size<=64000000,'PIPE_LIMIT');parts.push(x);}
const pipe=Buffer.concat(parts);const input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(pipe));
assert(Array.isArray(input)&&input.length>=1&&input.length<=8,'REPARSED_CHAIN_REQUIRED');
let prev=null;const results=[];
for(const e of input){
 assert.deepEqual(Object.keys(e).sort(),['meta','observation','rawB64','rawSha256','traceB64','traceSHA256'].sort());
 const raw=Buffer.from(e.rawB64,'base64');assert.equal(raw.toString('base64'),e.rawB64,'BASE64_CANONICAL');assert.equal(sha(raw),e.rawSha256,'ORIGINAL_HASH');
 const tb=Buffer.from(e.traceB64,'base64');assert.equal(tb.toString('base64'),e.traceB64,'TRACE_ENCODING');assert.equal(sha(tb),e.traceSHA256,'TRACE_HASH');const trace=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(tb));
 assert.equal(trace.schema,'WORK43_DOM_LITERAL_TRACE_1');assert.equal(trace.rawSha256,e.rawSha256);assert.equal(trace.analysisAllowed,false);assert.equal(trace.rows.length,e.observation.rows.length);
 for(let i=0;i<trace.rows.length;i++){const t=trace.rows[i],r=e.observation.rows[i];assert.equal(t.no,r.no);assert.equal(Number(t.number.normalized),r.no);assert.equal(t.name.observedValue,r.name||null);assert.equal(t.observedStatus,r.status);for(const [x,k] of [[t.number,'numberCellIndex'],[t.name,'horseCellIndex']]){assert.equal(x.locator.rowIndex,r.root.rowIndex);assert.equal(x.locator.cellIndex,r.root[k]);}}
 if(prev)assert.equal(e.meta.startLower,prev.cutoff.startLower,'START_LOWER_CHANGE_REQUIRES_REVIEW');
 const b=projectLocatedCard(e.observation,raw,e.meta,prev);
 const v=verifyLocatedProjection(b,e.observation,raw,e.meta,prev);const c=inspectV2(b.material).classified;
 assert.equal(c.analysisAllowed,false);assert.equal(classifySupplyEnvelope(b.material).analysisAllowed,false);
 for(let i=0;i<b.material.roster.length;i++){const q=b.material.roster[i],t=trace.rows[i];assert.equal(q.no,t.no);assert.equal(q.displayName,t.name.observedValue);assert.equal(q.nativeId,null);assert.equal(q.profileDocumentId,null);assert.equal(q.status,t.statusCells.length===1?t.observedStatus:'UNKNOWN');}
 results.push({rawSha256:e.rawSha256,traceSHA256:e.traceSHA256,observationJsDigest:b.evidence.observationDigest,materialDigest:v.metadataDigest,lineageDigest:v.lineageDigest,rows:b.material.roster.length,state:c.state});prev=b.material;
}
console.log(JSON.stringify({schema:'WORK43_INTERNAL_HELD_PROJECTION_1',pipeSHA256:sha(pipe),results,analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false}));

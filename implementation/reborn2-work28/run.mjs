import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {assertMaterialBoundary} from './stage1-evidence.mjs';
const old=new URL('../reborn2-work27/unified-runner.mjs',import.meta.url),data=readFileSync(old);assert.equal(createHash('sha256').update(data).digest('hex'),'4ad0473c5403d48710e6a07ee616699138501fa9acdcf659d3aacf7e2e430c09');let src=data.toString();
const args=process.argv.slice(2),targets=JSON.parse(readFileSync(args[1]+'/targets.json','utf8'));assertMaterialBoundary(targets);
for(const k of ['lab_score','lab_rank','lab_mark','lab_grade','legacyDecision','odds','popularity','target_result','base_score','prediction']){const v=structuredClone(targets[0]);v.roster[0][k]=1;assert.throws(()=>assertMaterialBoundary(v),/FORBIDDEN/);}
const url=new URL('./stage1-evidence.mjs',import.meta.url).href;
function p(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,b);}
p('import {numeric} from ${JSON.stringify(currentUrl)};\\n','import {numeric} from ${JSON.stringify(currentUrl)};\\nimport {attachEvidence,auditEvidence} from '+JSON.stringify(url)+';\\n');
p('p=>attachUnified(make({...p,local}),current,restored)','p=>attachEvidence(attachUnified(make({...p,local}),current,restored))');
p('scope:actual.summary.scope,counts,perItem,','scope:actual.summary.scope,stage1:auditEvidence(actual,inventory),counts,perItem,');
const path=new URL('../reborn2-work27/.work28-patched-runner.mjs',import.meta.url);try{writeFileSync(path,src);const z=spawnSync(process.execPath,[path.pathname,...args],{encoding:'utf8',maxBuffer:40*1024*1024});assert.equal(z.status,0,z.stderr);console.log(z.stdout.trimEnd());}finally{unlinkSync(path);}

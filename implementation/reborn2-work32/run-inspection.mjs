// Instrument the pinned Work31 runner without modifying the frozen files.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const [work31,...args]=process.argv.slice(2);const sha=b=>createHash('sha256').update(b).digest('hex');
let src=readFileSync(work31,'utf8');assert.equal(sha(src),'c3818aaa44c880233ee77f7e7890006c57b603814d1df14982423a82dbe59a90');
const here=dirname(work31);for(const [name,pin] of [['individual-layer.mjs','4dd43ece220dcad42d9bc8b06ec5d1cda1bf6080bb687362b71014e2b1d737a9'],['source-context.mjs','21bb40f78cfcd6e8ab723200584500ae687ac3da728f212c910508235f3cf8ad']])assert.equal(sha(readFileSync(join(here,name))),pin);
function patch(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,b);}
patch("new URL('./source-context.mjs',import.meta.url)",`new URL(${JSON.stringify(pathToFileURL(join(here,'source-context.mjs')).href)})`);
patch("new URL('./individual-layer.mjs',import.meta.url)",`new URL(${JSON.stringify(pathToFileURL(join(here,'individual-layer.mjs')).href)})`);
const hook=new URL('./verify-packet.mjs',import.meta.url).href;
patch('import {extendLocal,attachIndividual} from ${JSON.stringify(individual)};',`import {extendLocal,attachIndividual} from \${JSON.stringify(individual)};\nimport {inspectPacket} from ${JSON.stringify(hook)};`);
patch('scope:actual.summary.scope,individualAudit:actual.supply.individualSupplement,referenceAudit:auditReference(actual,inventory),counts,perItem,referenceCounts:', 'scope:actual.summary.scope,work32Manifest:inspectPacket(actual,enriched,inventory),individualAudit:actual.supply.individualSupplement,referenceAudit:auditReference(actual,inventory),counts,perItem,referenceCounts:');
const tmp=mkdtempSync(join(tmpdir(),'work32-inspection-'));try{const f=join(tmp,'runner.mjs');writeFileSync(f,src);const z=spawnSync(process.execPath,[f,...args],{encoding:'utf8',maxBuffer:32*1024*1024});if(z.status!==0)throw Error(z.stderr||'INSPECTION_FAILED');const receipt=JSON.parse(z.stdout);const manifests=receipt.results.map(r=>{const {work32Manifest,...old}=r;return work32Manifest;});for(const r of receipt.results)delete r.work32Manifest;const prior=JSON.stringify(receipt,null,2)+'\n';assert.equal(sha(prior),'fef606a2bb5ff378eddf5e939e3f92a632cd3dfd3647c17e6c36828ee2662402');console.log(JSON.stringify({schema:'WORK32_PRIVATE_PACKET_INSPECTION_1',node:process.version,originalReceiptSHA256:sha(prior),manifests},null,2));}finally{rmSync(tmp,{recursive:true,force:true});}

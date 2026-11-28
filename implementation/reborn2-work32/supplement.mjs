// Reuse the exact Work31 fact adapter with an independently pinned new input projection.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const p=process.env.WORK32_WORK31_LAYER;const original=readFileSync(p,'utf8');assert.equal(sha(original),'4dd43ece220dcad42d9bc8b06ec5d1cda1bf6080bb687362b71014e2b1d737a9');
const old=await import(pathToFileURL(p).href);const pins="const pins={'a.tsv':'58808aec19b576917dea31e25f9a41ab95e9b08cce663f8d8366ce167d87ec16','b.tsv':'9d370dca4258ab3df777809d7551923739955c337bc336e7cd4a791216b64726'};";
assert.equal(original.split(pins).length,2);const tmp=mkdtempSync(join(tmpdir(),'work32-adapter-'));let extra;
try{const f=join(tmp,'adapter.mjs');writeFileSync(f,original.replace(pins,"const pins={'extra.tsv':'ad31280bd61eb07bd7f624a64f56caadb4c98748485e3c0a16acb4114c0e2fda'};"));extra=await import(pathToFileURL(f).href);}finally{rmSync(tmp,{recursive:true,force:true});}
export function extendLocal(input,dir){const first=old.extendLocal(input,dir);const next=extra.extendLocal(first.input,process.env.WORK32_INPUT_DIR);return {input:next.input,audit:{old:first.audit,next:next.audit}};}
export function attachIndividual(supply,audit){const first=old.attachIndividual(supply,audit.old);const next=extra.attachIndividual(first,audit.next);const {digest,...base}=next;assert.equal(sha(canon(base)),digest);const packet={...base,individualSupplement:first.individualSupplement,work32IndividualSupplement:next.individualSupplement};return {...packet,digest:sha(canon(packet))};}

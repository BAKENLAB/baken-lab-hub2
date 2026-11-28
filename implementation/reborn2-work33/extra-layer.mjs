// Historical record attachment only, no analysis, export, publication or authority change.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const source=readFileSync(join(process.env.WORK33_INPUT_DIR,'source.tsv'),'utf8');
assert.equal(sha(source),'173a135e1bbfd9dabd343a8de3982dbf5c6b632f2ce142c76abdb51d3cddde53');
const lines=source.trimEnd().split('\n');const selected=lines.filter(l=>l.split('\t')[9]==='0').join('\n')+'\n';
assert.equal(sha(selected),'b82cb8b3f26a9c2aef5910c2d3e15e5a92bab9a617284fcbb572141bc6f6581a');
assert.equal(readFileSync(join(process.env.WORK33_INPUT_DIR,'selected.tsv'),'utf8'),selected);
const old=await import(process.env.WORK33_PRIOR_LAYER);
const orig=readFileSync(process.env.WORK32_WORK31_LAYER,'utf8');assert.equal(sha(orig),'4dd43ece220dcad42d9bc8b06ec5d1cda1bf6080bb687362b71014e2b1d737a9');
const pins="const pins={'a.tsv':'58808aec19b576917dea31e25f9a41ab95e9b08cce663f8d8366ce167d87ec16','b.tsv':'9d370dca4258ab3df777809d7551923739955c337bc336e7cd4a791216b64726'};";assert.equal(orig.split(pins).length,2);
const tmp=mkdtempSync(join(tmpdir(),'work33-layer-'));let extra;
try{const f=join(tmp,'adapter.mjs');writeFileSync(f,orig.replace(pins,"const pins={'selected.tsv':'b82cb8b3f26a9c2aef5910c2d3e15e5a92bab9a617284fcbb572141bc6f6581a'};"));extra=await import(pathToFileURL(f).href);}finally{rmSync(tmp,{recursive:true,force:true});}
export function extendLocal(input,dir){const a=old.extendLocal(input,dir);const b=extra.extendLocal(a.input,process.env.WORK33_INPUT_DIR);const heldEvents=lines.filter(l=>l.split('\t')[9]!=='0').map(l=>{const [rowId,date,track,no,observedAt,source,,,,count]=l.split('\t');return {event:'NAR-32-'+date.replaceAll('-','')+'-'+no.padStart(2,'0'),rowId,observedAt,source,nonfinishCount:Number(count),reason:'NONFINISH_DETAILS_NOT_IN_PROJECTION',sourceProjectionSHA256:sha(source)};}).filter(e=>a.input.history.some(h=>h.event===e.event));return {input:b.input,audit:{...a.audit,third:b.audit,heldEvents}};}
export function attachIndividual(supply,audit){const a=old.attachIndividual(supply,audit),b=extra.attachIndividual(a,audit.third);const {digest,...body}=b;assert.equal(sha(canon(body)),digest);const p={...body,individualSupplement:a.individualSupplement,work32IndividualSupplement:a.work32IndividualSupplement,work33IndividualSupplement:{...b.individualSupplement,heldEvents:audit.heldEvents}};return {...p,digest:sha(canon(p))};}

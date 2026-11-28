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
patch("new URL('./individual-layer.mjs',import.meta.url)",`new URL(${JSON.stringify(new URL('./supplement.mjs',import.meta.url).href)})`);
process.env.WORK32_WORK31_LAYER=join(here,'individual-layer.mjs');
const hook=new URL('./verify-supplement.mjs',import.meta.url).href;
patch('import {extendLocal,attachIndividual} from ${JSON.stringify(individual)};',`import {extendLocal,attachIndividual} from \${JSON.stringify(individual)};\nimport {inspectPacket} from ${JSON.stringify(hook)};`);
patch('scope:actual.summary.scope,individualAudit:actual.supply.individualSupplement,referenceAudit:auditReference(actual,inventory),counts,perItem,referenceCounts:', 'scope:actual.summary.scope,work32Manifest:inspectPacket(actual,enriched,inventory),individualAudit:actual.supply.individualSupplement,referenceAudit:auditReference(actual,inventory),counts,perItem,referenceCounts:');
const tmp=mkdtempSync(join(tmpdir(),'work32-supplement-'));try{
 const f=join(tmp,'runner.mjs');writeFileSync(f,src);const z=spawnSync(process.execPath,[f,...args],{encoding:'utf8',maxBuffer:32*1024*1024});if(z.status!==0)throw Error(z.stderr||'INSPECTION_FAILED');const receipt=JSON.parse(z.stdout);
 const priorBytes=readFileSync(process.env.WORK32_PRIOR_RECEIPT);assert.equal(sha(priorBytes),'fef606a2bb5ff378eddf5e939e3f92a632cd3dfd3647c17e6c36828ee2662402');const prior=JSON.parse(priorBytes);assert.equal(receipt.results.length,prior.results.length);
 const manifests=[];const totals={slots:0,oldCandidates:0,newCandidates:0,oldUnion:0,newUnion:0,newSlots:0,lostSlots:0,missingIncidencesRemoved:0,extraExact:0,extraCorroborated:0,extraEvents:0,extraRows:0,extraBound:0,extraUnbound:0};const fields={};
 for(let i=0;i<receipt.results.length;i++){
  const a=prior.results[i],b=receipt.results[i],m=b.work32Manifest;assert.equal(a.scope,b.scope);assert.deepEqual(a.individualAudit,b.individualAudit);assert.deepEqual(a.referenceAudit,b.referenceAudit);
  for(const k of ['peers','laps','currentRows','currentEvidenceCount','referenceCounts','classReasons','conflictReasons','sourceHeld','sourceRaw','personHeld','actualOwn','lapHeld','lapCount','formal','actualZeroDeltaCount'])assert.deepEqual(a[k],b[k],k);
  for(const k of ['roster','idBound','history','cancelled','fullFields','conflicts','subjectSlots','directSlots','runSlots','formal'])assert.equal(a.restored[k],b.restored[k],k);
  const map=r=>new Map(r.perItem.flatMap(i=>i.subjects.map(h=>[i.id+'|'+h.no,h])));const x=map(a),y=map(b);assert.equal(x.size,y.size);const ref=new Set(b.referenceAudit.rows.filter(z=>z.referenceKeys.length).map(z=>z.item+'|'+z.no));let oldCandidates=0,newCandidates=0,oldUnion=0,newUnion=0,newSlots=0,lostSlots=0,missingIncidencesRemoved=0;
  for(const [key,h] of x){const j=y.get(key);assert(j);assert(h.availableEvents.every(e=>j.availableEvents.includes(e)));assert(j.missing.every(e=>h.missing.includes(e)));assert.deepEqual(h.currentKeys,j.currentKeys);assert.equal(h.direct,j.direct);assert.equal(j.formal,false);const p=!!(h.availableEvents.length||h.currentKeys.length),q=!!(j.availableEvents.length||j.currentKeys.length);oldCandidates+=p;newCandidates+=q;oldUnion+=p||ref.has(key);newUnion+=q||ref.has(key);newSlots+=!p&&q;lostSlots+=p&&!q;missingIncidencesRemoved+=h.missing.length-j.missing.length;}
  assert.equal(b.restored.archiveRows-a.restored.archiveRows,m.extraRows);assert.equal(b.restored.archiveBound-a.restored.archiveBound,m.extraBound);assert.equal(b.restored.archiveEvents-a.restored.archiveEvents,m.extraEvents);assert.equal(lostSlots,0);
  const d={slots:x.size,oldCandidates,newCandidates,oldUnion,newUnion,newSlots,lostSlots,missingIncidencesRemoved,extraExact:m.extraExact,extraCorroborated:m.extraCorroborated,extraEvents:m.extraEvents,extraRows:m.extraRows,extraBound:m.extraBound,extraUnbound:m.extraUnbound};for(const k of Object.keys(totals))totals[k]+=d[k];for(const [k,v] of Object.entries(m.extraFields))fields[k]=(fields[k]??0)+v;manifests.push({...m,delta:d});
 }
 assert.equal(totals.slots,3565);assert.equal(totals.extraRows,65);assert.equal(totals.extraBound,5);assert.equal(totals.extraUnbound,60);assert.equal(totals.extraExact,24);console.log(JSON.stringify({schema:'WORK32_SUPPLEMENT_INSPECTION_1',node:process.version,priorReceiptSHA256:sha(priorBytes),totals,fields,manifests},null,2));
}finally{rmSync(tmp,{recursive:true,force:true});}

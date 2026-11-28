import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const [priorDir,work31,...args]=process.argv.slice(2);let src=readFileSync(work31,'utf8');assert.equal(sha(src),'c3818aaa44c880233ee77f7e7890006c57b603814d1df14982423a82dbe59a90');
const here=dirname(work31);const pins=[['individual-layer.mjs','4dd43ece220dcad42d9bc8b06ec5d1cda1bf6080bb687362b71014e2b1d737a9'],['source-context.mjs','21bb40f78cfcd6e8ab723200584500ae687ac3da728f212c910508235f3cf8ad']];for(const [n,p] of pins)assert.equal(sha(readFileSync(join(here,n))),p);
for(const [n,p] of [['supplement.mjs','77dcb5fcef29571a60926da338e85adcb5eeedbd1210c4feb1e617b9dd55ae48'],['verify-supplement.mjs','22234912a301ebc928acbc3c7df23695433ae2e572931d5fe0c25b2dc6e2d7de'],['supplement-manifest.json','d40ed3fb98397ebbecdd6bdd0745d0efdf96c575c398036b486be0369980bc73']])assert.equal(sha(readFileSync(join(priorDir,n))),p);
const expected=JSON.parse(readFileSync(join(priorDir,'supplement-manifest.json'),'utf8'));
process.env.WORK32_WORK31_LAYER=join(here,'individual-layer.mjs');process.env.WORK33_PRIOR_LAYER=pathToFileURL(join(priorDir,'supplement.mjs')).href;process.env.WORK33_PRIOR_VERIFY=pathToFileURL(join(priorDir,'verify-supplement.mjs')).href;
const hook=new URL('./inspect.mjs',import.meta.url).href;
function run(layer){let s=src;function patch(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,b);}
 patch("new URL('./source-context.mjs',import.meta.url)",`new URL(${JSON.stringify(pathToFileURL(join(here,'source-context.mjs')).href)})`);
 patch("new URL('./individual-layer.mjs',import.meta.url)",`new URL(${JSON.stringify(layer)})`);
 patch('import {extendLocal,attachIndividual} from ${JSON.stringify(individual)};',`import {extendLocal,attachIndividual} from \${JSON.stringify(individual)};\nimport {inspectPacket} from ${JSON.stringify(hook)};`);
 patch('scope:actual.summary.scope,individualAudit:actual.supply.individualSupplement,referenceAudit:auditReference(actual,inventory),counts,perItem,referenceCounts:', 'scope:actual.summary.scope,work33Inspection:inspectPacket(actual,enriched,inventory),individualAudit:actual.supply.individualSupplement,referenceAudit:auditReference(actual,inventory),counts,perItem,referenceCounts:');
 const tmp=mkdtempSync(join(tmpdir(),'work33-'));try{const f=join(tmp,'runner.mjs');writeFileSync(f,s);const z=spawnSync(process.execPath,[f,...args],{encoding:'utf8',maxBuffer:32*1024*1024});if(z.status!==0)throw Error(z.stderr||'FAILED');return JSON.parse(z.stdout);}finally{rmSync(tmp,{recursive:true,force:true});}}
const old=run(process.env.WORK33_PRIOR_LAYER),newer=run(new URL('./extra-layer.mjs',import.meta.url).href);assert.equal(old.results.length,3);assert.equal(newer.results.length,3);
const sums={},types={},scopes=[];for(let i=0;i<3;i++){const a=old.results[i],b=newer.results[i],m=a.work33Inspection,n=b.work33Inspection;assert.equal(a.scope,b.scope);const baseline={...expected.manifests[i]};delete baseline.delta;assert.deepEqual(m.priorManifest,baseline);assert.deepEqual(a.individualAudit,b.individualAudit);assert.deepEqual(a.referenceAudit,b.referenceAudit);
 for(const k of ['peers','laps','currentRows','currentEvidenceCount','referenceCounts','classReasons','conflictReasons','sourceHeld','sourceRaw','personHeld','actualOwn','lapHeld','lapCount','formal','actualZeroDeltaCount'])assert.deepEqual(a[k],b[k],k);
 for(const k of ['roster','idBound','history','cancelled','fullFields','conflicts','subjectSlots','directSlots','runSlots','formal'])assert.equal(a.restored[k],b.restored[k],k);
 for(const [k,h] of Object.entries(m.fieldHashes)){const j=n.fieldHashes[k];assert(j&&h.valueUnit===j.valueUnit&&h.roots.every(r=>j.roots.includes(r)),'PRIOR_FACT_OR_ROOT_LOST');}
 const map=r=>new Map(r.perItem.flatMap(i=>i.subjects.map(h=>[i.id+'|'+h.no,h])));const x=map(a),y=map(b),refs=new Set(b.referenceAudit.rows.filter(z=>z.referenceKeys.length).map(z=>z.item+'|'+z.no));assert.equal(x.size,y.size);
 const d={slots:x.size,oldCandidates:0,newCandidates:0,oldUnion:0,newUnion:0,newSlots:0,missingIncidencesRemoved:0,preservedHistoryFactValues:Object.keys(m.fieldHashes).length,...n.newAudit};delete d.types;
 for(const [k,h] of x){const j=y.get(k);assert(j&&h.availableEvents.every(e=>j.availableEvents.includes(e))&&j.missing.every(e=>h.missing.includes(e)));assert.deepEqual(h.currentKeys,j.currentKeys);assert.equal(h.direct,j.direct);assert.equal(j.formal,false);const p=!!(h.availableEvents.length||h.currentKeys.length),q=!!(j.availableEvents.length||j.currentKeys.length);assert(!p||q);d.oldCandidates+=p;d.newCandidates+=q;d.oldUnion+=p||refs.has(k);d.newUnion+=q||refs.has(k);d.newSlots+=!p&&q;d.missingIncidencesRemoved+=h.missing.length-j.missing.length;}
 assert.equal(b.restored.archiveRows-a.restored.archiveRows,d.rows);assert.equal(b.restored.archiveBound-a.restored.archiveBound,d.bound);assert.equal(b.restored.archiveEvents-a.restored.archiveEvents,d.events);assert.equal(Object.keys(n.fieldHashes).length-Object.keys(m.fieldHashes).length,d.exact);
 for(const [k,v] of Object.entries(d))sums[k]=(sums[k]??0)+v;for(const [k,v] of Object.entries(n.newAudit.types))types[k]=(types[k]??0)+v;
 scopes.push({scope:a.scope,baselinePreflight:m.preflight,newPreflight:n.preflight,newManifest:n.priorManifest,delta:d,newFieldTypes:n.newAudit.types});}
assert.equal(sums.slots,3565);assert.equal(sums.rows,50);assert.equal(sums.events,5);assert.equal(sums.heldEvents,1);assert.equal(sums.oldCandidates,2551);assert.equal(sums.oldUnion,2738);
console.log(JSON.stringify({schema:'WORK33_PREFLIGHT_AND_SUPPLEMENT_1',node:process.version,totals:sums,newFieldTypes:types,scopes,formal:0,analysisInvocations:0},null,2));

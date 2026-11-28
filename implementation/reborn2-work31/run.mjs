import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const [runner,old,base,dir,inventory,archiveDir]=process.argv.slice(2);const sha=b=>createHash('sha256').update(b).digest('hex');
let src=readFileSync(runner,'utf8');assert.equal(sha(src),'4ad0473c5403d48710e6a07ee616699138501fa9acdcf659d3aacf7e2e430c09');
const here=dirname(runner);assert.equal(sha(readFileSync(join(here,'unified-layer.mjs'))),'32acda5a4589995a221cb9af58d313b63d941607ac9b3f0a904554f4e8014f6b');
const ref=new URL('./source-context.mjs',import.meta.url).href;
const individual=new URL('./individual-layer.mjs',import.meta.url).href;
function replace(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,b);}
replace('const url=new URL(\'./unified-layer.mjs\',import.meta.url).href, currentUrl=new URL(\'../reborn2-work26/current-layer.mjs\',import.meta.url).href;',`const url=${JSON.stringify(pathToFileURL(join(here,'unified-layer.mjs')).href)}, currentUrl=${JSON.stringify(pathToFileURL(join(here,'../reborn2-work26/current-layer.mjs')).href)};`);
replace("new URL('../reborn2-work26/current-layer.mjs',import.meta.url)",`new URL(${JSON.stringify(pathToFileURL(join(here,'../reborn2-work26/current-layer.mjs')).href)})`);
replace('import {prepareArchive,attachUnified,indexUnified} from ${JSON.stringify(url)};',`import {prepareArchive,attachUnified,indexUnified} from \${JSON.stringify(url)};\\nimport {attachReference,auditReference} from ${JSON.stringify(ref)};\nimport {extendLocal,attachIndividual} from ${JSON.stringify(individual)};`);
replace('p=>attachUnified(make({...p,local}),current,restored),(i,s)=>indexUnified(i,s,index)','p=>attachIndividual(attachReference(attachUnified(make({...p,local}),current,restored)),enriched.audit),(i,s)=>indexUnified(i,s,index)');
replace('scope:actual.summary.scope,counts,perItem,referenceCounts:', 'scope:actual.summary.scope,referenceAudit:auditReference(actual,inventory),counts,perItem,referenceCounts:');
replace('const restored=prepareArchive(original,process.argv[5]);const input=restored.input;', 'const restored=prepareArchive(original,process.argv[5]);const enriched=extendLocal(restored.input,process.env.WORK31_INPUT_DIR);const input=enriched.input;');
replace('scope:actual.summary.scope,referenceAudit:auditReference(actual,inventory),counts,perItem,referenceCounts:', 'scope:actual.summary.scope,individualAudit:actual.supply.individualSupplement,referenceAudit:auditReference(actual,inventory),counts,perItem,referenceCounts:');
const tmp=mkdtempSync(join(tmpdir(),'work30-'));try{const f=join(tmp,'patched.mjs');writeFileSync(f,src);const z=spawnSync(process.execPath,[f,old,base,dir,inventory,archiveDir],{encoding:'utf8',maxBuffer:32*1024*1024});if(z.status!==0)throw Error(z.stderr);console.log(z.stdout.trimEnd());}finally{rmSync(tmp,{recursive:true,force:true});}

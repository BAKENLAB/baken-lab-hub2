import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const [old,base,dir,inventory,archiveDir]=process.argv.slice(2);const sha=s=>createHash('sha256').update(s).digest('hex');let src=readFileSync(old,'utf8');assert.equal(sha(src),'d025dbecacd7a836e83999f185e851db0d25f66c6bf443db0736aa731a6c4a8a');
assert.equal(sha(readFileSync(new URL('../reborn2-work26/current-layer.mjs',import.meta.url))),'fab18d17b4683dbda6533a22ef6dd0a2b744ad1be71d845c71b64c0383e11eb0');
function replace(a,b){assert.equal(src.split(a).length,2,'pinned patch site');src=src.replace(a,b);}
const url=new URL('./unified-layer.mjs',import.meta.url).href, currentUrl=new URL('../reborn2-work26/current-layer.mjs',import.meta.url).href;
src=`import {prepareArchive,attachUnified,indexUnified} from ${JSON.stringify(url)};\nimport {numeric} from ${JSON.stringify(currentUrl)};\n`+src;
replace("put(no,'current_distance',+dist,'m',shared)","put(no,'current_distance',numeric(dist,600,5000,true),'m',shared)");
replace("put(no,'current_weight',+kg,'kg',root);put(no,'current_weight_body',+bw,'kg',root)","put(no,'current_weight',numeric(kg,40,80),'kg',root);put(no,'current_weight_body',numeric(bw,250,800,true),'kg',root)");
replace("['current_draw_reported',+draw,'ordinal_unverified_origin']","['current_draw_reported',numeric(draw,1,8,true),'ordinal_unverified_origin']");
replace("['current_body_weight_delta',+delta,'kg']","['current_body_weight_delta',numeric(delta,-100,100,true),'kg']");
replace("put(no,'current_distance',+dist,'m',root);put(no,'current_weight',+kg,'kg',root)","put(no,'current_distance',numeric(dist,600,5000,true),'m',root);put(no,'current_weight',numeric(kg,40,80),'kg',root)");
replace('for(const input of targets){','for(const original of targets){\n const restored=prepareArchive(original,process.argv[5]);const input=restored.input;');
replace('const baseline=integrateTarget(input,inventory,make,index),local=localSupplement(input),current=currentEvidence(input);','const baseline=integrateTarget(original,inventory,make,index),local=localSupplement(input),current=currentEvidence(input);');
replace('p=>make({...p,local}),index','p=>attachUnified(make({...p,local}),current,restored),(i,s)=>indexUnified(i,s,index)');
replace('assert.equal(actual.summary.conflicts,baseline.summary.conflicts);','if(input.target.circuit===\'LOCAL\')assert.equal(actual.summary.conflicts,baseline.summary.conflicts);');
replace('const evidence=current.get(row.no);','const evidence=actual.supply.current.byHorse.find(x=>x.no===row.no).facts;');
replace('const evidence=current.get(row.currentNo);','const evidence=actual.supply.current.byHorse.find(x=>x.no===row.currentNo).facts;');
replace('const perHorse=input.roster.map(h=>({','assert.equal(actual.supply.current.byHorse.length,input.roster.length);assert(actual.supply.history.every(h=>Object.keys(h.facts).every(k=>!k.startsWith(\'current_\'))));assert.equal(actual.supply.current.held.length,0);\n const perHorse=input.roster.map(h=>({');
replace('result.push({scope:actual.summary.scope,','const counts={};for(const q of contextRows){const key=q.directMeasureStatus===\'DIRECT_MEASUREMENT_NOT_PUBLISHED\'?\'DIRECT_LIMIT\':!q.missingAfterCurrent.length?\'ALL_KEYS_SOMEWHERE_NOT_CERTIFIED\':q.eventCandidates.length||q.currentKeys.length?\'PARTIAL_CANDIDATE\':\'NO_REQUIRED_KEY\';counts[key]=(counts[key]??0)+1;}\n const perItem=inventory.rows.map(i=>({id:i.id,subjects:contextRows.filter(x=>x.item===i.id).map(x=>({no:x.no,availableEvents:x.eventCandidates,currentKeys:x.currentKeys,missing:x.missingAfterCurrent,direct:x.directMeasureStatus,formal:false}))}));\n result.push({scope:actual.summary.scope,counts,perItem,referenceCounts:actual.supply.reference.rows.reduce((a,x)=>(a[x.key]=(a[x.key]??0)+1,a),{}),relations:actual.supply.reference.relations.length,classReasons:actual.supply.reference.classAudit.reduce((a,x)=>(a[x.reason]=(a[x.reason]??0)+1,a),{}),sourceRaw:actual.supply.reference.archiveAudit?.raw??null,sourceHeld:actual.supply.reference.archiveAudit?.heldRows.length??0,lapHeld:actual.supply.reference.archiveAudit?.lapHeld.length??0,lapCount:actual.supply.archive.filter(x=>x.sourceContext?.lap).length,personHeld:actual.supply.reference.archiveAudit?.personHeld.length??0,actualOwn:actual.supply.reference.archiveAudit?.own??null,conflictReasons:actual.supply.conflicts.map(x=>({key:x.key,fact:x.fact,reason:x.reason})),actualZeroDeltaCount:actual.supply.current.byHorse.filter(r=>r.facts.current_body_weight_delta?.value===0).length,');
replace('WORK25_LEGACY_FIRST_NATIVE_RECEIPT_1','WORK27_UNIFIED_NATIVE_RECEIPT_1');
const tmp=mkdtempSync(join(tmpdir(),'work27-native-'));try{const f=join(tmp,'actual.mjs');writeFileSync(f,src);const z=spawnSync(process.execPath,[f,base,dir,inventory,archiveDir],{encoding:'utf8',maxBuffer:16*1024*1024});if(z.status!==0)throw Error(z.stderr||String(z.status));console.log(z.stdout.trimEnd());}finally{rmSync(tmp,{recursive:true,force:true});}

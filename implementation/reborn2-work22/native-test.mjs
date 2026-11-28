import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {integrateTarget} from './common-target.mjs';
const hashText=s=>createHash('sha256').update(s).digest('hex');
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
const guard=(v,m)=>{if(!v)throw Error(m)};const ok=guard;const tm=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?Date.parse(x):null;const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const codes={'佐賀':'32','船橋':'19','園田':'27','高知':'31','大井':'20','川崎':'21','浦和':'18','名古屋':'24','笠松':'23','金沢':'22','門別':'36','盛岡':'10','水沢':'11','姫路':'28'};
const d=process.argv[2], invPath=process.argv[3];const read=n=>readFileSync(d+'/'+n,'utf8');const source1=read('pinned-make.txt'),source2=read('pinned-index.txt');
assert.equal(hashText(source1),'4acf59589a779c54795590447be799011248ecb2552b2119930dd5020672a2f2');assert.equal(hashText(source2),'c4085047230856af2d5da8e9fb04ac685d117ffac8c5a41eda2ce255cd37c0a8');
// Only the two exact pinned function slices are evaluated, never operator-supplied code.
const makeSupply=Function('guard','date','tm','hashText','canonical',source1.replace(/^export /,'')+'\nreturn makeSupply')(guard,date,tm,hashText,canonical);const itemSupplyIndex=Function('ok','codes',source2.replace(/^export /,'')+'\nreturn itemSupplyIndex')(ok,codes);
const input=JSON.parse(read('targets.json')),i=JSON.parse(readFileSync(invPath,'utf8')),inventory={rows:Array.isArray(i)?i:i.rows};assert.equal(inventory.rows.length,115);assert.equal(inventory.rows.filter(x=>x.direct===true||x.work16Status==='DIRECT_NOT_PUBLISHED').length,15);
const results=[];let checks=4;
for(const t of input){const x=integrateTarget(t,inventory,makeSupply,itemSupplyIndex);assert.equal(x.subjectItems.length,t.roster.length*115);assert.equal(x.summary.directSlots,t.roster.length*15);assert(x.index.rows.every(r=>r.judgment==='NOT_CERTIFIED'));assert(x.supply.archive.every(a=>!a.recordedFullFinishField));assert(x.supply.history.every(h=>h.event.split('-')[2]<t.target.raceDate.replaceAll('-','')));assert(x.supply.history.every(h=>!h.facts.popularity&&!h.facts.odds));assert.equal(x.digest,integrateTarget(t,inventory,makeSupply,itemSupplyIndex).digest);checks+=7;
 assert.throws(()=>integrateTarget({...t,roster:t.roster.slice(1)},inventory,makeSupply,itemSupplyIndex),/DENOMINATOR/);checks++;
 const late=structuredClone(t);late.roster[0].identityRoot.observedAt=t.target.post;assert.throws(()=>integrateTarget(late,inventory,makeSupply,itemSupplyIndex),/ROSTER_ID_OR_TIME/);checks++;
 const bad=structuredClone(t);bad.history[0].event=(t.target.circuit==='JRA'?'JRA':'NAR')+'-32-'+t.target.raceDate.replaceAll('-','')+'-01';const bx=integrateTarget(bad,inventory,makeSupply,itemSupplyIndex);assert(bx.held.some(z=>z.reason==='HISTORY_SCOPE_OR_ID'));checks++;
 results.push({summary:x.summary,digest:x.digest,conflicts:x.supply.conflicts.map(c=>({key:c.key,reason:c.reason,fact:c.fact})),perHorse:x.supply.roster.map(h=>({no:h.no,history:x.supply.history.filter(r=>r.currentNo===h.no).length,any:x.subjectItems.filter(r=>r.no===h.no&&r.eventCandidates.length).length,allListed:x.subjectItems.filter(r=>r.no===h.no&&r.allListedSameEvent.length).length}))});}
console.log(JSON.stringify({node:process.version,checks,results},null,2));

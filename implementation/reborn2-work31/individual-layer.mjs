// Work31: historical record integrity only. No score, publication or full-field certification.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const pins={'a.tsv':'58808aec19b576917dea31e25f9a41ab95e9b08cce663f8d8366ce167d87ec16','b.tsv':'9d370dca4258ab3df777809d7551923739955c337bc336e7cd4a791216b64726'};
const sha=b=>createHash('sha256').update(b).digest('hex');
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const time=s=>s.replace(' ','T').replace(/\+00$/,'+00:00');
const ordinal=s=>{assert(/^\d+$/.test(s));const n=+s;assert(n>=1&&n<=24);return n;};
const sec=s=>{if(s==='')return null;const m=/^(\d+):([0-5]\d\.\d)$/.exec(s);assert(m);return Math.round((60*+m[1]+ +m[2])*10)/10;};
const key=h=>[h.event,h.horseId,h.pastNo].join('|');
export function extendLocal(original,dir){
 const input=structuredClone(original),t=input.target;
 const audit={events:0,sourceRows:0,boundRows:0,unboundRows:0,newFacts:[],corroborated:[],held:[],missingClock:0,completeFields:0};
 if(t.circuit!=='LOCAL')return {input,audit};
 const cut=Date.parse(t.cutoff);assert(Number.isFinite(cut)&&cut<Date.parse(t.post));
 for(const [file,pin] of Object.entries(pins)){
  const b=readFileSync(join(dir,file));assert.equal(sha(b),pin);
  for(const line of b.toString('utf8').trimEnd().split('\n')){
   const [id,d,tr,r,at,source,dist,surface,going,nonfin,packed]=line.split('\t');assert.equal(line.split('\t').length,11);
   const event='NAR-32-'+d.replaceAll('-','')+'-'+r.padStart(2,'0');const witnesses=input.history.filter(h=>h.event===event);
   if(!witnesses.length)continue;
   assert(tr==='佐賀'&&d<t.raceDate&&source==='NAR_OFFICIAL_RACEMARK'&&nonfin==='0'&&Date.parse(time(at))<=cut&&!input.archive.some(a=>a.event===event));
   assert(/^\d+$/.test(dist)&&+dist>=800&&+dist<=3000&&surface==='ダート'&&['良','稍重','重','不良'].includes(going));
   const witnessSource=witnesses.flatMap(h=>Object.values(h.facts)).map(f=>f.root?.sourceRef).find(s=>typeof s==='string'&&s.includes('/RaceMarkTable?'))??Object.values(witnesses[0].facts)[0].root.sourceRef;
   const rows=[],seen=new Set(),places=new Set();audit.events++;
   for(const row of packed.split(';')){
    const [n,name,f,c]=row.split('|');assert.equal(row.split('|').length,4);const pastNo=ordinal(n),finish=ordinal(f),clock=sec(c);assert(name&& !seen.has(pastNo)&&!places.has(finish));seen.add(pastNo);places.add(finish);audit.sourceRows++;if(clock===null)audit.missingClock++;
    const matches=witnesses.filter(h=>h.pastNo===pastNo&&input.roster.some(z=>z.no===h.currentNo&&z.horseId===h.horseId&&z.name===name));
    assert(new Set(matches.map(key)).size<=1);const h=matches[0];const root={rowId:id,sourceRef:witnessSource,sourceRefSemantics:'EXISTING_EVENT_OR_CARD_WITNESS_LOCATOR_NOT_RESULT_HTTP_PROOF',sourceTable:'public.official_results',sourceKind:source,observedAt:time(at),createdAt:time(at),projectionSha:pin,event,pastNo,identityBasis:h?'EXISTING_ID_EVENT_PASTNO_AND_NAME_WITNESS':'NO_EXACT_ID_WITNESS',identityWitness:h?Object.values(h.facts)[0].root:null};
    const facts={};const values=[['finish',finish,'ordinal'],['clock',clock,'s'],['distance',+dist,'m'],['surface',surface,'literal'],['going',going,'literal']];
    for(const [k,value,unit] of values){if(value===null)continue;const prev=matches.flatMap(w=>w.facts[k]?[w.facts[k]]:[]);if(prev.some(p=>canon([p.value,p.unit])!==canon([value,unit]))){audit.held.push({event,pastNo,key:k,reason:'EXISTING_VALUE_OR_UNIT_CONFLICT',value,root});continue;}
     facts[k]={value,unit,root:{...root,sourceField:k==='clock'?'finishers.time':k==='finish'?'finishers.finish':'metadata.'+k},tier:'STORED_RESULT_EXACT_WITNESS_CANDIDATE'};
     if(h)(prev.length?audit.corroborated:audit.newFacts).push({event,pastNo,no:h.currentNo,horseId:h.horseId,key:k});
    }
    if(h)audit.boundRows++;else audit.unboundRows++;
    rows.push({event,pastNo,horseId:h?.horseId??null,status:'FINISHED',facts,root,name});
   }
   input.archive.push({event,rows,context:{},rawRowCount:rows.length,sourceRawRowCount:rows.length,recordedFullFinishField:false,explicitStarterClassification:false,reportedArchiveComplete:false,sourceLimit:'STORED_RESULT_ROWS_NOT_INDEPENDENT_STARTER_DENOMINATOR'});
  }
 }
 return {input,audit};
}
export function attachIndividual(supply,audit){
 const {digest,...base}=supply;assert.equal(sha(canon(base)),digest);assert.equal(supply.formalAdmission,false);assert.equal(supply.publicationAllowed,false);assert.equal(supply.persistenceAllowed,false);
 const accepted=[],held=[];for(const f of audit.newFacts){const h=supply.history.find(h=>h.event===f.event&&h.pastNo===f.pastNo&&h.horseId===f.horseId&&h.currentNo===f.no);(h?.facts[f.key]?accepted:held).push(f);}
 const packet={...base,individualSupplement:{schema:'WORK31_STORED_RESULT_WITNESS_1',...audit,acceptedNewFields:accepted,heldAfterIntegration:held,formal:false}};return {...packet,digest:sha(canon(packet))};
}

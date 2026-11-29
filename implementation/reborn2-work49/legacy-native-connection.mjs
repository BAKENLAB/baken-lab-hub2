// Work25: private native adapter for actual legacy-source projections. No authority promotion.
import assert from 'node:assert/strict';
import {adaptLegacyFacts} from './legacy-to-reborn2.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const [base,dir,inventoryPath]=process.argv.slice(2);
const sha=s=>createHash('sha256').update(s).digest('hex');
const read=(p,h)=>{const b=readFileSync(p);assert.equal(sha(b),h,p);return b.toString('utf8')};
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const guard=(v,m)=>{if(!v)throw Error(m)};const tm=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?Date.parse(x):null;const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const codes={'佐賀':'32','船橋':'19','園田':'27','高知':'31','大井':'20','川崎':'21','浦和':'18','名古屋':'24','笠松':'23','金沢':'22','門別':'36','盛岡':'10','水沢':'11','姫路':'28'};
read(base+'/common-target.mjs','d60ac76c378571a568da185e5932a52bf906e852ccad8a46b12025f6d20c2ab6');
const {integrateTarget}=await import(pathToFileURL(base+'/common-target.mjs').href);
const makeText=read(base+'/pinned-make.txt','4acf59589a779c54795590447be799011248ecb2552b2119930dd5020672a2f2');
const indexText=read(base+'/pinned-index.txt','c4085047230856af2d5da8e9fb04ac685d117ffac8c5a41eda2ce255cd37c0a8');
const make=Function('guard','date','tm','hashText','canonical',makeText.replace(/^export /,'')+'\nreturn makeSupply')(guard,date,tm,sha,canon);
const index=Function('ok','codes',indexText.replace(/^export /,'')+'\nreturn itemSupplyIndex')(guard,codes);
const targets=JSON.parse(read(base+'/targets.json','ab6d565d762afc38f3fe16867685f8a03e8dfa6d2afa9e953afc02fcb52a43a3'));
const inventory={rows:JSON.parse(read(inventoryPath,'4ce5687ee582caf92c2906920ded6e7aa3ecd18bbb6a7779805a55417abaa459'))};assert.equal(inventory.rows.length,115);
const pins={
 'saga5-peers.tsv':'1f4beffe290d192d80306cdeb5c276018f6f8856011a7ab45f72897a5a57e2ed',
 'saga8-peers.tsv':'1add96f50999082240f77f11c19c495f221ce253e2669f2b9526362d0074bfa0',
 'saga5-laps.tsv':'8a8f978097d813ce2a29e4823ca5cef7be28f04ea765efb114623e33938c34fc',
 'saga8-laps.tsv':'aeaf898ddc5b322c01234644a46608a99ed9d24c67124af670b2968e7a16a355',
 'jra-current.tsv':'28f4b7a78e55addf4ca31e8b8980f80be7c961551618196f45cece5e1358e295',
 'saga5-current.tsv':'3e6934e68de26449d67e72e1a4f0dce1c1e86671573f0dcd4ae4eb5a4583a74a'};
const lines=n=>read(dir+'/'+n,pins[n]).trimEnd().split('\n').map(s=>s.split('\t'));
const snaps={5:['c66d8b6a-fd27-407b-b750-6650d5ab4269','67d5ae4a8c358e4c53c19ac24711b8b5b1fbee3e2609ce946583875aaa6c03f2'],8:['f2274744-6506-49a3-9c85-329ca55c9cac','bef1927a54cb6c13b40472c381a0e0c1539d89ffb6b75104fc800f58921f48eb']};
const event=e=>'NAR-'+codes[e.track]+'-'+e.raceDate.replaceAll('-','')+'-'+String(e.raceNo).padStart(2,'0');
const source=e=>'https://www.keiba.go.jp/KeibaWeb/TodayRaceInfo/RaceMarkTable?k_babaCode='+codes[e.track]+'&k_raceDate='+e.raceDate.replaceAll('-','%2F')+'&k_raceNo='+e.raceNo;
const prior=(d,t)=>date(d)&&d<t.raceDate;
const before=(v,t)=>tm(v)!==null&&tm(v)<=tm(t.cutoff)&&tm(t.cutoff)<tm(t.post);
function localSupplement(input){
 const t=input.target;if(t.circuit!=='LOCAL')return {peers:[],laps:[]};
 const [snapshotId,digest]=snaps[t.raceNo];const prefix='saga'+t.raceNo;
 const seen=new Set(),linked=(e,no,at)=>input.history.some(h=>h.event===event(e)&&(no===null||h.currentNo===no)&&h.facts.positions?.root?.pin===snapshotId&&h.facts.positions?.root?.observedAt===at);
 const peers=lines(prefix+'-peers.tsv').map(([n,id,d,tr,r,fd,ft,fr,pf,ff,at,fa,ix])=>{
  const currentNo=Number(n),priorRace={raceDate:d,track:tr,raceNo:Number(r)},followupRace={raceDate:fd,track:ft,raceNo:Number(fr)};
  const k=[n,id,d,tr,r,fd,ft,fr].join('|');assert(!seen.has(k));seen.add(k);
  assert(input.roster.some(h=>h.no===currentNo&&h.horseId&&h.horseId!==id));assert(/^\d{11}$/.test(id)&&codes[tr]&&codes[ft]&&prior(d,t)&&prior(fd,t)&&d<fd&&before(at,t)&&before(fa,t));assert(linked(priorRace,currentNo,at)&&linked(followupRace,null,fa));assert([pf,ff].every(v=>Number.isInteger(+v)&&+v>0&&+v<=24));
  return {currentNo,peerId:id,priorRace,followupRace,priorFinish:+pf,followupFinish:+ff,root:{snapshotId,digest,index:+ix,sourceRef:source(priorRace),followupSourceRef:source(followupRace),observedAt:at,followupObservedAt:fa,projectionSha:pins[prefix+'-peers.tsv']},tier:'STORED_PEER_NOT_FULL_RESULT'};
 });
 const laps=lines(prefix+'-laps.tsv').map(([d,tr,r,seg,at,ix])=>{
  const e={raceDate:d,track:tr,raceNo:+r};assert(prior(d,t)&&codes[tr]&&before(at,t)&&linked(e,null,at));let end=0,sum=0;
  const segments=seg.split(',').map(s=>{const [from_m,to_m,seconds,distance_m,cumulative_seconds]=s.split(':').map(Number);assert.equal(from_m,end);assert(to_m>from_m&&distance_m===to_m-from_m&&seconds>0);end=to_m;sum+=seconds;assert(Math.abs(sum-cumulative_seconds)<0.051);return {from_m,to_m,seconds,distance_m,cumulative_seconds};});
  return {event:e,segments,root:{snapshotId,digest,index:+ix,sourceRef:source(e),observedAt:at,projectionSha:pins[prefix+'-laps.tsv']},tier:'STORED_RACE_LEVEL_LAP_ONLY'};
 });return {peers,laps};
}
function currentEvidence(input){
 const t=input.target,rows=new Map(input.roster.map(h=>[h.no,{}]));
 const put=(no,k,v,unit,root)=>{assert(rows.has(no)&&before(root.observedAt,t));if(v!==null&&v!==undefined&&v!=='')rows.get(no)[k]={value:v,unit,root,tier:'RECORDED_CURRENT_CANDIDATE_NOT_CERTIFIED'};};
 for(const h of input.roster)put(h.no,'current_date',t.raceDate,'date',h.identityRoot);
 if(t.circuit==='JRA'){
  const [head,...rs]=lines('jra-current.tsv');const [d,tr,r,_,cls,surface,dist,going,weather,turn,at,updated,post,count]=head;
  assert(d===t.raceDate&&tr===t.track&&+r===t.raceNo&&+count===input.roster.length&&rs.length===+count&&before(at,t)&&before(updated,t));
  const shared={pin:'17a04666-2932-4304-8eb3-5c54f5a61ec9',projectionSha:pins['jra-current.tsv'],observedAt:at,updatedAt:updated};
  const nums=new Set();for(const [n,rid,ref,draw,sex,kg,jockey,trainer,bw,delta,equipment,checked,up] of rs){const no=+n,h=input.roster.find(z=>z.no===no);assert(h&&!nums.has(no)&&h.identityRoot.rowId===rid&&h.identityRoot.sourceRef===ref&&before(checked,t)&&before(up,t));nums.add(no);
   const root={...shared,rowId:rid,sourceRef:ref,observedAt:checked,updatedAt:up};
   put(no,'current_distance',+dist,'m',shared);put(no,'current_class',cls,'class_literal',shared);put(no,'current_weight',+kg,'kg',root);put(no,'current_weight_body',+bw,'kg',root);put(no,'current_jockey',jockey,'name_literal_not_person_ID',root);put(no,'current_equipment',equipment,'literal_not_absence',root);
   // Current draw, age, delta and trainer remain named extra context; never use as past-run evidence.
   for(const [k,v,u] of [['current_draw_reported',+draw,'ordinal_unverified_origin'],['current_sex_age',sex,'literal'],['current_body_weight_delta',+delta,'kg'],['current_trainer_name',trainer,'name_literal_not_person_ID'],['current_surface',surface,'literal'],['current_going',going,'literal'],['current_direction',turn,'literal'],['current_weather',weather,'literal']])put(no,k,v,u,root);
  }
 }else if(t.raceNo===5){
  const [head,...rs]=lines('saga5-current.tsv');const [d,tr,r,name,cls,surface,dist,going,weather,turn,at,post,count]=head;assert(d===t.raceDate&&tr===t.track&&+r===t.raceNo&&+count===input.roster.length&&rs.length===+count&&before(at,t)&&tm(post)===tm(t.post));
  const nums=new Set();for(const [n,id,horse,jockey,kg,status] of rs){const no=+n,h=input.roster.find(z=>z.no===no);assert(h&&!nums.has(no)&&h.horseId===id&&h.name===horse&&h.status===status);nums.add(no);const root={...h.identityRoot,projectionSha:pins['saga5-current.tsv'],observedAt:at};put(no,'current_distance',+dist,'m',root);put(no,'current_weight',+kg,'kg',root);put(no,'current_jockey',jockey,'name_literal_not_person_ID',root);put(no,'current_class_literal_partial',name+' / '+cls,'literal_not_verified_class_level',root);for(const [k,v] of [['current_surface',surface],['current_going',going],['current_direction',turn],['current_weather',weather]])put(no,k,v,'literal',root);}
 }
 return rows;
}
const result=[];
for(const input of targets){
 const baseline=integrateTarget(input,inventory,make,index),local=localSupplement(input),current=currentEvidence(input);
 const reborn=adaptLegacyFacts({...input,local,current});
 assert.equal(reborn.formalAdmission,false);assert.equal(reborn.analysisAllowed,false);
 const actual=integrateTarget(input,inventory,p=>make({...p,local}),index);
 assert.equal(actual.summary.history,baseline.summary.history);assert.equal(actual.summary.conflicts,baseline.summary.conflicts);assert.equal(actual.summary.formal,0);assert.equal(actual.supply.local.peers.length,local.peers.length);
 const contextRows=actual.subjectItems.map(row=>{const evidence=current.get(row.no);const item=inventory.rows.find(i=>i.id===row.item);const currentKeys=item.inputs.filter(k=>evidence[k]);return {...row,currentKeys,currentEvidence:currentKeys.map(k=>({key:k,...evidence[k]})),missingAfterCurrent:row.missing.filter(k=>!currentKeys.includes(k)),formal:false};});
 const runContext=actual.index.rows.map(row=>{const evidence=current.get(row.currentNo);const keys=row.missing.filter(k=>evidence[k]);return {...row,currentKeys:keys,missingAfterCurrent:row.missing.filter(k=>!keys.includes(k))};});
 assert.equal(contextRows.length,input.roster.length*115);assert(contextRows.every(r=>!r.formal));assert.equal(actual.supply.archive.filter(a=>a.recordedFullFinishField).length,0);
 const perHorse=input.roster.map(h=>({no:h.no,history:actual.supply.history.filter(z=>z.currentNo===h.no).length,currentKeys:Object.keys(current.get(h.no)).length,candidateItems:contextRows.filter(z=>z.no===h.no&&(z.eventCandidates.length||z.currentKeys.length)).length,missingKeyCount:contextRows.filter(z=>z.no===h.no).reduce((n,z)=>n+z.missingAfterCurrent.length,0)}));
 result.push({rebornCandidateSummary:reborn.summary,scope:actual.summary.scope,baseline:baseline.summary,restored:actual.summary,peers:local.peers.length,laps:local.laps.length,currentRows:current.size,currentEvidenceCount:[...current.values()].reduce((n,r)=>n+Object.keys(r).length,0),subjectAnyWithCurrent:contextRows.filter(z=>z.eventCandidates.length||z.currentKeys.length).length,runAllListedWithCurrent:runContext.filter(z=>!z.missingAfterCurrent.length).length,perHorse,commonSupplyDigest:actual.digest,contextAuditDigest:sha(canon(contextRows)),formal:0});
}
console.log(JSON.stringify({schema:'WORK25_LEGACY_FIRST_NATIVE_RECEIPT_1',node:process.version,results:result,formalAdmission:false},null,2));

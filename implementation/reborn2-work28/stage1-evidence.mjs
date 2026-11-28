import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const sha=x=>createHash('sha256').update(canon(x)).digest('hex');
const forbidden=/^(?:lab(?:score|rank|mark|grade|eye)|(?:old|legacy|base|final|prediction|model)?(?:score|rank|mark|grade|decision)|odds|winodds|popularity|market|targetresult|targetoutcome|bets|betting|prediction|judgmentthreshold|scoreadjustment|scorebefore|scoreafter|rankbefore|rankafter)$/i;
const flags=new Set(['marketused','targetresultused','rankchanged','claimstarted','saveauthorized']);
const norm=k=>k.replace(/[^a-z0-9]/gi,'').toLowerCase();
export function assertMaterialBoundary(x){
 if(!x||typeof x!=='object')return;
 for(const [k,v] of Object.entries(x)){const n=norm(k);if(flags.has(n)){assert.equal(v,false,'FORBIDDEN_FLAG:'+k);continue;}assert(!forbidden.test(n),'FORBIDDEN_LEGACY_OR_MARKET:'+k);if(['sourceField','sourceColumn'].includes(k)&&typeof v==='string')assert(!forbidden.test(norm(v))&&!/単勝人気|オッズ|予想印|予想点/.test(v),'FORBIDDEN_SOURCE_FIELD');assertMaterialBoundary(v);}
}
// Minimal factual projections of public historical documents, not raw pages; retrieval after targets.
const docs={
 tokyo:{url:'https://www.jra.go.jp/keiba/thisweek/2026/0425_1/race.html',documentRaceDate:'2026-04-25',section:'course features',track:'東京',surface:'芝',distance_m:2400,firstCornerApprox_m:350,finalStraight_m:525.9,straightRise_m:2,straightRiseLength_m:160,limit:'approximate first corner; exact rail and whole-course elevation not certified'},
 saga:{url:'https://www.sagakeiba.net/raceinfo/course/',corroboration:'https://www.keiba.go.jp/dirtgraderace/2026/0212_sagakinen/introduction.html',historicalHeightReference:'https://www.keiba.go.jp/special-2020/place/saga/',track:'佐賀',direction:'右',loop_m:1100,straightTotal_m:250,straightToFinish_m:200,elevationRange_m:1,width_m:[19.2,24],limit:'general track geometry; exact first corner distance for 1400m not confirmed'},
 jraClass:{url:'https://www.jra.go.jp/keiba/program/2026/pdf/bangumi_ippan.pdf',section:'I.4(1),(3),(6)',year:2026,earnedPrizeUpperInclusiveJPY:{'1勝クラス':5000000,'2勝クラス':10000000,'3勝クラス':16000000},separateFlatAndObstacle:true,limit:'eligibility rule, not opponent quality; no individual accumulated prize or exceptions verified'},
 sagaClass:{url:'https://www.sagakeiba.net/wp-content/uploads/2026/04/2026bangumi_hensei.pdf',section:'第4 1(1) 格付, p3',version:'2026-04',fiscalYear:2026,programPrizeJPY:{A1:[10000000,null],A2:[6000000,10000000],B:[3000000,6000000],C1:[1500000,3000000],C2:[0,1500000]},range:'lower inclusive upper exclusive',limit:'age, transfer and deductions apply; not equivalent to JRA earned prize; no individual prize verified'},
 corners:{url:'https://www.jra.go.jp/datafile/seiseki/report/2026/2026-1sapporo1.pdf',page:5,event:'JRA-01-20260725-10',date:'2026-07-25',labels:[1,2,3,4],groups:[[[10],[11],[9],[5,8],[4],[7],[3,6],[1],[2]],[[10],[11],[9],[5,8],[4],[7],[6],[3,1],[2]],[[10,4],[9],[11,8],[5,7],[3,6,1],[2]],[[10],[11,4,9],[5,7,8],[3,6],[2],[1]]],finishOrder:[5,7,3,6,4,10,9,2,8,11,1],clocks:[162.5,162.1,161.4,161.9,161,161.6,161.2,162.2,162,161.9,162.2],limit:'official report gives group order, not exact intra-group order; stored ordinal must fall in group bounds; source retrieved retrospectively, no prestart capture proof'}
};
const observed='2026-11-29';
const bounds=(g,n)=>{let off=0;for(const a of g){if(a.includes(n))return [off+1,off+a.length];off+=a.length;}throw Error('NUMBER_NOT_IN_CORNER');};
export function attachEvidence(supply){
 assertMaterialBoundary(supply);const t=supply.target,refs=[],verified=[],exclusions=[];
 const add=(key,value,root,scope,horseNo=null,event=null,status='VERIFIED_RETROSPECTIVE_REFERENCE')=>refs.push({key,value,root,scope,horseNo,event,status,formal:false});
 if(t.circuit==='JRA'){
  const current=supply.current.byHorse[0].facts;assert.equal(t.track,'東京');assert.equal(current.current_distance.value,2400);assert.equal(current.current_surface.value,'芝');
  add('course_geometry',docs.tokyo,{sourceRef:docs.tokyo.url,retrievedDate:observed},'CURRENT_COURSE_PARTIAL');
  assert.equal(current.current_class.value,'2勝クラス');add('class_rule',docs.jraClass,{sourceRef:docs.jraClass.url,retrievedDate:observed},'CURRENT_JURISDICTION');
  const d=docs.corners,a=supply.archive.find(e=>e.event===d.event);assert(a&&a.rows.length===11&&a.reportedCount===11);assert(d.groups.every(g=>g.flat().length===11&&new Set(g.flat()).size===11));
  for(const row of a.rows){const n=row.pastNo;assert.equal(row.facts.finish.value,d.finishOrder.indexOf(n)+1);assert.equal(row.facts.clock.value,d.clocks[n-1]);const p=row.facts.ordinalUnlabeled.value;const b=d.groups.map(g=>bounds(g,n));assert(p.length===4&&p.every((v,i)=>v>=b[i][0]&&v<=b[i][1]));const h=supply.history.find(h=>h.event===d.event&&h.pastNo===n&&h.horseId===row.horseId);if(h){assert.deepEqual(h.facts.ordinalUnlabeled.value,p);for(const key of ['positions','labels'])verified.push({key,horseNo:h.currentNo,horseId:h.horseId,event:d.event,pastNo:n,value:key==='positions'?p:d.labels,root:{sourceRef:d.url,page:d.page,retrievedDate:observed,storedRoot:row.facts.ordinalUnlabeled.root,groupBounds:b},status:'CORROBORATED_RETROSPECTIVE_FACT',limit:d.limit});}}
  add('documented_finish_field',{count:11,storedRowCount:11,finishClockMatched:11,labeledGroupBoundsMatched:11},{sourceRef:d.url,page:d.page,retrievedDate:observed},'PRIOR_EVENT',null,d.event,'DOCUMENTED_FINISH_ROWS_NOT_STARTER_ID_CERTIFICATION');
  exclusions.push({event:'JRA-04-20260509-01',key:'flat_class_comparability',status:'NOT_APPLICABLE',reason:'obstacle class is separate from flat class under 2026 rule; original surface-axis conflict remains held'});
 }else{
  assert.equal(t.track,'佐賀');add('course_geometry',docs.saga,{sourceRef:docs.saga.url,retrievedDate:observed},'CURRENT_TRACK_PARTIAL');add('class_rule',docs.sagaClass,{sourceRef:docs.sagaClass.url,retrievedDate:observed},'CURRENT_JURISDICTION');
  for(const h of supply.history){const p=h.facts.positions,l=h.facts.labels;if(!p||!l)continue;if(p.tier!=='STORED_ID_BOUND_CORNER_NOT_ORIGINAL'||l.tier!=='STORED_ID_BOUND_CORNER_NOT_ORIGINAL'||p.root.pin!==l.root.pin||p.root.sourceRef!==l.root.sourceRef||p.value.length!==l.value.length)continue;if(Date.parse(p.root.observedAt)>Date.parse(t.cutoff))continue;for(const [key,f] of [['positions',p],['labels',l]])verified.push({key,horseNo:h.currentNo,horseId:h.horseId,event:h.event,pastNo:h.pastNo,value:f.value,root:f.root,status:'PINNED_STORED_FACT_NOT_ORIGINAL_REPLAY'});}
 }
 const {digest:old,...base}=supply;const packet={...base,stage1Evidence:{schema:'WORK28_FACT_STATUS_LAYER_1',verified,refs,exclusions,retrospectiveOnly:true,formal:false}};assertMaterialBoundary(packet);return {...packet,digest:sha(packet)};
}
export function auditEvidence(actual,inventory){
 const s=actual.supply,e=s.stage1Evidence,counts={},keyCounts={},slotRows=[];
 for(const r of actual.subjectItems){const item=inventory.rows.find(i=>i.id===r.item),h=s.current.byHorse.find(x=>x.no===r.no);const keys=item.inputs.map(key=>{
  const v=e.verified.filter(x=>x.horseNo===r.no&&x.key===key),refs=e.refs.filter(x=>x.key===key&&(x.horseNo===null||x.horseNo===r.no));
  if(v.length)return {key,status:'USABLE_SCOPED_FACT',evidence:v.map(x=>({event:x.event,pastNo:x.pastNo,sourceRef:x.root.sourceRef,status:x.status}))};
  if(refs.length)return {key,status:'VERIFIED_PARTIAL_REFERENCE',reason:'current course or jurisdiction fact only; remaining item-specific conditions unverified',evidence:refs.map(x=>({sourceRef:x.root.sourceRef,scope:x.scope}))};
  if(h.facts[key]||!r.missing.includes(key))return {key,status:'CANDIDATE_NOT_CERTIFIED',reason:'retained current or historical fact candidate; semantic sufficiency not promoted'};
  if(['jockeyRef','trainerRef','person_registration','person_results'].includes(key))return {key,status:'BLOCKED',reason:'authoritative person ID/result binding missing; stored JRA refs placeholders or blank, LOCAL IDs not validated'};
  if(key==='current_condition'&&s.target.circuit==='LOCAL'&&s.target.raceNo===8)return {key,status:'BLOCKED',reason:'remaining official_races field fetched after target post'};
  return {key,status:'NOT_ACQUIRED',reason:'no sufficient bound material in examined sources; publication/applicability unresolved'};
 });for(const k of keys)keyCounts[k.status]=(keyCounts[k.status]??0)+1;
 const direct=r.directMeasureStatus==='DIRECT_MEASUREMENT_NOT_PUBLISHED';const status=direct?'DIRECT_NOT_PUBLISHED_PER_FIXED_SPEC':keys.some(k=>k.status==='USABLE_SCOPED_FACT')?'HAS_USABLE_SCOPED_FACT':keys.some(k=>['VERIFIED_PARTIAL_REFERENCE','CANDIDATE_NOT_CERTIFIED'].includes(k.status))?'REFERENCE_OR_CANDIDATE_ONLY':'UNRESOLVED';counts[status]=(counts[status]??0)+1;slotRows.push({no:r.no,item:r.item,status,keys,formal:false});
 }
 assert.equal(slotRows.length,s.roster.length*115);return {counts,keyCounts,verifiedFacts:e.verified.length,refs:e.refs.length,exclusions:e.exclusions,slotRows,formal:false};
}

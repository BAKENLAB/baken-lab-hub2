// Work30: scoped factual reference material; retrospective, no formal admission.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const sha=x=>createHash('sha256').update(canon(x)).digest('hex');
const source=(url,section,edition)=>({url,section,edition,observedOn:'2026-11-29',historicalAvailability:'EDITION_OR_DATED_CONTEXT_NOT_PRESTART_CAPTURE',rightsStatus:'REUSE_AND_PUBLICATION_SCOPE_UNCONFIRMED'});
const tokyo=source('https://www.jra.go.jp/keiba/thisweek/2026/0425_1/race.html','東京・芝2400メートル','2026-04-25 race context');
const tokyoTable=source('https://www.jra.go.jp/facilities/race/tokyo/course/index.html','芝コースデータ','general facility reference, version not established');
const saga=source('https://www.sagakeiba.net/raceinfo/course/','コース情報','general facility reference, version not established');
const sagaCorroboration=source('https://www.keiba.go.jp/dirtgraderace/2026/0212_sagakinen/introduction.html','佐賀コース紹介','2026-02-12 race context');
const jraRule=source('https://www.jra.go.jp/keiba/program/2026/pdf/bangumi_ippan.pdf','I 4 (6), PDF page 4','2026 annual edition');
const sagaRule=source('https://www.sagakeiba.net/wp-content/uploads/2026/04/2026bangumi_hensei.pdf','第4 1(1), printed page 3 / PDF page 5','2026 fiscal-year edition');
const margin=source('https://www.jra.go.jp/kouza/yougo/ti_list.html','着差','general terminology, version not established');
const ids=['04','16','26','35','40','67','83','85','86','87','89','90','92','96'];
const status='SCOPED_REFERENCE_NOT_FORMAL_ITEM_EVIDENCE';
export function attachReference(supply){
 assert.equal(supply.formalAdmission,false);assert.equal(supply.publicationAllowed,false);assert.equal(supply.persistenceAllowed,false);
 const t=supply.target,refs=[],byHorse=[];assert(t.raceDate.startsWith('2026-'));
 const add=(key,scope,value,sources,limit)=>{const row={key,scope,value,sources,limit,status};refs.push({...row,id:sha(row)});return refs.at(-1).id;};
 let geometry,rule,marginId;
 if(t.circuit==='JRA'&&t.track==='東京'){
  const current=supply.current.byHorse;assert(current.every(h=>h.facts.current_distance?.value===2400&&h.facts.current_surface?.value==='芝'&&h.facts.current_direction?.value==='左'&&h.facts.current_class?.value==='2勝クラス'));
  geometry=add('course_geometry','CURRENT_COURSE_GENERAL',{track:'東京',surface:'芝',distanceM:2400,direction:'左',firstCornerApproxM:350,straightM:525.9,elevationRangeM:2.7,railVersion:null},[tokyo,tokyoTable],'Approximate first turn; rail setting and dated geometry revision unverified.');
  rule=add('class_rule','CURRENT_JRA_2026_GENERAL',{classLiteral:'2勝クラス',maxCollectedPrizeJPY:10000000,qualification:'general ceiling; individual eligibility and exceptions unverified'},[jraRule],'Annual edition; no proof of individual prize amount, amendments or actual opponent strength.');
  marginId=add('margin_semantics','JRA_GENERAL_DISPLAY_DEFINITION',{dimension:'distance between consecutive finishers',displayUnits:['nose','head','neck','horse lengths'],notWinnerTimeGap:true},[margin],'No assumption that stored margin column has verified display semantics; not an actual following-horse gap.');
 }else if(t.circuit==='LOCAL'&&t.track==='佐賀'){
  const current=supply.current.byHorse;const raceDistance=current.every(h=>h.facts.current_distance?.value===1400)?1400:null;
  geometry=add('course_geometry',raceDistance?'CURRENT_COURSE_PARTIAL':'VENUE_ONLY',{track:'佐賀',direction:'右',distanceM:raceDistance,circuitLengthM:1100,straightTotalM:250,straightToFinishM:200,elevationRangeM:1,firstCornerM:null},[saga,sagaCorroboration],'General venue facts only; distance-specific first turn and target layout not verified.');
  rule=add('class_rule','CURRENT_SAGA_2026_GENERAL',{basis:'program prize, adjusted under organizer rules',bandsJPY:{A1:{min:10000000},A2:{min:6000000,maxExclusive:10000000},B:{min:3000000,maxExclusive:6000000},C1:{min:1500000,maxExclusive:3000000},C2:{maxExclusive:1500000}}},[sagaRule],'Fiscal-year general thresholds; individual age/transfer adjustments and current class not independently verified.');
 }else throw Error('UNSUPPORTED_SCOPE');
 for(const h of supply.roster){const context=[geometry,rule];if(marginId&&supply.history.some(r=>r.currentNo===h.no&&r.facts.marginLiteral))context.push(marginId);byHorse.push({no:h.no,horseId:h.horseId,referenceIds:context});}
 const {digest,...old}=supply;const pack={...old,sourceContextSupplement:{schema:'WORK30_SCOPED_REFERENCE_1',references:refs,byHorse,formal:false}};assert.equal(sha(old),digest);return {...pack,digest:sha(pack)};
}
export function auditReference(actual,inventory){
 const s=actual.supply,layer=s.sourceContextSupplement;assert.equal(layer.byHorse.length,s.roster.length);
 const rows=[];for(const row of actual.subjectItems){const item=inventory.rows.find(i=>i.id===row.item),h=layer.byHorse.find(x=>x.no===row.no);assert(h);const refs=layer.references.filter(r=>h.referenceIds.includes(r.id)&&item.inputs.includes(r.key));rows.push({no:row.no,item:row.item,referenceKeys:refs.map(r=>r.key),referenceIds:refs.map(r=>r.id),formal:false});}
 assert.equal(rows.length,s.roster.length*115);
 return {references:layer.references,subjects:layer.byHorse.length,rows,priority:ids.map(id=>({id,subjectsWithReference:rows.filter(r=>r.item===id&&r.referenceKeys.length).length})),referenceSlotCount:rows.filter(r=>r.referenceKeys.length).length,formal:false};
}

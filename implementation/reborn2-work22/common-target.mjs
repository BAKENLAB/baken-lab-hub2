// Read-only stage1 material bridge. No grading, publication or authority promotion.
import {createHash} from 'node:crypto';
const check=(v,m)=>{if(!v)throw Error(m)};
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
export const digest=x=>createHash('sha256').update(canon(x)).digest('hex');
const tm=x=>typeof x==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(x)&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
const number=n=>Number.isInteger(n)&&n>=1&&n<=24;
const key=h=>[h.event,h.currentNo,h.horseId,h.pastNo].join('|');
const allowed=new Set(['date','track','distance','surface','direction','going','classLiteral','finish','clock','final600','ordinalUnlabeled','positions','labels','weight','bodyWeight','bodyWeightDelta','draw','marginLiteral','reportedWinnerGap','reportedMarginRaw','sire','dam','damsire','pedigreeLiteral','sex_age','cornerGroups','lap']);
const units={distance:['m'],clock:['s'],final600:['s'],weight:['kg'],bodyWeight:['kg'],bodyWeightDelta:['kg'],finish:['ordinal'],draw:['ordinal'],positions:['ordinal_sequence_labeled'],labels:['corner_labels'],ordinalUnlabeled:['ordinal_sequence_unlabeled'],cornerGroups:['group_index_not_ordinal'],lap:['s_race_level_200m_segments']};
function rootOK(r,cut){
 if(!r||typeof r!=='object')return false;
 const time=r.observedAt??r.availableBy;
 if(tm(time)===null||tm(time)>cut||['createdAt','updatedAt'].some(k=>r[k]!==undefined&&(tm(r[k])===null||tm(r[k])>cut)))return false;
 if(r.sourceKind==='OPERATOR_SUPPLIED_NAR_CSV')return /^[a-f0-9]{64}$/.test(r.zipSha256??'')&&typeof r.member==='string'&&Number.isInteger(r.line)&&r.line>=2&&typeof r.sourceColumn==='string';
 return typeof r.sourceRef==='string'&&(/^(https:\/\/www\.keiba\.go\.jp\/KeibaWeb\/TodayRaceInfo\/(DebaTable|RaceMarkTable)\?|\/JRADB\/access[US]\.html\?CNAME=)/.test(r.sourceRef))&&Boolean(r.pin||r.rowId||r.archiveRaceId);
}
function prior(e,t){const m=/^(JRA|NAR)-(\d{2})-(\d{8})-(\d{2})$/.exec(e??'');return m&&(t.circuit==='JRA'?m[1]==='JRA':m[1]==='NAR')&&m[3]<t.raceDate.replaceAll('-','');}
function normalize(k,f,cut){
 if(!allowed.has(k)||!f||f.value===null||f.value===undefined||f.value===''||!rootOK(f.root,cut)||typeof f.unit!=='string'||!f.unit)return null;
 if(units[k]&&!units[k].includes(f.unit))return null;
 if(['distance','clock','final600','weight','bodyWeight','finish','draw'].includes(k)&&(!Number.isFinite(f.value)||f.value<=0))return null;
 if(['finish','draw'].includes(k)&&!number(f.value))return null;
 if(['positions','labels','ordinalUnlabeled'].includes(k)&&(!Array.isArray(f.value)||!f.value.length||!f.value.every(number)))return null;
 if(k==='date'&&f.unit==='YYYYMMDD'&&/^\d{8}$/.test(f.value))return {...f,value:f.value.slice(0,4)+'-'+f.value.slice(4,6)+'-'+f.value.slice(6),unit:'date'};
 return f;
}
export function integrateTarget({target:t,roster,history,archive=[],sourceConflicts=[]},inventory,makeSupply,itemSupplyIndex){
 const cut=tm(t.cutoff),post=tm(t.post);check(cut!==null&&post!==null&&cut<post&&/^\d{4}-\d{2}-\d{2}$/.test(t.raceDate)&&['JRA','LOCAL'].includes(t.circuit),'TARGET');
 check(Number.isInteger(t.expectedCount)&&t.expectedCount>0&&roster.length===t.expectedCount&&new Set(roster.map(h=>h.no)).size===roster.length,'DENOMINATOR');
 const ids=roster.filter(h=>h.horseId).map(h=>h.horseId),idPattern=t.circuit==='JRA'?/^\d{10}$/:/^\d{11}$/;
 check(new Set(ids).size===ids.length&&roster.every(h=>number(h.no)&&['ACTIVE','CANCELLED','EXCLUDED','UNKNOWN'].includes(h.status)&&(!h.horseId||(idPattern.test(h.horseId)&&rootOK(h.identityRoot,cut)))),'ROSTER_ID_OR_TIME');
 const byNo=new Map(roster.map(h=>[h.no,h])),byKey=new Map(),eventIDs=new Map(),held=[],conflicts=[...sourceConflicts],cancelled=[];
 const add=(h,source)=>{
  if(!prior(h.event,t)||!number(h.pastNo)||!h.horseId||byNo.get(h.currentNo)?.horseId!==h.horseId){held.push({event:h.event,currentNo:h.currentNo,reason:'HISTORY_SCOPE_OR_ID'});return;}
  const idKey=h.event+'|'+h.horseId,noKey=h.event+'|'+h.pastNo;
  check(!eventIDs.has(idKey)||eventIDs.get(idKey)===h.pastNo,'SAME_ID_TWO_PAST_NUMBERS');check(!eventIDs.has(noKey)||eventIDs.get(noKey)===h.horseId,'SAME_PAST_NUMBER_TWO_IDS');eventIDs.set(idKey,h.pastNo);eventIDs.set(noKey,h.horseId);
  const k=key(h);if(!byKey.has(k))byKey.set(k,{event:h.event,horseId:h.horseId,currentNo:h.currentNo,pastNo:h.pastNo,statuses:new Set(),facts:new Map()});const v=byKey.get(k);if(h.status&&h.status!=='UNKNOWN')v.statuses.add(h.status);
  for(const [name,f] of Object.entries(h.facts??{})){const n=normalize(name,f,cut);if(!n){held.push({key:k,fact:name,reason:'VALUE_UNIT_SOURCE_TIME_HELD'});continue;}if(!v.facts.has(name))v.facts.set(name,[]);v.facts.get(name).push({...n,sourceView:source});}
 };
 for(const h of history)add(h,'HISTORY');
 const safeArchive=[],archiveRows=[];const eventSet=new Set();
 for(const a of archive){
  check(prior(a.event,t)&&!eventSet.has(a.event),'ARCHIVE_SCOPE');eventSet.add(a.event);
  check(Number.isInteger(a.rawRowCount)&&a.rows.length===a.rawRowCount&&new Set(a.rows.map(h=>h.pastNo)).size===a.rows.length&&a.rows.every(h=>h.event===a.event&&number(h.pastNo)),'ARCHIVE_DENOMINATOR');
  const aa=a.rows.filter(h=>h.horseId).map(h=>h.horseId);check(new Set(aa).size===aa.length&&aa.every(i=>idPattern.test(i)),'ARCHIVE_IDS');
  const cleaned=[];for(const h of a.rows){const facts=Object.fromEntries(Object.entries(h.facts??{}).flatMap(([k,v])=>{const f=normalize(k,v,cut);return f?[[k,f]]:[]}));const row={...h,facts,root:h.root??Object.values(facts)[0]?.root??null};cleaned.push(row);
   const same=history.filter(z=>z.event===h.event&&z.pastNo===h.pastNo&&z.horseId&&z.horseId===h.horseId);if(same.length){const cur=same[0].currentNo;add({...row,currentNo:cur},'ARCHIVE_EXACT_ROW');}
  }
  const context=Object.fromEntries(Object.entries(a.context??{}).flatMap(([k,v])=>{const f=normalize(k,v,cut);return f?[[k,f]]:[]}));
  for(const h of history.filter(h=>h.event===a.event))add({...h,facts:context,status:'UNKNOWN'},'ARCHIVE_CONTEXT');
  archiveRows.push(...cleaned);safeArchive.push({...a,rows:cleaned.filter(h=>h.horseId),unboundRows:cleaned.filter(h=>!h.horseId),context:{},recordedFullFinishField:false,explicitStarterClassification:false,sourceContext:context});
 }
 const out=[],blocked=new Map();
 for(const [k,v] of byKey){const bad=new Set();blocked.set(k,bad);
  if(v.statuses.size>1){conflicts.push({key:k,reason:'STATUS_CONFLICT',statuses:[...v.statuses]});held.push({key:k,reason:'STATUS_CONFLICT'});for(const n of v.facts.keys())bad.add(n);}
  const facts={};for(const [name,list] of v.facts){if(new Set(list.map(f=>canon([f.value,f.unit]))).size>1){bad.add(name);conflicts.push({key:k,fact:name,reason:'SOURCE_VALUE_OR_UNIT_CONFLICT',evidence:list});}else facts[name]={...list[0],corroboratingRoots:list.map(f=>f.root)};}
  if(facts.positions&&facts.ordinalUnlabeled&&canon(facts.positions.value)!==canon(facts.ordinalUnlabeled.value)){for(const n of ['positions','labels','ordinalUnlabeled'])bad.add(n);conflicts.push({key:k,reason:'LABELLED_UNLABELLED_ORDINAL_CONFLICT',evidence:[facts.positions,facts.ordinalUnlabeled]});}
  for(const n of bad)delete facts[n];const status=v.statuses.size===1?[...v.statuses][0]:'UNKNOWN';const row={event:v.event,horseId:v.horseId,currentNo:v.currentNo,pastNo:v.pastNo,status,facts};
  if(['CANCELLED','EXCLUDED'].includes(status)){cancelled.push(row);continue;}out.push(row);
 }
 // The older index also consults own archive rows. Suppress keys held for that subject there as well.
 for(const e of safeArchive)for(const h of e.rows){const z=roster.find(x=>x.horseId===h.horseId);if(z){const bad=blocked.get(key({...h,currentNo:z.no}));for(const k of bad??[])delete h.facts[k];}}
 const supply=makeSupply({target:t,roster,history:out,archive:safeArchive,cancelled,conflicts});
 const idx=itemSupplyIndex(inventory,supply);check(idx.rows.length===out.length*115,'INDEX_COUNT');
 const subjectItems=[];for(const h of roster)for(const i of inventory.rows){const rr=idx.rows.filter(z=>z.currentNo===h.no&&z.item===i.id),any=rr.filter(z=>z.available.length>0),all=rr.filter(z=>z.missing.length===0);subjectItems.push({no:h.no,horseId:h.horseId,item:i.id,directMeasureStatus:(i.work16Status==='DIRECT_NOT_PUBLISHED'||(i.work16Status===undefined&&i.direct===true))?'DIRECT_MEASUREMENT_NOT_PUBLISHED':'NOT_A_DIRECT_MEASUREMENT_LIMIT',eventCandidates:any.map(z=>z.event),allListedSameEvent:all.map(z=>z.event),missing:rr.length?i.inputs.filter(k=>!rr.some(z=>z.available.some(f=>f.key===k))):i.inputs,reason:rr.length?'PER_EVENT_CANDIDATE_ONLY':'NO_BOUND_HISTORY',formal:false});}
 const summary={scope:t.track+' '+t.raceNo+'R '+t.raceDate,roster:roster.length,idBound:ids.length,history:out.length,cancelled:cancelled.length,archiveEvents:archive.length,archiveRows:archiveRows.length,archiveBound:archiveRows.filter(r=>r.horseId).length,fullFields:0,conflicts:conflicts.length,held:held.length,subjectSlots:subjectItems.length,directSlots:subjectItems.filter(x=>x.directMeasureStatus==='DIRECT_MEASUREMENT_NOT_PUBLISHED').length,subjectAny:subjectItems.filter(x=>x.eventCandidates.length).length,subjectAllListed:subjectItems.filter(x=>x.allListedSameEvent.length).length,runSlots:idx.rows.length,runAny:idx.rows.filter(x=>x.available.length).length,runAllListed:idx.rows.filter(x=>!x.missing.length).length,formal:0};
 return {supply,index:idx,subjectItems,held,summary,digest:digest({supply,subjectItems,held}),formalAdmission:false};
}

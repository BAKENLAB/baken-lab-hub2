// Stage1 read-only legacy restoration. This module does not authorize acquisition or ranking.
export function numeric(raw,min,max,integer=false){
 if(raw===null||raw===undefined||typeof raw==='boolean'||!['number','string'].includes(typeof raw))return null;
 if(typeof raw==='string'&&!/^[+-]?\d+(?:\.\d+)?$/.test(raw.trim()))return null;
 const n=Number(raw);return Number.isFinite(n)&&n>=min&&n<=max&&(!integer||Number.isInteger(n))?n:null;
}
const iso=s=>typeof s==='string'?s.replace(' ','T').replace(/\+00$/,'+00:00'):s;
const clock=s=>{const m=typeof s==='string'?/^(\d+):([0-5]\d(?:\.\d+)?)$/.exec(s):null;return m?numeric(Number(m[1])*60+Number(m[2]),20,1200):null};
const position=s=>{const a=Array.isArray(s)?s:typeof s==='string'&&s.trim()?s.trim().split(/\s+/):[];const n=a.map(v=>numeric(v,1,24,true));return n.length&&n.every(v=>v!==null)?n:null};
const units={finish:'ordinal',draw:'ordinal',clock:'s',final600:'s',distance:'m',weight:'kg',bodyWeight:'kg',bodyWeightDelta:'kg',ordinalUnlabeled:'ordinal_sequence_unlabeled',date:'date',reportedMarginRaw:'s_stored_label_semantics_held'};
const nums={finish:[1,24,true],draw:[1,8,true],final600:[20,90],distance:[600,5000,true],weight:[40,80],bodyWeight:[250,800,true],bodyWeightDelta:[-100,100,true],reportedMarginRaw:[0,300]};
const literals=new Set(['track','surface','direction','going','classLiteral','marginLiteral','sex_age']);
function factMap(f,root){
 const out={};for(const [old,x] of Object.entries(f??{})){
  const k=old==='reportedWinnerGap'?'reportedMarginRaw':old;let v=x.value;
  if(k==='clock')v=clock(v);else if(k==='ordinalUnlabeled')v=position(v);else if(nums[k])v=numeric(v,...nums[k]);else if(!literals.has(k)&&k!=='date')continue;
  if(v===null||v===undefined||v==='')continue;
  out[k]={value:v,unit:units[k]??'literal',root:{...root,sourceField:x.sourceField??old},tier:x.tier??'STORED_LEGACY_CANDIDATE'};
 }return out;
}
export function restoreJra({target,liveRows,archiveEvents},adaptJraHistory,bindJraArchive){
 const historyInput={targetDate:target.raceDate,cutoff:target.cutoff,post:target.post,rows:liveRows.flatMap(h=>(h.past_runs??[]).map((run,index)=>({currentNo:h.horse_no,horseRef:h.horse_ref,checkedAt:iso(h.source_checked_at),updatedAt:iso(h.updated_at),rowId:h.id,index,run})))};
 const history=adaptJraHistory(historyInput),bound=bindJraArchive({targetDate:target.raceDate,cutoff:target.cutoff,events:archiveEvents},history);
 const roster=liveRows.map(h=>({no:h.horse_no,horseId:/^\/JRADB\/accessU\.html\?CNAME=pw01dud(?:00|10)(\d{10})\/[0-9A-Fa-f]{2}$/.exec(h.horse_ref??'')?.[1]??null,name:h.horse_name,status:'UNKNOWN',identityRoot:{rowId:h.id,sourceRef:h.horse_ref,observedAt:iso(h.source_checked_at),updatedAt:iso(h.updated_at)}}));
 const hs=history.accepted.map(h=>{const root={...Object.values(h.facts)[0]?.root,observedAt:iso(Object.values(h.facts)[0]?.root?.observedAt)};const facts=factMap(h.facts,root);return {event:h.event,currentNo:h.currentNo,horseId:h.horseId,pastNo:h.pastNo,status:facts.finish?'FINISHED':'UNKNOWN',facts};});
 const held=[],refs=[];let lapCount=0;
 const archive=bound.events.map(e=>{
  const raw=archiveEvents.find(x=>x.id===Object.values(e.context)[0]?.root.archiveRaceId)||archiveEvents.find(x=>e.rows.some(h=>h.root.archiveRaceId===x.id));
  if(!raw)throw Error('ARCHIVE_SOURCE_MISSING');
  const sourceRef='/JRADB/accessS.html?CNAME='+raw.source_ref;
  const rows=e.rows.map(h=>{
   const original=raw.rows.find(x=>x.id===h.root.rowId);if(!original)throw Error('ARCHIVE_ROW_SOURCE_MISSING');
   const root={...h.root,sourceRef,observedAt:iso(h.root.observedAt),updatedAt:iso(original.updated_at),createdAt:iso(original.created_at)};
   const facts=factMap(h.facts,root);for(const key of ['jockeyRef','trainerRef','equipment'])if(h.facts[key])refs.push({event:e.event,horseId:h.horseId,pastNo:h.pastNo,key,value:h.facts[key].value,root:{...root,sourceField:h.facts[key].sourceField},status:'REFERENCE_LITERAL_NOT_PERSON_CERTIFIED'});
   return {event:e.event,horseId:h.horseId,pastNo:h.pastNo,status:facts.finish?'FINISHED':'UNKNOWN',facts,root};
  });
  held.push(...e.unboundRows.map(h=>({...h,event:e.event})));
  const root={event:e.event,sourceRef,archiveRaceId:raw.id,observedAt:iso(raw.source_checked_at),updatedAt:iso(raw.updated_at),createdAt:iso(raw.created_at)};
  const context=factMap(e.context,root);const values=typeof raw.halon_times==='string'?raw.halon_times.split(/\s*-\s*/).map(v=>numeric(v,3,40)):[];
  const winners=rows.filter(h=>h.facts.finish?.value===1),winner=winners.length===1?winners[0].facts.clock?.value:null;
  if(values.length&&values.every(v=>v!==null)&&values.length===raw.distance/200&&winner!=null&&Math.abs(values.reduce((s,v)=>s+v,0)-winner)<0.051){
   context.lap={value:values,unit:'s_race_level_200m_segments',root:{...root,sourceField:'halon_times'},tier:'STORED_RACE_LEVEL_LAP_RECONCILED'};lapCount++;
  }else if(raw.halon_times)held.push({event:e.event,reason:'LAP_NOT_RECONCILED_OR_WINNER_UNBOUND'});
  return {event:e.event,rows,context,rawRowCount:rows.length,sourceRawRowCount:e.rawRowCount,sourceHeldRows:e.unboundRows,recordedFullFinishField:false,explicitStarterClassification:false,reportedCount:raw.field_size,reportedArchiveComplete:raw.archive_complete};
 });
 return {target,roster,history:hs,archive,sourceConflicts:[],legacyAudit:{rawRows:archiveEvents.reduce((s,e)=>s+e.rows.length,0),accepted:archive.reduce((s,e)=>s+e.rows.length,0),heldRows:bound.events.reduce((s,e)=>s+e.unboundRows.length,0),exactOwn:bound.own.length,lapCount,historyHeld:history.held,archiveHeld:bound.held,held,refs,formal:false}};
}

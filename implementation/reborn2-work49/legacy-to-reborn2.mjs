// Work49: private, pure adapter from the existing Work22/25 legacy fact ABI.
// No network, filesystem, database, CLAIM, persistence, prediction or permission grant.
// Call only within an already authorized source-use scope. Not a new source admission.
import {digest,projectWork33} from '../reborn2-pilot/work33-typed-projection.mjs';
const arr=x=>Array.isArray(x)?x:[];
const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o??{},k)&&o[k]!==undefined).map(k=>[k,o[k]]));
const fields='date track distance surface direction going classLiteral finish clock final600 ordinalUnlabeled positions labels weight bodyWeight bodyWeightDelta draw marginLiteral reportedWinnerGap reportedMarginRaw sire dam damsire pedigreeLiteral sex_age cornerGroups lap equipment'.split(' ');
const raceFields='date track distance surface direction going classLiteral lap'.split(' ');
const currentRace='current_date current_distance current_class current_class_literal_partial current_surface current_going current_direction current_weather'.split(' ');
const currentRunner='current_weight current_weight_body current_jockey current_equipment current_draw_reported current_sex_age current_body_weight_delta current_trainer_name'.split(' ');
const factKeys='value unit root tier sourceField sourceView corroboratingRoots'.split(' ');
const targetKeys='circuit track raceDate raceNo post cutoff expectedCount rosterTier'.split(' ');
const rosterKeys='no horseId name status identityRoot tier'.split(' ');
const runKeys='event horseId currentNo pastNo status'.split(' ');
const archiveKeys='event horseId pastNo status root name identityWitness tier'.split(' ');
const supplementary=()=>({schema:'WORK31_STORED_RESULT_WITNESS_1',events:0,sourceRows:0,boundRows:0,unboundRows:0,newFacts:[],corroborated:[],held:[],missingClock:0,completeFields:0,acceptedNewFields:[],heldAfterIntegration:[],formal:false});
const seal=b=>({...b,digest:digest(b)});
const clone=x=>structuredClone(x);
const fail=m=>{throw Error(m)};
const same=(a,b)=>digest(a)===digest(b);
const validObject=x=>x&&typeof x==='object'&&!Array.isArray(x);
// Each candidate fact is checked by the actual fixed Codex34 typed projector.
// This is validation of the wire format, not verification of source rights.
export function adaptLegacyFacts(input){
 if(!validObject(input)||!Array.isArray(input.roster)||!Array.isArray(input.history))fail('LEGACY_WORK22_INPUT_REQUIRED');
 const target=pick(input.target,targetKeys);
 const roster=input.roster.map(h=>pick(h,rosterKeys));
 const ct=pick(target,['circuit','raceDate','track','raceNo']);
 const shell={schema:'REBORN2_STAGE1_STORED_FACT_SUPPLY_1',scope:'PRIVATE_PARTIAL_CANDIDATE_NOT_NATIVE',target,roster,history:[],archive:[],local:{peers:[],laps:[]},cancelled:[],conflicts:[],held:[],formalAdmission:false,publicationAllowed:false,persistenceAllowed:false,current:{schema:'STAGE1_CURRENT_CONTEXT_CANDIDATE_1',byHorse:roster.map(h=>({no:h.no,horseId:h.horseId,facts:{}})),held:[],formal:false},reference:{schema:'STAGE1_REFERENCE_CANDIDATE_1',rows:[],relations:[],classAudit:[],archiveAudit:null,formal:false},sourceContextSupplement:{schema:'WORK30_SCOPED_REFERENCE_1',references:[],byHorse:roster.map(h=>({no:h.no,horseId:h.horseId,referenceIds:[]})),formal:false},individualSupplement:supplementary(),work32IndividualSupplement:supplementary(),work33IndividualSupplement:{...supplementary(),heldEvents:[]}};
 // Identity/target boundary is structural. Never invent a roster or count.
 projectWork33(seal(shell));
 const held=[], conflictKeys=new Set(), conflictValues=new Map(), accepted=[];
 const hold=(path,reason)=>held.push({path,reason});
 const validate=(path,mutate)=>{try{const b=clone(shell);mutate(b);projectWork33(seal(b));return true;}catch{hold(path,'FIXED_CODEX34_VALIDATION_HELD');return false;}};
 const rowKey=h=>[h.event,h.horseId,h.pastNo].join('|');
 const candidates=new Map();
 function cleanFacts(fs,allowed,path,probe,owner){
  const out={};
  for(const k of allowed){
   if(!Object.hasOwn(fs??{},k)){hold(path+'.'+k,'NOT_SUPPLIED');continue;}
   const v=fs[k];if(!validObject(v)||v.value===null||v.value===undefined||v.value===''){hold(path+'.'+k,'MISSING_VALUE');continue;}
   const f=pick(v,factKeys);if(owner){f.scope=currentRace.includes(k)?'CURRENT_RACE':'CURRENT_RUNNER';f.horseId=f.scope==='CURRENT_RACE'?null:owner;f.target=ct;if((Object.hasOwn(v,'scope')&&v.scope!==f.scope)||(Object.hasOwn(v,'horseId')&&v.horseId!==f.horseId)||(Object.hasOwn(v,'target')&&!same(v.target,ct))){hold(path+'.'+k,'CURRENT_SOURCE_SCOPE_CONFLICT');continue;}}
   if(validate(path+'.'+k,b=>probe(b,{[k]:f})))out[k]=f;
  }
  return out;
 }
 // Conflicting identity mappings invalidate only the affected historical event.
 const aliases=new Map(),badEvents=new Set();
 const identities=[...input.history,...arr(input.cancelled),...arr(input.archive).flatMap(a=>arr(a.rows))];
 for(const h of identities){if(!h?.horseId)continue;for(const [k,v] of [[h.event+'|H|'+h.horseId,h.pastNo],[h.event+'|N|'+h.pastNo,h.horseId]]){if(aliases.has(k)&&aliases.get(k)!==v)badEvents.add(h.event);aliases.set(k,v);}}
 for(const event of badEvents)hold('event:'+event,'HISTORICAL_IDENTITY_CONFLICT');
 function register(h,path,base,archive){
  const key=rowKey(h),facts=base.facts;
  const group=candidates.get(key)??[];group.push({base,path,archive});candidates.set(key,group);
  for(const [k,f] of Object.entries(facts)){
   const g=raceFields.includes(k)?h.event+'|EVENT|'+k:key+'|'+k;
   const prev=conflictValues.get(g);if(prev&&!same([prev.value,prev.unit],[f.value,f.unit]))conflictKeys.add(g);
   else if(!prev)conflictValues.set(g,f);
   accepted.push({group:g,base,key:k,path:path+'.'+k});
  }
 }
 for(const [i,h] of [...input.history,...arr(input.cancelled)].entries()){
  const path='history.'+i;if(badEvents.has(h.event))continue;
  const base={...pick(h,runKeys),facts:{}};
  const list=['CANCELLED','EXCLUDED'].includes(base.status)?'cancelled':'history';
  if(!validate(path,b=>b[list].push(base)))continue;
  base.facts=cleanFacts(h.facts,fields,path+'.facts',(b,f)=>b[list].push({...base,facts:f}));
  register(h,path,base,false);
 }
 const archives=new Map();
 for(const [i,a] of arr(input.archive).entries()){
  const path='archive.'+i;if(badEvents.has(a.event))continue;
  if(archives.has(a.event)){hold(path,'DUPLICATE_ARCHIVE_EVENT_HELD');badEvents.add(a.event);continue;}
  const base={event:a.event,rows:[],unboundRows:[],context:{},sourceContext:{},rawRowCount:0,recordedFullFinishField:false,explicitStarterClassification:false};
  if(!validate(path,b=>b.archive.push(base)))continue;
  for(const [k,fs] of [['context',a.context],['sourceContext',a.sourceContext]]){
   base[k]=cleanFacts(fs,raceFields,path+'.'+k,(b,f)=>b.archive.push({...base,rows:[],rawRowCount:0,context:k==='context'?f:{},sourceContext:k==='sourceContext'?f:{}}));
   for(const [field,f] of Object.entries(base[k])){const g=a.event+'|EVENT|'+field,prev=conflictValues.get(g);if(prev&&!same([prev.value,prev.unit],[f.value,f.unit]))conflictKeys.add(g);else if(!prev)conflictValues.set(g,f);accepted.push({group:g,base:{facts:base[k]},key:field,path:path+'.'+k+'.'+field});}
  }
  for(const [j,h] of arr(a.rows).entries()){
   const p=path+'.rows.'+j;if(!h?.horseId){hold(p,'UNBOUND_HORSE_ID');continue;}
   const row={...pick(h,archiveKeys),facts:{}};
   const probe=(b,f)=>b.archive.push({...base,context:{},sourceContext:{},rows:[{...row,facts:f}],rawRowCount:1});
   if(!validate(p,b=>probe(b,{})))continue;
   row.facts=cleanFacts(h.facts,fields,p+'.facts',probe);
   register(h,p,row,true);base.rows.push(row);
  }
  for(const [j] of arr(a.unboundRows).entries())hold(path+'.unboundRows.'+j,'UNBOUND_HORSE_ID');
  archives.set(a.event,base);
 }
 // Preserve prior explicit source conflicts: do not reintroduce alternatives.
 for(const [i,c] of [...arr(input.sourceConflicts),...arr(input.conflicts)].entries()){
  const path='sourceConflicts.'+i;
  if(validate(path,b=>b.conflicts.push(c))){shell.conflicts.push(clone(c));}
  else {const event=c?.event??(typeof c?.key==='string'?c.key.split('|')[0]:null);if(!event)fail('UNSCOPED_SOURCE_CONFLICT');badEvents.add(event);}
 }
 // Any conflicting status blocks performance for that identity, not other horses.
 for(const [key,group] of candidates){
  const statuses=new Set(group.map(g=>g.base.status).filter(s=>s!=='UNKNOWN'));
  if(statuses.size>1){for(const g of group){g.blocked=true;hold(g.path,'STATUS_CONFLICT');}continue;}
  const known=[...statuses][0];if(['CANCELLED','EXCLUDED','DID_NOT_FINISH','DISQUALIFIED'].includes(known)){for(const g of group)if(g.base.status!==known){g.blocked=true;hold(g.path,'NONPERFORMANCE_STATUS_ELSEWHERE');}}
  const combined={};for(const g of group)for(const k of ['positions','ordinalUnlabeled'])if(g.base.facts[k])combined[k]=g.base.facts[k].value;
  if(combined.positions&&combined.ordinalUnlabeled&&!same(combined.positions,combined.ordinalUnlabeled))for(const k of ['positions','labels','ordinalUnlabeled'])conflictKeys.add(key+'|'+k);
 }
 for(const a of accepted)if(conflictKeys.has(a.group)){delete a.base.facts[a.key];hold(a.path,'CONFLICTING_VALUE_HELD');}
 // Merge duplicate own records; preserve independent identical witnesses.
 const merge=(a,b)=>{for(const [k,f] of Object.entries(b.facts)){const old=a.facts[k];if(!old)a.facts[k]=f;else if(same([old.value,old.unit],[f.value,f.unit]))old.corroboratingRoots=[...new Map([old.root,...arr(old.corroboratingRoots),f.root,...arr(f.corroboratingRoots)].map(r=>[digest(r),r])).values()];}if(a.status==='UNKNOWN')a.status=b.status;return a;};
 for(const [,group] of candidates){
  const live=group.filter(g=>!g.blocked&&!badEvents.has(g.base.event)),own=live.filter(g=>!g.archive);
  if(own.length){const x=own.map(g=>g.base).reduce(merge);shell[['CANCELLED','EXCLUDED'].includes(x.status)?'cancelled':'history'].push(x);}
  const arc=live.filter(g=>g.archive);if(arc.length>1){for(const g of arc)g.blocked=true;hold(arc[0].path,'DUPLICATE_ARCHIVE_ROW_HELD');}
 }
 for(const [event,a] of archives){if(badEvents.has(event))continue;a.rows=a.rows.filter(r=>candidates.get(rowKey(r))?.some(g=>g.base===r&&!g.blocked));a.rawRowCount=a.rows.length;shell.archive.push(a);}
 // Current facts already returned by Work25 currentEvidence (Map) or Work33 current.byHorse.
 const current=input.current instanceof Map?[...input.current].map(([no,facts])=>({no,facts})):arr(input.current?.byHorse);
 const currentGroups=new Map();
 for(const r of roster)if(!current.some(h=>h.no===r.no))for(const k of [...currentRace,...currentRunner])hold('current.no'+r.no+'.'+k,'NOT_SUPPLIED');
 for(const [i,h] of current.entries()){
  const row=shell.current.byHorse.find(r=>r.no===h.no);
  if(!row||(h.horseId!==undefined&&h.horseId!==row.horseId)){hold('current.'+i,'CURRENT_IDENTITY_HELD');continue;}
  const f=cleanFacts(h.facts,[...currentRace,...currentRunner],'current.'+i,(b,v)=>{b.current.byHorse.find(r=>r.no===h.no).facts=v;},row.horseId);
  for(const [k,v] of Object.entries(f)){const key=(currentRace.includes(k)?'EVENT':row.horseId)+'|'+k;const group=currentGroups.get(key)??[];group.push({row,k,v});currentGroups.set(key,group);}
 }
 for(const [key,group] of currentGroups){if(new Set(group.map(g=>digest([g.v.value,g.v.unit]))).size>1){hold('current:'+key,'CURRENT_VALUE_CONFLICT');continue;}for(const {row,k,v} of group)row.facts[k]=v;}
 for(const [kind,source] of [['peers',input.local?.peers],['laps',input.local?.laps]])for(const [i,z] of arr(source).entries()){if(validate('local.'+kind+'.'+i,b=>{b.local[kind]=[z];}))shell.local[kind].push(clone(z));}
 // Never expose scores, odds, picks, target results or arbitrary raw payloads.
 const supply=seal(shell),projection=projectWork33(supply);
 // The projected archive rawRowCount is retained-row cardinality only, never independent starter count.
 const archiveCoverage=arr(input.archive).map(a=>({event:a.event,suppliedRows:arr(a.rows).length+arr(a.unboundRows).length,retainedRows:supply.archive.find(e=>e.event===a.event)?.rows.length??0,independentStarterCountVerified:false}));
 const mappedFacts=projection.history.reduce((n,h)=>n+Object.keys(h.facts).length,0)+projection.archive.reduce((n,a)=>n+Object.keys(a.context).length+a.rows.reduce((m,r)=>m+Object.keys(r.facts).length,0),0)+projection.current.byHorse.reduce((n,h)=>n+Object.keys(h.facts).length,0);
 return {schema:'WORK49_LEGACY_TO_REBORN2_CANDIDATE_1',supply,projection,held,archiveCoverage,summary:{roster:roster.length,history:supply.history.length,cancelled:supply.cancelled.length,archive:supply.archive.length,validatedFactLinks:projection.sourceLinks.length,mappedFacts,holds:held.length},formalAdmission:false,analysisAllowed:false,persistenceAllowed:false,publicationAllowed:false};
}

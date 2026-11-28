// Stage1 current context: candidate facts only; never past performance or authority.
import {createHash} from 'node:crypto';
export function numeric(raw,min,max,integer=false){
 if(raw===null||raw===undefined||typeof raw==='boolean'||!['number','string'].includes(typeof raw))return null;
 if(typeof raw==='string'&&!/^[+-]?\d+(?:\.\d+)?$/.test(raw.trim()))return null;
 const n=Number(raw);return Number.isFinite(n)&&n>=min&&n<=max&&(!integer||Number.isInteger(n))?(n===0?0:n):null;
}
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const digest=x=>createHash('sha256').update(canon(x)).digest('hex');
const ranges={current_distance:[600,5000,true],current_weight:[40,80,false],current_weight_body:[250,800,true],current_draw_reported:[1,8,true],current_body_weight_delta:[-100,100,true]};
const raceKeys=new Set(['current_date','current_distance','current_class','current_class_literal_partial','current_surface','current_going','current_direction','current_weather']);
const runnerKeys=new Set(['current_weight','current_weight_body','current_jockey','current_equipment','current_draw_reported','current_sex_age','current_body_weight_delta','current_trainer_name']);
export function withCurrent(supply,current){
 if(supply.formalAdmission!==false||supply.schema!=='REBORN2_STAGE1_STORED_FACT_SUPPLY_1')throw Error('SUPPLY_SCOPE');
 const t=supply.target,cut=Date.parse(t.cutoff),post=Date.parse(t.post);if(!Number.isFinite(cut)||!Number.isFinite(post)||cut>=post||current.size!==supply.roster.length)throw Error('CURRENT_TARGET');
 const byHorse=[],held=[];
 for(const h of supply.roster){
  const evidence=current.get(h.no);if(!evidence)throw Error('CURRENT_SUBJECT_MISSING');const facts={};
  for(const [key,f] of Object.entries(evidence)){
   const a=Date.parse(f.root?.observedAt),u=f.root?.updatedAt===undefined?a:Date.parse(f.root.updatedAt);
   const scope=raceKeys.has(key)?'CURRENT_RACE':runnerKeys.has(key)?'CURRENT_RUNNER':null;
   if(!scope||!Number.isFinite(a)||!Number.isFinite(u)||a>cut||u>cut||!f.unit||!f.root||!(f.root.pin||f.root.rowId)||f.value===null||f.value===undefined||f.value===''||(ranges[key]&&numeric(f.value,...ranges[key])===null)) {held.push({no:h.no,key,reason:'CURRENT_SOURCE_OR_VALUE_HELD'});continue;}
   if(key==='current_date'&&f.value!==t.raceDate){held.push({no:h.no,key,reason:'CURRENT_DATE_MISMATCH'});continue;}
   facts[key]={...f,scope,horseId:scope==='CURRENT_RUNNER'?h.horseId:null,target:{circuit:t.circuit,raceDate:t.raceDate,track:t.track,raceNo:t.raceNo}};
  }
  byHorse.push({no:h.no,horseId:h.horseId,facts});
 }
 const {digest:old,...base}=supply;
 const pack={...base,current:{schema:'STAGE1_CURRENT_CONTEXT_CANDIDATE_1',byHorse,held,formal:false},formalAdmission:false};
 return {...pack,digest:digest(pack)};
}

// Independent research only; consumes Codex30 reviewed hypothesis, never authorizes evidence.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const unique=x=>[...new Set(x)];
const refs=x=>Array.isArray(x)&&x.length>0&&x.every(r=>typeof r==='string'&&r.length>0)&&unique(x).length===x.length;
const contextKeys=['surfaceLiteral','distanceM','goingLiteral','directionLiteral','classLiteral'];
const exact=(a,b)=>contextKeys.every(k=>a?.[k]!=null&&a[k]===b?.[k]);
const roles=x=>Array.isArray(x?.roles)?unique(x.roles.filter(r=>['FORWARD','OTHER'].includes(r))):[];
const range=(field,horse,role)=>{
 const rivals=field.filter(x=>x.horse!==horse);
 const min=rivals.filter(x=>x.status==='ACTIVE'&&roles(x).length===1&&roles(x)[0]==='FORWARD').length;
 const max=rivals.filter(x=>x.status!=='ACTIVE'||!roles(x).length||roles(x).includes('FORWARD')).length;
 return {min,max,n:rivals.length,subjectRole:role,unknown:rivals.filter(x=>x.status!=='ACTIVE'||!roles(x).length).map(x=>x.horse)};
};
const overlap=(a,b)=>a.n>0&&b.n>0&&a.min*b.n<=b.max*a.n&&b.min*a.n<=a.max*b.n;
const grid=z=>typeof z.convention==='string'&&/^CORNER:[1-4](,[1-4]){1,3}$/.test(z.convention)&&Array.isArray(z.positions)&&z.convention.slice(7).split(',').length===z.positions.length&&z.convention.slice(7).split(',').map(Number).every((v,i,a)=>!i||v>a[i-1])&&z.positions.every(p=>Number.isInteger(p)&&p>=1&&p<=z.count);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export function analyzeExpansion(input){
 const {field,horse,current,history,hypothesis,role}=structuredClone(input);
 const active=field.filter(x=>!['CANCELLED','EXCLUDED'].includes(x.status));
 const own=active.find(x=>x.horse===horse), ids=active.map(x=>x.horse);
 const holds=[];
 if(!own||unique(ids).length!==ids.length||!ids.every(h=>typeof h==='string'&&h))holds.push('ROSTER_IDENTITY_UNBOUND');
 if(!own||own.status!=='ACTIVE'||!roles(own).includes(role))holds.push('SUBJECT_ROLE_UNBOUND');
 if(!contextKeys.every(k=>current.context?.[k]!=null)||!current.venue||!refs(current.refs))holds.push('CURRENT_CONTEXT_UNBOUND');
 const missingConditions=['gate','firstCornerM','straightM','courseGeometry','weightKg'].filter(k=>current[k]==null);
 const fieldRange=range(active,horse,role);
 const branches=[{id:'NO_OBSERVED_FORWARD_RIVAL',min:0,max:0},{id:'ONE_OBSERVED_FORWARD_RIVAL',min:1,max:1},{id:'MULTIPLE_OBSERVED_FORWARD_RIVALS',min:2,max:fieldRange.n}].filter(b=>b.min<=b.max);
 const counts=new Map();for(const z of history)counts.set(z.event,(counts.get(z.event)||0)+1);
 const observed=[], rejected=[];
 for(const z of history){
  const reason=[];
  if(!z.event||z.event===current.event||counts.get(z.event)!==1)reason.push('EVENT_ID_UNBOUND');
  if(z.venue!==current.venue||!exact(current.context,z.context))reason.push('CONTEXT_NOT_EXACT');
  if(z.status!=='FINISHED'||z.starterBound!==true||!Number.isInteger(z.count)||z.count<4||!Number.isInteger(z.finish)||z.finish<1||z.finish>z.count||!grid(z)||!refs(z.refs))reason.push('RESPONSE_UNBOUND');
  if(z.role!==role||role!==(z.positions?.[0]<=3?'FORWARD':'OTHER'))reason.push('ROLE_NOT_MATCHED');
  // Profile is historical pre-event role history only if upstream establishes provenance.
  const profile=Array.isArray(z.profile)?z.profile:[];
  const p=range(profile,horse,role);
  if(profile.length!==z.count||unique(profile.map(x=>x.horse)).length!==profile.length||!profile.some(x=>x.horse===horse)||!profile.every(x=>refs(x.refs)))reason.push('HISTORICAL_FIELD_PROFILE_INCOMPLETE');
  if(reason.length){rejected.push({event:z.event,reasons:reason});continue;}
  const first=z.positions[0],last=z.positions.at(-1);
  observed.push({event:z.event,finish:z.finish,count:z.count,grid:z.convention,first,last,firstToLast:first-last,lastToFinish:last-z.finish,observedLead:first===1,profile:p,refs:unique([...z.refs,...profile.flatMap(x=>x.refs)])});
 }
 const relative=active.filter(x=>x.horse!==horse).map(x=>{
  const review=hypothesis?.rivals?.find(r=>r.rival===x.horse);
  const valid=(review?.direct??[]).concat(review?.indirect??[]).filter(d=>d.state==='OBSERVED_CONDITIONAL_COMPARISON'&&refs(d.refs));
  const s=valid.some(d=>d.order==='SUPPORT'),c=valid.some(d=>d.order==='COUNTER');
  return {horse:x.horse,state:s&&c?'MIXED':s?'OBSERVED_SUPPORT':c?'OBSERVED_COUNTER':'UNKNOWN',comparisons:valid};
 });
 const scenarios=branches.map(b=>{
  const scenarioRange={min:b.min,max:b.max,n:fieldRange.n};
  const compatible=b.min<=fieldRange.max&&b.max>=fieldRange.min;
  const matched=observed.filter(z=>overlap(scenarioRange,z.profile));
  const routes=['WIN','PLACE'].map(kind=>{
   const good=z=>kind==='WIN'?z.finish===1:z.finish<=3;
   const support=matched.filter(good),counter=matched.filter(z=>!good(z));
   const localHolds=unique([...holds,...(!compatible?['OBSERVED_ROLE_PROFILE_NONOVERLAP']:[]),...(!matched.length?['NO_COMPARABLE_HISTORICAL_FIELD_RESPONSE']:[]),...relative.filter(x=>x.state==='UNKNOWN').map(x=>'RIVAL_UNKNOWN:'+x.horse),...missingConditions.map(k=>'CURRENT_CONDITION_UNBOUND:'+k),'UPSTREAM_TIME_AND_PROFILE_PROVENANCE_NOT_CERTIFIED','PHYSICAL_PACE_AND_SIMULTANEOUS_RESPONSE_UNCERTIFIED']);
   return {kind,state:'HELD_RESEARCH_CANDIDATE',support,counter,relativeCounter:relative.filter(r=>['MIXED','OBSERVED_COUNTER'].includes(r.state)),holds:localHolds,affirmativeRefs:[],formalGrade:null};
  });
  return {...b,compatibleWithObservedProfile:compatible,scope:'RIVAL_FORWARD_ROLE_COUNT_NOT_LEAD_OR_PHYSICAL_PACE',routes};
 });
 return freeze({horse,role,fieldRange,allActiveHorses:ids,relative,observed,rejected,scenarios,missingConditions,holds,actualForwardRivalRange:[0,fieldRange.n],formalGrade:null,scope:'NONOPERATIVE_CONDITIONAL_RESEARCH_ONLY',integration:{RANK65:'rival role profile range',RANK66:'requires gate adjacency and position evidence; held',RANK69:'scenario rival-forward counts, not pace',RANK70:'reviewed relative evidence and ordinal responses',RANK99:'PLACE candidate and counter',RANK100:'WIN candidate and counter'}});
}
// Exact existing Codex30 detached operands, no new race or source packet.
function nativeControl(){
 const ctx={surfaceLiteral:'S',distanceM:1400,goingLiteral:'G',directionLiteral:'D',classLiteral:'C'};
 const r=(horse,no,roles,status='ACTIVE')=>({horse,no,roles,status,refs:[horse+'-'+no]});
 const field=[r('L',1,['FORWARD']),r('SUBJECT',2,['OTHER']),r('R',3,['FORWARD']),r('X',4,['OTHER'])],horse='SUBJECT',current={event:'CURRENT',venue:'V',context:ctx,refs:['current']};
 const operand=(event,date,extra={})=>({event,date,venue:'V',context:ctx,count:8,starterBound:true,finish:4,refs:[event],gap:500,final:38000,role:'OTHER',...extra});
 const A=operand('A','2'),B=operand('B','1');
 const history=[{...A,finish:1,positions:[5,4],convention:'CORNER:3,4',profile:field},{...B,finish:1,positions:[5,4],convention:'CORNER:3,4',profile:field}].map(z=>({...z,status:'FINISHED'}));
 const result=analyzeExpansion({field,horse,current,history,role:'OTHER'});
 assert.deepEqual(result.fieldRange,{min:2,max:2,n:3,subjectRole:'OTHER',unknown:[]});
 assert.equal(result.allActiveHorses.length,4);
 assert.deepEqual(result.scenarios.map(s=>s.compatibleWithObservedProfile),[false,false,true]);
 assert.equal(result.observed.length,0); // existing 4-row profile cannot represent 8 starters
 assert(result.rejected.every(z=>z.reasons.includes('HISTORICAL_FIELD_PROFILE_INCOMPLETE')));
 assert(result.scenarios.every(s=>s.routes.every(r=>r.state==='HELD_RESEARCH_CANDIDATE'&&r.affirmativeRefs.length===0)));
 assert(Object.isFrozen(result.scenarios[0].routes[0]));
 console.log(JSON.stringify({control:'CODEX30_EXISTING_DETACHED_OPERANDS_SUBSET',assertions:7,fieldRange:result.fieldRange,branches:result.scenarios.map(s=>({id:s.id,compatible:s.compatibleWithObservedProfile})),rejected:result.rejected,formalGrade:null,actualRaceInvocations:0,node:process.version}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)nativeControl();

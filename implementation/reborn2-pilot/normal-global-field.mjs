// Global simultaneous feasibility of a historical template, not a forecast.
// Never merge ordinal positions across different events or grids.
import {uniq,validResponseRank,classifyHistoricalField} from './normal-eye-response.mjs';
import {epochMicros} from './exact-time.mjs';
const active=x=>!['CANCELLED','EXCLUDED'].includes(x.status);
const validRole=x=>['FORWARD','OTHER'].includes(x);
const gridLabels=g=>typeof g==='string'&&/^CORNER:[1-4](?:,[1-4]){1,3}$/.test(g)?g.slice(7).split(',').map(Number):[];
const key=xs=>JSON.stringify([...xs].sort());
const boundRefs=r=>Array.isArray(r)&&r.length>0&&r.every(x=>typeof x==='string'&&x.length)&&new Set(r).size===r.length;
export function normalizeField(field){
 const unique=new Map(),duplicates=[];for(const raw of field){const x={...raw,roles:Array.isArray(raw?.roles)?raw.roles:[],refs:Array.isArray(raw?.refs)?raw.refs:[]};if(unique.has(x.horse)){duplicates.push({horse:x.horse,alternatives:[unique.get(x.horse),x]});continue;}unique.set(x.horse,x);}
 return {field:[...unique.values()],duplicates};
}
function buildInventory({field,pairEvidence}){
 const normalized=normalizeField(field),possible=normalized.field.filter(active),ids=possible.map(x=>x.horse),byHorse=new Map(possible.map(x=>[x.horse,x]));
 const held=[],invalid=[],groups=new Map(),templates=[],canonicalWitnesses=[],conflictLedger=[];
 if(normalized.duplicates.length)held.push('DUPLICATE_ROSTER_ID');
 const fieldValid=ids.length===byHorse.size&&possible.every(x=>typeof x.horse==='string'&&x.horse.length&&x.status==='ACTIVE'&&Array.isArray(x.roles)&&x.roles.length&&x.roles.every(validRole));
 if(!fieldValid)held.push('FIELD_IDENTITY_STATUS_OR_ROLE_UNBOUND');
 if(pairEvidence==null)return {possible,roleConstraints:[],evidenceSupplied:false,templates:[],invalid:[],canonicalWitnesses,conflictLedger,duplicates:normalized.duplicates,holds:uniq([...held,'PAIR_EVIDENCE_NOT_SUPPLIED']),refs:[],scope:'NOT_A_GLOBAL_FEASIBILITY_PROOF'};
 if(!Array.isArray(pairEvidence))return {possible,roleConstraints:[],evidenceSupplied:false,templates:[],invalid:[],canonicalWitnesses,conflictLedger,duplicates:normalized.duplicates,holds:uniq([...held,'PAIR_INPUT_INVALID']),refs:[],scope:'NOT_A_GLOBAL_FEASIBILITY_PROOF'};
 for(const [index,w] of pairEvidence.entries()){
  const labels=gridLabels(w?.grid),rs=w?.runners;
  const valid=typeof w?.event==='string'&&w.event.length&&labels.length>=2&&labels.every((n,i)=>!i||n>labels[i-1])&&Number.isInteger(w.count)&&w.count>=2&&w.starterBound===true&&boundRefs(w.refs)&&Array.isArray(w.horses)&&w.horses.length===2&&new Set(w.horses).size===2&&w.horses.every(h=>byHorse.has(h))&&Array.isArray(rs)&&rs.length===2&&rs.every(r=>r&&typeof r==='object')&&key(rs.map(r=>r.horse))===key(w.horses)&&rs.every(r=>validRole(r.role)&&r.role===(r.positions?.[0]<=3?'FORWARD':'OTHER')&&validResponseRank({finish:r.finish,count:w.count,starterBound:w.starterBound,status:r.status})&&r.status==='FINISHED'&&Array.isArray(r.positions)&&r.positions.length===labels.length&&r.positions.every(n=>Number.isInteger(n)&&n>=1&&n<=w.count)&&r.first===r.positions[0]&&r.last===r.positions.at(-1)&&boundRefs(r.refs)&&r.refs.every(x=>w.refs.includes(x)));
  if(!valid){invalid.push({index,event:w?.event??null,reason:'PAIR_WITNESS_DOMAIN_OR_BINDING_INVALID',witness:w});continue;}
  const g=groups.get(w.event)??{event:w.event,grid:w.grid,count:w.count,runners:new Map(),pairs:new Map(),refs:[],conflicts:[],witnesses:[]};
  g.witnesses.push(w);
  if(g.grid!==w.grid||g.count!==w.count)g.conflicts.push('EVENT_GRID_OR_COUNT_CONFLICT');
  for(const r of rs){
   const old=g.runners.get(r.horse),signature=JSON.stringify([r.role,r.positions,r.finish,r.status]);
   if(old&&old.signature!==signature)g.conflicts.push('SAME_EVENT_RUNNER_CONFLICT:'+r.horse);
   else g.runners.set(r.horse,{...r,signature,refs:uniq([...(old?.refs??[]),...r.refs])});
  }
  const pk=key(w.horses);g.pairs.set(pk,uniq([...(g.pairs.get(pk)??[]),...w.refs]));g.refs=uniq([...g.refs,...w.refs]);groups.set(w.event,g);
 }
 for(const g of groups.values()){
  const rr=[...g.runners.values()],missing=ids.filter(h=>!g.runners.has(h));
  // A single ordinal place cannot belong to two distinct horses at the
  // same checkpoint in this literal grid. Ambiguous/tied source semantics
  // must be held rather than silently converted to an order.
  for(let i=0;i<gridLabels(g.grid).length;i++){
   const ranks=rr.map(r=>r.positions[i]);if(new Set(ranks).size!==ranks.length)g.conflicts.push('SAME_CHECKPOINT_ORDER_NOT_UNIQUE:'+i);
  }
  if(new Set(rr.map(r=>r.finish)).size!==rr.length)g.conflicts.push('FINISH_ORDER_NOT_UNIQUE');
  const incompatible=[];
  const missingPairs=[];
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)if(!g.pairs.has(key([ids[i],ids[j]])))missingPairs.push([ids[i],ids[j]]);
  const state=g.conflicts.length?'CONFLICTING_SAME_EVENT_EVIDENCE':incompatible.length?'INCOMPATIBLE_HISTORICAL_TEMPLATE':missing.length||missingPairs.length?'PARTIAL_TEMPLATE_HELD':'COHERENT_HISTORICAL_TEMPLATE';
  if(g.conflicts.length)conflictLedger.push({event:g.event,reasons:uniq(g.conflicts),alternatives:g.witnesses,refs:g.refs});
  else for(const [pk,rs] of g.pairs){const horses=JSON.parse(pk),runners=horses.map(h=>{const {signature,...r}=g.runners.get(h);return r;});canonicalWitnesses.push({event:g.event,grid:g.grid,count:g.count,starterBound:true,horses,runners,refs:uniq([...rs,...runners.flatMap(r=>r.refs)])});}
  templates.push({event:g.event,grid:g.grid,count:g.count,state,missing,missingPairs,incompatible,conflicts:uniq(g.conflicts),assignments:g.conflicts.length?[]:rr.map(r=>({horse:r.horse,role:r.role,positions:r.positions,finish:r.finish,refs:r.refs})),refs:g.refs});
 }
 const roleConstraints=[];
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const a=ids[i],b=ids[j],allowed=[];
  for(const g of groups.values())if(!g.conflicts.length&&g.pairs.has(key([a,b]))){const x=g.runners.get(a),y=g.runners.get(b);if(x&&y)allowed.push([x.role,y.role]);}
  if(allowed.length)roleConstraints.push({a,b,allowed});
 }
 if(invalid.length)held.push('INVALID_PAIR_WITNESS_PRESENT');
 if(conflictLedger.length)held.push('CONFLICTING_HISTORICAL_PAIR_EVIDENCE');
 return {possible,templates,invalid,canonicalWitnesses,conflictLedger,duplicates:normalized.duplicates,roleConstraints,holds:uniq(held),evidenceSupplied:true,refs:uniq(canonicalWitnesses.flatMap(w=>w.refs))};

}

const inventories=new WeakSet(),reviews=new WeakMap();
function freezeDeep(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freezeDeep(v);Object.freeze(x);}return x;}
export function prepareFieldInventory({field,pairEvidence}){
 const result=buildInventory({field:structuredClone(field),pairEvidence:structuredClone(pairEvidence)});
 result.diagnosticRefs=uniq([...result.conflictLedger.flatMap(g=>g.refs),...result.invalid.flatMap(x=>Array.isArray(x.witness?.refs)?x.witness.refs.filter(r=>typeof r==='string'):[]),...result.duplicates.flatMap(x=>x.alternatives.flatMap(r=>r.refs??[]))]);
 freezeDeep(result);inventories.add(result);reviews.set(result,new Map());return result;
}
export function reconcileFieldTemplates({field,horse,role,pairEvidence,inventory}){
 const inv=inventory??prepareFieldInventory({field,pairEvidence});
 if(!inventories.has(inv))throw Error('UNVERIFIED_FIELD_INVENTORY');
 const cache=reviews.get(inv),k=JSON.stringify([horse,role]);if(cache.has(k))return cache.get(k);
 const byHorse=new Map(inv.possible.map(x=>[x.horse,x]));
 const templates=inv.templates.map(t=>{
  const incompatible=t.assignments.filter(r=>!byHorse.get(r.horse).roles.includes(r.role)||r.horse===horse&&r.role!==role).map(r=>r.horse);
  return {...t,incompatible,state:t.conflicts.length?'CONFLICTING_SAME_EVENT_EVIDENCE':incompatible.length?'INCOMPATIBLE_HISTORICAL_TEMPLATE':t.state};
 });
 const roleCompatibility=solveObservedRoleConstraints({domains:inv.possible.map(x=>({horse:x.horse,roles:x.horse===horse?x.roles.filter(r=>r===role):x.roles})),constraints:inv.roleConstraints});
 const coherent=templates.filter(t=>t.state==='COHERENT_HISTORICAL_TEMPLATE');
 const holds=uniq([...inv.holds,...(roleCompatibility.state==='INCOMPATIBLE_OBSERVED_ROLE_HYPOTHESIS'?['OBSERVED_PAIR_ROLE_COMBINATIONS_NOT_SIMULTANEOUS']:[]),...(!coherent.length?['SIMULTANEOUS_FIELD_TEMPLATE_UNPROVEN']:[])]);
 const result=freezeDeep({...inv,inventory:inv,templates,roleCompatibility,holds,coherentEvents:coherent.map(t=>t.event),state:holds.length?'HELD':'COHERENT_HISTORICAL_TEMPLATE_NOT_CURRENT_CERTIFICATION',scope:'SINGLE_EVENT_GRID_COHERENCE_NOT_CURRENT_PACE_OR_ORDER_PREDICTION'});
 cache.set(k,result);return result;
}
// Two-role constraint satisfiability via implications. Observed pair
// combinations are a bounded hypothesis only, not an exhaustive statement
// of what the horses can do in today's race. Unobserved pairs are unconstrained.
export function solveObservedRoleConstraints({domains,constraints}){
 const names=domains.map(d=>d.horse),idx=new Map(names.map((h,i)=>[h,i])),n=names.length*2;
 if(idx.size!==names.length||domains.some(d=>!Array.isArray(d.roles)||!d.roles.length||d.roles.some(r=>!validRole(r))))return {state:'HELD_ROLE_DOMAIN_UNBOUND'};
 const adj=Array.from({length:n},()=>[]),rev=Array.from({length:n},()=>[]),lit=(h,r)=>2*idx.get(h)+(r==='FORWARD'?1:0);
 const edge=(u,v)=>{adj[u].push(v);rev[v].push(u);};
 const force=(h,r)=>{const a=lit(h,r);edge(a^1,a);};
 for(const d of domains)if(new Set(d.roles).size===1)force(d.horse,d.roles[0]);
 for(const c of constraints){
  if(!idx.has(c.a)||!idx.has(c.b)||c.a===c.b||!Array.isArray(c.allowed)||!c.allowed.length||c.allowed.some(p=>!Array.isArray(p)||p.length!==2||p.some(r=>!validRole(r))))return {state:'HELD_CONSTRAINT_DOMAIN_UNBOUND'};
  for(const a of ['FORWARD','OTHER'])for(const b of ['FORWARD','OTHER'])if(!c.allowed.some(p=>p[0]===a&&p[1]===b)){
   const x=lit(c.a,a),y=lit(c.b,b);edge(x,y^1);edge(y,x^1);
  }
 }
 const seen=new Set(),order=[];function visit(x){if(seen.has(x))return;seen.add(x);adj[x].forEach(visit);order.push(x);}
 for(let i=0;i<n;i++)visit(i);
 const comp=Array(n).fill(-1);function mark(x,i){if(comp[x]>=0)return;comp[x]=i;rev[x].forEach(y=>mark(y,i));}
 let k=0;for(const x of order.reverse())if(comp[x]<0)mark(x,k++);
 const conflict=names.filter((h,i)=>comp[2*i]===comp[2*i+1]);
 if(conflict.length)return {state:'INCOMPATIBLE_OBSERVED_ROLE_HYPOTHESIS',conflictingHorses:conflict,scope:'NOT_EVIDENCE_OF_ABILITY_DEFICIENCY'};
 const assignment=names.map((horse,i)=>({horse,role:comp[2*i+1]>comp[2*i]?'FORWARD':'OTHER'}));
 const chosen=new Map(assignment.map(r=>[r.horse,r.role]));
 if(domains.some(d=>!d.roles.includes(chosen.get(d.horse)))||constraints.some(c=>!c.allowed.some(p=>p[0]===chosen.get(c.a)&&p[1]===chosen.get(c.b))))throw Error('ROLE_SOLVER_INTERNAL_ASSIGNMENT');
 return {state:'SATISFIABLE_OBSERVED_ROLE_HYPOTHESIS',assignment,constraintCount:constraints.length,scope:'LOGICAL_HYPOTHESIS_NOT_PREDICTED_ROLE_ASSIGNMENT'};
}

// Conditional current hypotheses are separate from observed same-event
// templates. Direct and common-opponent comparisons constrain only the
// evidence review; their directions are not transitive position orders.
export function reviewCurrentHypothesis({field,horse,role,history,current,comparisons,globalField,eventRegistry=null,verifiedRegistry=null,closeHistory=null}){
 const own=field.find(x=>x.horse===horse),holds=[],rivals=[];
 const domains=field.map(x=>({horse:x.horse,roles:x.horse===horse?x.roles.filter(r=>r===role):x.roles}));
 const feasible=solveObservedRoleConstraints({domains,constraints:[]});
 const binding=verifiedRegistry?bindHistoryToRegistry({history,horse,current,registry:verifiedRegistry,close:closeHistory}):{valid:history,held:[]};
 const byEvent=new Map(binding.valid.map(z=>[z.event,z]));
 if(verifiedRegistry)eventRegistry=registryEvents(verifiedRegistry,current);
 const conflictingEvents=new Set([...globalField.conflictLedger.map(g=>g.event),...binding.held.map(h=>h.event)]);
 const comparable=z=>z&&!conflictingEvents.has(z.event)&&validResponseRank(z)&&Object.keys(current.context).every(k=>current.context[k]!=null&&z.context[k]===current.context[k])&&z.venue===current.venue;
 for(const x of field.filter(x=>x.horse!==horse)){
  const c=comparisons.find(q=>q.rival===x.horse);
  const directReviews=(c?.direct??[]).map(d=>reviewDirectComparison({comparison:d,horse,rival:x.horse,current,eventRegistry,globalField,history:byEvent}));
  const direct=directReviews.filter(d=>d.state==='OBSERVED_CONDITIONAL_COMPARISON');
  const indirectReviews=(c?.common??[]).map(d=>reviewIndirectComparison({comparison:d,horse,rival:x.horse,current,eventRegistry,blockedEvents:[...conflictingEvents],subjectHistory:byEvent,verifiedRegistry}));
  const indirect=indirectReviews.filter(v=>v.state==='OBSERVED_CONDITIONAL_COMPARISON');
  const coRace=globalField.canonicalWitnesses.filter(w=>w.horses.includes(horse)&&w.horses.includes(x.horse));
  const known=x.status==='ACTIVE'&&x.roles.length>0;
  const supported=[...direct,...indirect].some(d=>d.order==='SUPPORT'),adverse=[...direct,...indirect].some(d=>d.order==='COUNTER');
  rivals.push({rival:x.horse,roles:x.roles,status:x.status,individualEvidenceRefs:x.refs??[],direct,indirect,directReviews,indirectReviews,coRaceEvents:uniq(coRace.map(w=>w.event)),conflictingComparisons:[...(c?.direct??[]).filter(d=>conflictingEvents.has(d.event)),...(c?.common??[]).filter(d=>Array.isArray(d.events)&&d.events.some(e=>conflictingEvents.has(e)))],relation:!known?'HELD':supported&&adverse?'MIXED':supported?'OBSERVED_CONDITIONAL_SUPPORT':adverse?'OBSERVED_CONDITIONAL_COUNTER':'HELD',scope:'RELATIVE_EVIDENCE_NOT_PREDICTED_ORDER',refs:uniq([...(x.refs??[]),...direct.flatMap(d=>d.refs),...indirect.flatMap(d=>d.refs),...coRace.flatMap(w=>w.refs)])});
 }
 if(binding.held.length)holds.push('SUBJECT_HISTORY_REGISTRY_MISMATCH');
 if(own?.status!=='ACTIVE'||feasible.state!=='SATISFIABLE_OBSERVED_ROLE_HYPOTHESIS')holds.push('CURRENT_ROLE_DOMAIN_UNBOUND');
 if(field.some(x=>x.status!=='ACTIVE'||!x.roles.length||!boundRefs(x.refs)))holds.push('CURRENT_INDIVIDUAL_ROLE_EVIDENCE_UNBOUND');
 const individualResponses=field.map(x=>({horse:x.horse,observations:(verifiedRegistry?registryEvents(verifiedRegistry,current):[]).filter(e=>!conflictingEvents.has(e.event)&&e.rankBound===true&&e.starterBound===true&&e.venue===current.venue&&Object.keys(current.context).every(k=>current.context[k]!=null&&e.context?.[k]===current.context[k])).flatMap(e=>e.rows.filter(r=>r.horse===x.horse&&r.status==='FINISHED'&&validResponseRank({...r,count:e.count,starterBound:true})&&x.roles.includes(r.role)&&boundRefs(r.refs)).map(r=>({event:e.event,role:r.role,finish:r.finish,count:e.count,grid:r.grid,positions:r.positions,refs:uniq([...e.refs,...r.refs])})))}));
 const alternativeHolds=uniq([...individualResponses.filter(x=>!x.observations.length).map(x=>'INDIVIDUAL_EXACT_CONTEXT_RESPONSE_UNBOUND:'+x.horse),...rivals.filter(x=>!x.direct.length&&!x.indirect.length).map(x=>'RELATIVE_EVIDENCE_UNBOUND:'+x.rival),'SIMULTANEOUS_RESPONSE_UNDER_CURRENT_COMPETITION_NOT_CERTIFIED']);
 const alternative={state:'HELD_RESEARCH_CANDIDATE',individualResponses,holds:alternativeHolds,scope:'NO_FULL_CO_RACE_REQUIREMENT_FOR_CANDIDATE_BUT_NOT_ROUTE_SUPPORT',refs:uniq(individualResponses.flatMap(x=>x.observations.flatMap(r=>r.refs)))};
 const n=field.length,min=domains.filter(x=>x.roles.length===1&&x.roles[0]==='FORWARD').length,max=domains.filter(x=>!x.roles.length||x.roles.includes('FORWARD')).length;
 const forwardRange={min,max,n};
 const adjacent=field.filter(x=>x.horse!==horse&&Number.isInteger(x.no)&&Number.isInteger(own?.no)&&Math.abs(x.no-own.no)===1).map(x=>({horse:x.horse,roles:x.roles}));
 // The unconstrained role assignment is a candidate, never a forecast.
 // Missing direct meeting does not imply adverse evidence.
 return {state:holds.length?'HELD':'CONDITIONAL_ROLE_HYPOTHESIS_ONLY',historicalTemplateEvents:globalField.coherentEvents??[],candidateRoleAssignment:feasible.assignment??[],forwardRange,adjacent,rivals,alternative,historyBindingHolds:binding.held,holds,refs:uniq([...(current.refs??[]),...field.flatMap(x=>x.refs??[]),...rivals.flatMap(r=>r.refs),...alternative.refs]),scope:'DIRECT_INDIRECT_INDIVIDUAL_CONTEXT_REVIEW_NOT_SIMULTANEOUS_PACE_CERTIFICATION'};
}

// Registry is projected from the already verified graph by NORMAL. The
// detached interface is not a source authority; both race events and all
// four row identities must be present and match their independent refs.
export function reviewIndirectComparison({comparison:d,horse,rival,current,eventRegistry,blockedEvents=[],subjectHistory=null,verifiedRegistry=null}){
 const reject=reason=>({state:'HELD',reason,diagnostic:d});
 if(!Array.isArray(d?.events)||d.events.length!==2||d.events[0]===d.events[1]||d.events.some(e=>blockedEvents.includes(e)))return reject('INDIRECT_EVENT_ID_OR_CONFLICT');
 if(d.rival!==rival||typeof d.peer!=='string'||!d.peer||new Set([horse,rival,d.peer]).size!==3||!boundRefs(d.refs))return reject('INDIRECT_IDENTITY_OR_REFS');
 const eligible=registryEvents(verifiedRegistry,current);
 const matches=d.events.map(id=>eligible.filter(e=>e.event===id));
 if(matches.some(a=>a.length!==1))return reject('INDIRECT_EVENT_UNBOUND');
 const [a,b]=matches.map(x=>x[0]);
 const z=subjectHistory?.get(a.event);if(!z||z.finish!==d.ownFinish||z.count!==a.count||z.status!=='FINISHED'||z.date!==a.date||z.venue!==a.venue||!ctxShape(z.context)||!contextKeys.every(k=>z.context[k]===a.context[k]))return reject('INDIRECT_SUBJECT_HISTORY_MISMATCH');
 const keys=Object.keys(current.context??{});
 const exact=e=>ctxShape(current.context)&&ctxShape(e.context)&&Array.isArray(e.rows)&&e.event!==current.event&&e.starterBound===true&&e.rankBound===true&&Number.isInteger(e.count)&&e.count>=2&&e.venue===current.venue&&keys.length>0&&keys.every(k=>current.context[k]!=null&&e.context?.[k]===current.context[k])&&boundRefs(e.refs);
 if(!exact(a)||!exact(b))return reject('INDIRECT_EVENT_CONTEXT_OR_COUNT');
 const get=(e,h)=>{const rows=e.rows.filter(r=>r?.horse===h);return rows.length===1?rows[0]:null;};
 const four=[get(a,horse),get(a,d.peer),get(b,rival),get(b,d.peer)];
 if(four.some((r,i)=>!r||r.status!=='FINISHED'||!validResponseRank({...r,count:i<2?a.count:b.count,starterBound:true})||!boundRefs(r.refs)))return reject('INDIRECT_RUNNER_STATUS_RANK_OR_ID');
 if(four[0].finish===four[1].finish||four[2].finish===four[3].finish)return reject('INDIRECT_FINISH_ORDER_AMBIGUOUS');
 if(z.role!==four[0].role||z.convention!==four[0].grid||!eq(z.positions,four[0].positions))return reject('INDIRECT_SUBJECT_CHECKPOINT_MISMATCH');
 if([d.ownFinish,d.peerA,d.rivalFinish,d.peerB].some((n,i)=>n!==four[i].finish))return reject('INDIRECT_REPORTED_RANK_MISMATCH');
 const necessary=uniq([...a.refs,...b.refs,...four.flatMap(r=>r.refs)]);
 if(!necessary.every(r=>d.refs.includes(r)))return reject('INDIRECT_DEPENDENCY_UNBOUND');
 const l=Math.sign(four[1].finish-four[0].finish),r=Math.sign(four[3].finish-four[2].finish),order=l>0&&r<0?'SUPPORT':l<0&&r>0?'COUNTER':'NEUTRAL';
 if(d.order!==order)return reject('INDIRECT_DIRECTION_MISMATCH');
 return {state:'OBSERVED_CONDITIONAL_COMPARISON',order,events:d.events,peer:d.peer,refs:necessary,scope:'NOT_TRANSITIVE_OR_CURRENT_ORDER'};
}

export function reviewDirectComparison({comparison:d,horse,rival,current,eventRegistry,globalField,history}){
 const reject=reason=>({state:'HELD',reason,diagnostic:d});
 if(!d||!boundRefs(d.refs)||globalField.conflictLedger.some(g=>g.event===d.event))return reject('DIRECT_CONFLICT_OR_REFS');
 const z=history.get(d.event);if(!z||!validResponseRank(z)||z.venue!==current.venue||!Object.keys(current.context).every(k=>current.context[k]!=null&&z.context[k]===current.context[k]))return reject('DIRECT_CONTEXT_UNBOUND');
 let a,b,necessary;
 if(eventRegistry!==null){
  const es=eventRegistry.filter(e=>e.event===d.event);
  if(es.length!==1)return reject('DIRECT_EVENT_UNBOUND');
  const e=es[0];if(!e.rankBound||!e.starterBound||e.venue!==current.venue||!Object.keys(current.context).every(k=>e.context[k]===current.context[k]))return reject('DIRECT_CLASSIFICATION_UNBOUND');
  const ar=e.rows.filter(r=>r.horse===horse),br=e.rows.filter(r=>r.horse===rival);
  if(ar.length!==1||br.length!==1||[...ar,...br].some(r=>r.status!=='FINISHED'||!validResponseRank({...r,count:e.count,starterBound:true})))return reject('DIRECT_RUNNER_UNBOUND');
  [a,b]=[ar[0],br[0]];necessary=uniq([...e.refs,...a.refs,...b.refs]);if(!necessary.every(r=>d.refs.includes(r)))return reject('DIRECT_DEPENDENCY_UNBOUND');
 }else{
  // Existing detached full-witness controls: no independent registry,
  // no source authorization. Compare only canonical co-racing ranks.
  const w=globalField.canonicalWitnesses.find(w=>w.event===d.event&&w.horses.includes(horse)&&w.horses.includes(rival));
  if(!w)return reject('DIRECT_PAIR_UNBOUND');a=w.runners.find(r=>r.horse===horse);b=w.runners.find(r=>r.horse===rival);necessary=uniq(w.refs);
 }
 if(a.finish!==z.finish)return reject('DIRECT_SUBJECT_FINISH_MISMATCH');
 const order=a.finish<b.finish?'SUPPORT':a.finish>b.finish?'COUNTER':'NEUTRAL';
 if(order!==d.order)return reject('DIRECT_ORDER_MISMATCH');
 return {state:'OBSERVED_CONDITIONAL_COMPARISON',event:d.event,order,refs:necessary,scope:'REPORTED_RANK_RELATION_NOT_CURRENT_ORDER'};
}

// Race-scoped registry, issued once from NORMAL's graph projection. Detached
// tests can exercise the contract, not certify a provider or release.
const registries=new WeakSet(),raceScopes=new WeakSet();
const contextKeys=['surfaceLiteral','distanceM','goingLiteral','directionLiteral','classLiteral'];
const ctxShape=c=>!!c&&typeof c==='object'&&!Array.isArray(c)&&Object.keys(c).sort().join('|')===contextKeys.slice().sort().join('|')&&contextKeys.every(k=>k==='distanceM'?Number.isInteger(c[k])&&c[k]>0:typeof c[k]==='string'&&c[k].length>0);
const day=d=>typeof d==='string'?epochMicros(d+'T00:00:00+09:00'):null;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function prepareHistoricalRegistry({current,events}){
 const scope=structuredClone(current??{}),input=structuredClone(events),accepted=[],diagnostics=[];
 const cut=epochMicros(scope.cutoff),date=day(scope.date),validScope=typeof scope.event==='string'&&scope.event.length&&typeof scope.venue==='string'&&scope.venue.length&&ctxShape(scope.context)&&cut!==null&&date!==null&&cut>=date&&cut<date+86400000000n;
 const counts=new Map();for(const e of Array.isArray(input)?input:[])counts.set(e?.event,(counts.get(e?.event)??0)+1);
 for(const e of Array.isArray(input)?input:[]){
  let reason=null;
  if(!validScope||!e||typeof e.event!=='string'||!e.event||e.event===scope.event||counts.get(e.event)!==1)reason='REGISTRY_EVENT_ID_OR_SCOPE';
  else if(day(e.date)===null||day(e.date)>=date||day(e.date)>=cut)reason='REGISTRY_PRIOR_DATE_UNBOUND';
  else if(!ctxShape(e.context)||typeof e.venue!=='string'||!e.venue||!boundRefs(e.refs)||!Array.isArray(e.rows)||e.rows.some(r=>!r||typeof r.horse!=='string'||!r.horse||!boundRefs(r.refs)))reason='REGISTRY_ROW_OR_CONTEXT_SCHEMA';
  else{
   const cl=classifyHistoricalField({declaredCount:e.declaredCount,starterCount:e.starterCount??null,rows:e.rows});
   if(!cl.rankBound||e.rankBound!==true||e.starterBound!==true||e.count!==cl.count||e.count<1)reason='REGISTRY_CLASSIFICATION_MISMATCH';
   else if(e.rows.some(r=>r.status==='FINISHED'&&!validResponseRank({...r,count:e.count,starterBound:true})))reason='REGISTRY_RANK_DOMAIN';
   else if(e.rows.some(r=>r.grid!=null||r.positions!=null||r.role!=null?!(validRole(r.role)&&gridLabels(r.grid).length>=2&&gridLabels(r.grid).every((n,i,a)=>!i||n>a[i-1])&&Array.isArray(r.positions)&&r.positions.length===gridLabels(r.grid).length&&r.positions.every(n=>Number.isInteger(n)&&n>=1&&n<=e.count)&&r.role===(r.positions[0]<=3?'FORWARD':'OTHER')):false))reason='REGISTRY_CHECKPOINT_DOMAIN';
  }
  if(reason)diagnostics.push({event:e?.event??null,reason,original:e});else accepted.push(e);
 }
 const result=freezeDeep({scope,validScope,events:accepted,diagnostics,diagnosticRefs:uniq(diagnostics.flatMap(x=>[...(Array.isArray(x.original?.refs)?x.original.refs.filter(r=>typeof r==='string'):[]),...(Array.isArray(x.original?.rows)?x.original.rows.flatMap(r=>Array.isArray(r?.refs)?r.refs.filter(v=>typeof v==='string'):[]):[])]))});
 registries.add(result);return result;
}
export function registryEvents(registry,current){
 if(!registries.has(registry)||!registry.validScope||registry.scope.event!==current.event||registry.scope.venue!==current.venue||registry.scope.date!==current.date||registry.scope.cutoff!==current.cutoff||!ctxShape(current.context)||!contextKeys.every(k=>registry.scope.context[k]===current.context[k]))return [];
 return registry.events;
}
export function bindHistoryToRegistry({history,horse,current,registry,close=null}){
 const es=registryEvents(registry,current),counts=new Map(),held=[],valid=[];
 for(const h of history)counts.set(h?.event,(counts.get(h?.event)??0)+1);
 for(const h of history){
  const e=es.find(e=>e.event===h?.event),r=e?.rows.find(r=>r.horse===horse);
  if(!e||!r||counts.get(h.event)!==1||h.date!==e.date||h.venue!==e.venue||!ctxShape(h.context)||!contextKeys.every(k=>h.context[k]===e.context[k])||h.count!==e.count||h.starterBound!==true||h.status!==r.status||h.finish!==r.finish||h.role!==r.role||h.convention!==r.grid||!eq(h.positions,r.positions))held.push({event:h?.event??null,reason:'SUBJECT_HISTORY_REGISTRY_MISMATCH',original:h});
  else if(close){const bound=close(uniq([...(h.refs??[]),...(h.responseRefs??[]),...(h.contextRefs??[])]));if(![...e.refs,...r.refs].every(x=>bound.includes(x)))held.push({event:h.event,reason:'SUBJECT_HISTORY_DEPENDENCY_UNBOUND',original:h});else valid.push(h);}else valid.push(h);
 }
 return {valid,held};
}
// Compare alternative reported observations, never choose the more
// favourable value. Source-field literals may have different representations;
// this check compares already projected same-owner/same-field observations.
export function collectReportedObservationConflicts(roots){
 const groups=new Map();
 for(const n of roots){
  if(n?.kind!=='DIAGNOSTIC_OBSERVATION'||n.payload?.state!=='REPORTED')continue;
  const p=n.payload;if(typeof p.eventId!=='string'||!p.eventId||!Object.hasOwn(p,'horseId')||typeof p.field!=='string'||!Object.hasOwn(p,'value'))continue;
  const key=JSON.stringify([p.eventId,p.horseId,p.field]),g=groups.get(key)??{event:p.eventId,owner:p.horseId,field:p.field,alternatives:[]};
  g.alternatives.push({id:n.id,value:structuredClone(p.value),depends:structuredClone(n.depends)});groups.set(key,g);
 }
 return freezeDeep([...groups.values()].filter(g=>new Set(g.alternatives.map(x=>JSON.stringify(x.value))).size>1).map(g=>({...g,reason:'SAME_EVENT_OWNER_FIELD_OBSERVATION_CONFLICT',refs:uniq(g.alternatives.flatMap(x=>[x.id,...x.depends]))})));
}
export function registryPairInventory({registry,current,field,pairEvidence,observationConflicts=[]}){
 const es=registryEvents(registry,current),valid=[],rejected=[],conflicts=structuredClone(observationConflicts);
 for(const w of Array.isArray(pairEvidence)?pairEvidence:[]){
  const e=es.find(e=>e.event===w?.event);
  const ok=e&&w.count===e.count&&Array.isArray(w.runners)&&w.runners.every(r=>{const p=e.rows.find(q=>q.horse===r?.horse);return p&&p.status===r.status&&p.finish===r.finish&&p.role===r.role&&p.grid===w.grid&&eq(p.positions,r.positions)&&Array.isArray(r.refs)&&p.refs.every(x=>r.refs.includes(x));});
  if(ok)valid.push(w);else{
   rejected.push({event:w?.event??null,reason:'PAIR_REGISTRY_MISMATCH',original:structuredClone(w)});
   if(e)conflicts.push({event:e.event,reason:'PAIR_REGISTRY_CONFLICT_OR_UNBOUND',registryAlternative:e,pairAlternative:structuredClone(w),refs:uniq([...e.refs,...(Array.isArray(w?.refs)?w.refs.filter(r=>typeof r==='string'):[])])});
  }
 }
 // Same-ID duplicate registry entries are already rejected; keep each
 // alternative in the race-wide conflict ledger as well.
 for(const event of uniq(registry.diagnostics.filter(d=>d.reason==='REGISTRY_EVENT_ID_OR_SCOPE'&&typeof d.event==='string').map(d=>d.event))){
  const alternatives=registry.diagnostics.filter(d=>d.event===event).map(d=>d.original);
  if(alternatives.length>1)conflicts.push({event,reason:'DUPLICATE_REGISTRY_EVENT_ALTERNATIVES',alternatives,refs:uniq(alternatives.flatMap(e=>Array.isArray(e?.refs)?e.refs.filter(r=>typeof r==='string'):[]))});
 }
 const blocked=uniq(conflicts.map(c=>c.event).filter(e=>typeof e==='string'));
 const usable=blocked.length?prepareHistoricalRegistry({current,events:es.filter(e=>!blocked.includes(e.event))}):registry;
 const inventory=prepareFieldInventory({field,pairEvidence:Array.isArray(pairEvidence)?valid.filter(w=>!blocked.includes(w.event)):pairEvidence});
 const result=freezeDeep({inventory,registry:usable,originalRegistry:registry,rejected,conflicts,blockedEvents:blocked,diagnosticRefs:uniq([...registry.diagnosticRefs,...conflicts.flatMap(c=>c.refs??[]),...rejected.flatMap(d=>Array.isArray(d.original?.refs)?d.original.refs.filter(r=>typeof r==='string'):[])])});
 raceScopes.add(result);return result;
}

export function validateRaceEvidence(e,current){if(!raceScopes.has(e)||!registries.has(e.registry)||e.registry.scope.event!==current.event||e.registry.scope.date!==current.date||e.registry.scope.cutoff!==current.cutoff||e.registry.scope.venue!==current.venue||!contextKeys.every(k=>e.registry.scope.context[k]===current.context[k]))throw Error('RACE_EVIDENCE_SCOPE_NOT_ISSUED');return e;}

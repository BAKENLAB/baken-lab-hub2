// Global simultaneous feasibility of a historical template, not a forecast.
// Never merge ordinal positions across different events or grids.
import {uniq,validResponseRank} from './normal-eye-response.mjs';
const active=x=>!['CANCELLED','EXCLUDED'].includes(x.status);
const validRole=x=>['FORWARD','OTHER'].includes(x);
const gridLabels=g=>typeof g==='string'&&/^CORNER:[1-4](?:,[1-4]){1,3}$/.test(g)?g.slice(7).split(',').map(Number):[];
const key=xs=>JSON.stringify([...xs].sort());
const boundRefs=r=>Array.isArray(r)&&r.length>0&&r.every(x=>typeof x==='string'&&x.length)&&new Set(r).size===r.length;
export function reconcileFieldTemplates({field,horse,role,pairEvidence}){
 const possible=field.filter(active),ids=possible.map(x=>x.horse),byHorse=new Map(possible.map(x=>[x.horse,x]));
 const held=[],invalid=[],groups=new Map(),templates=[];
 const fieldValid=ids.length===byHorse.size&&possible.every(x=>typeof x.horse==='string'&&x.horse.length&&x.status==='ACTIVE'&&Array.isArray(x.roles)&&x.roles.length&&x.roles.every(validRole));
 if(!fieldValid)held.push('FIELD_IDENTITY_STATUS_OR_ROLE_UNBOUND');
 if(pairEvidence===null)return {state:'DETACHED_PAIR_INPUT_NOT_SUPPLIED',templates:[],invalid:[],holds:held,refs:[],scope:'NOT_A_GLOBAL_FEASIBILITY_PROOF'};
 if(!Array.isArray(pairEvidence))return {state:'HELD',templates:[],invalid:[],holds:['PAIR_INPUT_INVALID'],refs:[],scope:'NOT_A_GLOBAL_FEASIBILITY_PROOF'};
 for(const [index,w] of pairEvidence.entries()){
  const labels=gridLabels(w?.grid),rs=w?.runners;
  const valid=typeof w?.event==='string'&&w.event.length&&labels.length>=2&&labels.every((n,i)=>!i||n>labels[i-1])&&Number.isInteger(w.count)&&w.count>=2&&w.starterBound===true&&boundRefs(w.refs)&&Array.isArray(w.horses)&&w.horses.length===2&&new Set(w.horses).size===2&&w.horses.every(h=>byHorse.has(h))&&Array.isArray(rs)&&rs.length===2&&key(rs.map(r=>r.horse))===key(w.horses)&&rs.every(r=>validRole(r.role)&&validResponseRank({finish:r.finish,count:w.count,starterBound:w.starterBound,status:r.status})&&r.status==='FINISHED'&&Array.isArray(r.positions)&&r.positions.length===labels.length&&r.positions.every(n=>Number.isInteger(n)&&n>=1&&n<=w.count)&&r.first===r.positions[0]&&r.last===r.positions.at(-1)&&boundRefs(r.refs)&&r.refs.every(x=>w.refs.includes(x)));
  if(!valid){invalid.push({index,event:w?.event??null,reason:'PAIR_WITNESS_DOMAIN_OR_BINDING_INVALID'});continue;}
  const g=groups.get(w.event)??{event:w.event,grid:w.grid,count:w.count,runners:new Map(),pairs:new Map(),refs:[],conflicts:[]};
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
  const incompatible=rr.filter(r=>!byHorse.get(r.horse).roles.includes(r.role)||r.horse===horse&&r.role!==role).map(r=>r.horse);
  const missingPairs=[];
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)if(!g.pairs.has(key([ids[i],ids[j]])))missingPairs.push([ids[i],ids[j]]);
  const state=g.conflicts.length?'CONFLICTING_SAME_EVENT_EVIDENCE':incompatible.length?'INCOMPATIBLE_HISTORICAL_TEMPLATE':missing.length||missingPairs.length?'PARTIAL_TEMPLATE_HELD':'COHERENT_HISTORICAL_TEMPLATE';
  templates.push({event:g.event,grid:g.grid,count:g.count,state,missing,missingPairs,incompatible,conflicts:uniq(g.conflicts),assignments:rr.map(r=>({horse:r.horse,role:r.role,positions:r.positions,finish:r.finish,refs:r.refs})),refs:g.refs});
 }
 if(invalid.length)held.push('INVALID_PAIR_WITNESS_PRESENT');
 if(templates.some(t=>t.conflicts.length))held.push('CONFLICTING_HISTORICAL_PAIR_EVIDENCE');
 const coherent=templates.filter(t=>t.state==='COHERENT_HISTORICAL_TEMPLATE');
 if(!coherent.length)held.push('SIMULTANEOUS_FIELD_TEMPLATE_UNPROVEN');
 // Direct co-racing is sufficient for an observed template, not necessary
 // for ability. No direct history is UNKNOWN, never a negative ability vote.
 return {state:held.length?'HELD':'COHERENT_HISTORICAL_TEMPLATE_NOT_CURRENT_CERTIFICATION',templates,invalid,holds:uniq(held),coherentEvents:coherent.map(t=>t.event),refs:uniq(templates.flatMap(t=>t.refs)),scope:'SINGLE_EVENT_GRID_COHERENCE_NOT_CURRENT_PACE_OR_ORDER_PREDICTION'};
}

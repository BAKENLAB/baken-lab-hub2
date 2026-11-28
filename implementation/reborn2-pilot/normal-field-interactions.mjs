// Pairwise observed role interactions; not physical pace or causal forecast.
// No actual role assignment is inferred from historical candidate profiles.
import {uniq} from './normal-eye-response.mjs';
const active=x=>!['CANCELLED','EXCLUDED'].includes(x.status);
const roles=(x,horse,role)=>x.horse===horse?x.roles.includes(role)?[role]:[]:x.roles;
export function reviewFieldInteractions({field,horse,role,pairEvidence=null}){
 const possible=field.filter(active),pairs=[],holds=[];
 for(let i=0;i<possible.length;i++)for(let j=i+1;j<possible.length;j++){
  const a=possible[i],b=possible[j],ar=roles(a,horse,role),br=roles(b,horse,role);
  const unknown=a.status!=='ACTIVE'||b.status!=='ACTIVE'||!ar.length||!br.length;
  const forwardPossible=ar.includes('FORWARD')&&br.includes('FORWARD');
  const forwardCertain=!unknown&&ar.length===1&&br.length===1&&forwardPossible;
  const adjacent=Number.isInteger(a.no)&&Number.isInteger(b.no)?Math.abs(a.no-b.no)===1:null;
  const history=(pairEvidence??[]).filter(w=>w.horses.length===2&&w.horses.includes(a.horse)&&w.horses.includes(b.horse)).filter(w=>{
   const x=w.runners.find(r=>r.horse===a.horse),y=w.runners.find(r=>r.horse===b.horse);
   return x&&y&&ar.includes(x.role)&&br.includes(y.role);
  });
  const matchedForward=history.filter(w=>w.runners.every(r=>r.role==='FORWARD'));
  const leadChanges=matchedForward.filter(w=>{const [x,y]=w.runners;return Math.sign(x.first-y.first)*Math.sign(x.last-y.last)<0;});
  const unresolved=unknown?'PAIR_STATUS_OR_ROLE_UNBOUND':pairEvidence===null?'PAIR_EVIDENCE_NOT_SUPPLIED':forwardPossible&&!matchedForward.length?'FORWARD_PAIR_RESPONSE_UNBOUND':null;
  if(unknown||pairEvidence!==null&&unresolved)holds.push(unresolved+':'+a.horse+'|'+b.horse);
  pairs.push({horses:[a.horse,b.horse],status:[a.status,b.status],roleOptions:[ar,br],adjacent,forwardPossible,forwardCertain,history:history.map(w=>({event:w.event,grid:w.grid,runners:w.runners,refs:w.refs})),forwardWitnessEvents:uniq(matchedForward.map(w=>w.event)),observedLeadChangeEvents:uniq(leadChanges.map(w=>w.event)),state:unresolved?'HELD':matchedForward.length?'OBSERVED_PAIR_RESPONSE':'NO_SHARED_FORWARD_ROLE_IN_SCENARIO',holds:unresolved?[unresolved]:[],refs:uniq([...(a.refs??[]),...(b.refs??[]),...history.flatMap(w=>w.refs)])});
 }
 return {role,pairs,holds:uniq(holds),pairCount:pairs.length,forwardPairs:pairs.filter(p=>p.forwardPossible).map(p=>p.horses),scope:'OBSERVED_PAIR_RELATIONS_NOT_SIMULTANEOUS_PACE_PROOF',evidenceSupplied:pairEvidence!==null,refs:uniq(pairs.flatMap(p=>p.refs))};
}

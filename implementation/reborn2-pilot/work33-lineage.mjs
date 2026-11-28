// Claim-specific lineage helpers; no I/O, no authority or grade decisions.
import assert from 'node:assert/strict';
const uniq=a=>[...new Set(a)].sort();
const roots=f=>[f.root,...(f.corroboratingRoots??[])];
const sameOwner=(a,b)=>a&&b&&a.event===b.event&&a.horseId===b.horseId&&a.pastNo===b.pastNo;
export function pairedOrdinalRoots(position,label){
 if(position.unit!=='ordinal_sequence_labeled'||label.unit!=='corner_labels'||!Array.isArray(position.value)||!Array.isArray(label.value)||position.value.length!==label.value.length)return [];
 const out=[];
 for(const a of roots(position))for(const b of roots(label)){
  const x=a.binding,y=b.binding;
  if(!sameOwner(x,y)||!x.pairKey||x.pairKey!==y.pairKey||a.observedAt!==b.observedAt||!x.sourcePin||x.sourcePin!==y.sourcePin||x.sourceRef!==y.sourceRef||x.sourceRow===null||x.sourceRow!==y.sourceRow)continue;
  out.push({position:a,label:b});
 }
 return [...new Map(out.map(x=>[x.position.packetDigest+'|'+x.label.packetDigest,x])).values()];
}
export function matchingTacticalSources({eventId,row,nodes,time,snapshotPin}){
 const o=row?.observations.cornerPositionsLiteral;if(o?.state!=='REPORTED_DIAGNOSTIC_FACT'||!snapshotPin)return [];
 const obs=nodes.get(o.evidenceId);if(!obs||obs.payload.eventId!==eventId||obs.payload.horseId!==row.nativeId)return [];
 const candidates=obs.depends.map(id=>nodes.get(id)).filter(n=>{
  if(n?.kind!=='DIAGNOSTIC_SOURCE_FIELD'||n.payload.field!=='cornerPositionsLiteral'||n.payload.eventId!==eventId||n.payload.horseId!==row.nativeId)return false;
  const r=n.payload.root.original,b=r.binding;
  let tag;try{tag=JSON.parse(n.payload.root.rowPointer);}catch{return false;}
  return Array.isArray(tag.cornerLabels)&&!tag.unlabeledCorroboration&&['POSITION','LABEL'].includes(tag.sourceRole)&&r.observedAt===time&&b?.sourcePin===snapshotPin&&b.event===eventId&&b.horseId===row.nativeId&&b.pastNo===row.observations.no.value&&b.sourceEvent===eventId&&b.sourceRow!==null;
 });
 const getTag=n=>JSON.parse(n.payload.root.rowPointer);
 const result=[];
 for(const n of candidates.filter(n=>getTag(n).sourceRole==='POSITION')){
  const a=n.payload.root.original,t=getTag(n);
  for(const m of candidates.filter(n=>getTag(n).sourceRole==='LABEL')){
   const b=m.payload.root.original,u=getTag(m);
   if(a.binding.pairKey===b.binding.pairKey&&t.pairedRootDigest===b.packetDigest&&u.pairedRootDigest===a.packetDigest&&JSON.stringify(t.cornerLabels)===JSON.stringify(u.cornerLabels))result.push(n.id,m.id);
  }
 }
 return uniq(result);
}
export function mergeStatusEntries(entries){
 const known=entries.filter(x=>x.value!=='UNKNOWN'),active=known.length?known:entries;
 const values=uniq(active.map(x=>x.value));
 return {conflict:values.length!==1,value:values.length===1?values[0]:null,refs:uniq(active.flatMap(x=>x.refs)),unknownRefs:uniq(entries.filter(x=>x.value==='UNKNOWN').flatMap(x=>x.refs))};
}
// Verify exact source-root closure and explicit derived claim links. This is
// a causal-link candidate, not proof of true ability, nor a promotion rule.
export function checkEyeClaimLink({feedback:f,on,off,addedSupported,affected,graph}){
 if(!f.eyeId||!f.findingId||!affected.has(f.target))return null;
 const eye=on.items.find(x=>x.item===f.eye)?.findings.find(q=>q.id===f.eyeId);
 const common=on.items.find(x=>x.item===f.target)?.findings.find(q=>q.id===f.findingId);
 if(!eye||!common||common.value?.eyeId!==eye.id||off.items.find(x=>x.item===f.target)?.findings.some(q=>q.id===common.id))return null;
 // The exact affected common claim must be substantively new, not a new
 // ID or ref count on an existing finding.
 const semantic=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(semantic):Object.fromEntries(Object.keys(x).sort().filter(k=>!['id','eyeId','findingId','commonFindingId','refs','directRefs','evidenceId','eyeFeedback'].includes(k)).map(k=>[k,semantic(x[k])]));
 const sig=q=>JSON.stringify(semantic({type:q.type??null,state:q.state??null,value:q.value??null,limits:q.limits??[]}));
 if(off.items.find(x=>x.item===f.target)?.findings.some(q=>sig(q)===sig(common)))return null;
 const nodes=new Map(graph.roots.map(n=>[n.id,n])),closure=direct=>{const seen=new Set(),active=new Set();function visit(id){assert(!active.has(id),'EYE_CLOSURE_CYCLE');if(seen.has(id))return;const n=nodes.get(id);assert(n,'EYE_ROOT_MISSING');active.add(id);for(const d of n.depends)visit(d);active.delete(id);seen.add(id);}for(const id of direct)visit(id);return uniq([...seen]);};
 const exact=x=>JSON.stringify(closure(x.directRefs??[]))===JSON.stringify(uniq(x.refs??[]));
 if(!exact(eye)||!exact(common)||!eye.refs.every(id=>common.refs.includes(id)))return null;
 const support=addedSupported.filter(p=>p.state==='SUPPORT'&&p.eyeId===eye.id&&p.commonFindingId===common.id&&p.mode===f.mode&&p.scenario===f.scenario&&common.refs.every(id=>p.refs.includes(id))&&JSON.stringify(closure(p.refs))===JSON.stringify(uniq(p.refs))&&Array.isArray(p.counter)&&p.counter.length===0);
 if(!support.length)return null;
 return {eye:f.eye,target:f.target,eyeId:eye.id,commonFindingId:common.id,paths:support.map(p=>({kind:p.kind,scenario:p.scenario,mode:p.mode,refs:p.refs})),scope:'EXPLICIT_CLAIM_LINK_AND_ROOT_CLOSURE_NOT_CURRENT_CERTIFICATION'};
}

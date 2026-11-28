// Claim-specific lineage helpers; no I/O, no authority or grade decisions.
import assert from 'node:assert/strict';
const uniq=a=>[...new Set(a)].sort();
const roots=f=>[f.root,...(f.corroboratingRoots??[])];
const str=x=>typeof x==='string'&&x.length>0;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const pin=x=>typeof x==='string'&&/^(?:[a-f0-9]{40}|[a-f0-9]{64}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(x);
const event=x=>typeof x==='string'&&/^(?:JRA|NAR)-\d{2}-\d{8}-\d{2}$/.test(x);
const validOwner=b=>b&&event(b.event)&&typeof b.horseId==='string'&&(b.event.startsWith('JRA-')?/^\d{10}$/:/^\d{11}$/).test(b.horseId)&&Number.isInteger(b.pastNo)&&b.pastNo>=1&&b.pastNo<=24;
const validRow=x=>Number.isSafeInteger(x)&&x>=0||typeof x==='string'&&/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+$/.test(x);
const validSource=r=>r&&hex(r.packetDigest)&&str(r.observedAt)&&validOwner(r.binding)&&pin(r.binding.sourcePin)&&hex(r.binding.pairKey)&&str(r.binding.sourceRef)&&r.binding.sourceEvent===r.binding.event&&validRow(r.binding.sourceRow);
const sameOwner=(a,b)=>validOwner(a)&&validOwner(b)&&a.event===b.event&&a.horseId===b.horseId&&a.pastNo===b.pastNo;
const samePair=(a,b)=>validSource(a)&&validSource(b)&&sameOwner(a.binding,b.binding)&&a.binding.pairKey===b.binding.pairKey&&a.observedAt===b.observedAt&&a.binding.sourcePin===b.binding.sourcePin&&a.binding.sourceRef===b.binding.sourceRef&&a.binding.sourceRow===b.binding.sourceRow;
export function pairedOrdinalRoots(position,label){
 if(position.unit!=='ordinal_sequence_labeled'||label.unit!=='corner_labels'||!Array.isArray(position.value)||!Array.isArray(label.value)||position.value.length!==label.value.length)return [];
 const out=[];
 for(const a of roots(position))for(const b of roots(label)){
  if(!samePair(a,b))continue;
  out.push({position:a,label:b});
 }
 return [...new Map(out.map(x=>[x.position.packetDigest+'|'+x.label.packetDigest,x])).values()];
}
export function matchingTacticalSources({eventId,row,nodes,time,snapshotPin}){
 const o=row?.observations.cornerPositionsLiteral;if(o?.state!=='REPORTED_DIAGNOSTIC_FACT'||!snapshotPin)return [];
 const obs=nodes.get(o.evidenceId);if(!obs||!Array.isArray(obs.depends)||obs.payload.eventId!==eventId||obs.payload.horseId!==row.nativeId)return [];
 const candidates=obs.depends.map(id=>nodes.get(id)).filter(n=>{
  if(n?.kind!=='DIAGNOSTIC_SOURCE_FIELD'||n.payload.field!=='cornerPositionsLiteral'||n.payload.eventId!==eventId||n.payload.horseId!==row.nativeId)return false;
  const r=n.payload.root?.original,b=r?.binding;if(!validSource(r))return false;
  let tag;try{tag=JSON.parse(n.payload.root.rowPointer);}catch{return false;}
  return Array.isArray(tag.cornerLabels)&&!tag.unlabeledCorroboration&&['POSITION','LABEL'].includes(tag.sourceRole)&&r.observedAt===time&&b?.sourcePin===snapshotPin&&b.event===eventId&&b.horseId===row.nativeId&&b.pastNo===row.observations.no.value&&b.sourceEvent===eventId&&b.sourceRow!==null;
 });
 const getTag=n=>JSON.parse(n.payload.root.rowPointer);
 const result=[];
 for(const n of candidates.filter(n=>getTag(n).sourceRole==='POSITION')){
  const a=n.payload.root.original,t=getTag(n);
  for(const m of candidates.filter(n=>getTag(n).sourceRole==='LABEL')){
   const b=m.payload.root.original,u=getTag(m);
   if(samePair(a,b)&&t.pairedRootDigest===b.packetDigest&&u.pairedRootDigest===a.packetDigest&&JSON.stringify(t.cornerLabels)===JSON.stringify(u.cornerLabels))result.push(n.id,m.id);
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
 // A linked candidate is not a certification of all material counters.
 // Retain other route counter reviews and unresolved comparison state.
 const remainingCounters=(on.counterPaths??[]).map(p=>({kind:p.kind,scenario:p.scenario,mode:p.mode,state:p.state,refs:p.refs??[]}));
 return {eye:f.eye,target:f.target,eyeId:eye.id,commonFindingId:common.id,paths:support.map(p=>({kind:p.kind,scenario:p.scenario,mode:p.mode,refs:p.refs})),remainingCounters,scope:'EXPLICIT_CLAIM_LINK_AND_ROOT_CLOSURE_NOT_CURRENT_CERTIFICATION'};
}

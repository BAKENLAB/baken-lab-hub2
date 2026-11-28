// Claim-specific lineage helpers; no I/O, no authority or grade decisions.
import assert from 'node:assert/strict';
import {validOrdinalPair} from './normal-value-contract.mjs';
import {epochMicros} from './exact-time.mjs';
import {verifyEvidenceGraph} from './work33-graph-guard.mjs';
const uniq=a=>[...new Set(a)].sort();
const roots=f=>[f.root,...(f.corroboratingRoots??[])];
const str=x=>typeof x==='string'&&x.length>0;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const pin=x=>typeof x==='string'&&/^(?:[a-f0-9]{40}|[a-f0-9]{64}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(x);
const event=x=>typeof x==='string'&&/^(?:JRA|NAR)-\d{2}-\d{8}-\d{2}$/.test(x);
const validOwner=b=>b&&validEvent(b.event)&&typeof b.horseId==='string'&&(b.event.startsWith('JRA-')?/^\d{10}$/:/^\d{11}$/).test(b.horseId)&&Number.isInteger(b.pastNo)&&b.pastNo>=1&&b.pastNo<=24;
const validRow=x=>Number.isSafeInteger(x)&&x>=0||typeof x==='string'&&/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+$/.test(x);
const validEvent=e=>event(e)&&epochMicros(e.slice(7,11)+'-'+e.slice(11,13)+'-'+e.slice(13,15)+'T00:00:00Z')!==null&&Number(e.slice(-2))>=1&&Number(e.slice(-2))<=14;
const sourceEvent=ref=>{
 if(typeof ref!=='string')return null;
 const j=/^\/JRADB\/accessS\.html\?CNAME=pw01sde(?:01|10)(\d\d)\d{4}\d\d\d\d(\d\d)(\d{8})\/[a-fA-F0-9]{2}$/.exec(ref);
 if(j)return 'JRA-'+j[1]+'-'+j[3]+'-'+j[2];
 try{const u=new URL(ref),p=u.searchParams;if(u.origin!=='https://www.keiba.go.jp'||u.username||u.password||u.hash||u.pathname!=='/KeibaWeb/TodayRaceInfo/RaceMarkTable'||[...p].length!==3||p.getAll('k_babaCode').length!==1||p.getAll('k_raceDate').length!==1||p.getAll('k_raceNo').length!==1||!/^\d{2}$/.test(p.get('k_babaCode'))||!/^\d{4}\/\d\d\/\d\d$/.test(p.get('k_raceDate'))||!/^\d{1,2}$/.test(p.get('k_raceNo')))return null;
 return 'NAR-'+p.get('k_babaCode')+'-'+p.get('k_raceDate').replaceAll('/','')+'-'+p.get('k_raceNo').padStart(2,'0');}catch{return null;}
};
const validSource=r=>r&&hex(r.packetDigest)&&epochMicros(r.observedAt)!==null&&validOwner(r.binding)&&pin(r.binding.sourcePin)&&hex(r.binding.pairKey)&&sourceEvent(r.binding.sourceRef)===r.binding.event&&r.binding.sourceEvent===r.binding.event&&validRow(r.binding.sourceRow);
const sameOwner=(a,b)=>validOwner(a)&&validOwner(b)&&a.event===b.event&&a.horseId===b.horseId&&a.pastNo===b.pastNo;
const samePair=(a,b)=>validSource(a)&&validSource(b)&&sameOwner(a.binding,b.binding)&&a.binding.pairKey===b.binding.pairKey&&a.observedAt===b.observedAt&&a.binding.sourcePin===b.binding.sourcePin&&a.binding.sourceRef===b.binding.sourceRef&&a.binding.sourceRow===b.binding.sourceRow;
export function pairedOrdinalRoots(position,label){
 if(position.unit!=='ordinal_sequence_labeled'||label.unit!=='corner_labels'||!validOrdinalPair(position.value,label.value))return [];
 const out=[];
 for(const a of roots(position))for(const b of roots(label)){
  if(!samePair(a,b))continue;
  out.push({position:a,label:b});
 }
 return [...new Map(out.map(x=>[x.position.packetDigest+'|'+x.label.packetDigest,x])).values()];
}
export function matchingTacticalSources({eventId,row,nodes,time,snapshotPin}){
 const o=row?.observations?.cornerPositionsLiteral;if(o?.state!=='REPORTED_DIAGNOSTIC_FACT'||!snapshotPin)return [];
 const obs=nodes.get(o.evidenceId);if(!obs||!Array.isArray(obs.depends)||obs.payload.eventId!==eventId||obs.payload.horseId!==row.nativeId)return [];
 const candidates=obs.depends.map(id=>nodes.get(id)).filter(n=>{
  if(n?.kind!=='DIAGNOSTIC_SOURCE_FIELD'||n.payload.field!=='cornerPositionsLiteral'||n.payload.eventId!==eventId||n.payload.horseId!==row.nativeId)return false;
  const r=n.payload.root?.original,b=r?.binding;if(!validSource(r))return false;
  let tag;try{tag=JSON.parse(n.payload.root.rowPointer);}catch{return false;}
  return (tag.sourceRole==='POSITION'?n.payload.root.unit==='ordinal_sequence_labeled'&&Array.isArray(n.payload.root.sourceValue)&&n.payload.root.sourceValue.join(',')===o.value:tag.sourceRole==='LABEL'&&n.payload.root.unit==='corner_labels'&&JSON.stringify(n.payload.root.sourceValue)===JSON.stringify(tag.cornerLabels))&&Array.isArray(tag.cornerLabels)&&!tag.unlabeledCorroboration&&['POSITION','LABEL'].includes(tag.sourceRole)&&r.observedAt===time&&b?.sourcePin===snapshotPin&&b.event===eventId&&b.horseId===row.nativeId&&b.pastNo===row.observations.no?.value&&b.sourceEvent===eventId&&b.sourceRow!==null;
 });
 const getTag=n=>JSON.parse(n.payload.root.rowPointer);
 const result=[];
 for(const n of candidates.filter(n=>getTag(n).sourceRole==='POSITION')){
  const a=n.payload.root.original,t=getTag(n);
  for(const m of candidates.filter(n=>getTag(n).sourceRole==='LABEL')){
   const b=m.payload.root.original,u=getTag(m);
   if(validOrdinalPair(n.payload.root.sourceValue,m.payload.root.sourceValue)&&samePair(a,b)&&t.pairedRootDigest===b.packetDigest&&u.pairedRootDigest===a.packetDigest&&JSON.stringify(t.cornerLabels)===JSON.stringify(u.cornerLabels))result.push(n.id,m.id);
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
 let nodes;try{nodes=verifyEvidenceGraph(graph);}catch{return null;}
 const closure=direct=>{const seen=new Set(),active=new Set();function visit(id){assert(!active.has(id),'EYE_CLOSURE_CYCLE');if(seen.has(id))return;const n=nodes.get(id);assert(n,'EYE_ROOT_MISSING');active.add(id);for(const d of n.depends)visit(d);active.delete(id);seen.add(id);}for(const id of direct)visit(id);return uniq([...seen]);};
 const nonemptyUnique=x=>Array.isArray(x)&&x.length>0&&new Set(x).size===x.length;
 const exact=x=>nonemptyUnique(x.directRefs)&&nonemptyUnique(x.refs)&&JSON.stringify(closure(x.directRefs))===JSON.stringify(uniq(x.refs))&&x.refs.some(id=>nodes.get(id)?.kind==='DIAGNOSTIC_SOURCE_FIELD');
 try{if(!exact(eye)||!exact(common)||!eye.refs.every(id=>common.refs.includes(id)))return null;}catch{return null;}
 const relevant=(p,q)=>q.scenario===undefined||p.scenario===q.scenario&&(p.kind===q.kind||p.kind==='WIN'&&q.kind==='PLACE'||!q.kind);
 const counters=[...(on.counterPaths??[]),...(off.counterPaths??[])];
 let support;try{support=addedSupported.filter(p=>nonemptyUnique(p.refs)&&!counters.some(q=>relevant(p,q))&&p.state==='SUPPORT'&&p.eyeId===eye.id&&p.commonFindingId===common.id&&p.mode===f.mode&&p.scenario===f.scenario&&common.refs.every(id=>p.refs.includes(id))&&JSON.stringify(closure(p.refs))===JSON.stringify(uniq(p.refs))&&Array.isArray(p.counter)&&p.counter.length===0);}catch{return null;}
 if(!support.length)return null;
 // A linked candidate is not a certification of all material counters.
 // Retain other route counter reviews and unresolved comparison state.
 const remainingCounters=counters.map(p=>({kind:p.kind,scenario:p.scenario,mode:p.mode,state:p.state,refs:p.refs??[]}));
 return {eye:f.eye,target:f.target,eyeId:eye.id,commonFindingId:common.id,paths:support.map(p=>({kind:p.kind,scenario:p.scenario,mode:p.mode,refs:p.refs})),remainingCounters,scope:'EXPLICIT_CLAIM_LINK_AND_ROOT_CLOSURE_NOT_CURRENT_CERTIFICATION'};
}

// Audit every EYE definition, including no-discovery and no-return cases.
// Existing computation is not promoted to an approved grading policy.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyEvidenceGraph} from './work33-graph-guard.mjs';
const uniq=a=>[...new Set(a)].sort();
const arr=x=>Array.isArray(x)?x:[];
const ids=Array.from({length:15},(_,i)=>'EYE'+String(i+1).padStart(2,'0'));
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const semantic=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(semantic):Object.fromEntries(Object.keys(x).sort().filter(k=>!['id','eyeId','findingId','commonFindingId','refs','directRefs','evidenceId','eyeFeedback'].includes(k)).map(k=>[k,semantic(x[k])]));
const sig=x=>digest(semantic({type:x.type,state:x.state,value:x.value,limits:x.limits??[]}));
const needed={
 EYE01:'WINNER_OR_COMPARABLE_MARGIN_SEMANTICS_AND_CONTEXT',
 EYE02:'FULL_STARTER_CLASSIFICATION_AND_SECTIONAL_COMPARISON',
 EYE03:'EXACT_CHECKPOINT_RECOVERY_AND_CURRENT_RESPONSE',
 EYE04:'BOUND_MARGIN_AND_INDEPENDENT_OPPONENT_QUALITY',
 EYE05:'BOUND_PRESTART_FOLLOWUP_AND_CURRENT_RELEVANCE',
 EYE06:'DOCUMENTED_DISADVANTAGE_AND_CURRENT_SCENARIO',
 EYE07:'REPEATED_MATCHED_CONDITIONS_AND_COUNTERS',
 EYE08:'EFFECTIVE_COURSE_GEOMETRY_AND_COMPARABLE_RESPONSE',
 EYE09:'ALL_POSSIBLE_ROLES_AND_APPROVED_PACE_RESPONSE_RULE',
 EYE10:'VERIFIED_ADJACENCY_ROLE_AND_RESPONSE',
 EYE11:'COMPARABLE_PRIOR_AND_CURRENT_SAME_TYPE_FIELD',
 EYE12:'FEASIBLE_FIELD_ORDER_AND_REPEATABLE_POSITION_RESPONSE',
 EYE13:'COMPARABLE_MEASUREMENTS_OPPONENTS_AND_COUNTERS',
 EYE14:'EFFECTIVE_CLASS_TRANSFER_RULE_AND_RIVAL_STRENGTH',
 EYE15:'INDEPENDENT_CURRENT_BENEFITS_IN_SAME_SCENARIO'
};
const existing=new Set(ids.filter(id=>!['EYE06','EYE08','EYE14'].includes(id)));
const scoped=new Set(['EYE06','EYE08','EYE14']);
export function auditAllEye(on,off,graph,routeReviews){
 const nodes=verifyEvidenceGraph(graph);
 const closure=refs=>{const seen=new Set();function visit(id){if(seen.has(id))return;assert(nodes.has(id),'EYE_UNKNOWN_ROOT');seen.add(id);nodes.get(id).depends.forEach(visit);}refs.forEach(visit);return uniq([...seen]);};
 const verifyFinding=(f,horse,item)=>{
  assert(f.item===item&&f.formal===false&&typeof f.id==='string'&&arr(f.directRefs).length&&arr(f.refs).length,'FINDING_NO_EVIDENCE');
  assert(['REBORN2_NORMAL_CANDIDATE_0.1','REBORN2_NORMAL_CANDIDATE_0.2'].some(v=>digest([v,horse,item,f.type,f.value,f.directRefs])===f.id),'FINDING_CONTENT_ID');
  assert(uniq(f.directRefs).length===f.directRefs.length&&uniq(f.refs).length===f.refs.length&&JSON.stringify(closure(f.directRefs))===JSON.stringify(uniq(f.refs)),'EYE_FINDING_CLOSURE');
 };
 const results=[];
 const onIds=new Set(),offIds=new Set();
 for(const [runner,set] of [[on,onIds],[off,offIds]])for(const item of runner.items)for(const f of arr(item.findings)){assert(!set.has(f.id),'DUPLICATE_FINDING_ID');set.add(f.id);verifyFinding(f,runner.horse,item.item);}
 for(const eye of ids){
  const a=on.items.find(x=>x.item===eye),b=off.items.find(x=>x.item===eye);assert(a&&b,'MISSING_EYE_ITEM');
  assert(arr(b.findings).length===0,'EYE_OFF_DISCOVERY_LEAK');
  const discoveries=[];
  for(const f of arr(a.findings)){
   verifyFinding(f,on.horse,eye);
   const returns=[];
   for(const common of on.items.filter(x=>x.item.startsWith('RANK')))for(const g of arr(common.findings)){
    if(g.value?.eyeId!==f.id)continue;verifyFinding(g,on.horse,common.item);
    assert(f.refs.every(r=>g.refs.includes(r)),'EYE_RETURN_LOST_SOURCE');
    const old=off.items.find(x=>x.item===common.item);assert(old,'COMMON_ITEM_OFF_MISSING');
    const novelty=!arr(old.findings).some(x=>sig(x)===sig(g));
    const review=routeReviews.filter(x=>x.commonFindingId===g.id);
    returns.push({item:common.item,findingId:g.id,semanticNovelty:novelty,refs:g.refs,routeReview:review,state:!novelty?'NO_SEMANTIC_CHANGE':review.length?'ROUTE_REVIEW_RETAINED':'COMMON_REVIEW_ONLY_CURRENT_EFFECT_HELD'});
   }
   // Counter terms are recorded separately from positive evidence, never
   // converted into a score or independent second source by hashing.
   const counterTerms=Object.entries(f.value??{}).filter(([k])=>/counter|nonwin|bad/i.test(k)).map(([key,value])=>({key,value}));
   const sourceDependencies=f.refs.map(id=>nodes.get(id)).filter(n=>n.kind==='DIAGNOSTIC_SOURCE_FIELD').map(n=>({ref:n.id,sourcePin:n.payload.root.original.binding?.sourcePin??null,sourceRef:n.payload.root.original.binding?.sourceRef??null,sourceRow:n.payload.root.original.binding?.sourceRow??null,sourceRootDigest:n.payload.root.original.packetDigest}));
   const sourceGroups=uniq(sourceDependencies.map(r=>JSON.stringify([r.sourcePin,r.sourceRef,r.sourceRow])));
   const relatedCounters=[];
   for(const [side,runner] of [['ON',on],['OFF',off]])for(const p of arr(runner.counterPaths)){
    const overlap=arr(p.refs).filter(r=>f.refs.includes(r)&&nodes.get(r)?.kind==='DIAGNOSTIC_SOURCE_FIELD');
    const explicit=p.eyeId===f.id||returns.some(g=>p.commonFindingId===g.findingId);
    const sameScenario=typeof f.value?.scenario==='string'&&p.scenario===f.value.scenario;
    const differentScenario=typeof f.value?.scenario==='string'&&typeof p.scenario==='string'&&p.scenario!==f.value.scenario;
    relatedCounters.push({side,scenario:p.scenario??null,kind:p.kind??null,mode:p.mode??null,refs:arr(p.refs),sharedSourceRefs:overlap,disposition:explicit||sameScenario?'EXACT_LINK_OR_SCENARIO_REQUIRES_REVIEW':differentScenario?'OTHER_SCENARIO_RETAINED':overlap.length?'SHARED_SOURCE_RELEVANCE_UNRESOLVED':'RELEVANCE_UNRESOLVED'});
   }
   discoveries.push({findingId:f.id,type:f.type,refs:f.refs,limits:f.limits??[],counterTerms,sourceDependencies,sourceGroups,independence:'NOT_ESTABLISHED_BY_DISTINCT_HASHES',relatedCounters,returns,state:returns.some(x=>x.semanticNovelty)?'COMMON_REANALYSIS_PRESENT_CURRENT_EFFECT_UNCERTIFIED':'NO_SUBSTANTIVE_COMMON_RETURN',formalEffect:false});
  }
  results.push({eye,onState:a.state,offState:b.state,onReason:a.reason??null,offReason:b.reason??null,discoveryCount:discoveries.length,discoveries,requiredEvidence:needed[eye],implementation:existing.has(eye)?'BOUND_COMPARATIVE_RULE_IMPLEMENTED':scoped.has(eye)?'SCOPED_RULE_IMPLEMENTED_SOURCE_EXTENSION_NOT_ADMITTED':'RULE_MISSING',state:discoveries.length?'DISCOVERY_REVIEWED_NOT_CERTIFIED':existing.has(eye)?'NO_DISCOVERY_OR_HELD':'SOURCE_EXTENSION_HELD_NOT_NEGATIVE_EVIDENCE',ruleReview:on.eyeRuleReview?.review.find(r=>r.eye===eye)??null,formalEffect:false});
 }
 // No effect is allowed to disappear merely because feedback was not
 // emitted. Reject an orphan common-return reference or an OFF leak.
 const eyeIds=new Set(results.flatMap(x=>x.discoveries.map(d=>d.findingId)));
 for(const i of on.items.filter(x=>x.item.startsWith('RANK')))for(const f of arr(i.findings))if(f.value?.eyeId!==undefined)assert(eyeIds.has(f.value.eyeId),'ORPHAN_EYE_RETURN');
 for(const i of off.items.filter(x=>x.item.startsWith('RANK')))for(const f of arr(i.findings))assert(f.value?.eyeId===undefined&&!String(f.type).startsWith('EYE'),'EYE_OFF_COMMON_LEAK');
 return results;
}

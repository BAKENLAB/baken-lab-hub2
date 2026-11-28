// NORMAL EYE research rules. Pure computation, no I/O or formal grades.
// Historical comparisons never imply current ability. No thresholds added
// beyond fixed ordinal/top3 semantics; compare actual alternative histories.
import {intervalRelation,independentConditionPair,recomputeConditionalRoutes,validResponseRank} from './normal-eye-response.mjs';
import {isVerifiedScopedEye} from './normal-eye-scoped.mjs';
const uniq=a=>[...new Set(a)].sort(),finite=Number.isFinite;
const allKnown=(a,keys)=>keys.every(k=>a[k]!==null&&a[k]!==undefined);
const contextKeys=['surfaceLiteral','distanceM','goingLiteral','directionLiteral','classLiteral'];
const same=(a,b,except=[])=>contextKeys.filter(k=>!except.includes(k)).every(k=>a.context[k]!=null&&a.context[k]===b.context[k])&&(except.includes('venue')||a.venue===b.venue);
const complete=z=>Number.isInteger(z.count)&&z.count>=4&&z.starterBound===true&&Number.isInteger(z.finish)&&z.finish>=1&&z.finish<=z.count;
const top=z=>complete(z)&&z.finish<=3;
// BOUND is an abstract checkpoint-grid token used by detached original
// controls only. Actual NORMAL extractor emits CORNER:<explicit labels>.
export function checkpointGrid(z){
 if(!complete(z)||!Array.isArray(z.positions)||z.positions.length<2||z.positions.length>4||z.positions.some(n=>!Number.isInteger(n)||n<1||n>z.count))return null;
 if(z.convention==='BOUND')return 'DETACHED_BOUND:'+z.positions.length;
 if(typeof z.convention!=='string'||!/^CORNER:[1-4](?:,[1-4]){1,3}$/.test(z.convention))return null;
 const labels=z.convention.slice(7).split(',').map(Number);
 return labels.length===z.positions.length&&labels.every((n,i)=>!i||n>labels[i-1])?z.convention:null;
}
const result=(support,counter,holds=[])=>({support,counter,holds:uniq(holds)});
const comparePairs=(rows,eligible,measure)=>{
 const s=[],c=[];for(const a of rows)for(const b of rows){if(a.date<=b.date||!eligible(a,b))continue;const direction=measure(a,b);if(direction===null||direction===0)continue;const q={newer:a.event,older:b.event,detail:direction.detail,refs:uniq([...a.refs,...b.refs])};(direction.sign>0?s:c).push(q);}
 return result(s,c);
};
const pair=(a,b,detail,sign)=>({sign,detail});
const edge=(a,b,detail)=>({events:[a.event,b.event],detail,refs:uniq([...a.refs,...b.refs])});
const rowEvidence=(z,detail)=>({events:[z.event],detail,refs:z.refs});
const roleInterval=(profile,role,exclude)=>{const rows=profile?.filter(x=>x.horse!==exclude&&!['CANCELLED','EXCLUDED'].includes(x.status));if(!rows?.length||rows.some(x=>!Array.isArray(x.roles)))return null;return {min:rows.filter(x=>x.roles.length===1&&x.roles[0]===role).length,max:rows.filter(x=>!x.roles.length||x.roles.includes(role)).length,n:rows.length,unknown:rows.filter(x=>!x.roles.length||x.status!=='ACTIVE').map(x=>x.horse),refs:uniq(rows.flatMap(x=>x.refs??[]))};};
const less=(a,b)=>intervalRelation(a,b)==='LESS';
const sandwich=(profile,horse)=>{const r=profile?.find(x=>x.horse===horse);if(!r||!Number.isInteger(r.no))return null;const l=profile.find(x=>x.no===r.no-1),h=profile.find(x=>x.no===r.no+1);if(!l||!h||[l,h].some(x=>x.status!=='ACTIVE'||x.roles.length!==1))return null;return {value:l.roles[0]==='FORWARD'&&h.roles[0]==='FORWARD',refs:uniq([...r.refs,...l.refs,...h.refs])};};
// Evidence extension contract: these facts are NOT in Work33. A future
// separately admitted producer must prove these exact roles and refs.
// An unbound extension can never be treated as a positive observation.
export function evaluateScopedEye({eye,history,current,extra}){
 const e=extra?.[eye];if(!e||!isVerifiedScopedEye(e))return result([],[],['REQUIRED_SCOPED_SOURCE_NOT_ADMITTED']);
 return compareScopedResponse({eye,history,current,e});
}
// Pure comparison only, not admission or evidence generation. Narrow tests
// may exercise the arithmetic without fabricating provider records.
export function compareScopedResponse({eye,history,current,e}){
 const s=[],c=[],holds=[];
 const byEvent=new Map(history.map(z=>[z.event,z]));
 if(eye==='EYE06'){
  // Actual official incident at latest run, exact affected scenario;
  // absence of an incident report is NOT evidence of its removal.
  const z=history.find(x=>x.event===e.incident?.event);
  if(!z||z!==history[0]||!e.incident?.official||!e.removal?.explicitMechanism||!e.removal?.scenario||e.removal.state!=='MECHANISM_ABSENT_IN_CONDITIONAL_SCENARIO')return result([],[],['INCIDENT_CAUSAL_OR_SCENARIO_COMPARISON_UNBOUND']);
  for(const response of e.comparableResponses??[]){const alt=byEvent.get(response.event);if(!alt||e.removal.scenario!==response.scenario||!same(alt,current)||!complete(alt))continue;
   const q=edge(z,alt,{incident:e.incident.kind,scenario:e.removal.scenario,mechanism:e.removal.explicitMechanism,responseFinish:alt.finish});q.refs=uniq([...q.refs,...e.refs]);q.conditionRefs=e.refs;q.responseEvents=[alt.event];q.responseRefs=alt.responseRefs??alt.refs;(top(alt)?s:c).push(q);
  }
 }
 if(eye==='EYE08'){
  // Compare response at the exact effective target geometry to response
  // at a distinct geometry, holding other context constant.
  const target=e.geometries?.find(g=>g.event===current.event);
  if(!target||!target.effective||!target.shapeId)return result([],[],['EFFECTIVE_TARGET_GEOMETRY_UNBOUND']);
  for(const a of history)for(const b of history){const ga=e.geometries.find(g=>g.event===a.event),gb=e.geometries.find(g=>g.event===b.event);if(!ga?.effective||!gb?.effective||ga.shapeId!==target.shapeId||gb.shapeId===target.shapeId||!same(a,b,['venue','directionLiteral'])||!same(a,current,['venue','directionLiteral'])||!complete(a)||!complete(b)||!a.role||a.role!==b.role||a.finish*b.count===b.finish*a.count)continue;
   const q=edge(a,b,{scenario:'ORDINAL_'+a.role,targetShape:target.shapeId,otherShape:gb.shapeId,targetFinish:a.finish,otherFinish:b.finish});q.conditionRefs=uniq([...target.refs,...ga.refs,...gb.refs]);q.responseRefs=a.responseRefs??a.refs;q.responseEvents=[a.event];q.refs=uniq([...q.refs,...q.conditionRefs]);(a.finish*b.count<b.finish*a.count?s:c).push(q);
  }
 }
 if(eye==='EYE14'){
  // A class name or transfer label is insufficient. Require effective
  // ordered rule AND direct comparable response to each current rival.
  const rule=e.rule,previous=history[0];
  if(!previous||!rule?.effective||rule.fromEvent!==previous.event||rule.toEvent!==current.event||rule.relation!=='LOWER_COMPETITION_LEVEL'||!e.transfer?.verified||!Array.isArray(e.rivalRelations)||!e.currentRivals?.length)return result([],[],['EFFECTIVE_CLASS_TRANSFER_OR_RIVAL_EVIDENCE_UNBOUND']);
  for(const id of e.currentRivals){const rel=e.rivalRelations.filter(x=>x.rival===id);if(!rel.length){holds.push('CURRENT_RIVAL_UNRESOLVED:'+id);continue;}for(const x of rel){if(!byEvent.has(x.event)||!['SUPPORT','COUNTER'].includes(x.order)){holds.push('RIVAL_COMPARISON_UNRESOLVED:'+id);continue;}const z=byEvent.get(x.event);const q={events:[x.event,previous.event],detail:{rival:id,order:x.order,rule:rule.relation,scenario:z.role?'ORDINAL_'+z.role:null},refs:uniq([...e.refs,...x.refs]),conditionRefs:e.refs,responseRefs:z.responseRefs??z.refs,responseEvents:[x.event]};(x.order==='SUPPORT'?s:c).push(q);}}
 }
 return result(s,c,holds.length?holds:s.length||c.length?[]:['NO_COMPARABLE_SCOPED_RESPONSE']);
}
export function evaluateEyeRules({history,current,field,horse,extra=null}){
 const H=[...history].sort((a,b)=>b.date.localeCompare(a.date)),latest=H[0],out={};
 const eligible=(a,b)=>same(a,b)&&complete(a)&&complete(b);
 // EYE01: a worse finish but a smaller actual same-race winner clock gap
 // than the horse's own earlier better finish, not an arbitrary close-loss threshold.
 out.EYE01=comparePairs(H,(a,b)=>eligible(a,b)&&a.finish>b.finish&&finite(a.gap)&&finite(b.gap),(a,b)=>a.gap===b.gap?null:pair(a,b,{finish:[b.finish,a.finish],winnerGapMs:[b.gap,a.gap]},b.gap-a.gap));
 out.EYE02=result([],[],[]);for(const z of H){if(!complete(z)||!z.sectionRank||z.finish===1)continue;const [lo,hi]=z.sectionRank;if(hi<z.finish)out.EYE02.support.push(rowEvidence(z,{finish:z.finish,sectionRank:z.sectionRank}));else if(lo>=z.finish)out.EYE02.counter.push(rowEvidence(z,{finish:z.finish,sectionRank:z.sectionRank}));}
 out.EYE03=result([],[],[]);for(const z of H){if(!checkpointGrid(z)||!z.positions.some((n,i)=>i>0&&n>z.positions[0]))continue;const recovered=z.finish<Math.max(...z.positions);(recovered?out.EYE03.support:out.EYE03.counter).push(rowEvidence(z,{positions:z.positions,finish:z.finish,convention:z.convention,role:z.role}));}
 out.EYE04={...result([],[],[]),historical:[]};out.EYE05=result([],[],[]);
 const peerWitnesses=new Map();
 const peerRefs=x=>Array.isArray(x)&&x.length>0&&x.every(r=>typeof r==='string'&&r.length>0)&&new Set(x).size===x.length;
 for(const z of H)for(const p of z.opponents??[]){
  if(!p.later?.length)continue;
  for(const l of p.later){if(!l.comparable||!l.complete||!peerRefs(z.refs)||!peerRefs(p.refs)||!peerRefs(l.refs)||!validResponseRank(l)||!validResponseRank({finish:p.finish,count:z.count,status:p.status,starterBound:z.starterBound})||typeof p.horse!=='string'||!p.horse||typeof l.event!=='string'||!l.event||l.event===z.event)continue;
   const q={events:[z.event,l.event],detail:{peer:p.horse,ownFinish:z.finish,peerFinish:p.finish,laterFinish:l.finish},refs:uniq([...z.refs,...p.refs,...l.refs])};
   // Later success is an opponent result, not a proof of today's superiority.
   const key=JSON.stringify([horse,z.event,p.horse,l.event]);
   const entry=peerWitnesses.get(key)??new Map(),signature=JSON.stringify(q.detail),prior=entry.get(signature);
   entry.set(signature,prior?{...prior,refs:uniq([...prior.refs,...q.refs])}:q);peerWitnesses.set(key,entry);
   if(complete(z)&&z.finish>p.finish&&finite(z.gap)&&p.winner===true){
    // Relative closeness against a documented later performer compared
    // with this subject's other exact-context losses.
    for(const b of H.filter(b=>b.event!==z.event&&same(z,b)&&finite(b.gap)&&b.finish>1)){
     const x={events:[z.event,b.event,l.event],detail:{peer:p.horse,gapMs:z.gap,comparisonGapMs:b.gap,laterFinish:l.finish},refs:uniq([...q.refs,...b.refs])};if(l.finish>3){
      out.EYE04.historical.push({...x,state:'LATER_PEER_NONPLACE_NOT_SUBJECT_COUNTER',currentEffect:'HELD'});
     }else if(z.gap<b.gap)out.EYE04.support.push(x);else if(z.gap>b.gap)out.EYE04.counter.push(x);
    }
   }
  }
 }
 for(const [key,versions] of peerWitnesses){
  if(versions.size!==1){out.EYE05.holds.push('CONFLICTING_LOGICAL_PEER_WITNESS:'+key);continue;}
  const q=[...versions.values()][0];
  (q.detail.laterFinish<=3?out.EYE05.support:out.EYE05.counter).push(q);
 }
 // A conflicting peer cannot become a positive EYE04 premise either.
 const conflictPeers=new Set([...peerWitnesses].filter(([,v])=>v.size!==1).map(([k])=>k));
 out.EYE05.conflicts=[...peerWitnesses].filter(([,v])=>v.size!==1).map(([key,v])=>({key,alternatives:[...v.values()],reason:'UNRESOLVED_SOURCE_CONTRADICTION'}));
 for(const k of ['support','counter'])out.EYE04[k]=out.EYE04[k].filter(q=>!conflictPeers.has(JSON.stringify([horse,q.events[0],q.detail.peer,q.events[2]])));
 if(conflictPeers.size)out.EYE04.holds.push('CONFLICTING_PEER_WITNESS_HELD');
 for(const k of ['support','counter','historical']){const m=new Map();for(const q of out.EYE04[k]){const key=JSON.stringify([q.events,q.detail,q.state??null]),p=m.get(key);m.set(key,p?{...p,refs:uniq([...p.refs,...q.refs])}:q);}out.EYE04[k]=[...m.values()];}
 out.EYE06=evaluateScopedEye({eye:'EYE06',history:H,current,extra});
 out.EYE07={...result([],[],[]),historical:[],unresolvedContextHistory:[]};
 const contextKnown=latest&&contextKeys.every(k=>latest.context[k]!=null&&current.context[k]!=null);
 if(!contextKnown)for(const z of H.filter(x=>validResponseRank(x)))out.EYE07.unresolvedContextHistory.push({...rowEvidence(z,{finish:z.finish,context:z.context}),state:'HISTORICAL_FACT_CURRENT_CONTEXT_UNBOUND',currentEffect:'HELD'});
 if(latest&&!same(latest,current)&&contextKeys.every(k=>latest.context[k]!=null&&current.context[k]!=null)){
  const exactHist=H.filter(x=>x!==latest&&same(x,current)&&complete(x));
  for(const z of H.filter(x=>x!==latest&&same(x,current)&&!complete(x)&&Number.isInteger(x.finish)&&x.finish>=1&&x.finish<=24&&x.status==='FINISHED'))out.EYE07.historical.push({...edge(z,latest,{returnContext:current.context,finish:z.finish}),state:'HISTORICAL_REPORTED_FINISH_UNCLASSIFIED',responseEvent:z.event,role:z.role??null,convention:z.convention??null,currentEffect:'NOT_ADJUDICATED',holds:['STARTER_COUNT_OR_CLASSIFICATION_UNBOUND']});
  // Keep actual outcome even if role/grid or repeated response is unknown.
  // Historical favorable/adverse observation is not a current route claim.
  for(const z of exactHist){
   const q=edge(z,latest,{returnContext:current.context,finish:z.finish});
   out.EYE07.historical.push({...q,state:top(z)?'HISTORICAL_SUPPORT':'HISTORICAL_COUNTER',responseEvent:z.event,role:z.role??null,convention:z.convention??null,currentEffect:'NOT_ADJUDICATED',holds:[...(!['FORWARD','OTHER'].includes(z.role)||!(z.convention==='BOUND'||checkpointGrid(z))?['ROLE_OR_CHECKPOINT_UNBOUND']:[])]});
  }
  const matches=exactHist.filter(x=>['FORWARD','OTHER'].includes(x.role)&&(x.convention==='BOUND'||checkpointGrid(x)));
  for(const role of ['FORWARD','OTHER']){
   const rs=matches.filter(z=>z.role===role),good=rs.filter(top),bad=rs.filter(z=>!top(z));
   for(const z of bad){const q=edge(z,latest,{scenario:'ORDINAL_'+role,role,returnContext:current.context,finish:z.finish});q.responseEvents=[z.event];q.conditionRefs=z.contextRefs??[];q.responseRefs=z.responseRefs??z.refs;out.EYE07.counter.push(q);}
   if(new Set(good.map(z=>z.event)).size>=2)for(const z of good){
    const q=edge(z,latest,{scenario:'ORDINAL_'+role,role,returnContext:current.context,finish:z.finish});
    q.responseEvents=[z.event];q.conditionRefs=z.contextRefs??[];q.responseRefs=z.responseRefs??z.refs;
    out.EYE07.support.push(q);
   }
  }
 }
 out.EYE08=evaluateScopedEye({eye:'EYE08',history:H,current,extra});
 out.EYE09=result([],[],[]);out.EYE10=result([],[],[]);out.EYE11=result([],[],[]);out.EYE12=result([],[],[]);
 for(const role of ['FORWARD','OTHER']){
  const now=roleInterval(field,'FORWARD',null),sameNow=roleInterval(field,role,horse);
  const own=field.find(x=>x.horse===horse);if(own?.status!=='ACTIVE'||!own.roles.includes(role))continue;
  const related=H.filter(z=>same(z,current)&&complete(z)&&z.role===role&&z.profile);
  for(const a of related)for(const b of related){
   if(a.event===b.event)continue;const ap=roleInterval(a.profile,'FORWARD',null),bp=roleInterval(b.profile,'FORWARD',null),as=roleInterval(a.profile,role,horse),bs=roleInterval(b.profile,role,horse);
   const similar=(x,y)=>intervalRelation(x,y)==='OVERLAP';
   const add=(eye,detail,refs)=>{if(a.finish*b.count===b.finish*a.count)return;const q=edge(a,b,{...detail,scenario:'ORDINAL_'+role,finish:[a.finish,b.finish]});q.refs=uniq([...q.refs,...refs]);q.responseEvents=[a.event];q.conditionRefs=uniq(refs);q.responseRefs=a.responseRefs??a.refs;(a.finish*b.count<b.finish*a.count?out[eye].support:out[eye].counter).push(q);};
   if(similar(now,ap)&&less(ap,bp))add('EYE09',{current:now,matched:ap,alternative:bp},[...now.refs,...ap.refs,...bp.refs]);
   if(similar(sameNow,as)&&less(as,bs))add('EYE11',{current:sameNow,matched:as,alternative:bs},[...sameNow.refs,...as.refs,...bs.refs]);
   const x=sandwich(field,horse),y=sandwich(a.profile,horse),z=sandwich(b.profile,horse);
   if(x?.value===true&&y?.value===true&&z?.value===false)add('EYE10',{adjacentForward:true,alternative:false},[...x.refs,...y.refs,...z.refs]);
   if(similar(now,ap)&&['LESS','MORE'].includes(intervalRelation(now,bp))&&checkpointGrid(a)&&checkpointGrid(a)===checkpointGrid(b)){
    const improvement=a.positions[0]*b.count<b.positions[0]*a.count&&a.positions.at(-1)*b.count<b.positions.at(-1)*a.count;
    const deterioration=a.positions[0]*b.count>b.positions[0]*a.count&&a.positions.at(-1)*b.count>b.positions.at(-1)*a.count;
    if(improvement||deterioration){const q=edge(a,b,{scenario:'ORDINAL_'+role,positionImproved:improvement,matched:a.positions,alternative:b.positions,finish:[a.finish,b.finish]});q.refs=uniq([...q.refs,...now.refs,...ap.refs,...(bp?.refs??[])]);(improvement&&a.finish*b.count<b.finish*a.count?out.EYE12.support:out.EYE12.counter).push(q);}
   }
  }
 }
 out.EYE13=comparePairs(H,(a,b)=>eligible(a,b)&&a.finish>=b.finish&&finite(a.gap)&&finite(b.gap)&&finite(a.final)&&finite(b.final)&&(a.opponents??[]).some(p=>(b.opponents??[]).some(q=>q.horse===p.horse)),(a,b)=>{
  const gap=b.gap-a.gap,final=b.final-a.final;return gap>0&&final>0?pair(a,b,{gapMs:[b.gap,a.gap],finalMs:[b.final,a.final],finish:[b.finish,a.finish]},1):gap<0&&final<0?pair(a,b,{gapMs:[b.gap,a.gap],finalMs:[b.final,a.final],finish:[b.finish,a.finish]},-1):null;});
 out.EYE14=evaluateScopedEye({eye:'EYE14',history:H,current,extra});
 // EYE15 is calculated later after applicability and independent source
 // groups have been checked; never count two descriptions of one run.
 out.EYE15=result([],[],['INDEPENDENT_CURRENT_CONDITION_COMBINATION_NOT_ESTABLISHED']);
 for(const [eye,r] of Object.entries(out))if(!r.support.length&&!r.counter.length&&!r.holds.length)r.holds.push('NO_BOUND_COMPARABLE_DISCOVERY:'+eye);
 return out;
}

const targets={EYE01:'RANK28',EYE02:'RANK25',EYE03:'RANK74',EYE04:'RANK29',EYE05:'RANK37',EYE06:'RANK73',EYE07:'RANK95',EYE08:'RANK45',EYE09:'RANK63',EYE10:'RANK66',EYE11:'RANK65',EYE12:'RANK70',EYE13:'RANK32',EYE14:'RANK40',EYE15:'RANK97'};
const dimension={EYE01:'HISTORICAL_MARGIN',EYE02:'HISTORICAL_SECTION',EYE03:'RECOVERY',EYE04:'OPPONENT',EYE05:'OPPONENT',EYE06:'INCIDENT',EYE07:'CONTEXT',EYE08:'GEOMETRY',EYE09:'FIELD_COMPOSITION',EYE10:'FIELD_COMPOSITION',EYE11:'FIELD_COMPOSITION',EYE12:'FIELD_COMPOSITION',EYE13:'HISTORICAL_MEASUREMENT',EYE14:'CLASS'};
export function recalculateEyeClaims({rules,history,current,field,horse,paths,comparisons,sourceGroups,rosterBound,refs,emit,items,extra=null}){
 const review=[],returned=[],byEvent=new Map(history.map(z=>[z.event,z]));
 const own=field.find(x=>x.horse===horse);
 function assess(eye,r){
  // Evaluate each supportive event pair against the specific current
  // context/role/route. No positive promotion by counts or labels.
  const support=r.support.flatMap(q=>{
   const events=q.events??[q.newer,q.older],zs=events.map(e=>byEvent.get(e)).filter(Boolean);
   const applicable=zs.filter(z=>same(z,current)&&complete(z)&&(!q.responseEvents?.length||q.responseEvents.includes(z.event)));
   const explicit=q.detail.scenario??(q.detail.role?'ORDINAL_'+q.detail.role:null);
   const scenarios=explicit?[explicit]:uniq(applicable.map(z=>z.role?'ORDINAL_'+z.role:null).filter(Boolean));
   return (scenarios.length?scenarios:[null]).map(scenario=>{
   const responseApplicable=applicable.filter(z=>scenario&&'ORDINAL_'+z.role===scenario);
   const relevant=paths.filter(p=>scenario?p.scenario===scenario:p.events.some(z=>responseApplicable.some(a=>a.event===z.event)));
   const positive=relevant.filter(p=>p.state==='SUPPORT'&&p.events.some(z=>applicable.some(a=>a.event===z.event)));
   const counter=relevant.filter(p=>p.state==='COUNTER'||p.state==='MIXED');
   const holds=[...r.holds,...(own?.status!=='ACTIVE'?['SUBJECT_NOT_CONFIRMED_ACTIVE']:[]),...(!rosterBound?['CURRENT_ROSTER_UNVERIFIED']:[]),...(!own?.roles.length?['SUBJECT_ROLE_UNKNOWN']:[]),...(!responseApplicable.length?['CURRENT_CONTEXT_OR_ROLE_NOT_BOUND']:[]),...(!scenario?['CLAIM_SCENARIO_UNBOUND']:[])];
   // Compare actual same-claim alternatives, not unrelated scenarios.
   const relevantCounters=r.counter.filter(c=>!scenario||!c.detail.scenario||c.detail.scenario===scenario);
   if(relevantCounters.length||counter.length)holds.push('RELEVANT_COUNTER_REQUIRES_ADJUDICATION');
   const rivals=comparisons.filter(c=>c.state==='HELD'||c.state==='COUNTER'||c.state==='MIXED').map(c=>({rival:c.rival,state:c.state,refs:c.refs}));
   // An unknown or losing rival is not a universal place veto. Retain
   // comparison uncertainty, strict route prerequisites decide viability.
   if(rivals.some(c=>c.state==='HELD'))holds.push('RIVAL_RELATION_UNRESOLVED');
   if(field.some(x=>x.horse!==horse&&!['ACTIVE','CANCELLED','EXCLUDED'].includes(x.status)))holds.push('CURRENT_RIVAL_STATUS_UNRESOLVED');
   return {events,detail:q.detail,scenario,conditionRefs:q.conditionRefs??[],responseRefs:q.responseRefs??[],responseEvents:q.responseEvents??[],applicable:responseApplicable.map(z=>z.event),routes:positive.map(p=>({kind:p.kind,scenario:p.scenario,mode:p.mode,refs:p.refs})),counterRoutes:counter.map(p=>({kind:p.kind,scenario:p.scenario,mode:p.mode,refs:p.refs})),relatedCounters:relevantCounters,rivals,holds:uniq(holds),refs:refs(q.refs,current.refs,responseApplicable.map(z=>z.refs),relevant.map(p=>p.refs),relevantCounters.map(c=>c.refs),rivals.map(c=>c.refs)),state:holds.length?'CURRENT_EFFECT_HELD':'CONDITIONAL_CANDIDATE_NOT_CERTIFIED'};
   });
  });
  return {eye,dimension:dimension[eye]??'COMBINATION',support,counter:r.counter,historical:r.historical??[],unresolvedContextHistory:r.unresolvedContextHistory??[],holds:r.holds};
 }
 for(const [eye,r] of Object.entries(rules))if(eye!=='EYE15')review.push(assess(eye,r));
 // Independent conditions, not two descriptions of the same evidence.
 // Require disjoint original source groups and same applicable scenario;
 // use support-specific refs, not shared target/field context refs.
 const combined=[],heldCombinations=[],jointCounters=[];
 for(let i=0;i<review.length;i++)for(let j=i+1;j<review.length;j++){
  const a=review[i],b=review[j];
  for(const x of a.support)for(const y of b.support){
   const ax=sourceGroups(x.conditionRefs),by=sourceGroups(y.conditionRefs);
   const left={dimension:a.dimension,mechanism:a.dimension,scenario:x.scenario,groups:ax,responseEvents:x.responseEvents,holds:x.holds};
   const right={dimension:b.dimension,mechanism:b.dimension,scenario:y.scenario,groups:by,responseEvents:y.responseEvents,holds:y.holds};
   const q={events:uniq([...x.events,...y.events]),detail:{scenario:x.scenario,conditions:[a.eye,b.eye],sourceGroups:[ax,by]},refs:refs(x.refs,y.refs),responseEvents:uniq([...x.responseEvents,...y.responseEvents]),conditionRefs:refs(x.conditionRefs,y.conditionRefs),responseRefs:refs(x.responseRefs,y.responseRefs)};
   if(independentConditionPair(left,right))combined.push(q);
   else if(x.scenario&&x.scenario===y.scenario&&a.dimension!==b.dimension)heldCombinations.push({conditions:[a.eye,b.eye],scenario:x.scenario,reason:'INDEPENDENCE_OR_APPLICABILITY_NOT_ESTABLISHED'});
  }
  if(a.dimension!==b.dimension&&['INCIDENT','CONTEXT','GEOMETRY','FIELD_COMPOSITION','CLASS'].includes(a.dimension)&&['INCIDENT','CONTEXT','GEOMETRY','FIELD_COMPOSITION','CLASS'].includes(b.dimension))for(const x of a.counter)for(const y of b.counter){
   const common=(x.responseEvents??[]).filter(e=>(y.responseEvents??[]).includes(e));
   const ax=sourceGroups(x.conditionRefs??[]),by=sourceGroups(y.conditionRefs??[]);
   if(x.detail.scenario&&x.detail.scenario===y.detail.scenario&&common.length&&ax.length&&by.length&&!ax.some(g=>by.includes(g)))jointCounters.push({events:common,detail:{scenario:x.detail.scenario,conditions:[a.eye,b.eye],scope:'OBSERVED_JOINT_ADVERSE_RESPONSE_NOT_CAUSAL_PROOF'},refs:refs(x.refs,y.refs),responseEvents:common,conditionRefs:refs(x.conditionRefs,y.conditionRefs)});
  }
 }
 rules.EYE15=result(combined,jointCounters,combined.length||jointCounters.length?[]:['INDEPENDENT_SAME_SCENARIO_CURRENT_BENEFITS_NOT_ESTABLISHED']);
 review.push(assess('EYE15',rules.EYE15));
 for(const a of review){
  const r=rules[a.eye],item=items.get(a.eye);
  // Existing bounded findings stay intact. No fake successful finding if
  // all new comparisons are held. S items require separate source admission.
  if(!r.support.length&&!r.counter.length&&!r.historical?.length){if(!item.findings.length)item.reason=r.holds.join(';');continue;}
  if(!['F','C'].includes(item.category)&&!isVerifiedScopedEye(extra?.[a.eye])){item.reason='SCOPED_SOURCE_ADMISSION_REQUIRED';continue;}
  const evidence=refs(r.support.map(q=>q.refs),r.counter.map(q=>q.refs),(r.historical??[]).map(q=>q.refs),a.eye==='EYE07'||a.eye==='EYE09'||a.eye==='EYE10'||a.eye==='EYE11'||a.eye==='EYE12'||a.eye==='EYE15'?current.refs:[]);
  if(!evidence.length)continue;
  const f=emit(a.eye,'EYE_RULE_'+a.eye,{support:r.support,counter:r.counter,historical:r.historical??[],holds:r.holds,conflicts:r.conflicts??[]},evidence,['HISTORICAL_DISCOVERY_NOT_CURRENT_CERTIFICATION']);
  if(!f)continue;
  const common=targets[a.eye],target=items.get(common);
  if(!target||!['F','C'].includes(target.category))continue;
  // Recalculate the common claim using actual comparisons and route
  // applicability. Counter-only discoveries return counter review, not a
  // positive claim. The original baseline remains auditable.
  const state=a.support.some(q=>!q.holds.length)&&!a.counter.length?'CONDITIONAL_REANALYSIS_SUPPORT':a.support.length?'REANALYSIS_HELD_WITH_SUPPORT':a.counter.length?'REANALYSIS_COUNTER_ONLY':'REANALYSIS_HELD';
  const claim={eyeId:f.id,dimension:a.dimension,comparisonState:state,support:a.support,counter:a.counter,historical:a.historical,holds:uniq([...a.holds,...a.support.flatMap(q=>q.holds)]),currentEffect:'NOT_CERTIFIED'};
  const q=emit(common,'EYE_RECALCULATED_'+common,claim,refs(f.refs,a.support.map(x=>x.refs)),['NO_AUTOMATIC_GRADE_OR_ROUTE_PROMOTION'],'CONDITIONAL_HYPOTHESIS');
  if(q)returned.push({eye:a.eye,eyeId:f.id,target:common,findingId:q.id,refs:q.refs,state,gradeEligible:false});
 }
 const claims=review.flatMap(a=>a.support.filter(x=>x.scenario&&returned.some(r=>r.eye===a.eye)).map(x=>({eye:a.eye,commonItem:targets[a.eye],commonFindingId:returned.find(r=>r.eye===a.eye).findingId,scenario:x.scenario,responses:x.applicable.filter(e=>!x.responseEvents.length||x.responseEvents.includes(e)).map(e=>({event:e,finish:byEvent.get(e).finish,count:byEvent.get(e).count,starterBound:byEvent.get(e).starterBound,status:byEvent.get(e).status,holds:x.holds,refs:byEvent.get(e).responseRefs??byEvent.get(e).refs})),counters:a.counter.filter(c=>!c.detail.scenario||c.detail.scenario===x.scenario),refs:x.refs})));
 // Counter-only discoveries also affect the corresponding scenario;
 // unbound roles are recorded as holds, not assigned to a scenario.
 for(const a of review.filter(a=>returned.some(r=>r.eye===a.eye)))for(const c of a.counter){
  const es=c.events??[c.newer,c.older],role=es.map(e=>byEvent.get(e)).filter(z=>z&&same(z,current)&&complete(z)&&z.role).map(z=>'ORDINAL_'+z.role);
  const scenarios=c.detail.scenario?[c.detail.scenario]:uniq(role);
  for(const scenario of scenarios)if(!claims.some(q=>q.eye===a.eye&&q.scenario===scenario&&q.counters.includes(c)))claims.push({eye:a.eye,commonItem:targets[a.eye],commonFindingId:returned.find(r=>r.eye===a.eye).findingId,scenario,responses:[],counters:[c],refs:c.refs});
 }
 const response=recomputeConditionalRoutes({field,horse,claims,baseline:paths,rosterBound,comparisons,currentHolds:contextKeys.filter(k=>current.context[k]==null).map(k=>'CURRENT_MISSING_'+k)});
 return {review,returned,claims,heldCombinations,response,scope:'EVIDENCE_SPECIFIC_REANALYSIS_NOT_FORMAL_GRADE'};
}

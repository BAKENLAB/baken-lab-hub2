// NORMAL v0.2 candidate. Ordinary-material transfer, explicit uncertainty.
// Pure computation is not source authorization or production grade authority.
import assert from 'node:assert/strict';
import {sha} from './normal-pure-runtime.mjs';
import {calculateReportedEvidence} from './normal-reported-evidence.mjs';
import {evaluateEyeRules,recalculateEyeClaims} from './normal-eye-rules.mjs';
import {classifyHistoricalField,recomputeConditionalRoutes} from './normal-eye-response.mjs';
import {recomputePrimaryAnalysis} from './normal-primary-reanalysis.mjs';
import {buildWholeFieldResearchOutput} from './normal-whole-field-output.mjs';
import {prepareHistoricalRegistry,registryPairInventory,collectReportedObservationConflicts} from './normal-global-field.mjs';
import {scopedInputForNormal,isVerifiedScopedEye} from './normal-eye-scoped.mjs';
export const VERSION='REBORN2_NORMAL_CANDIDATE_0.2';
const unique=a=>[...new Set(a)].sort(),finite=Number.isFinite;
const distinct=a=>new Set(a.map(x=>x.event)).size>=2;
const ordinal=s=>typeof s==='string'&&/^\d{1,2}(?:,\d{1,2})+$/.test(s)?s.split(',').map(Number):null;
const keys=['surfaceLiteral','distanceM','goingLiteral','directionLiteral','classLiteral'];
export function analyzeNormalContext(packet,roster,base,{fixture=false,diagnostic=false,eyeEnabled=true}={}){
 assert.ok(!(fixture&&diagnostic));
 const expected=diagnostic?'PRIVATE_REPORTED_FACT_GRAPH_ONLY':fixture?'FIXED_FIXTURE_GRAPH_ONLY':'NATIVE_PARTIAL_GRAPH_VERIFIED',state=diagnostic?'REPORTED_DIAGNOSTIC_FACT':fixture?'OBSERVED_TEST_FORMAT':'OBSERVED_NATIVE_VERIFIED';
 assert.equal(packet.scope,expected);
 const nodes=new Map(packet.roots.map(n=>[n.id,n]));assert.equal(nodes.size,packet.roots.length);
 for(const n of nodes.values()){assert.equal(n.id,sha([n.kind,n.payload,n.depends]),'NORMAL_ROOT_DIGEST');assert.ok(n.kind.startsWith(diagnostic?'DIAGNOSTIC_':fixture?'FIXTURE_':'NATIVE_'),'NORMAL_ROOT_DOMAIN');}
 const close=ids=>{const seen=new Set(),stack=new Set();function visit(id){assert.ok(!stack.has(id),'NORMAL_ROOT_CYCLE');if(seen.has(id))return;const n=nodes.get(id);assert.ok(n,'NORMAL_ROOT_MISSING');stack.add(id);n.depends.forEach(visit);stack.delete(id);seen.add(id);}ids.forEach(visit);return unique([...seen]);};
 const o=(x,k)=>x?.observations?.[k]?.state===state?x.observations[k]:null;
 const v=(x,k)=>o(x,k)?.value??null;
 const refs=(...xs)=>unique(xs.flat(Infinity).filter(Boolean).map(x=>typeof x==='string'?x:x.evidenceId));
 const card=packet.events.find(e=>e.role==='TARGET_CARD'),hist=packet.events.filter(e=>e.role==='HISTORICAL_RESULT');
 const row=(e,h)=>e.rows.find(r=>r.nativeId===h);
 assert.ok(card&&card.eventId===packet.target.eventId);
 assert.deepEqual(unique(card.rows.map(r=>r.nativeId)),unique(roster.map(h=>h.horseId)),'NORMAL_ROSTER');
 assert.equal(card.rows.length,roster.length);
 // Bind every consumed observed field to the issued observation node, not
 // merely a self-hashed caller record. Row identity has its own witness.
 for(const e of packet.events){
  const er=nodes.get(e.eventRoot);assert.ok(er?.kind.endsWith('_EVENT_IDENTITY')&&er.payload.id===e.eventId,'NORMAL_EVENT_ROOT');
  for(const [subject,x] of [[null,e],...e.rows.map(r=>[r.nativeId,r])])for(const [k,f] of Object.entries(x.observations)){
   if(f.state!==state)continue;const n=nodes.get(f.evidenceId);assert.ok(n,'NORMAL_OBSERVATION_ROOT');
   if(k==='no'){assert.equal(n.payload.eventId,e.eventId);assert.equal(n.payload.horseId,subject);assert.equal(n.payload.horseNo,f.value);}
   else{assert.ok(n.kind.endsWith('_OBSERVATION'));assert.equal(n.payload.eventId,e.eventId);assert.equal(n.payload.horseId,subject);assert.equal(n.payload.field,k);assert.equal(n.payload.state,diagnostic?'REPORTED':'OBSERVED');assert.deepEqual(n.payload.value,f.value);}
   close([f.evidenceId]);
  }
 }
 const context=e=>Object.fromEntries(keys.map(k=>[k,v(e,k)]));
 const classified=e=>classifyHistoricalField({declaredCount:v(e,'declaredCount'),starterCount:v(e,'starterCount'),rows:e.rows.map(q=>({horse:q.nativeId,status:v(q,'status'),finish:v(q,'finish')}))});
 // Provisional transfer family: same surface, exact distance, literal class.
 // Different going/venue/direction allowed only as explicit conditional
 // variation, not proof of class equivalence or causal aptitude. Unknown
 // essential fields are held. No arbitrary numeric ability score.
 function compare(a,b){
  const x=context(a),y=context(b),missing=keys.filter(k=>x[k]==null||y[k]==null),diff=keys.filter(k=>x[k]!=null&&y[k]!=null&&x[k]!==y[k]);
  if(a.nativeRaceIdentity.venueId!==b.nativeRaceIdentity.venueId)diff.push('venue');
  const sameCore=['surfaceLiteral','distanceM','classLiteral'].every(k=>x[k]!=null&&x[k]===y[k]);
  return {kind:missing.length?'INCOMPLETE':!sameCore?'OUTSIDE_FAMILY':diff.length?'CONDITIONAL_VARIATION':'EXACT_REPORTED',missing,diff,refs:refs(a.eventRoot,b.eventRoot,keys.flatMap(k=>[o(a,k),o(b,k)]))};
 }
 const comparable=c=>['EXACT_REPORTED','CONDITIONAL_VARIATION'].includes(c.kind);
 // Work11 contract: the source pointer must explicitly record cornerLabels;
 // no guessed numbering from a string length. Existing frozen measured
 // fixtures can exercise the ordinal math with a DISTINCT distance convention,
 // not masquerading as corners or real races.
 function position(e,r){
  const f=o(r,'cornerPositionsLiteral')??(fixture?o(r,'fixtureCheckpointRanks'):null);if(!f)return null;
  const a=Array.isArray(f.value)&&fixture?f.value:ordinal(f.value);if(!a||a.length<2||a.some(n=>!Number.isInteger(n)||n<1||n>24))return null;
  const source=close([f.evidenceId]).map(id=>nodes.get(id)).filter(n=>n.kind.endsWith('_SOURCE_FIELD')&&n.payload.field===(Array.isArray(f.value)?'fixtureCheckpointRanks':'cornerPositionsLiteral'));
  const labels=source.filter(n=>{try{return JSON.parse(n.payload.root.rowPointer).unlabeledCorroboration!==true;}catch{return true;}}).map(n=>{try{const p=JSON.parse(n.payload.root.rowPointer);return Array.isArray(f.value)?p.fixtureCheckpointDistancesM:p.cornerLabels;}catch{return null;}});
  if(!labels.length||!labels.every(x=>Array.isArray(x)&&x.length===a.length&&x.every((n,i)=>Number.isInteger(n)&&n>=1&&(Array.isArray(f.value)||n<=4)&&(!i||n>x[i-1]))&&JSON.stringify(x)===JSON.stringify(labels[0])))return null;
  const classification=diagnostic&&e.role==='HISTORICAL_RESULT'?classified(e):null;
  const count=classification?classification.count:v(e,'declaredCount');if(!finite(count)||count<4||a.some(n=>n>count)||classification&&!classification.starters.includes(r.nativeId))return null;
  return {positions:a,convention:(Array.isArray(f.value)?'FIXTURE_DISTANCE:':'CORNER:')+labels[0].join(','),role:a[0]<=3?'FORWARD':'OTHER',last:a.at(-1),refs:refs(f,o(e,'declaredCount'),classification?refs(o(e,'starterCount'),e.rows.map(q=>o(q,'status'))):[])};
 }
 const possible=roster.filter(h=>h.status!=='CANCELLED'&&h.status!=='EXCLUDED'),knownStatus=h=>v(row(card,h.horseId),'status')===h.status;
 const rosterBound=v(card,'declaredCount')===roster.length&&roster.every(h=>knownStatus(h)||h.status==='UNKNOWN');
 const profiles=new Map();
 const past=(e,h)=>{
  const r=row(e,h);if(!r)return null;const c=compare(card,e),finish=v(r,'finish'),count=diagnostic?classified(e).count:v(e,'declaredCount'),p=position(e,r);
  const finishers=e.rows.filter(q=>finite(v(q,'finish'))),validFinish=finite(finish)&&finish>=1&&finite(count)&&finish<=count&&(!diagnostic||classified(e).rankBound&&classified(e).finishers.includes(h));
  const top3=validFinish&&count>3&&finishers.length>=4&&finish<=3;
  const nonplace=validFinish&&count>3&&finishers.length>=4&&finish>3;
  const rootRefs=refs(c.refs,o(r,'finish'),o(r,'no'),o(e,'declaredCount'),finishers.map(q=>o(q,'finish')),p?.refs);
  return {event:e.eventId,e,r,c,finish,count,validFinish,top3,nonplace,p,refs:rootRefs};
 };
 for(const h of possible)profiles.set(h.horseId,hist.map(e=>past(e,h.horseId)).filter(Boolean).filter(z=>comparable(z.c)));
 // A single documented role is a possibility, never an exclusive prediction.
 // Unknown roles remain in the field. Their uncertainty is not propagated
 // as blanket UNASSESSED to other horses.
 const field=possible.map(h=>{const p=profiles.get(h.horseId),observed=p.filter(z=>z.p&&z.validFinish);return {horse:h.horseId,status:h.status,roles:unique(observed.map(z=>z.p.role)),conventions:unique(observed.map(z=>z.p.convention)),refs:refs(o(row(card,h.horseId),'status'),o(row(card,h.horseId),'no'),observed.map(z=>z.refs)),events:observed.map(z=>z.event)};});
 const unresolved=field.filter(x=>x.status!=='ACTIVE'||!x.roles.length).map(x=>x.horse);
 const forwardMin=field.filter(x=>x.status==='ACTIVE'&&x.roles.length===1&&x.roles[0]==='FORWARD').length;
 // This is a range of observed-role candidates, not a physical pace forecast.
 const forwardMax=field.filter(x=>x.status!=='ACTIVE'||!x.roles.length||x.roles.includes('FORWARD')).length;
 // A previously observed role is not a constraint on what the horse may
 // do today. Actual scenario count is not bounded by this profile range.
 const actualRolePossibilityRange=[0,possible.length];
 const fieldRefs=close(refs(card.eventRoot,o(card,'declaredCount'),field.map(x=>x.refs)));
 const scenarios=['FORWARD','OTHER'].map(role=>({id:'ORDINAL_'+role,role,forwardCandidateRange:[forwardMin,forwardMax],actualRolePossibilityRange,unknownRivals:unresolved,refs:fieldRefs,scope:'REPORTED_PROFILE_RANGE_NOT_ACTUAL_ROLE_BOUND'}));
 // Use historical rivals' PRIOR reported role histories, not their realized
 // first-three positions in this same race (that count is tautological).
 // Unknown prior roles widen the range; compare fractions across field sizes.
 // No inference from chronological order within a date.
 function composition(z){
  const e=z.e,classification=diagnostic?classified(e):null,rows=classification?e.rows.filter(r=>classification.starters.includes(r.nativeId)):e.rows,count=classification?classification.count:v(e,'declaredCount'),subjectConvention=z.p?.convention;
  if(!subjectConvention||!Number.isInteger(count)||count!==rows.length||count<4)return {state:'HISTORICAL_FIELD_PROFILE_UNVERIFIED',range:null,refs:z.refs};
  const options=rows.map(r=>{
   const prior=hist.filter(q=>q.nativeRaceIdentity.dateJst<e.nativeRaceIdentity.dateJst&&compare(e,q).kind==='EXACT_REPORTED').map(q=>{const h=row(q,r.nativeId),p=h?position(q,h):null;return p?.convention===subjectConvention?p:null;}).filter(Boolean);
   return {horse:r.nativeId,roles:unique(prior.map(p=>p.role)),refs:refs(o(r,'no'),prior.map(p=>p.refs))};
  });
  const min=options.filter(q=>q.roles.length===1&&q.roles[0]==='FORWARD').length,max=options.filter(q=>!q.roles.length||q.roles.includes('FORWARD')).length;
  const unknown=options.filter(q=>!q.roles.length).map(q=>q.horse);
  const overlap=min*possible.length<=forwardMax*count&&forwardMin*count<=max*possible.length;
  return {state:unknown.length?'HISTORICAL_FIELD_PROFILE_UNVERIFIED':overlap?'REPORTED_ROLE_PROFILE_OVERLAP':'REPORTED_ROLE_PROFILE_NONOVERLAP',range:[min,max],fieldSize:count,unknown,refs:refs(z.refs,options.map(q=>q.refs))};
 }
 const raceCurrent={event:card.eventId,date:card.nativeRaceIdentity.dateJst,cutoff:packet.cutoff,venue:card.nativeRaceIdentity.venueId,context:context(card),declaredCount:v(card,'declaredCount'),declaredCountRefs:close(refs(o(card,'declaredCount'))),refs:refs(card.eventRoot,keys.map(k=>o(card,k)),o(card,'declaredCount'),card.rows.map(r=>[o(r,'no'),o(r,'status')]))};
  const eventRegistry=diagnostic?hist.map(e=>{const cl=classified(e);return {event:e.eventId,date:e.nativeRaceIdentity.dateJst,declaredCount:v(e,'declaredCount'),starterCount:v(e,'starterCount'),starterCountRefs:close(refs(o(e,'starterCount'))),venue:e.nativeRaceIdentity.venueId,context:context(e),count:cl.count,starterBound:cl.starterBound,rankBound:cl.rankBound,refs:close(refs(e.eventRoot,keys.map(k=>o(e,k)),o(e,'declaredCount'),o(e,'starterCount'),e.rows.map(r=>[o(r,'no'),o(r,'status'),o(r,'finish')]))),rows:e.rows.map(r=>{const p=position(e,r);return {horse:r.nativeId,status:v(r,'status'),finish:v(r,'finish'),role:p?.role??null,grid:p?.convention??null,positions:p?.positions??null,refs:close(refs(o(r,'no'),o(r,'status'),o(r,'finish'),p?.refs))};})};}):null;
  const eventRefs=(e,hs)=>{const q=eventRegistry?.find(x=>x.event===e.eventId);return q?refs(q.refs,q.rows.filter(r=>hs.includes(r.horse)).map(r=>r.refs)):[];};

   let fieldInput=field.map(q=>({...q,no:v(row(card,q.horse),'no')}));
   // Real historical co-racing pairs only, extracted from the same graph.
   // No target outcomes or new source acquisition. The role profile is a
   // candidate set; a pair witness is not proof of today's actual pace.
   const possibleIds=new Set(fieldInput.map(q=>q.horse));
   const pairEvidence=diagnostic?hist.filter(e=>classified(e).starterBound&&classified(e).rankBound&&compare(card,e).kind==='EXACT_REPORTED').flatMap(e=>{
    const rr=e.rows.filter(r=>possibleIds.has(r.nativeId)&&v(r,'status')==='FINISHED').map(r=>({r,p:position(e,r)})).filter(x=>x.p);
    const pairs=[];
    for(let i=0;i<rr.length;i++)for(let j=i+1;j<rr.length;j++){
     const a=rr[i],b=rr[j];if(a.p.convention!==b.p.convention)continue;
     pairs.push({event:e.eventId,horses:[a.r.nativeId,b.r.nativeId],grid:a.p.convention,count:classified(e).count,starterBound:classified(e).starterBound,runners:[a,b].map(x=>({horse:x.r.nativeId,role:x.p.role,first:x.p.positions[0],last:x.p.positions.at(-1),positions:x.p.positions,finish:v(x.r,'finish'),status:v(x.r,'status'),refs:close(refs(x.p.refs,o(x.r,'status'),o(x.r,'no'),o(x.r,'finish')))})),refs:close(refs(e.eventRoot,compare(card,e).refs,a.p.refs,b.p.refs,o(a.r,'status'),o(b.r,'status'),o(a.r,'no'),o(b.r,'no'),o(a.r,'finish'),o(b.r,'finish')))});
    }
    return pairs;
   }):null;

 const verifiedRegistry=diagnostic?prepareHistoricalRegistry({current:raceCurrent,events:eventRegistry}):null;
 const observationConflicts=diagnostic?collectReportedObservationConflicts(packet.roots):[];
 if(diagnostic){
  const conflicted=new Set(observationConflicts.map(c=>c.event));
  // Derived current role candidates only from registered and nonconflicted
  // historical observations; unknown roles remain possible, not deficient.
  fieldInput=fieldInput.map(q=>{
   const observed=verifiedRegistry.events.filter(e=>!conflicted.has(e.event)&&q.events.includes(e.event)).flatMap(e=>e.rows.filter(r=>r.horse===q.horse&&r.status==='FINISHED'&&r.role).map(r=>({event:e.event,role:r.role,convention:r.grid,refs:refs(e.refs,r.refs)})));
   return {...q,roles:unique(observed.map(r=>r.role)),conventions:unique(observed.map(r=>r.convention)),events:unique(observed.map(r=>r.event)),refs:close(refs(o(row(card,q.horse),'status'),o(row(card,q.horse),'no'),observed.map(r=>r.refs)))};
  });
 }
 const raceEvidence=diagnostic?registryPairInventory({registry:verifiedRegistry,current:raceCurrent,field:fieldInput,pairEvidence,observationConflicts}):null;
 const result=base.runners.map(old=>{
  const horse=old.horse,h=roster.find(q=>q.horseId===horse),own=field.find(q=>q.horse===horse),runs=profiles.get(horse)??[];
  const items=new Map(old.items.map(i=>[i.item,{...i,findings:[...i.findings]}]));
  // Supersede old path/role/feedback semantics, not merely append a second
  // incompatible judgment. Keep observed facts and unrelated comparisons.
  for(const id of ['RANK01','RANK12','RANK13','RANK34','RANK36','RANK58','RANK60','RANK63','RANK65','RANK69','RANK70','RANK74','RANK95','RANK99','RANK100','EYE03','EYE07']){
   const i=items.get(id);i.findings=[];i.state='HELD';i.reason='NORMAL_V02_COMPARISON_NOT_ESTABLISHED';
  }
  if(!eyeEnabled){for(const i of items.values()){if(i.item.startsWith('EYE')){i.findings=[];i.state='HELD';i.reason='EYE_ABLATION_OFF';}else{i.findings=i.findings.filter(f=>!f.type.startsWith('EYE'));if(!i.findings.length){i.state='HELD';i.reason='EYE_ABLATION_OFF_OR_NO_MATERIAL';}}}}
  const emit=(id,type,value,rs,limits=[],s='DERIVED_COMPARISON')=>{
   const i=items.get(id);assert.ok(i&&['F','C'].includes(i.category));const direct=refs(rs);if(!direct.length)return null;
   const f={id:sha([VERSION,horse,id,type,value,direct]),item:id,type,value,directRefs:direct,refs:close(direct),limits,state:s,formal:false};i.findings.push(f);i.state=s;i.reason=null;return f;
  };
  const report=z=>({event:z.event,finish:z.finish,field:z.count,context:z.c.kind,differences:z.c.diff,role:z.p?.role??null,convention:z.p?.convention??null});
  const usable=runs.filter(z=>z.validFinish),wins=usable.filter(z=>z.finish===1),places=usable.filter(z=>z.top3),bad=usable.filter(z=>z.nonplace);
  if(usable.length){emit('RANK01','COMPARABLE_CONTEXT_RECORD',usable.map(report),usable.map(z=>z.refs),['CONDITIONAL_CONTEXT_TRANSFER']);emit('RANK12','REPORTED_WINS_AND_COUNTERS',{wins:wins.map(report),nonwins:usable.filter(z=>z.finish!==1).map(report)},usable.map(z=>z.refs));}
  if(distinct(usable))emit('RANK13','REPEATED_REPORTED_OUTCOMES',usable.map(report),usable.map(z=>z.refs));
  if(own?.roles.length){emit('RANK58','DOCUMENTED_ROLE_OPTIONS',own,own.refs,['NOT_ACTUAL_START']);if(own.events.length>=2)emit('RANK60','REPORTED_ROLE_HISTORY',own,own.refs);}
  emit('RANK63','FORWARD_ROLE_CANDIDATE_INTERVAL',{min:forwardMin,max:forwardMax,unknown:unresolved},fieldRefs,['NOT_ACTUAL_PACE_OR_PROBABILITY']);
  emit('RANK69','CONDITIONAL_ROLE_SCENARIOS',scenarios,fieldRefs,['NOT_EXHAUSTIVE'],'CONDITIONAL_HYPOTHESIS');
  // Rival evidence has two separate channels. Cross-event common opponent
  // comparisons require same reported surface/distance/class AND same
  // venue/going/direction between the two events; no transitive certainty.
  // Exact graph-derived comparison registry: each event has separate
  // classified denominator and independently identified runner observations.
  const comparisons=[],peerLevel=[];
  for(const rival of possible.filter(q=>q.horseId!==horse)){
   const rr=profiles.get(rival.horseId)??[],direct=[],common=[];
   for(const z of usable){
    const q=row(z.e,rival.horseId),f=v(q,'finish');if(finite(f)&&(!diagnostic||classified(z.e).rankBound&&classified(z.e).finishers.includes(rival.horseId)))direct.push({event:z.event,order:z.finish<f?'SUPPORT':z.finish>f?'COUNTER':'NEUTRAL',refs:refs(z.refs,o(q,'finish'),o(q,'no'),o(q,'status'),o(z.e,'declaredCount'),o(z.e,'starterCount'),eventRefs(z.e,[horse,rival.horseId]))});
    for(const rz of rr.filter(q=>q.validFinish&&q.event!==z.event&&compare(z.e,q.e).kind==='EXACT_REPORTED'))for(const p of z.e.rows.filter(p=>p.nativeId!==horse&&p.nativeId!==rival.horseId)){
     const p2=row(rz.e,p.nativeId),a=v(p,'finish'),bb=v(p2,'finish');if(!finite(a)||!finite(bb)||diagnostic&&(!classified(z.e).rankBound||!classified(rz.e).rankBound||!classified(z.e).finishers.includes(p.nativeId)||!classified(rz.e).finishers.includes(p.nativeId)))continue;
     const left=Math.sign(a-z.finish),right=Math.sign(bb-rz.finish);
     const order=left>0&&right<0?'SUPPORT':left<0&&right>0?'COUNTER':'NEUTRAL';
     const val={events:[z.event,rz.event],rival:rival.horseId,peer:p.nativeId,ownFinish:z.finish,peerA:a,rivalFinish:rz.finish,peerB:bb,order,scope:'CONDITIONAL_COMMON_OPPONENT_NOT_TRANSITIVE'};
     const f=emit('RANK36','COMMON_OPPONENT_RELATIVE_RESPONSE',val,refs(z.refs,rz.refs,o(p,'finish'),o(p2,'finish'),o(p,'no'),o(p2,'no'),o(p,'status'),o(p2,'status'),o(z.e,'declaredCount'),o(rz.e,'declaredCount'),eventRefs(z.e,[horse,p.nativeId]),eventRefs(rz.e,[rival.horseId,p.nativeId])),['NOT_A_DETERMINISTIC_ORDER']);common.push({...val,refs:f.refs});
    }
   }
   const all=[...direct,...common],s=all.some(q=>q.order==='SUPPORT'),c=all.some(q=>q.order==='COUNTER');
   const historicalState=s&&c?'MIXED':s?'SUPPORT':c?'COUNTER':'HELD';
   comparisons.push({rival:rival.horseId,status:rival.status,state:rival.status!=='ACTIVE'?'HELD':historicalState,historicalState,direct,common,refs:refs(all.map(q=>q.refs),o(row(card,rival.horseId),'status'))});
  }
  // Opponent level witness: a later observed top3 against at least four
  // reported finishers in the same family. No global class rating.
  for(const z of usable)for(const p of z.e.rows.filter(q=>q.nativeId!==horse&&(!diagnostic||classified(z.e).rankBound&&classified(z.e).finishers.includes(q.nativeId))&&Number.isInteger(v(q,'finish'))))for(const e of hist.filter(e=>e.nativeRaceIdentity.dateJst>z.e.nativeRaceIdentity.dateJst&&compare(z.e,e).kind==='EXACT_REPORTED')){
   const later=past(e,p.nativeId);if(!later?.top3)continue;
   const f=emit('RANK34','OPPONENT_LATER_COMPARABLE_TOP3',{event:z.event,later:later.event,opponent:p.nativeId,subjectFinish:z.finish,opponentFinish:v(p,'finish'),laterFinish:later.finish},refs(z.refs,later.refs,o(p,'finish'),o(p,'no')),['NOT_GLOBAL_STRENGTH_OR_TRANSITIVE_ORDER']);peerLevel.push({event:z.event,opponent:p.nativeId,order:z.finish<v(p,'finish')?'SUPPORT':z.finish>v(p,'finish')?'COUNTER':'NEUTRAL',refs:f.refs});
  }
  // EYE03 unlocks a distinct late-ordinal-recovery response mode. Both
  // successful and failed runs with the same pattern enter its decision.
  // EYE-off recomputes routes without that mode, not merely hides comments.
  const recovery=z=>z.p&&z.p.last>3&&z.p.positions.some((n,i)=>i>0&&n>z.p.positions[0]);
  const feedback=[],paths=[];
  for(const scenario of scenarios){
   const byConvention=new Map();
   for(const z of usable.filter(z=>z.p?.role===scenario.role)){const a=byConvention.get(z.p.convention)??[];a.push(z);byConvention.set(z.p.convention,a);}
   for(const [convention,rs] of byConvention){
    for(const mode of ['FRONT_AT_LAST_REPORTED_POINT','LATE_ORDINAL_RECOVERY','LATE_POSITION_NONPLACE_COUNTER']){
     if(mode==='LATE_ORDINAL_RECOVERY'&&!eyeEnabled)continue;
     const related=rs.filter(z=>mode==='FRONT_AT_LAST_REPORTED_POINT'?z.p.last<=3:mode==='LATE_ORDINAL_RECOVERY'?recovery(z):z.p.last>3);
     if(!related.length)continue;
     const recoverySuccess=related.filter(z=>z.top3&&z.finish<z.p.last);
     if(mode==='LATE_ORDINAL_RECOVERY'&&!distinct(recoverySuccess))continue;
     const evidence=refs(fieldRefs,related.map(z=>z.refs));
     let eyeId=null,commonFindingId=null;
     if(mode==='LATE_ORDINAL_RECOVERY'){
      const f=emit('EYE03','REPEATED_ORDINAL_RECOVERY_WITH_COUNTERS',{scenario:scenario.id,convention,success:recoverySuccess.map(report),all:related.map(report)},evidence,['NO_ACCELERATION_OR_CAUSAL_LOAD']);eyeId=f.id;
      const q=emit('RANK74','EYE03_ADDS_RECOVERY_RESPONSE_MODE',{scenario:scenario.id,convention,eyeId,events:related.map(report)},evidence,['CONDITIONAL_NOT_ACTUAL_PACE'],'CONDITIONAL_HYPOTHESIS');
      commonFindingId=q.id;
      feedback.push({eye:'EYE03',target:'RANK74',findingId:q.id,eyeId,scenario:scenario.id,mode,refs:q.refs});
     }
     for(const kind of ['WIN','PLACE']){
      const assessed=related.map(z=>({z,composition:composition(z)}));
      const support=assessed.filter(q=>q.composition.state!=='REPORTED_ROLE_PROFILE_NONOVERLAP'&&(kind==='WIN'?q.z.finish===1:q.z.top3)).map(q=>q.z);
      const counter=related.filter(z=>kind==='WIN'?z.finish!==1:z.nonplace);
      if(mode==='LATE_POSITION_NONPLACE_COUNTER'&&(kind!=='PLACE'||support.length))continue;
      if(!distinct(support)&&!distinct(counter))continue;
      const hasAnchor=support.some(z=>z.c.kind==='EXACT_REPORTED');
      // Variation transfer requires a current exact anchor; a change in
      // venue/going/direction alone is not grounds for positive grade.
      const pathState=distinct(support)&&hasAnchor?(counter.length?'MIXED':'SUPPORT'):distinct(counter)&&!support.length?'COUNTER':'HELD';
      paths.push({kind,scenario:scenario.id,mode,convention,state:pathState,events:support.map(report),counter:counter.map(report),eyeId,commonFindingId,unknownRivals:unresolved,fieldProfileComparisons:assessed.map(q=>({event:q.z.event,...q.composition})),refs:close(refs(evidence,assessed.map(q=>q.composition.refs))),scope:'CONDITIONAL_SIMILAR_ORDINAL_RESPONSE_NOT_SAME_LEADER'});
     }
    }
   }
  }
  // EYE07 context return selects an additional context-specific review,
  // never discards contradictory same-family histories.
  if(eyeEnabled){
   const exactGood=places.filter(z=>z.c.kind==='EXACT_REPORTED'),latest=[...usable].sort((a,b)=>a.e.nativeRaceIdentity.dateJst.localeCompare(b.e.nativeRaceIdentity.dateJst)).at(-1);
   if(latest?.c.kind==='CONDITIONAL_VARIATION'&&exactGood.some(z=>z.e.nativeRaceIdentity.dateJst<latest.e.nativeRaceIdentity.dateJst)){
    const f=emit('EYE07','RETURN_TO_EXACT_REPORTED_CONTEXT',{latest:report(latest),prior:exactGood.map(report),counters:bad.map(report)},refs(latest.refs,exactGood.map(z=>z.refs),bad.map(z=>z.refs)),['NOT_CAUSAL_BENEFIT']);const q=emit('RANK95','EYE07_CONTEXT_RETURN_REVIEW',{eyeId:f.id,prior:exactGood.map(report),counters:bad.map(report)},f.refs,['CONDITIONAL_CONTEXT_ONLY']);feedback.push({eye:'EYE07',target:'RANK95',findingId:q.id,eyeId:f.id,refs:q.refs});
   }
  }
  const winPaths=paths.filter(p=>p.kind==='WIN'&&p.state==='SUPPORT'),placePaths=paths.filter(p=>p.kind==='PLACE'&&p.state==='SUPPORT'),counterPaths=paths.filter(p=>['MIXED','COUNTER'].includes(p.state));
  if(winPaths.length)emit('RANK100','CONDITIONAL_WIN_PATH',winPaths,winPaths.map(p=>p.refs),['NOT_FORMAL_GRADE'],'CONDITIONAL_HYPOTHESIS');
  if(placePaths.length)emit('RANK99','CONDITIONAL_PLACE_PATH',placePaths,placePaths.map(p=>p.refs),['NOT_FORMAL_GRADE'],'CONDITIONAL_HYPOTHESIS');
  const supports=comparisons.filter(c=>c.state==='SUPPORT'||c.state==='MIXED'),counters=comparisons.filter(c=>c.state==='COUNTER'||c.state==='MIXED');
  const unknownComparisons=comparisons.filter(c=>c.state==='HELD').map(c=>c.rival);
  const allCompared=comparisons.length>0&&!unknownComparisons.length;
  const allAhead=allCompared&&comparisons.every(c=>c.state==='SUPPORT');
  const peerSupports=peerLevel.filter(p=>p.order==='SUPPORT'),peerCounters=peerLevel.filter(p=>p.order==='COUNTER');
  // A later good result of a horse that beat the subject is NOT affirmative
  // proof of the subject's ability to win. Require a direction and an
  // actual winning-path event for a peer-only A candidate.
  const winPeerSupport=winPaths.some(path=>path.events.some(e=>peerSupports.some(p=>p.event===e.event)));
  const placePeerSupport=placePaths.some(path=>path.events.some(e=>peerSupports.some(p=>p.event===e.event)));
  const sameRaceThreeAhead=usable.some(z=>new Set(comparisons.flatMap(c=>c.direct.filter(d=>d.event===z.event&&d.order==='COUNTER').map(()=>c.rival))).size>=3);
  const perf=distinct(wins)||distinct(places),poor=distinct(bad),exactAnchor=usable.some(z=>z.c.kind==='EXACT_REPORTED'&&z.top3);
  const axis=(axis,state,rs,reason)=>({axis,state,refs:close(refs(rs)),reason});
  const axes=[
   axis('A',perf&&bad.length?'MIXED':perf?'SUPPORT':poor?'COUNTER':'HELD',usable.map(z=>z.refs),'REPEATED_COMPARABLE_OUTCOME_WITH_COUNTERS'),
   axis('B',exactAnchor?'SUPPORT':usable.some(z=>z.c.kind==='EXACT_REPORTED')?'OBSERVED_CONTEXT':'HELD',usable.map(z=>z.refs),'EXACT_ANCHOR_AND_CONDITIONAL_VARIATIONS'),
   axis('C',supports.length&&counters.length?'MIXED':supports.length?'SUPPORT':counters.length?'COUNTER':peerSupports.length&&peerCounters.length?'MIXED_PEER_WITNESS':peerSupports.length?'CONDITIONAL_PEER_WITNESS':peerCounters.length?'COUNTER_PEER_WITNESS':'HELD',refs(comparisons.map(c=>c.refs),peerLevel.map(c=>c.refs)),'DIRECT_COMMON_AND_LATER_OPPONENT_WITNESSES'),
   axis('D',winPaths.length||placePaths.length?(counterPaths.some(p=>p.kind==='PLACE')?'MIXED':'SUPPORT'):counterPaths.some(p=>p.kind==='PLACE'&&p.state==='COUNTER')?'COUNTER':'HELD',refs(fieldRefs,paths.map(p=>p.refs)),'SIMILAR_ORDINAL_RESPONSE_MODES_WITH_UNRESOLVED_RIVALS'),
   axis('E',feedback.length?'CONDITIONAL_DISCOVERY':'HELD',feedback.map(f=>f.refs),'EYE_ADDS_RESPONSE_MODE_NOT_ADDITIONAL_VOTE')
  ];
  // Codex14: qualify every reported response against the SAME current-field,
  // history, rival and strict path prerequisites before the decision. The
  // ordinary-fact graph cannot certify absent class/count or role convention.
  const reportedEvidence=diagnostic&&packet.roots.some(n=>n.kind==='DIAGNOSTIC_PEER_FOLLOWUP_WITNESS'||n.kind==='DIAGNOSTIC_STAGE1_PACKET')?calculateReportedEvidence({packet,roster,horse,eyeEnabled,emit,close,refs}):null;
  let integratedDecision=null;
  if(reportedEvidence){
   const reportedAxis=Object.fromEntries(reportedEvidence.axes.map(q=>[q.axis,q]));
   const rosterWitnesses=packet.roots.filter(n=>n.kind==='DIAGNOSTIC_ROSTER_CORROBORATION'&&n.payload.eventId===card.eventId);
   const currentHolds=[...(rosterBound?[]:['CURRENT_DECLARED_FIELD_NOT_BOUND']),...keys.filter(k=>v(card,k)==null).map(k=>'CURRENT_MISSING_'+k)];
   const eventReview=new Map();
   for(const e of hist){
    const r=row(e,horse);if(!r||!finite(v(r,'finish')))continue;
    const z=past(e,horse),missing=[...z.c.missing.map(k=>'CONTEXT_MISSING_'+k)];
    if(!finite(z.count))missing.push('HISTORICAL_DECLARED_COUNT_UNVERIFIED');
    if(!z.validFinish)missing.push('FINISH_FIELD_NOT_BOUND');
    if(!z.p)missing.push(r.observations.cornerPositionsLiteral?.state==='CONFLICT'?'ORDINAL_CONFLICT':'ORDINAL_CONVENTION_OR_COUNT_UNBOUND');
    const starterBound=diagnostic?classified(e).starterBound&&classified(e).rankBound:Number.isInteger(z.count)&&e.rows.length===z.count&&e.rows.every(q=>['ACTIVE','CANCELLED','EXCLUDED'].includes(v(q,'status')));
    if(!starterBound)missing.push('HISTORICAL_STARTER_CLASSIFICATION_UNVERIFIED');
    if(!comparable(z.c))missing.push('CONTEXT_NOT_COMPARABLE');
    const conflict=r.observations.cornerPositionsLiteral?.state==='CONFLICT'?r.observations.cornerPositionsLiteral.evidenceId:null;
    eventReview.set(e.eventId,{event:e.eventId,finish:z.finish,context:z.c.kind,holds:unique(missing),refs:close(refs(z.refs,conflict,o(e,'declaredCount'),e.rows.map(q=>o(q,'status'))))});
   }
   const observedField=possible.map(q=>{
    const rows=hist.filter(e=>e.nativeRaceIdentity.venueId===card.nativeRaceIdentity.venueId&&v(e,'distanceM')===v(card,'distanceM')).flatMap(e=>{
     const r=row(e,q.horseId),f=o(r,'cornerPositionsLiteral'),p=ordinal(f?.value);
     if(!p||p.length<2||p.some(n=>n<1||n>24))return [];
     const witnesses=close([f.evidenceId]).map(id=>nodes.get(id)).filter(n=>n.kind.endsWith('_SOURCE_FIELD')&&n.payload.field==='cornerPositionsLiteral');
     const labels=witnesses.filter(n=>{try{return JSON.parse(n.payload.root.rowPointer).unlabeledCorroboration!==true;}catch{return true;}}).map(n=>{try{return JSON.parse(n.payload.root.rowPointer).cornerLabels;}catch{return null;}});
     const convention=labels.length&&labels.every(a=>Array.isArray(a)&&a.length===p.length&&JSON.stringify(a)===JSON.stringify(labels[0]))?'EXPLICIT_CORNERS:'+labels[0].join(','):'REPORTED_ORDER_UNLABELED';
     return [{event:e.eventId,role:packet.roots.some(n=>n.kind==='DIAGNOSTIC_STAGE1_PACKET')&&convention==='REPORTED_ORDER_UNLABELED'?null:p[0]<=3?'FORWARD':'OTHER',convention,refs:close(refs(f,e.eventRoot,o(e,'distanceM')))}];
    });
    return {horse:q.horseId,status:q.status,roles:unique(rows.map(z=>z.role).filter(Boolean)),observations:rows,refs:close(refs(o(row(card,q.horseId),'status'),o(row(card,q.horseId),'no'),rows.map(z=>z.refs),rosterWitnesses.filter(n=>n.payload.horseId===q.horseId).map(n=>n.id)))};
   });
   const relative=possible.filter(q=>q.horseId!==horse).map(q=>{
    const strict=comparisons.find(c=>c.rival===q.horseId);
    const direct=reportedAxis.C.direct.filter(d=>d.rival===q.horseId);
    const common=reportedAxis.C.common.filter(d=>d.rival===q.horseId);
    const ds=unique(direct.map(d=>d.event+'|'+d.rival+'|'+d.order));
    const cs=unique(common.map(d=>JSON.stringify([d.events,d.rival,d.peer,d.order])));
    const orders=[...direct,...common].map(d=>d.order),support=orders.includes('SUPPORT'),counter=orders.includes('COUNTER');
    return {rival:q.horseId,strictState:strict?.state??'HELD',reportedState:support&&counter?'MIXED':support?'SUPPORT':counter?'COUNTER':orders.length?'NEUTRAL':'HELD',directRelations:ds,commonRelations:cs,refs:close(refs(strict?.refs,direct.map(d=>d.refs),common.map(d=>d.refs)))};
   });
   const currentFieldRefs=close(refs(fieldRefs,rosterWitnesses.map(n=>n.id),observedField.map(z=>z.refs)));
   const proposed=[];
   for(const response of reportedEvidence.paths){
    const role=response.mode==='EYE03_REPORTED_RECOVERY'?null:response.mode;
    const ownProfile=observedField.find(q=>q.horse===horse);
    const relevantField=observedField.map(q=>({horse:q.horse,roles:q.roles,observations:q.observations,unresolved:!q.roles.length}));
    for(const kind of ['WIN','PLACE']){
     const sourceSupport=response[kind==='WIN'?'win':'place'],sourceCounter=kind==='WIN'?[...response.counter,...response.place.filter(z=>z.finish!==1)]:response.counter;
     const evidenceFor=zs=>[...new Map(zs.map(z=>[z.event,eventReview.get(z.event)])).values()].filter(Boolean);
     const support=evidenceFor(sourceSupport),counter=evidenceFor(sourceCounter);
     if(!support.length&&!counter.length)continue;
     const eligibleSupport=support.filter(z=>!z.holds.length),eligibleCounter=counter.filter(z=>!z.holds.length);
     const existing=(kind==='WIN'?winPaths:placePaths).filter(p=>role?p.scenario==='ORDINAL_'+role&&p.mode!=='LATE_ORDINAL_RECOVERY':p.mode==='LATE_ORDINAL_RECOVERY');
     const hasStrict=existing.some(p=>p.events.some(z=>eligibleSupport.some(q=>q.event===z.event)));
     const holds=unique([...currentHolds,...(support.length&&eligibleSupport.length<2?['REPEATED_ELIGIBLE_SUPPORT_NOT_ESTABLISHED']:[]),...(!hasStrict?['NO_MATCHING_STRICT_CURRENT_PATH']:[]),...(!ownProfile?.roles.length?['SUBJECT_ROLE_NOT_ESTABLISHED']:[])]);
     proposed.push({kind,mode:response.mode,state:hasStrict&&!holds.length?'STRICT_PATH_LINKED':support.length?'HISTORICAL_SUPPORT_CURRENT_HELD':'HISTORICAL_COUNTER_CURRENT_HELD',support,counter,eligibleSupport:eligibleSupport.map(z=>z.event),eligibleCounter:eligibleCounter.map(z=>z.event),holds,field:relevantField,actualForwardRange:[0,possible.length],reportedForwardCandidates:observedField.filter(q=>q.roles.includes('FORWARD')).map(q=>q.horse),refs:close(refs(response.refs,currentFieldRefs,support.map(z=>z.refs),counter.map(z=>z.refs))),gradeEligible:hasStrict&&!holds.length});
    }
   }
   const combinedAxes=axes.map(q=>({axis:q.axis,state:q.state,reason:q.reason,strictRefs:q.refs,reported:reportedAxis[q.axis],refs:close(refs(q.refs,reportedAxis[q.axis].refs,q.axis==='C'?relative.map(z=>z.refs):q.axis==='D'?proposed.map(z=>z.refs):q.axis==='B'?currentFieldRefs:[]))}));
   integratedDecision={currentHolds,history:[...eventReview.values()],field:observedField,relative,routes:proposed,axes:combinedAxes,eyeFeedback:reportedEvidence.feedback,refs:close(refs(currentFieldRefs,combinedAxes.map(q=>q.refs),proposed.map(q=>q.refs),[...eventReview.values()].map(z=>z.refs))),scope:'PRIVATE_CURRENT_APPLICABILITY_REVIEW_NOT_CERTIFIED_ABILITY'};
  }
  // Codex24: evaluate the same immutable admitted graph in both sides.
  // Only the ON side performs EYE discovery and reanalysis. The reviewed
  // strict grading policy remains unchanged; no advisory path promotion.
  let eyeRuleReview=null,conditionalResponse=null,primary=null,baselineSnapshot=null;
  if(diagnostic){
   const current=raceCurrent;
   const completed=e=>classified(e).starterBound&&classified(e).rankBound;
   const millis=x=>{if(typeof x!=='string')return null;const m=/^(\d+):(\d\d)\.(\d{3})$/.exec(x);return m?+m[1]*60000+ +m[2]*1000+ +m[3]:null;};
   const pastProfile=e=>{
    if(!completed(e))return null;
    return e.rows.map(r=>{
     const ps=hist.filter(q=>q.nativeRaceIdentity.dateJst<e.nativeRaceIdentity.dateJst&&compare(e,q).kind==='EXACT_REPORTED').map(q=>{const x=row(q,r.nativeId);return x?position(q,x):null;}).filter(Boolean);
     return {horse:r.nativeId,no:v(r,'no'),status:['FINISHED','ACTIVE','DID_NOT_FINISH','DISQUALIFIED'].includes(v(r,'status'))?'ACTIVE':v(r,'status'),roles:unique(ps.map(p=>p.role)),refs:refs(o(r,'no'),o(r,'status'),ps.map(p=>p.refs))};
    });
   };
   const rows=hist.flatMap(e=>{
    const r=row(e,horse);if(!r||!finite(v(r,'finish')))return [];
    const finish=v(r,'finish'),classification=classified(e),count=classification.count,starterBound=completed(e)&&classification.finishers.includes(horse),p=position(e,r);
    const winners=e.rows.filter(q=>v(q,'finish')===1),clock=millis(v(r,'finishClockLiteral')),winner=winners.length===1?millis(v(winners[0],'finishClockLiteral')):null;
    const gap=clock!==null&&winner!==null&&clock>=winner?clock-winner:null;
    const final=v(r,'final600Ms'),measured=e.rows.filter(q=>classification.starters.includes(q.nativeId)&&finite(v(q,'final600Ms')));
    const sectionRank=starterBound&&measured.length===count&&finite(final)?[1+measured.filter(q=>v(q,'final600Ms')<final).length,measured.filter(q=>v(q,'final600Ms')<=final).length]:null;
    const opponents=e.rows.filter(q=>q.nativeId!==horse&&classification.rankBound&&classification.finishers.includes(q.nativeId)&&Number.isInteger(v(q,'finish'))).map(q=>{
     const later=hist.filter(l=>l.nativeRaceIdentity.dateJst>e.nativeRaceIdentity.dateJst&&compare(e,l).kind==='EXACT_REPORTED').flatMap(l=>{
      const x=row(l,q.nativeId);if(!x||!classified(l).finishers.includes(x.nativeId)||!classified(l).rankBound||!Number.isInteger(v(x,'finish')))return [];
      return [{event:l.eventId,finish:v(x,'finish'),count:classified(l).count,status:v(x,'status'),starterBound:classified(l).starterBound,complete:completed(l),comparable:true,refs:refs(l.eventRoot,o(x,'finish'),o(x,'no'),o(x,'status'),o(l,'declaredCount'),o(l,'starterCount'),l.rows.map(x=>[o(x,'status'),o(x,'finish'),o(x,'no')]),compare(e,l).refs)}];
     });
     return {horse:q.nativeId,finish:v(q,'finish'),status:v(q,'status'),winner:v(q,'finish')===1,later,refs:refs(e.eventRoot,o(q,'no'),o(q,'finish'),o(q,'status'),o(e,'declaredCount'),o(e,'starterCount'),e.rows.map(x=>[o(x,'status'),o(x,'finish'),o(x,'no')]))};
    });
    const profile=pastProfile(e);
    return [{event:e.eventId,date:e.nativeRaceIdentity.dateJst,venue:e.nativeRaceIdentity.venueId,context:context(e),contextRefs:refs(e.eventRoot,keys.map(k=>o(e,k))),responseRefs:refs(o(r,'no'),o(r,'status'),o(r,'finish'),o(e,'declaredCount'),o(e,'starterCount'),e.rows.map(q=>o(q,'status')),p?.refs),finish,count,starterBound,status:v(r,'status'),gap,final,sectionRank,positions:p?.positions??null,convention:p?.convention??null,role:p?.role??null,profile,opponents,refs:refs(e.eventRoot,keys.map(k=>o(e,k)),o(e,'declaredCount'),o(r,'no'),o(r,'finish'),o(r,'finishClockLiteral'),o(r,'final600Ms'),winners.map(q=>[o(q,'no'),o(q,'finish'),o(q,'finishClockLiteral')]),e.rows.map(q=>[o(q,'status'),o(q,'no'),o(q,'finish'),o(q,'final600Ms')]),p?.refs,profile?.map(q=>q.refs))}];
   });
   const sourceGroups=ids=>unique(close(ids).map(id=>nodes.get(id)).filter(n=>n.payload.eventId!==card.eventId&&['DIAGNOSTIC_SOURCE_FIELD','DIAGNOSTIC_SCOPED_SOURCE'].includes(n.kind)).flatMap(n=>{if(n.kind==='DIAGNOSTIC_SCOPED_SOURCE')return ['document:'+n.payload.sourceDigest,'event:'+n.payload.eventId];const r=n.payload.root.original,b=r.binding;return b?.sourcePin&&b?.sourceRef&&b?.sourceRow!=null?['document:'+b.sourcePin,'event:'+n.payload.eventId]:[];}));
   const usableEvents=new Set(raceEvidence.registry.events.map(e=>e.event));
   const eyeRows=rows.filter(z=>usableEvents.has(z.event)).map(z=>({...z,opponents:z.opponents.map(p=>({...p,later:p.later.filter(l=>usableEvents.has(l.event))}))}));
   const extra=scopedInputForNormal({packet,horse,history:eyeRows,current,comparisons});
   if(eyeEnabled){
    const rules=evaluateEyeRules({history:eyeRows,current,field:raceEvidence.inventory.possible,horse,extra});
    const scopedEmit=(id,type,value,rs,limits,state)=>{
     const item=items.get(id);if(item?.category!=='S')return emit(id,type,value,rs,limits,state);
     assert(isVerifiedScopedEye(extra?.[id]),'SCOPED_EYE_EMISSION_NOT_ADMITTED');
     const direct=refs(rs);assert(direct.length,'SCOPED_EYE_REFS');
     const f={id:sha([VERSION,horse,id,type,value,direct]),item:id,type,value,directRefs:direct,refs:close(direct),limits,state:state??'DERIVED_COMPARISON',formal:false};item.findings.push(f);item.state=f.state;item.reason=null;return f;
    };
    eyeRuleReview=recalculateEyeClaims({rules,history:eyeRows,current,field:raceEvidence.inventory.possible,horse,paths,comparisons,sourceGroups,rosterBound,refs,emit:scopedEmit,items,extra});
    conditionalResponse=eyeRuleReview.response;
   }else conditionalResponse=recomputeConditionalRoutes({field:fieldInput,horse,claims:[],baseline:paths,rosterBound,comparisons,currentHolds:keys.filter(k=>current.context[k]==null).map(k=>'CURRENT_MISSING_'+k)});
   baselineSnapshot={axes:integratedDecision?.axes??axes,winPaths,placePaths,counterPaths,routeItems:['RANK99','RANK100'].map(id=>({id,...items.get(id),findings:[...items.get(id).findings]}))};
   primary=recomputePrimaryAnalysis({horse,field:fieldInput,history:rows,current,claims:eyeRuleReview?.claims??[],items,comparisons,baseline:paths,rosterBound,currentHolds:integratedDecision?.currentHolds??keys.filter(k=>current.context[k]==null).map(k=>'CURRENT_MISSING_'+k),close,refs,emit,pairEvidence,eventRegistry,raceEvidence,historicalReview:eyeRuleReview?.review.find(x=>x.eye==='EYE07')?.historical??[],declaredField:roster.map(h=>({...fieldInput.find(q=>q.horse===h.horseId),horse:h.horseId,status:h.status,refs:close(refs(o(row(card,h.horseId),'no'),o(row(card,h.horseId),'status')))}))});
   if(integratedDecision){
    integratedDecision.primaryResearch=primary;
    integratedDecision.conditionalResponse=conditionalResponse;
    integratedDecision.eyeRuleReview=eyeRuleReview;
    if(eyeRuleReview){
    // Attach the counter-aware recalculation to corresponding current
    // response routes; do not create or upgrade a strict route from it.
    for(const p of integratedDecision.routes){
     const routeScenario=p.mode==='EYE03_REPORTED_RECOVERY'?null:'ORDINAL_'+p.mode;
     p.eyeReanalysis=eyeRuleReview.review.flatMap(q=>q.support.filter(s=>s.routes.some(r=>r.kind===p.kind&&(routeScenario===null?r.mode==='LATE_ORDINAL_RECOVERY':r.scenario===routeScenario))).map(s=>({eye:q.eye,state:s.state,holds:s.holds,refs:close(s.refs)})));
    }
    integratedDecision.refs=close(refs(integratedDecision.refs,eyeRuleReview.returned.map(q=>q.refs)));
    }
    integratedDecision.refs=close(refs(integratedDecision.refs,conditionalResponse.routes.map(q=>q.refs)));
   }
  }
  const a=Object.fromEntries((integratedDecision?.axes??axes).map(q=>[q.axis,q.state]));
  let grade='UNASSESSED',reason='NO_SUFFICIENT_CONDITIONAL_PATH';
  if(h.status!=='ACTIVE'||!knownStatus(h)||!rosterBound||integratedDecision?.currentHolds.length)reason='CURRENT_FIELD_OR_COMPARABLE_HISTORY_INCOMPLETE';
  else if(a.A==='COUNTER'&&a.C==='COUNTER'&&a.D==='COUNTER'&&counterPaths.some(p=>p.kind==='PLACE'&&p.state==='COUNTER')&&!winPaths.length&&!placePaths.length&&!feedback.length){grade='C';reason='REPEATED_COMPARABLE_NONPLACE_WITH_CONCRETE_ROLE_COUNTER_AND_RIVAL_COUNTER';}
  else if(a.A==='SUPPORT'&&a.B==='SUPPORT'&&a.D==='SUPPORT'){
   const robustRoles=new Set(winPaths.filter(p=>p.fieldProfileComparisons.every(q=>q.state==='REPORTED_ROLE_PROFILE_OVERLAP')).map(p=>p.scenario)).size===2;
   if(distinct(wins)&&allAhead&&!unresolved.length&&robustRoles&&!bad.length&&!counterPaths.length){grade='S';reason='REPEATED_WIN_SUPPORT_BOTH_REVIEWED_ROLE_MODES_ALL_RIVALS_NO_COUNTER';}
   else if(winPaths.length&&!bad.length&&!counters.length&&!peerCounters.length&&(a.C==='SUPPORT'||a.C==='CONDITIONAL_PEER_WITNESS'&&winPeerSupport)){grade='A';reason='CONDITIONAL_WIN_WITH_ANCHORED_RIVAL_OR_PEER_SUPPORT';}
   else if(placePaths.length&&!bad.length&&!sameRaceThreeAhead&&(['SUPPORT','MIXED','COUNTER'].includes(a.C)||a.C==='CONDITIONAL_PEER_WITNESS'&&placePeerSupport)){grade='B';reason='CONDITIONAL_TOP3_WITH_NONBLOCKING_RIVAL_EVIDENCE';}
  }
  // A/B are conditional and may coexist with unknown other horses; S needs
  // both reviewed role modes and no unresolved rival. None is formal.

  if(primary&&integratedDecision){integratedDecision.baselineAxes=integratedDecision.axes;integratedDecision.baselineRoutes=integratedDecision.routes;integratedDecision.baselineRelative=integratedDecision.relative;integratedDecision.axes=primary.axes;integratedDecision.routes=primary.routes;integratedDecision.relative=primary.relative;integratedDecision.refs=close(refs(integratedDecision.refs,primary.routes.map(p=>p.refs),primary.axes.map(a=>a.refs)));}
  return {...old,candidateGrade:primary?'UNASSESSED':grade,decisionReason:primary?'RESEARCH_PRIMARY_RECOMPUTED_STAGE2_NOT_APPROVED':reason,baselineDiagnosticGrade:primary?{grade,reason,formal:false}:null,baselineSnapshot,baselineRANK36:primary?.priorRANK36??null,sabcResearchHandoff:primary?.dependencyReview??null,formalGrade:null,axes:primary?.axes??integratedDecision?.axes??axes,items:[...items.values()],winPaths:primary?.winPaths??winPaths,placePaths:primary?.placePaths??placePaths,counterPaths:primary?.counterPaths??counterPaths,feedback,eyeRuleReview,reportedEvidence,baselineComparisons:primary?comparisons:null,comparisons:primary?primary.relative:comparisons,currentAbility:{synthesis:primary?.synthesis??null,state:primary?.currentAbility??(winPaths.length||placePaths.length?'CONDITIONAL_REPORTED_PERFORMANCE_SUPPORT':'HELD'),applicability:integratedDecision?{state:integratedDecision.routes.some(q=>q.gradeEligible)?'STRICT_PATH_LINKED':'HELD',currentHolds:primary?.holds??integratedDecision.currentHolds,routes:integratedDecision.routes,field:integratedDecision.field,relative:integratedDecision.relative}:null,scope:'NOT_OBSERVED_CURRENT_ABILITY',eyeReanalysis:eyeRuleReview?.returned??[],conditionalResponse,supportedScenarios:unique([...(primary?.winPaths??winPaths),...(primary?.placePaths??placePaths)].map(p=>p.scenario)),unresolvedRivals:unresolved,unknownComparisons,matchedHistory:usable.map(report)},decisionEvidence:{refs:close(refs(fieldRefs,axes.map(a=>a.refs),paths.map(p=>p.refs),integratedDecision?.refs)),integratedDecision,allCompared,allAhead,sameRaceThreeAhead,exactAnchor,unresolved,unknownComparisons,winPeerSupport,placePeerSupport,peerSupport:peerSupports,peerCounter:peerCounters,eyeEnabled,formal:false}};
 });
 return {...base,schema:VERSION,field:{...base.field,rosterBound,roleOptions:field,forwardCandidateRange:[forwardMin,forwardMax],actualRolePossibilityRange,unresolved,reviewedRoleScenarios:scenarios,scenarioCoverage:'TWO_CONDITIONAL_SUBJECT_MODES_NOT_EXHAUSTIVE'},runners:result,wholeFieldResearchOutput:diagnostic?buildWholeFieldResearchOutput({current:raceCurrent,issued:raceEvidence,runners:result}):null,eyeEnabled,formal:false};
}

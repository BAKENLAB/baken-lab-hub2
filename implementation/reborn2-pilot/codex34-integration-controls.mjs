// Narrow comparisons reuse the existing detached Test12/Codex25 operands;
// no source record, race packet, new race study, or authorization.
import assert from 'node:assert/strict';
import {evaluateEyeRules,checkpointGrid,recalculateEyeClaims} from './normal-eye-rules.mjs';
import {recomputeConditionalRoutes} from './normal-eye-response.mjs';
import {recomputePrimaryAnalysis} from './normal-primary-reanalysis.mjs';
const ctx={surfaceLiteral:'S',distanceM:1400,goingLiteral:'G',directionLiteral:'D',classLiteral:'C'};
const r=(horse,no,roles,status='ACTIVE')=>({horse,no,roles,status,refs:[horse+'-'+no]});
const field=[r('L',1,['FORWARD']),r('SUBJECT',2,['OTHER']),r('R',3,['FORWARD']),r('X',4,['OTHER'])],horse='SUBJECT',current={event:'CURRENT',venue:'V',context:ctx,refs:['current']};
const operand=(event,date,extra={})=>({event,date,venue:'V',context:ctx,count:8,starterBound:true,finish:4,refs:[event],gap:500,final:38000,role:'OTHER',...extra});
const A=operand('A','2'),B=operand('B','1');
const run=h=>evaluateEyeRules({history:h,current,field,horse});
assert.equal(checkpointGrid({...A,positions:[2,6,5],convention:'CORNER:2,3,4'}),'CORNER:2,3,4');
for(const z of [{positions:[2,6,5],convention:null},{positions:[2,6,5],convention:'CORNER:2,2,4'},{positions:[2,9,5],convention:'CORNER:2,3,4'},{positions:[2,6],convention:'CORNER:2,3,4'},{positions:[2,6,5],convention:'UNRECOGNIZED'}])assert.equal(checkpointGrid({...A,...z}),null);
const peer=(finish,refs)=>({horse:'PEER',finish:1,winner:true,refs:['peer'],later:[{event:'LATER',comparable:true,complete:true,finish,refs}]});
const dup=run([{...A,opponents:[peer(2,['later1']),peer(2,['later2'])]}]).EYE05;assert.equal(dup.support.length,1);assert(dup.support[0].refs.includes('later1')&&dup.support[0].refs.includes('later2'));
const conflict=run([{...A,opponents:[peer(2,['later1']),peer(6,['later2'])]}]).EYE05;assert.equal(conflict.support.length+conflict.counter.length,0);assert.equal(conflict.conflicts.length,1);assert(conflict.holds.length);
console.log('CODEX26_CHECKPOINT_PEER_CONTROLS_OK');
const refs=(...x)=>[...new Set(x.flat(Infinity).filter(Boolean))].sort(),close=x=>refs(x);
const history=[{...A,finish:1,positions:[5,4],convention:'CORNER:3,4',profile:field},{...B,finish:1,positions:[5,4],convention:'CORNER:3,4',profile:field}];
const comparisons=field.filter(x=>x.horse!==horse).map(x=>({rival:x.horse,state:'SUPPORT',direct:history.map(z=>({event:z.event,order:'SUPPORT',refs:[x.horse,z.event]})),common:[],refs:[x.horse]}));
const common={id:'detached-common',type:'EYE_RECALCULATED_RANK74',value:{eyeId:'detached-eye',support:[{events:['A','B'],scenario:'ORDINAL_OTHER',refs:['A','B'],applicable:['A','B'],responseEvents:['A','B'],holds:[]}],counter:[]},refs:['A','B']};
const claim={eye:'EYE03',commonItem:'RANK74',commonFindingId:common.id,scenario:'ORDINAL_OTHER',responses:history.map(z=>({event:z.event,finish:z.finish,holds:[],refs:z.refs})),counters:[],refs:common.refs};
const {reviewFieldInteractions}=await import('./normal-field-interactions.mjs');
const {solveObservedRoleConstraints,reconcileFieldTemplates}=await import('./normal-global-field.mjs');
const domains=['L','R','X'].map(h=>({horse:h,roles:['FORWARD','OTHER']}));
const equal=[['FORWARD','FORWARD'],['OTHER','OTHER']],different=[['FORWARD','OTHER'],['OTHER','FORWARD']];
const constraint=(a,b,allowed)=>({a,b,allowed});
assert.equal(solveObservedRoleConstraints({domains,constraints:[constraint('L','R',equal),constraint('R','X',equal)]}).state,'SATISFIABLE_OBSERVED_ROLE_HYPOTHESIS');
assert.equal(solveObservedRoleConstraints({domains,constraints:[constraint('L','R',equal),constraint('R','X',equal),constraint('L','X',different)]}).state,'INCOMPATIBLE_OBSERVED_ROLE_HYPOTHESIS');
const hist=history.map(z=>({...z,status:'FINISHED'}));
const symbols=field.map(x=>{const positions=x.horse===horse?[5,4]:x.horse==='L'?[1,2]:x.horse==='R'?[2,1]:[6,6];return {horse:x.horse,role:x.roles[0],positions,first:positions[0],last:positions.at(-1),finish:x.horse===horse?1:x.horse==='L'?2:x.horse==='R'?3:4,status:'FINISHED',refs:[x.horse]};});
const witnesses=hist.flatMap(z=>symbols.flatMap((a,i)=>symbols.slice(i+1).map(b=>({event:z.event,grid:z.convention,count:z.count,starterBound:true,horses:[a.horse,b.horse],runners:[a,b],refs:refs(a.refs,b.refs,z.refs)}))));
const full=reconcileFieldTemplates({field,horse,role:'OTHER',pairEvidence:witnesses});
assert.equal(full.coherentEvents.length,2);assert.equal(full.holds.length,0);
const partial=witnesses.filter(w=>!w.horses.includes('X'));
assert(reconcileFieldTemplates({field,horse,role:'OTHER',pairEvidence:partial}).holds.includes('SIMULTANEOUS_FIELD_TEMPLATE_UNPROVEN'));
const duplicate=reconcileFieldTemplates({field,horse,role:'OTHER',pairEvidence:[...witnesses,witnesses[0]]});
assert.equal(duplicate.coherentEvents.length,2);
const bad={...witnesses[0],runners:witnesses[0].runners.map((x,i)=>i?x:{...x,positions:[0,2],first:0})};
assert.equal(reconcileFieldTemplates({field,horse,role:'OTHER',pairEvidence:[...witnesses,bad]}).invalid.length,1);
const contradiction={...witnesses[0],runners:witnesses[0].runners.map((x,i)=>i?x:{...x,positions:[2,2],first:2})};
assert(reconcileFieldTemplates({field,horse,role:'OTHER',pairEvidence:[...witnesses,contradiction]}).holds.includes('CONFLICTING_HISTORICAL_PAIR_EVIDENCE'));
function pairPrimary(pairEvidence,claims=[claim],fieldInput=field){
 const items=new Map([['EYE03',{findings:[{id:'detached-eye',refs:['A','B']}]}],['RANK74',{findings:[common]}],...['RANK65','RANK66','RANK69','RANK70','RANK99','RANK100'].map(id=>[id,{findings:[]}])]);
 let seq=0;
 const emit=(id,type,value,rs)=>{const f={id:'pair-detached-'+(++seq),type,value,refs:refs(rs)};items.get(id).findings.push(f);return f;};
 const out=recomputePrimaryAnalysis({horse,field:fieldInput,history:hist,current,claims,items,comparisons,baseline:[],rosterBound:true,close,refs,emit,pairEvidence});
 return {out,items};
}
const pNull=pairPrimary(null),pEmpty=pairPrimary([]),pPartial=pairPrimary(partial),pFull=pairPrimary(witnesses),pBad=pairPrimary([...witnesses,contradiction]),pOff=pairPrimary(witnesses,[]);
assert.equal(pNull.out.winPaths.length,0);assert.equal(pNull.out.synthesis.fieldFeasibility,'HELD_PAIR_INPUT_NOT_SUPPLIED');
for(const p of [pEmpty,pPartial,pBad,pOff])assert.equal(p.out.winPaths.length,0);
assert.equal(pFull.out.winPaths.length,1);assert.equal(pFull.out.placePaths.length,1);
assert.equal(pFull.out.winPaths[0].interactionFindings.length,4);assert(pFull.out.winPaths[0].interactionFindings.every(f=>pFull.items.get(f.item).findings.some(x=>x.id===f.findingId)));
assert.equal(pFull.out.formalGrade,null);
console.log('CODEX28_GLOBAL_PRIMARY '+JSON.stringify({logicalConflict:'DETECTED',null:pNull.out.currentAbility,empty:pEmpty.out.currentAbility,partial:pPartial.out.currentAbility,complete:pFull.out.currentAbility,conflict:pBad.out.currentAbility,off:pOff.out.currentAbility,fieldItems:pFull.out.winPaths[0].interactionFindings.map(x=>x.item),pairCount:pFull.out.winPaths[0].interaction.pairCount,coherentEvents:full.coherentEvents.length,formalGrade:null,scope:'DETACHED_CONSTRAINT_OPERANDS_NOT_SOURCE_GRAPH'}));

const inspect=(e,f=field)=>reviewFieldInteractions({field:f,horse,role:'OTHER',pairEvidence:e});
const first=witnesses[0],related=p=>p.horses.includes(first.horses[0])&&p.horses.includes(first.horses[1]);
const dupNew=inspect([...witnesses,first]);assert.equal(dupNew.pairs.find(related).history.length,2); // distinct A/B only
const corroborated={...first,refs:refs(first.refs,['corroborating'])};
const merged=inspect([...witnesses,corroborated]);assert.equal(merged.pairs.find(related).history.length,2);assert(merged.pairs.find(related).history.find(w=>w.event===first.event).refs.includes('corroborating'));
const conflictNew=inspect([...witnesses,contradiction]);
assert(conflictNew.conflictLedger.some(g=>g.alternatives.length>1));assert(!conflictNew.pairs.some(p=>p.history.some(w=>w.event===first.event)));
assert.equal(pBad.out.winPaths.length,0);
const mutations=[
 ['grid',{...first,grid:null}],
 ['ordinal',{...first,runners:first.runners.map((r,i)=>i?r:{...r,positions:[0,...r.positions.slice(1)],first:0})}],
 ['refs',{...first,refs:[]}],
 ['event',{...first,event:null}],
 ['extraRunner',{...first,runners:[...first.runners,symbols.at(-1)]}],
 ['status',{...first,runners:first.runners.map((r,i)=>i?r:{...r,status:'DID_NOT_FINISH'})}],
 ['count',{...first,count:1}],
 ['rank',{...first,runners:first.runners.map((r,i)=>i?r:{...r,finish:0})}],
 ['runnerRef',{...first,runners:first.runners.map((r,i)=>i?r:{...r,refs:['unbound']})}],
 ['role',{...first,runners:first.runners.map((r,i)=>i?r:{...r,role:r.role==='OTHER'?'FORWARD':'OTHER'})}],
 ['nested',{...first,runners:[null,first.runners[1]]}]
];
for(const [id,w] of mutations){const e=[...witnesses,w],a=inspect(e),g=reconcileFieldTemplates({field,horse,role:'OTHER',pairEvidence:e}),p=pairPrimary(e);
 assert.equal(a.invalid.length,1,id);assert.equal(g.invalid.length,1,id);assert.equal(p.out.winPaths.length,0,id);
 assert(a.pairs.every(q=>q.history.every(h=>h.event!==null)),id);console.log('CODEX29_MUTATION '+id+' HELD');}
const dupRoster=[...field,field[0]],dr=inspect(witnesses,dupRoster);assert.equal(dr.pairCount,6);assert(dr.pairs.every(p=>new Set(p.horses).size===2));assert(dr.holds.includes('DUPLICATE_ROSTER_ID'));assert.equal(pairPrimary(witnesses,[claim],dupRoster).out.winPaths.length,0);
const validPeer={horse:'PEER',finish:1,status:'FINISHED',winner:true,refs:['peer'],later:[{event:'LATER',finish:2,count:8,status:'FINISHED',starterBound:true,comparable:true,complete:true,refs:['later']}]};
const peerRun=p=>run([{...A,status:'FINISHED',opponents:[p]}]).EYE05;
assert.equal(peerRun(validPeer).support.length,1);
for(const mutation of [{status:'DID_NOT_FINISH'},{count:1},{finish:0},{starterBound:false},{refs:[]}])assert.equal(peerRun({...validPeer,later:[{...validPeer.later[0],...mutation}]}).support.length,0);
assert.equal(peerRun({...validPeer,status:'DID_NOT_FINISH'}).support.length,0);
assert.equal(pairPrimary(undefined).out.winPaths.length,0);
console.log('CODEX29_CANONICAL_PRIMARY '+JSON.stringify({oldNull:pNull.out.currentAbility,valid:pFull.out.currentAbility,duplicateHistory:dupNew.pairs.find(related).history.length,conflict:pBad.out.currentAbility,conflictAlternatives:conflictNew.conflictLedger[0].alternatives.length,duplicateRoster:dr.pairCount,mutationControls:mutations.length,validPeer:'SUPPORT',invalidPeer:'HELD',hypothesis:pFull.out.winPaths[0].hypothesis.state,formalGrade:null}));

const blockedEvent=first.event;
const heldHypothesis=pBad.out.routes.find(p=>p.scenario==='ORDINAL_OTHER').hypothesis;
assert(heldHypothesis.rivals.every(r=>r.direct.every(d=>d.event!==blockedEvent)));
assert(heldHypothesis.rivals.some(r=>r.conflictingComparisons.some(d=>d.event===blockedEvent)));
console.log('CODEX29_CONFLICT_HYPOTHESIS_ISOLATED');

// Reuse existing symbolic comparison operands only, never source data.
const {prepareFieldInventory,reviewIndirectComparison,reviewCurrentHypothesis}=await import('./normal-global-field.mjs');
const inv=prepareFieldInventory({field,pairEvidence:witnesses});
assert(Object.isFrozen(inv)&&Object.isFrozen(inv.canonicalWitnesses)&&Object.isFrozen(inv.canonicalWitnesses[0].runners));
const gg=reconcileFieldTemplates({horse,role:'OTHER',inventory:inv}),ii=reviewFieldInteractions({horse,role:'OTHER',inventory:inv});
assert.equal(gg.inventory,ii.inventory);assert.equal(pFull.out.routes[0].interaction.inventory,pFull.out.routes[1].globalField.inventory);
assert.throws(()=>reviewFieldInteractions({horse,role:'OTHER',inventory:{...inv}}),/UNVERIFIED_FIELD_INVENTORY/);
const malformed={...first,grid:null,refs:['diagnostic-only-invalid']};
const separated=pairPrimary([...witnesses,malformed]);
assert(separated.out.routes.every(r=>r.diagnosticRefs.includes('diagnostic-only-invalid')&&!r.refs.includes('diagnostic-only-invalid')));
const conflictWithRef={...contradiction,refs:refs(contradiction.refs,['diagnostic-only-conflict'])};
const separated2=pairPrimary([...witnesses,conflictWithRef]);
assert(separated2.out.routes.every(r=>r.diagnosticRefs.includes('diagnostic-only-conflict')&&!r.refs.includes('diagnostic-only-conflict')));

// Schema/identity controls derived mechanically from the existing four
// symbols and A/B operands. No new racing observations, provider graph,
// predictions or source permission. Compact count matches existing 4 rows.
const {prepareHistoricalRegistry,registryPairInventory,bindHistoryToRegistry}=await import('./normal-global-field.mjs');
const newCurrent={...current,date:'2000-01-03',cutoff:'2000-01-03T01:00:00+09:00'};
const compact=symbols.map(r=>{const positions=r.horse===horse?[4,4]:r.horse==='X'?[3,3]:r.positions;return {...r,positions,first:positions[0],last:positions.at(-1),role:positions[0]<=3?'FORWARD':'OTHER',grid:'CORNER:3,4'};});
const newField=field.map(x=>({...x,roles:[compact.find(r=>r.horse===x.horse).role]}));
const records=hist.map((z,i)=>({event:z.event,date:i?'2000-01-01':'2000-01-02',venue:z.venue,context:z.context,count:4,declaredCount:4,starterCount:4,starterBound:true,rankBound:true,refs:[z.event],rows:compact}));
const makeRegistry=events=>prepareHistoricalRegistry({current:newCurrent,events});
const registry=makeRegistry(records);assert.equal(registry.events.length,2);assert(Object.isFrozen(registry.events[0].rows));
const mkHistory=h=>records.map(e=>{const r=e.rows.find(r=>r.horse===h);return {...e,rows:undefined,finish:r.finish,status:r.status,role:r.role,positions:r.positions,convention:r.grid,profile:newField,refs:refs(e.refs,r.refs)};});
const hst=mkHistory(horse),d={events:['A','B'],rival:'R',peer:'L',ownFinish:1,peerA:2,rivalFinish:3,peerB:2,order:'SUPPORT',refs:refs('A','B',horse,'R','L')};
const check=(comparison=d,reg=registry,h=hst)=>reviewIndirectComparison({comparison,horse,rival:'R',current:newCurrent,verifiedRegistry:reg,subjectHistory:new Map(h.map(z=>[z.event,z]))});
assert.equal(check().order,'SUPPORT');
assert.equal(check(d,{...registry}).state,'HELD');
const invalidRegistry=[
 ['missing-second',records.slice(0,1)],
 ['duplicate-event',[...records,records[1]]],
 ['future-date',records.map(e=>e.event==='B'?{...e,date:'2000-01-04'}:e)],
 ['same-day',records.map(e=>e.event==='B'?{...e,date:newCurrent.date}:e)],
 ['wrong-context',records.map(e=>e.event==='B'?{...e,context:{...e.context,distanceM:1800}}:e)],
 ['extra-context',records.map(e=>e.event==='B'?{...e,context:{...e.context,extra:'x'}}:e)],
 ['missing-context',records.map(e=>e.event==='B'?{...e,context:{distanceM:1400}}:e)],
 ['count',records.map(e=>e.event==='B'?{...e,count:3}:e)],
 ['row-count',records.map(e=>e.event==='B'?{...e,rows:e.rows.slice(0,3)}:e)],
 ['peer-status',records.map(e=>e.event==='B'?{...e,rows:e.rows.map(r=>r.horse==='L'?{...r,status:'DID_NOT_FINISH'}:r)}:e)],
 ['duplicate-row',records.map(e=>e.event==='B'?{...e,rows:[...e.rows.slice(0,3),e.rows[0]]}:e)],
 ['duplicate-rank',records.map(e=>e.event==='B'?{...e,rows:e.rows.map(r=>r.horse==='L'?{...r,finish:3}:r)}:e)],
 ['null-row',records.map(e=>e.event==='B'?{...e,rows:[null,...e.rows.slice(1)]}:e)],
 ['unbound-ref',records.map(e=>e.event==='B'?{...e,rows:e.rows.map(r=>r.horse==='L'?{...r,refs:[]}:r)}:e)]
];
for(const [id,ev] of invalidRegistry){assert.equal(check(d,makeRegistry(ev)).state,'HELD',id);console.log('CODEX31_REGISTRY_MUTATION '+id+' HELD');}
const invalidComparisons=[
 ['same-event',{...d,events:['A','A']}],['wrong-peer',{...d,peer:'X'}],['empty-peer',{...d,peer:''}],['wrong-rival',{...d,rival:'X'}],['wrong-rank',{...d,peerB:0}],['wrong-direction',{...d,order:'COUNTER'}],['missing-ref',{...d,refs:['A','B','R','L']}]
];
for(const [id,q] of invalidComparisons){assert.equal(check(q).state,'HELD',id);console.log('CODEX31_INDIRECT_MUTATION '+id+' HELD');}
for(const [id,patch] of [['rank',{finish:2}],['count',{count:3}],['date',{date:'2000-01-01'}],['status',{status:'DID_NOT_FINISH'}],['grid',{convention:'CORNER:2,4'}]]){assert.equal(check(d,registry,hst.map(z=>z.event==='A'?{...z,...patch}:z)).state,'HELD',id);}
const newPairs=records.flatMap(e=>compact.flatMap((a,i)=>compact.slice(i+1).map(b=>({event:e.event,grid:a.grid,count:4,starterBound:true,horses:[a.horse,b.horse],runners:[a,b],refs:refs(e.refs,a.refs,b.refs)}))));
const issued=registryPairInventory({registry,current:newCurrent,field:newField,pairEvidence:newPairs});assert.equal(issued.rejected.length,0);
const cp=registryPairInventory({registry,current:newCurrent,field:newField,pairEvidence:[...newPairs,{...newPairs[0],runners:newPairs[0].runners.map((r,i)=>i?r:{...r,finish:4})}]});assert.equal(cp.rejected.length,1);
function issuedPrimary(h=horse,rs=issued,hs=mkHistory(h),mut=null){
 const items=new Map([['EYE03',{findings:[{id:'detached-eye',refs:['A','B']}]}],['RANK74',{findings:[common]}],...['RANK36','RANK65','RANK66','RANK69','RANK70','RANK99','RANK100'].map(id=>[id,{findings:[]}])]);
 const cl=h===horse?[{...claim,responses:hs.map(z=>({event:z.event,finish:z.finish,holds:[],refs:z.refs}))}]:[];
 let seq=0;const emit=(id,type,value,rs)=>{const f={id:'issued-'+(++seq),type,value,refs:refs(rs)};items.get(id).findings.push(f);return f;};
 const cmp=newField.filter(x=>x.horse!==h).map(x=>({rival:x.horse,direct:h===horse&&x.horse==='R'?[]:hs.map(z=>({event:z.event,order:compact.find(r=>r.horse===h).finish<compact.find(r=>r.horse===x.horse).finish?'SUPPORT':'COUNTER',refs:refs(z.event,h,x.horse)})),common:h===horse&&x.horse==='R'?[mut??d]:[]}));
 const out=recomputePrimaryAnalysis({horse:h,field:newField,history:hs,current:newCurrent,claims:cl,items,comparisons:cmp,baseline:[],rosterBound:true,close,refs,emit,raceEvidence:rs});
 return {out,items};
}
const main=issuedPrimary(),win=main.out.winPaths[0];assert(win&&main.out.placePaths.length===1);
const rr=win.relative.find(r=>r.rival==='R');assert.equal(rr.state,'SUPPORT');assert(rr.common.every(q=>main.items.get('RANK36').findings.some(f=>f.id===q.commonFindingId&&f.refs.every(x=>win.affirmativeRefs.includes(x)))));
assert(rr.common.length>0&&win.indirectFindings.length>0);
for(const h of newField.map(x=>x.horse)){const p=issuedPrimary(h);assert.equal(p.out.raceEvidence,issued);assert(p.out.routes.every(r=>r.globalField.inventory===issued.inventory&&r.interaction.inventory===issued.inventory));}
const badMain=issuedPrimary(horse,issued,hst,{...d,peerB:0});assert.equal(badMain.out.winPaths.length,0);assert.equal(badMain.out.routes.find(p=>p.scenario==='ORDINAL_OTHER').relative.find(r=>r.rival==='R').state,'HELD');
const noPairs=registryPairInventory({registry,current:newCurrent,field:newField,pairEvidence:[]});
const independent=issuedPrimary(horse,noPairs);
assert.equal(independent.out.winPaths.length,0);assert(independent.out.routes.every(r=>r.independentReview.state==='HELD'));
assert(independent.out.routes.find(r=>r.scenario==='ORDINAL_OTHER').independentReview.individuals.length===4);
console.log('CODEX31_SHARED_REGISTRY_PRIMARY '+JSON.stringify({allSubjects:4,immutable:true,registryMutationCount:invalidRegistry.length,indirectMutationCount:invalidComparisons.length,historyMutations:5,rank36Links:rr.common.map(q=>q.commonFindingId),win:main.out.winPaths.length,place:main.out.placePaths.length,invalidIndirect:badMain.out.currentAbility,noCoRace:independent.out.currentAbility,formalGrade:null}));

// Supplemental same-ID conflict regression, mechanically alter the already
// fixed registry operand while keeping the original pair/history intact.
const changed=records.map(e=>e.event==='A'?{...e,rows:e.rows.map(r=>({...r,finish:r.horse===horse?2:r.horse==='L'?3:r.horse==='R'?1:r.finish}))}:e);
const conflictingRegistry=makeRegistry(changed);
assert.equal(conflictingRegistry.events.length,2);
const quarantine=registryPairInventory({registry:conflictingRegistry,current:newCurrent,field:newField,pairEvidence:newPairs});
assert.deepEqual(quarantine.blockedEvents,['A']);
assert(quarantine.originalRegistry.events.some(e=>e.event==='A'&&e.rows.find(r=>r.horse===horse).finish===2));
assert(quarantine.conflicts.some(c=>c.pairAlternative.runners.some(r=>r.horse===horse&&r.finish===1)));
assert(!quarantine.registry.events.some(e=>e.event==='A'));
assert(!quarantine.inventory.canonicalWitnesses.some(w=>w.event==='A'));
const conflictComparison={...d,ownFinish:2,peerA:3,order:'SUPPORT'};
assert.equal(check(conflictComparison,conflictingRegistry,hst.map(z=>z.event==='A'?{...z,finish:2}:z)).order,'SUPPORT');
assert.equal(check(conflictComparison,conflictingRegistry,hst).state,'HELD');
const contested=issuedPrimary(horse,quarantine,hst,conflictComparison);
assert.equal(contested.out.winPaths.length,0);assert.equal(contested.out.placePaths.length,0);
assert.equal(contested.out.routes.find(p=>p.scenario==='ORDINAL_OTHER').relative.find(r=>r.rival==='R').state,'HELD');
for(const h of newField.map(x=>x.horse)){
 const p=issuedPrimary(h,quarantine);assert.equal(p.out.raceEvidence,quarantine);
 assert(p.out.routes.every(r=>r.holds.includes('RACE_WIDE_EVIDENCE_CONFLICT')&&r.affirmativeRefs.length===0&&r.globalField.inventory===quarantine.inventory));
}
const {collectReportedObservationConflicts}=await import('./normal-global-field.mjs');
const projected=(id,value)=>({id,kind:'DIAGNOSTIC_OBSERVATION',payload:{eventId:'A',horseId:horse,field:'finish',value,state:'REPORTED'},depends:[id+'-dep']});
const observed=collectReportedObservationConflicts([projected('diag-a',1),projected('diag-b',2)]);
assert.equal(observed.length,1);assert.equal(observed[0].alternatives.length,2);
const q2=registryPairInventory({registry,current:newCurrent,field:newField,pairEvidence:newPairs,observationConflicts:observed});
assert.deepEqual(q2.blockedEvents,['A']);assert(q2.diagnosticRefs.includes('diag-b'));assert(!q2.inventory.refs.includes('diag-b'));
const p2=issuedPrimary(horse,q2);assert(p2.out.routes.every(r=>r.diagnosticRefs.includes('diag-b')&&!r.affirmativeRefs.includes('diag-b')&&!r.refs.includes('diag-b')));
console.log('CODEX31_SUPPLEMENT_CONFLICT '+JSON.stringify({blockedEvents:quarantine.blockedEvents,registryAlternativesRetained:true,pairAlternativesRetained:true,allSubjectsHeld:4,win:contested.out.winPaths.length,place:contested.out.placePaths.length,projectedObservationConflictHeld:true,formalGrade:null}));
const {validSourceValue}=await import('./normal-value-contract.mjs');
for(const [field,unit,value] of [['declaredCount','count',12],['starterCount','count',12],['classLiteral','literal','C']]){
 assert.equal(validSourceValue(field,unit,value),false);
 console.log('CODEX31_SUPPLEMENT_SOURCE_CONTRACT_BLOCKED '+field);
}
assert.equal(validSourceValue('finish','ordinal',1),true);assert.equal(validSourceValue('surfaceLiteral','literal','芝'),true);

// Integrate exact Tenkai02 on the existing issued comparison operands;
// no new racing data or fictional race study.
const normalHandoff=main.out.dependencyReview;
const winning=normalHandoff.routes.find(r=>r.kind==='WIN'&&r.state==='SUPPORT');
assert(winning&&winning.dependencies.some(d=>d.item==='RANK36'&&d.purpose==='VERIFIED_RELATIVE_COMPARISON'&&d.affirmativeDependency));
assert(winning.dependencies.some(d=>d.item==='RANK100'&&d.purpose==='OPERATIVE_ROUTE_OUTPUT'));
assert.equal(normalHandoff.itemConsumption.length,115);
assert(normalHandoff.globalHolds.includes('FULL_COMMON_EYE_DEPENDENCY_CLOSURE_UNPROVEN'));
assert.equal(normalHandoff.formalGrade,null);assert.equal(normalHandoff.candidateGrade,null);
const independentRoutes=independent.out.routes.filter(r=>r.scenario==='ORDINAL_OTHER');
assert.equal(independentRoutes.length,2);
for(const r of independentRoutes){
 assert.equal(r.tenkai.scope,'TENKAI02_FIXED_EXECUTED_NOT_ADOPTED');
 assert.equal(r.tenkai.raw.state,'HELD');
 assert(r.tenkai.missing.includes('MEASURED_INDIVIDUAL_COMPETITIVE_LOAD'));
 assert(r.tenkai.missing.includes('CURRENT_SIMULTANEOUS_TRANSFER_ASSUMPTION'));
 assert(r.holds.includes('TENKAI03_04_CONTRACT_NOT_ADOPTED'));
 assert.equal(r.independentReview.byKind.find(x=>x.kind===r.kind).state,'HELD');
 assert.equal(r.affirmativeRefs.length,0);
}
assert(contested.out.dependencyReview.routes.every(r=>r.affirmativeRefs.length===0));
console.log('CODEX32_TENKAI_SABC_INTEGRATION '+JSON.stringify({tenkaiScope:independentRoutes[0].tenkai.scope,reviewState:independentRoutes[0].tenkai.raw.state,missing:independentRoutes[0].tenkai.missing,winReview:independentRoutes.find(r=>r.kind==='WIN').independentReview.byKind.find(r=>r.kind==='WIN').state,placeReview:independentRoutes.find(r=>r.kind==='PLACE').independentReview.byKind.find(r=>r.kind==='PLACE').state,rank36:winning.dependencies.filter(d=>d.item==='RANK36').map(d=>d.findingId),usedItems:normalHandoff.itemConsumption.filter(x=>x.uses.length).map(x=>x.item),slots:normalHandoff.itemConsumption.length,globalHolds:normalHandoff.globalHolds,formalGrade:null}));

// Exact prior compact operands only. No new racing fixture, simulated
// measurements, or approved source path.
const {validateWork47EventValue}=await import('./normal-value-contract.mjs');
const {prepareWork47HeldSupply}=await import('./work33-consumer.mjs');
let sourceReads=0;const proxy=new Proxy({},{get(){sourceReads++;throw Error('UNAUTHORIZED_READ');}});
await assert.rejects(prepareWork47HeldSupply(proxy,proxy),/WORK47_SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);
assert.equal(sourceReads,0);
for(const [field,unit,semantic,value] of [['declaredCount','count','DECLARED_FIELD_INCLUDING_WITHDRAWALS',12],['starterCount','count','ACTUAL_STARTERS',12],['classLiteral','literal','PROVIDER_CLASS_AS_REPORTED','C']]){
 assert(validateWork47EventValue(field,unit,semantic,value));
 assert(!validSourceValue(field,unit,value));
 assert(!validateWork47EventValue(field,unit,'UNBOUND',value));
}
for(const r of independentRoutes){
 assert.equal(r.conditionTransfer.scope,'CODEX33_TENKAI03_04_RESEARCH_REVIEW');
 assert.equal(r.conditionTransfer.conditionReview.state,'HELD');
 assert.equal(r.conditionTransfer.abilityReview.state,'HELD');
 assert.equal(r.conditionTransfer.conditionalElapsedBounds,null);
 assert.equal(r.conditionTransfer.logicalRankUpper,null);
 assert(r.conditionTransfer.changes.length>0);
 assert(r.conditionTransfer.unknownDimensions.includes('classRuleId'));
 assert(r.conditionTransfer.routes.every(q=>q.officialOutcome==='HELD'&&q.affirmativeRefs.length===0));
}
const {difference,translate,envelope}=await import('./tenkai04-fixed.mjs');
assert.deepEqual(difference([10,12],[14,16]),[2,6]);
assert.deepEqual(translate([20,21],[2,6],[-1,1]),[21,28]);
assert.deepEqual(envelope([[10,12],[15,19]]),[10,19]);
const {buildWholeFieldResearchOutput}=await import('./normal-whole-field-output.mjs');
const allSubjects=newField.map(r=>{const p=issuedPrimary(r.horse);return {horse:r.horse,items:p.items,primary:p.out};});
const whole=buildWholeFieldResearchOutput({current:newCurrent,issued,runners:allSubjects});
assert.equal(whole.runners.length,4);
assert.equal(whole.stage2.wholeFieldInventoryObserved,true);
assert.equal(whole.stage2.issuerObserved,true);
assert.equal(whole.fieldReadiness,'HELD');
assert.equal(whole.formalGrade,null);
assert.equal(whole.publicationAllowed,false);
assert(whole.runners.every(r=>r.formalGrade===null&&r.routeReview.itemConsumption.length===115));
assert(Object.isFrozen(whole));
console.log('CODEX33_SPECIALIST_INTEGRATION '+JSON.stringify({work47ProposalTypes:3,legacyGateUnchanged:true,sourceReads,conditionChanges:independentRoutes[0].conditionTransfer.changes.map(c=>({event:c.event,dimensions:c.dimensions.map(d=>({dimension:d.dimension,state:d.state}))})),conditionState:independentRoutes[0].conditionTransfer.conditionReview.state,abilityState:independentRoutes[0].conditionTransfer.abilityReview.state,allSubjects:whole.runners.length,sabcIssuer:whole.stage2.issuerObserved,sabcShared:whole.stage2.wholeFieldInventoryObserved,fieldReadiness:whole.fieldReadiness,formalGrade:null}));

// Existing compact A/B operands only. No new race or measurement.
const subjectRoutes=main.out.routes.filter(r=>r.scenario==='ORDINAL_OTHER');
assert.equal(subjectRoutes.length,2);
for(const r of subjectRoutes){
 assert.equal(r.historicalMechanism.observations.length,2);
 assert.equal(r.historicalMechanism.findings.length,2);
 for(const m of r.historicalMechanism.observations){
  assert.equal(m.checkpointRank,4);assert.equal(m.finish,1);
  assert.equal(m.sourceBound,false);assert.equal(m.claim.requiredNetGain,r.kind==='WIN'?3:1);
  assert.deepEqual(m.reversedRivals.slice().sort(),['L','R','X']);
  assert(m.findingId);
 }
 assert.equal(r.historicalMechanism.affirmativeRefs.length,0);
 assert.equal(r.historicalMechanism.currentCounterRefs.length,0);
}
const histLinks=main.out.dependencyReview.routes.find(r=>r.kind==='WIN'&&r.state==='SUPPORT').historicalDependencies;
assert.equal(histLinks.length,2);assert(histLinks.every(l=>!l.affirmativeDependency&&!l.counterDependency));
assert(contested.out.routes.every(r=>r.historicalMechanism.observations.every(m=>m.event!=='A')));
const rivalR=allSubjects.find(r=>r.horse==='R').primary.routes.filter(r=>r.scenario==='ORDINAL_FORWARD');
for(const r of rivalR)for(const m of r.historicalMechanism.observations){assert.equal(m.finish,3);assert.equal(m.claim.observed,r.kind==='WIN'?'COUNTER':'SUCCESS');}
const {inspectRequiredFieldLinks,buildRouteDependencyReview}=await import('./normal-route-dependencies.mjs');
const sourceRoute=main.out.winPaths[0],links=sourceRoute.interactionFindings;
const reviewLinks=ls=>inspectRequiredFieldLinks({links:ls,items:main.items,scenario:sourceRoute.scenario,close});
assert.equal(reviewLinks(links).state,'BOUND');
for(const ls of [links.slice(0,3),[links[0],links[0],links[2],links[3]],[],[...links,links[0]],links.map((l,i)=>i===1?{...l,findingId:links[0].findingId}:l)]){
 assert.equal(reviewLinks(ls).state,'HELD');
 const r=buildRouteDependencyReview({horse,items:main.items,routes:[{...sourceRoute,interactionFindings:ls}],axes:main.out.axes,close,refs,issued}).routes[0];
 assert.equal(r.dependencyState,'HELD');assert.equal(r.affirmativeRefs.length,0);
}
console.log('CODEX34_HISTORICAL_MECHANISM '+JSON.stringify({subjectObservations:subjectRoutes[0].historicalMechanism.observations,rank70HistoricalFindingIds:histLinks.map(l=>l.findingId),rivalR:rivalR.map(r=>({kind:r.kind,observations:r.historicalMechanism.observations})),currentTransfer:independent.out.currentAbility,sourceBound:false,mandatoryMutationControls:5,formalGrade:null}));

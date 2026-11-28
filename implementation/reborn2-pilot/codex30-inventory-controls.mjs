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
const registry=hist.map(z=>({event:z.event,venue:z.venue,context:z.context,count:z.count,starterBound:true,rankBound:true,refs:[z.event],rows:symbols}));
const d={events:['A','B'],rival:'R',peer:'L',ownFinish:1,peerA:2,rivalFinish:3,peerB:2,order:'SUPPORT',refs:refs('A','B',horse,'R','L')};
const check=(comparison=d,eventRegistry=registry)=>reviewIndirectComparison({comparison,horse,rival:'R',current,eventRegistry});
assert.equal(check().order,'SUPPORT');
const badIndirect=[
 ['missing-event',d,registry.slice(0,1)],
 ['same-event',{...d,events:['A','A']},registry],
 ['wrong-peer',{...d,peer:'X'},registry],
 ['wrong-rank',{...d,peerB:1},registry],
 ['wrong-direction',{...d,order:'COUNTER'},registry],
 ['missing-ref',{...d,refs:['A','B',horse,'R']},registry],
 ['second-context',d,registry.map(e=>e.event==='B'?{...e,context:{...e.context,distanceM:1800}}:e)],
 ['second-count',d,registry.map(e=>e.event==='B'?{...e,count:1}:e)],
 ['second-peer-status',d,registry.map(e=>e.event==='B'?{...e,rows:e.rows.map(r=>r.horse==='L'?{...r,status:'DID_NOT_FINISH'}:r)}:e)],
 ['second-owner',d,registry.map(e=>e.event==='B'?{...e,rows:e.rows.filter(r=>r.horse!=='R')}:e)]
];
for(const [id,q,reg] of badIndirect){assert.equal(check(q,reg).state,'HELD',id);console.log('CODEX30_INDIRECT_MUTATION '+id+' HELD');}
const noCoRace=reconcileFieldTemplates({field,horse,role:'OTHER',pairEvidence:[]});
const hypothesis=reviewCurrentHypothesis({field,horse,role:'OTHER',history:hist,current,comparisons:[{rival:'R',direct:[],common:[d]}],globalField:noCoRace,eventRegistry:registry});
assert.equal(hypothesis.rivals.find(r=>r.rival==='R').indirect.length,1);assert.equal(hypothesis.alternative.state,'HELD_RESEARCH_CANDIDATE');assert.equal(hypothesis.alternative.individualResponses.length,4);
console.log('CODEX30_SHARED_INDIRECT '+JSON.stringify({immutable:true,sameInventory:true,diagnosticIsolation:true,validIndirect:check().order,invalidIndirect:badIndirect.length,noCoRaceCandidate:hypothesis.alternative.state,formalGrade:null}));

assert(pFull.out.winPaths[0].affirmativeRefs.length>0);
for(const p of [pBad,separated,separated2,pNull,pPartial])assert(p.out.routes.every(r=>r.affirmativeRefs.length===0));
console.log('CODEX30_AFFIRMATIVE_DEPENDENCY_SEPARATION_OK');

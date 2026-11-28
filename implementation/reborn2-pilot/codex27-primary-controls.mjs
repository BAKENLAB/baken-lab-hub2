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
function primary(claims,fieldInput=field){
 const items=new Map([['EYE03',{findings:[{id:'detached-eye',refs:['A','B']}]}],['RANK74',{findings:[common]}],['RANK99',{findings:[]}],['RANK100',{findings:[]}]]);
 const emit=(id,type,value,rs)=>{const f={id,type,value,refs:refs(rs)};items.get(id).findings.push(f);return f;};
 const out=recomputePrimaryAnalysis({horse,field:fieldInput,history,current,claims,items,comparisons,baseline:[],rosterBound:true,close,refs,emit});
 return {out,items};
}
const off=primary([]),on=primary([claim]);assert.equal(off.out.winPaths.length,0);assert.equal(on.out.winPaths.length,1);assert.equal(on.out.placePaths.length,1);assert.equal(on.out.currentAbility,'CONDITIONAL_REPORTED_PERFORMANCE_SUPPORT');assert.equal(on.out.axes.find(x=>x.axis==='D').state,'SUPPORT');assert.equal(off.out.axes.find(x=>x.axis==='D').state,'HELD');assert(on.items.get('RANK100').findings.some(f=>f.value.paths.length===1));assert.equal(on.out.formalGrade,null);
assert.throws(()=>primary([{...claim,commonFindingId:'missing'}]),/COMMON_RETURN_NOT_BOUND/);
const unknown=field.map(x=>x.horse==='X'?{...x,status:'UNKNOWN'}:x);
const held=primary([claim],unknown);assert.equal(held.out.winPaths.length,0);assert.equal(held.out.placePaths.length,0);assert.equal(held.out.relative.find(x=>x.rival==='X').reportedState,'HELD');assert(held.out.routes.every(p=>p.field.some(x=>x.horse==='X')));
const cond=recomputeConditionalRoutes({field:unknown,horse,claims:[claim],baseline:[],rosterBound:true,comparisons});assert.equal(cond.currentAbility,'HELD');
console.log('CODEX26_PRIMARY_CONTROL '+JSON.stringify({off:off.out.currentAbility,on:on.out.currentAbility,unknownRival:held.out.currentAbility,offAxes:off.out.axes.map(x=>x.state),onAxes:on.out.axes.map(x=>x.state),winBefore:off.out.winPaths.length,winAfter:on.out.winPaths.length,formalGrade:on.out.formalGrade}));

assert.throws(()=>primary([{...claim,responses:claim.responses.map(z=>({...z,finish:2}))}]),/COMMON_RESPONSE_CONTENT/);
const prior=history.map(z=>({...z,positions:[2,6,5],convention:'CORNER:2,3,4'}));
function actualChain(on){
 const items=new Map([...Array.from({length:100},(_,i)=>'RANK'+String(i+1).padStart(2,'0')),...Array.from({length:15},(_,i)=>'EYE'+String(i+1).padStart(2,'0'))].map(id=>[id,{category:'C',findings:[]}]));
 let seq=0;
 const emit=(id,type,value,rs)=>{const f={id:'detached-'+(++seq),type,value,refs:refs(rs)};items.get(id).findings.push(f);return f;};
 const rules=evaluateEyeRules({history:prior,current,field,horse});
 const review=on?recalculateEyeClaims({rules,history:prior,current,field,horse,paths:[],comparisons,sourceGroups:rs=>rs,rosterBound:true,refs,emit,items}):null;
 const out=recomputePrimaryAnalysis({horse,field,history:prior,current,claims:review?.claims??[],items,comparisons,baseline:[],rosterBound:true,close,refs,emit});
 return {out,review,items};
}
const chainOff=actualChain(false),chainOn=actualChain(true);
assert(chainOn.review.returned.some(x=>x.eye==='EYE03'&&x.target==='RANK74'));
assert.equal(chainOff.out.winPaths.length,0);assert.equal(chainOn.out.winPaths.length,1);
assert(chainOn.items.get('RANK100').findings.some(f=>f.value.paths[0].commonReturns.some(x=>x.item==='RANK74')));
console.log('CODEX26_ACTUAL_RULE_COMMON_PRIMARY_CHAIN '+JSON.stringify({off:chainOff.out.currentAbility,on:chainOn.out.currentAbility,rank74:chainOn.items.get('RANK74').findings.length,rank100:chainOn.items.get('RANK100').findings.length,grade:chainOn.out.formalGrade,scope:'DETACHED_FUNCTION_CHAIN_ONLY'}));

const {validResponseRank}=await import('./normal-eye-response.mjs');
const {reviewFieldInteractions}=await import('./normal-field-interactions.mjs');
for(const finish of [0,-1,1.5,25,Infinity])assert.equal(validResponseRank({finish}),false);
assert.equal(validResponseRank({finish:4,count:3,starterBound:true,status:'FINISHED'}),false);
assert.equal(validResponseRank({finish:1,count:4,starterBound:true,status:'DID_NOT_FINISH'}),false);
assert.equal(validResponseRank({finish:3,count:4,starterBound:true,status:'FINISHED'}),true);
const last={...A,event:'LAST',date:'3',context:{...ctx,goingLiteral:'OTHER'}};
const pastGood={...B,finish:2,convention:null},pastPoor={...A,finish:6,convention:null};
const ret=run([last,pastGood,pastPoor]).EYE07;
assert.equal(ret.support.length+ret.counter.length,0);
assert(ret.historical.some(x=>x.state==='HISTORICAL_SUPPORT'&&x.responseEvent===pastGood.event));
assert(ret.historical.some(x=>x.state==='HISTORICAL_COUNTER'&&x.responseEvent===pastPoor.event));
const poorPeer=run([{...A,gap:200,opponents:[peer(6,['later-poor'])]},B]);
assert.equal(poorPeer.EYE04.support.length+poorPeer.EYE04.counter.length,0);
assert(poorPeer.EYE04.historical.some(x=>x.state==='LATER_PEER_NONPLACE_NOT_SUBJECT_COUNTER'));
assert.equal(poorPeer.EYE05.counter.length,1);
const interaction=reviewFieldInteractions({field,horse,role:'OTHER',pairEvidence:[]});
assert.equal(interaction.pairCount,6);assert(interaction.holds.some(h=>h.startsWith('FORWARD_PAIR_RESPONSE_UNBOUND')));
assert(interaction.pairs.some(p=>p.horses.includes('L')&&p.horses.includes('R')&&p.forwardPossible));
const checkedField=reviewFieldInteractions({field:unknown,horse,role:'OTHER',pairEvidence:[]});
assert(checkedField.holds.some(h=>h.includes('PAIR_STATUS_OR_ROLE_UNBOUND')&&h.includes('X')));
assert.equal(on.out.axes.find(a=>a.axis==='A').scope,'INDIVIDUAL_EVIDENCE_NOT_OVERALL_ABILITY');
assert.equal(held.out.synthesis.state,'HELD');assert.equal(held.out.synthesis.formalGrade,null);
console.log('CODEX27_ADDITIONAL_CONTROL '+JSON.stringify({invalidFinish:'HELD',historicalSupport:ret.historical.filter(x=>x.state==='HISTORICAL_SUPPORT').length,historicalCounter:ret.historical.filter(x=>x.state==='HISTORICAL_COUNTER').length,currentEYE07Support:ret.support.length,poorPeerSubjectCounter:poorPeer.EYE04.counter.length,allPairs:interaction.pairCount,pairHolds:interaction.holds,unknownFieldHolds:checkedField.holds,synthesis:held.out.synthesis.state,formalGrade:null}));

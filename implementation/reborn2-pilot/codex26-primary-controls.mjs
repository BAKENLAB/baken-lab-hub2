// Narrow comparisons reuse the existing detached Test12/Codex25 operands;
// no source record, race packet, new race study, or authorization.
import assert from 'node:assert/strict';
import {evaluateEyeRules,checkpointGrid} from './normal-eye-rules.mjs';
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
const common={id:'detached-common',type:'EYE_RECALCULATED_RANK74',value:{support:[{events:['A','B']}],counter:[]},refs:['A','B']};
const claim={eye:'EYE03',commonItem:'RANK74',commonFindingId:common.id,scenario:'ORDINAL_OTHER',responses:history.map(z=>({event:z.event,finish:z.finish,holds:[],refs:z.refs})),counters:[],refs:common.refs};
function primary(claims,fieldInput=field){
 const items=new Map([['RANK74',{findings:[common]}],['RANK99',{findings:[]}],['RANK100',{findings:[]}]]);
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

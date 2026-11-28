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

const {reconcileFieldTemplates:global,solveObservedRoleConstraints:solve}=await import('./normal-global-field.mjs');
const {reviewFieldInteractions:pair}=await import('./normal-field-interactions.mjs');
const hist=history.map(z=>({...z,status:'FINISHED'}));
const symbols=field.map(x=>{const positions=x.horse===horse?[5,4]:x.horse==='L'?[1,2]:x.horse==='R'?[2,1]:[6,6];return {horse:x.horse,role:x.roles[0],positions,first:positions[0],last:positions.at(-1),finish:x.horse===horse?1:x.horse==='L'?2:x.horse==='R'?3:4,status:'FINISHED',refs:[x.horse]};});
const witnesses=hist.flatMap(z=>symbols.flatMap((a,i)=>symbols.slice(i+1).map(b=>({event:z.event,grid:z.convention,count:z.count,starterBound:true,horses:[a.horse,b.horse],runners:[a,b],refs:refs(a.refs,b.refs,z.refs)}))));
function pairPrimary(pairEvidence,claims=[claim],fieldInput=field){
 const items=new Map([['EYE03',{findings:[{id:'detached-eye',refs:['A','B']}]}],['RANK74',{findings:[common]}],...['RANK65','RANK66','RANK69','RANK70','RANK99','RANK100'].map(id=>[id,{findings:[]}])]);
 let seq=0;
 const emit=(id,type,value,rs)=>{const f={id:'pair-detached-'+(++seq),type,value,refs:refs(rs)};items.get(id).findings.push(f);return f;};
 const out=recomputePrimaryAnalysis({horse,field:fieldInput,history:hist,current,claims,items,comparisons,baseline:[],rosterBound:true,close,refs,emit,pairEvidence});
 return {out,items};
}

const tests=[];function t(id,fn,expected){let actual;try{actual=fn()}catch(e){actual='REJECTED:'+e.message}const pass=JSON.stringify(actual)===JSON.stringify(expected);tests.push({id,expected,actual,pass});console.log('TEST16_EXTRA '+JSON.stringify(tests.at(-1)));}
const clone=x=>JSON.parse(JSON.stringify(x)),w=witnesses.find(x=>x.event==='A'&&x.horses.includes('L')&&x.horses.includes('R')),change=f=>{const x=clone(w);f(x);return [...witnesses,x];};
const cases={null:null,empty:[],partial:witnesses.filter(x=>!x.horses.includes('X')),full:witnesses,duplicate:[...witnesses,w],contradiction:change(x=>{x.runners[0].positions[1]=x.runners[0].last=3}),badGrid:change(x=>x.grid=null),badOrdinal:change(x=>x.runners[0].positions[0]=x.runners[0].first=0),badFinish:change(x=>x.runners[0].finish=0),noRefs:change(x=>x.refs=[]),noEvent:change(x=>x.event=null),extraRunner:change(x=>x.runners.push(symbols.find(y=>!x.horses.includes(y.horse)))),wrongEvent:witnesses.map(x=>x.event==='B'?{...x,event:'UNBOUND_EVENT'}:x),badStatus:change(x=>x.runners[0].status='DID_NOT_FINISH'),wrongOwner:change(x=>x.runners[0].horse='UNBOUND_OWNER'),badCount:change(x=>x.count=1),unboundRunnerRef:change(x=>x.runners[0].refs=['UNBOUND_REF'])};
const summarize=(e,f=field,claims=[claim])=>{
 const g=global({field:f,horse,role:'OTHER',pairEvidence:e}),i=pair({field:f,horse,role:'OTHER',pairEvidence:e}),z=pairPrimary(e,claims,f),p=z.out.routes.find(x=>x.kind==='WIN'&&x.scenario==='ORDINAL_OTHER');
 const lr=q=>q.pairs.find(x=>x.horses.includes('L')&&x.horses.includes('R'));
 return {global:g.state,globalHolds:g.holds,invalid:g.invalid,coherent:g.coherentEvents??[],templates:g.templates,helper:{pairs:i.pairCount,unique:new Set(i.pairs.map(x=>JSON.stringify([...x.horses].sort()))).size,self:i.pairs.filter(x=>new Set(x.horses).size!==2).length,history:lr(i)?.history.length,state:lr(i)?.state,holds:i.holds},primary:{ability:z.out.currentAbility,win:z.out.winPaths.length,place:z.out.placePaths.length,route:p.state,holds:p.holds,history:lr(p.interaction)?.history.length,pairs:p.interaction.pairCount,links:p.interactionFindings.map(q=>q.item),linkBound:p.interactionFindings.every(q=>z.items.get(q.item).findings.some(x=>x.id===q.findingId&&x.refs.every(r=>p.refs.includes(r)))),rank100:z.items.get('RANK100').findings.length,fieldFeasibility:z.out.synthesis.fieldFeasibility,grade:z.out.formalGrade}};};
const results={};for(const [k,e] of Object.entries(cases)){try{results[k]=summarize(e)}catch(err){results[k]={error:err.message}}}
const dupRoster=summarize(witnesses,[...field,field[0]]),off=summarize(witnesses,field,[]);
console.log('TEST16_CASES '+JSON.stringify({results,dupRoster,off}));
t('new-shape-full-positive',()=>[results.full.coherent.length,results.full.helper.pairs,results.full.primary.win,results.full.primary.place],[2,6,1,1]);
t('new-shape-null-compatibility',()=>[results.null.primary.win,results.null.primary.fieldFeasibility],[1,'DETACHED_NOT_TESTED']);
for(const k of ['empty','partial','wrongEvent'])t('new-shape-'+k+'-primary-held',()=>results[k].primary.win,0);
t('new-shape-duplicate-global',()=>results.duplicate.coherent.length,2);
t('new-shape-duplicate-helper-canonical',()=>results.duplicate.helper.history,2);
t('new-shape-duplicate-primary-canonical',()=>results.duplicate.primary.history,2);
t('new-shape-contradiction-global-held',()=>results.contradiction.global,'HELD');
t('new-shape-contradiction-primary-held',()=>results.contradiction.primary.win,0);
t('new-shape-contradiction-helper-held',()=>results.contradiction.helper.state,'HELD');
for(const k of ['badGrid','badOrdinal','badFinish','noRefs','noEvent','extraRunner','badStatus','wrongOwner','badCount','unboundRunnerRef']){
 t(k+'-global-invalid',()=>results[k].invalid.length,1);
 t(k+'-primary-held',()=>results[k].primary.win,0);
 t(k+'-helper-held',()=>results[k].helper.state,'HELD');
}
t('duplicate-roster-global-held',()=>dupRoster.global,'HELD');
t('duplicate-roster-primary-held',()=>dupRoster.primary.win,0);
t('duplicate-roster-helper-no-self',()=>dupRoster.helper.self,0);
t('duplicate-roster-primary-six-pairs',()=>dupRoster.primary.pairs,6);
t('full-four-common-dependencies',()=>[results.full.primary.links,results.full.primary.linkBound],[['RANK65','RANK66','RANK69','RANK70'],true]);
t('full-OFF-no-path',()=>[off.primary.win,off.primary.place],[0,0]);
t('full-not-current-certification',()=>[results.full.global,results.full.primary.fieldFeasibility,results.full.primary.grade],['COHERENT_HISTORICAL_TEMPLATE_NOT_CURRENT_CERTIFICATION','HISTORICAL_TEMPLATE_BOUND_NOT_CURRENT_CERTIFIED',null]);
// Exhaustive independent Boolean oracle: all nonempty allowed subsets of the
// 4 role combinations, on three reused symbols, not race observations.
const roles=['OTHER','FORWARD'],ds=['L','R','X'].map(horse=>({horse,roles})),choices=roles.flatMap(a=>roles.map(b=>[a,b])),sets=Array.from({length:15},(_,i)=>choices.filter((_,j)=>(i+1)&(1<<j)));
let oracle={cases:0,sat:0,unsat:0,mismatch:0,first:null};
for(const a of sets)for(const b of sets)for(const c of sets){const cs=[{a:'L',b:'R',allowed:a},{a:'R',b:'X',allowed:b},{a:'L',b:'X',allowed:c}];const expected=Array.from({length:8},(_,n)=>Object.fromEntries(ds.map((d,i)=>[d.horse,roles[(n>>i)&1]]))).some(x=>cs.every(q=>q.allowed.some(([i,j])=>x[q.a]===i&&x[q.b]===j)));let result;try{result=solve({domains:ds,constraints:cs});}catch(e){result={state:e.message}}const actual=result.state==='SATISFIABLE_OBSERVED_ROLE_HYPOTHESIS';const valid=actual?cs.every(q=>q.allowed.some(([i,j])=>result.assignment.find(x=>x.horse===q.a).role===i&&result.assignment.find(x=>x.horse===q.b).role===j)):result.state==='INCOMPATIBLE_OBSERVED_ROLE_HYPOTHESIS';oracle.cases++;oracle[expected?'sat':'unsat']++;if(expected!==actual||!valid){oracle.mismatch++;oracle.first??={cs,expected,result}}}
console.log('TEST16_ORACLE '+JSON.stringify(oracle));t('role-solver-exhaustive-oracle',()=>oracle.mismatch,0);
const peerTyped=(finish,extra={})=>({horse:'PEER',finish:1,winner:true,refs:['peer'],count:8,starterBound:true,status:'FINISHED',later:[{event:'LATER',comparable:true,complete:true,finish,refs:['later'],count:8,starterBound:true,status:'FINISHED',...extra}]});
const peerCheck=p=>run([{...A,opponents:[p]}]).EYE05.support.length;
t('peer-valid-positive',()=>peerCheck(peerTyped(2)),1);
t('peer-later-DNF',()=>peerCheck(peerTyped(2,{status:'DID_NOT_FINISH'})),0);
t('peer-later-over-count',()=>peerCheck(peerTyped(2,{count:1})),0);
t('peer-prior-DNF',()=>peerCheck({...peerTyped(2),status:'DID_NOT_FINISH'}),0);
console.log('TEST16_SUMMARY '+JSON.stringify({total:tests.length,match:tests.filter(x=>x.pass).length,mismatch:tests.filter(x=>!x.pass).length}));

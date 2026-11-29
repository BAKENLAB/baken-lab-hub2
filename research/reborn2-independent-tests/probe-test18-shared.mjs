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
function pairPrimary(pairEvidence,claims=[claim],fieldInput=field,cmp=comparisons,eventRegistry=null){
 const items=new Map([['EYE03',{findings:[{id:'detached-eye',refs:['A','B']}]}],['RANK74',{findings:[common]}],...['RANK36','RANK65','RANK66','RANK69','RANK70','RANK99','RANK100'].map(id=>[id,{findings:[]}])]);
 let seq=0;
 const emit=(id,type,value,rs)=>{const f={id:'pair-detached-'+(++seq),type,value,refs:refs(rs)};items.get(id).findings.push(f);return f;};
 const out=recomputePrimaryAnalysis({horse,field:fieldInput,history:hist,current,claims,items,comparisons:cmp,baseline:[],rosterBound:true,close,refs,emit,pairEvidence,eventRegistry});
 return {out,items};
}

const tests=[];function t(id,fn,expected){let actual;try{actual=fn()}catch(e){actual='REJECTED:'+e.message}const pass=JSON.stringify(actual)===JSON.stringify(expected);tests.push({id,expected,actual,pass});console.log('TEST18_EXTRA '+JSON.stringify(tests.at(-1)));}

const {reviewCurrentHypothesis:hyp}=await import('./normal-global-field.mjs');

const {prepareFieldInventory:prepare,reviewIndirectComparison:ind}=await import('./normal-global-field.mjs');
const clone=x=>JSON.parse(JSON.stringify(x));
const raw=clone(witnesses),inv=prepare({field,pairEvidence:raw}),g=global({horse,role:'OTHER',inventory:inv}),i=pair({horse,role:'OTHER',inventory:inv});
const frozen=x=>!x||typeof x!=='object'||Object.isFrozen(x)&&Object.values(x).every(frozen);
t('inventory-same-object',()=>g.inventory===inv&&i.inventory===inv&&global({horse,role:'OTHER',inventory:inv})===g,true);
t('inventory-recursive-frozen',()=>frozen(inv)&&frozen(g),true);
t('inventory-copy-not-alias',()=>{raw[0].runners[0].positions[0]=0;return inv.canonicalWitnesses.every(x=>x.runners.every(z=>z.positions[0]>0));},true);
t('inventory-mutation-rejected',()=>{try{inv.canonicalWitnesses[0].runners[0].positions[0]=0;return false}catch{return true}},true);
t('inventory-forgery-rejected',()=>{try{global({horse,role:'OTHER',inventory:clone(inv)});return false}catch(e){return e.message==='UNVERIFIED_FIELD_INVENTORY'}},true);
const registry=hist.map(z=>({event:z.event,venue:z.venue,context:z.context,count:z.count,rankBound:true,starterBound:true,rows:clone(symbols).map(r=>({...r,grid:z.convention})),refs:[z.event]}));
const d={events:['A','B'],rival:'R',peer:'L',ownFinish:1,peerA:2,rivalFinish:3,peerB:2,order:'SUPPORT',refs:['A','B','SUBJECT','L','R']};
const review=(c=d,reg=registry)=>ind({comparison:c,horse,rival:'R',current,eventRegistry:reg});
const cmps=c=>comparisons.map(x=>x.rival==='R'?{...x,direct:[],common:[c]}:{...x,direct:x.direct.filter(q=>q.event==='B').map(q=>({...q,refs:refs(q.refs,horse)}))});
function primary(c=d,reg=registry,e=witnesses){const z=pairPrimary(e,[claim],field,cmps(c),reg),p=z.out.routes.find(x=>x.kind==='WIN'&&x.scenario==='ORDINAL_OTHER');return {state:p.relative.find(q=>q.rival==='R').state,hyp:p.hypothesis.rivals.find(q=>q.rival==='R').relation,win:z.out.winPaths.length,place:z.out.placePaths.length,inventorySame:p.globalField.inventory===p.interaction.inventory&&z.out.routes.every(q=>q.globalField.inventory===p.globalField.inventory),affirmative:p.affirmativeRefs,diagnostic:p.diagnosticRefs,common36:z.items.get('RANK36').findings.map(q=>({id:q.id,refs:q.refs})),common:p.interactionFindings,routeRefs:p.refs,relative:p.relative.find(q=>q.rival==='R'),alternative:p.hypothesis.alternative.state,grade:z.out.formalGrade};}
const good=primary();console.log('TEST18_POSITIVE '+JSON.stringify(good));
t('valid-indirect-standalone',()=>review().order,'SUPPORT');
t('valid-indirect-primary',()=>[good.state,good.hyp,good.win,good.place,good.inventorySame],['SUPPORT','OBSERVED_CONDITIONAL_SUPPORT',1,1,true]);
t('valid-common36-emitted',()=>good.common36.length>0,true);
t('valid-common-four-linked',()=>good.common.map(q=>q.item),['RANK65','RANK66','RANK69','RANK70']);
const mut=(f)=>{const r=clone(registry);f(r);return r};
const cases={
missingEvent:[{...d,events:['A','UNKNOWN']},registry],sameEvent:[{...d,events:['A','A']},registry],emptyPeer:[{...d,peer:''},registry],selfPeer:[{...d,peer:horse},registry],wrongRival:[{...d,rival:'UNKNOWN'},registry],badRank:[{...d,peerB:0},registry],wrongOwn:[{...d,ownFinish:8},registry],noRefs:[{...d,refs:[]},registry],missingDependency:[{...d,refs:d.refs.filter(x=>x!=='B')},registry],threeEvents:[{...d,events:['A','B','C']},registry],wrongDirection:[{...d,order:'COUNTER'},registry],secondContext:[d,mut(r=>r[1].context.distanceM=1600)],secondCount:[d,mut(r=>r[1].count=2)],secondStatus:[d,mut(r=>r[1].rows.find(x=>x.horse==='L').status='DID_NOT_FINISH')],secondOwner:[d,mut(r=>r[1].rows.find(x=>x.horse==='L').horse='UNKNOWN')],duplicateEvent:[d,[...registry,registry[0]]],duplicatePeer:[d,mut(r=>r[1].rows.push(clone(r[1].rows.find(x=>x.horse==='L'))))]};
for(const [k,[c,reg]] of Object.entries(cases)){t(k+'-verifier',()=>review(c,reg).state,'HELD');t(k+'-primary',()=>{const p=primary(c,reg);return [p.state,p.win,p.place]},['HELD',0,0]);}
const inconsistent=mut(r=>{r[0].rows.find(x=>x.horse===horse).finish=2;r[0].rows.find(x=>x.horse==='L').finish=4;r[0].rows.find(x=>x.horse==='X').finish=6;});
const dd={...d,ownFinish:2,peerA:4},bad=primary(dd,inconsistent);
console.log('TEST18_HISTORY_CONFLICT '+JSON.stringify({review:review(dd,inconsistent),primary:bad}));
t('history-registry-conflict-held',()=>[bad.state,bad.win,bad.place],['HELD',0,0]);
const conflictWitness=clone(witnesses[0]);conflictWitness.runners[0].last=conflictWitness.runners[0].positions[1]=3;conflictWitness.refs.push('DIAGNOSTIC_ONLY');
const held=primary(d,registry,[...witnesses,conflictWitness]);
t('conflict-diagnostic-retained',()=>held.diagnostic.includes('DIAGNOSTIC_ONLY'),true);
t('conflict-excluded-common-refs',()=>held.common.every(q=>!q.refs.includes('DIAGNOSTIC_ONLY')),true);
t('conflict-no-affirmative-deps',()=>[held.win,held.place,held.affirmative.length],[0,0,0]);
const none=primary(d,registry,[]);
t('no-co-race-candidate-not-support',()=>[none.alternative,none.win,none.place],['HELD_RESEARCH_CANDIDATE',0,0]);
t('formal-grade-null',()=>[good,bad,held,none].every(q=>q.grade===null),true);
console.log('TEST18_SUMMARY '+JSON.stringify({total:tests.length,match:tests.filter(x=>x.pass).length,mismatch:tests.filter(x=>!x.pass).length}));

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
function pairPrimary(pairEvidence,claims=[claim],fieldInput=field,cmp=comparisons){
 const items=new Map([['EYE03',{findings:[{id:'detached-eye',refs:['A','B']}]}],['RANK74',{findings:[common]}],...['RANK65','RANK66','RANK69','RANK70','RANK99','RANK100'].map(id=>[id,{findings:[]}])]);
 let seq=0;
 const emit=(id,type,value,rs)=>{const f={id:'pair-detached-'+(++seq),type,value,refs:refs(rs)};items.get(id).findings.push(f);return f;};
 const out=recomputePrimaryAnalysis({horse,field:fieldInput,history:hist,current,claims,items,comparisons:cmp,baseline:[],rosterBound:true,close,refs,emit,pairEvidence});
 return {out,items};
}

const tests=[];function t(id,fn,expected){let actual;try{actual=fn()}catch(e){actual='REJECTED:'+e.message}const pass=JSON.stringify(actual)===JSON.stringify(expected);tests.push({id,expected,actual,pass});console.log('TEST17_EXTRA '+JSON.stringify(tests.at(-1)));}

const {reviewCurrentHypothesis:hyp}=await import('./normal-global-field.mjs');
const clone=x=>JSON.parse(JSON.stringify(x)),w=witnesses.find(x=>x.event==='A'&&x.horses.includes('L')&&x.horses.includes('R'));
const altered=clone(w);altered.runners[0].positions[1]=altered.runners[0].last=3;altered.refs.push('DIAGNOSTIC_CONFLICT_ONLY');
const invalid=clone(w);invalid.grid=null;invalid.refs.push('DIAGNOSTIC_INVALID_ONLY');
const inputs={full:witnesses,duplicate:[...witnesses,w],conflict:[...witnesses,altered],invalid:[...witnesses,invalid],empty:[],null:null,partial:witnesses.filter(x=>!x.horses.includes('X'))};
const records={};
for(const [k,e] of Object.entries(inputs)){
 const g=global({field,horse,role:'OTHER',pairEvidence:e}),i=pair({field,horse,role:'OTHER',pairEvidence:e}),p=pairPrimary(e),route=p.out.routes.find(x=>x.kind==='WIN'&&x.scenario==='ORDINAL_OTHER');
 const canon=g.canonicalWitnesses.map(q=>[q.event,[...q.horses].sort(),q.refs]),histories=i.pairs.flatMap(q=>q.history.map(z=>[z.event,[...q.horses].sort(),z.refs]));
 const sort=x=>x.map(q=>JSON.stringify(q)).sort();
 records[k]={canonical:canon.length,history:histories.length,historyMatch:JSON.stringify(sort(canon))===JSON.stringify(sort(histories)),internalMatch:JSON.stringify(i)===JSON.stringify(route.interaction),globalMatch:JSON.stringify(g)===JSON.stringify(route.globalField),holds:g.holds,globalRefs:g.refs,pairRefs:i.refs,routeRefs:route.refs,commonRefs:route.interactionFindings.flatMap(q=>q.refs),globalState:g.state,pairStates:i.pairs.map(q=>[q.horses,q.state,q.holds]),win:p.out.winPaths.length,place:p.out.placePaths.length,conflictLedger:g.conflictLedger,invalid:g.invalid,grade:p.out.formalGrade,scope:route.hypothesis.scope,hypothesis:route.hypothesis.state,axes:p.out.axes.map(a=>[a.axis,a.state,a.currentApplicability])};
}
console.log('TEST17_RECORDS '+JSON.stringify(records));
t('full-positive',()=>[records.full.win,records.full.place,records.full.canonical],[1,1,12]);
for(const k of Object.keys(inputs)){t(k+'-canonical-history-equality',()=>records[k].historyMatch,true);t(k+'-three-stage-deterministic',()=>records[k].internalMatch&&records[k].globalMatch,true);}
t('duplicate-not-repeated',()=>[records.duplicate.canonical,records.duplicate.history],[12,12]);
t('conflict-event-isolated',()=>[records.conflict.canonical,records.conflict.history,records.conflict.win],[6,6,0]);
t('conflict-ledger-retained',()=>records.conflict.conflictLedger.some(q=>q.refs.includes('DIAGNOSTIC_CONFLICT_ONLY')),true);
t('conflict-not-in-observed-pair-refs',()=>records.conflict.pairRefs.includes('DIAGNOSTIC_CONFLICT_ONLY'),false);
t('conflict-not-in-common-claim-deps',()=>records.conflict.commonRefs.includes('DIAGNOSTIC_CONFLICT_ONLY'),false);
t('invalid-not-in-common-claim-deps',()=>records.invalid.commonRefs.includes('DIAGNOSTIC_INVALID_ONLY'),false);
t('null-held',()=>records.null.win,0);
const full=global({field,horse,role:'OTHER',pairEvidence:witnesses});
const indirect={events:['A','B'],rival:'R',peer:'X',ownFinish:1,peerA:4,rivalFinish:3,peerB:4,order:'SUPPORT',refs:['A','B','R','X']};
function compare(c){const cmp=comparisons.map(x=>x.rival==='R'?{...x,direct:[],common:[c]}:x);const h=hyp({field,horse,role:'OTHER',history:hist,current,comparisons:cmp,globalField:full});const p=pairPrimary(witnesses,[claim],field,cmp),route=p.out.routes.find(x=>x.kind==='WIN'&&x.scenario==='ORDINAL_OTHER');return {hyp:h.rivals.find(x=>x.rival==='R').relation,primary:route.relative.find(x=>x.rival==='R').state,win:p.out.winPaths.length,place:p.out.placePaths.length,refs:route.relative.find(x=>x.rival==='R').refs,scope:h.scope};}
const mutations={validShape:indirect,missingSecond:{...indirect,events:['A','UNBOUND_EVENT']},sameEvent:{...indirect,events:['A','A']},missingPeer:{...indirect,peer:undefined},emptyPeer:{...indirect,peer:''},selfPeer:{...indirect,peer:horse},wrongRival:{...indirect,rival:'UNBOUND_RIVAL'},badRank:{...indirect,peerB:0},wrongOwnFinish:{...indirect,ownFinish:8},noRefs:{...indirect,refs:[]},threeEvents:{...indirect,events:['A','B','UNBOUND_EVENT']}};
const indirectResults={};for(const [k,c] of Object.entries(mutations))indirectResults[k]=compare(c);
console.log('TEST17_INDIRECT '+JSON.stringify(indirectResults));
t('indirect-shaped-positive',()=>[indirectResults.validShape.hyp,indirectResults.validShape.primary],['OBSERVED_CONDITIONAL_SUPPORT','SUPPORT']);
for(const k of Object.keys(mutations).filter(k=>k!=='validShape')){t('indirect-'+k+'-hyp-held',()=>indirectResults[k].hyp,'HELD');t('indirect-'+k+'-primary-held',()=>indirectResults[k].primary,'HELD');}
const dupRoster=pairPrimary(witnesses,[claim],[...field,field[0]]);
t('duplicate-roster-held-six',()=>[dupRoster.out.winPaths.length,dupRoster.out.routes[0].interaction.pairCount,dupRoster.out.routes[0].interaction.pairs.some(x=>x.horses[0]===x.horses[1])],[0,6,false]);
const noEvidence=hyp({field,horse,role:'OTHER',history:[],current,comparisons:[],globalField:global({field,horse,role:'OTHER',pairEvidence:[]})});
console.log('TEST17_HYPOTHESIS '+JSON.stringify(noEvidence));
t('unconstrained-hypothesis-not-certification',()=>[noEvidence.state,noEvidence.rivals.every(x=>x.relation==='HELD')],['CONDITIONAL_ROLE_HYPOTHESIS_ONLY',true]);
console.log('TEST17_SUMMARY '+JSON.stringify({total:tests.length,match:tests.filter(x=>x.pass).length,mismatch:tests.filter(x=>!x.pass).length}));

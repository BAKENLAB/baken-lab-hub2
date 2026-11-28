import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
const load=n=>import(pathToFileURL(resolve(process.argv[2],'implementation/reborn2-pilot/'+n)).href);
const {evaluateEyeRules:run,recalculateEyeClaims:recalc}=await load('normal-eye-rules.mjs');
const {recomputeConditionalRoutes:response,classifyHistoricalField:classify,independentConditionPair:independent}=await load('normal-eye-response.mjs');
const {scopedInputForNormal,dispatchScopedEye,prepareScopedGraph,isVerifiedScopedEye}=await load('normal-eye-scoped.mjs');
// Detached comparison operands only, not a race graph or actual facts.
const ctx={surfaceLiteral:'S',distanceM:1400,goingLiteral:'G',directionLiteral:'D',classLiteral:'C'},current={event:'TARGET',venue:'V',context:ctx,refs:['target']},own='SUBJECT';
const o=(event,date,more={})=>({event,date,venue:'V',context:ctx,count:8,starterBound:true,finish:4,role:'OTHER',convention:'BOUND',refs:[event],contextRefs:['ctx:'+event],responseRefs:['resp:'+event],...more});
const r=(horse,no,roles,status='ACTIVE')=>({horse,no,roles,status,refs:[horse]});
const field=[r('L',1,['FORWARD']),r(own,2,['OTHER']),r('R',3,['FORWARD']),r('X',4,['OTHER'])],alt=[...field.slice(0,3),r('X',4,['FORWARD'])],comparisons=field.filter(x=>x.horse!==own).map(x=>({rival:x.horse,state:'SUPPORT',refs:[x.horse]}));
const base={field,horse:own,baseline:[],rosterBound:true,comparisons,currentHolds:[]},claim={eye:'EYE07',scenario:'ORDINAL_OTHER',responses:[{event:'A',finish:1,holds:[],refs:['A']},{event:'B',finish:1,holds:[],refs:['B']}],counters:[],refs:['ctx']};
const win=z=>z.routes.find(x=>x.kind==='WIN'&&x.scenario==='ORDINAL_OTHER').state;
const tests=[];function t(id,fn,expected){let actual;try{actual=fn()}catch(e){actual='REJECTED:'+e.message}const pass=JSON.stringify(actual)===JSON.stringify(expected);const row={id,expected,actual,pass};tests.push(row);console.log('TEST15_EXTRA '+JSON.stringify(row));}
const {recomputePrimaryAnalysis:primary}=await load('normal-primary-reanalysis.mjs');
const {checkpointGrid}=await load('normal-eye-rules.mjs');
const map=JSON.parse(readFileSync(resolve(process.argv[2],'implementation/reborn2-work09/normal-material-115.json'),'utf8')),refs=(...xs)=>[...new Set(xs.flat(Infinity).filter(Boolean))].sort();
const prior=[o('A','3',{finish:1,positions:[2,6,5],convention:'CORNER:2,3,4',profile:field}),o('B','2',{finish:1,positions:[2,6,5],convention:'CORNER:2,3,4',profile:field})];
const rel=comparisons.map(c=>({...c,direct:prior.map(z=>({event:z.event,order:'SUPPORT',refs:[z.event,c.rival]})),common:[]}));
function chain(eye,h=prior,f=field,cmp=rel,opts={}){
 const items=new Map(map.items.map(i=>[i.id.startsWith('EYE-')?i.id.replace('-',''):'RANK'+i.id,{category:i.category,findings:[]} ]));let seq=0;
 const emit=(id,type,value,rs,limits,state)=>{const x={id:'detached-'+(++seq),type,value,refs:refs(rs),limits,state};items.get(id).findings.push(x);return x};
 const rules=run({history:h,current,field:f,horse:own});
 const review=eye?recalc({rules,history:h,current,field:f,horse:own,paths:[],comparisons:cmp,sourceGroups:xs=>xs,rosterBound:true,refs,emit,items}):null;
 const out=primary({horse:own,field:f,history:h,current,claims:review?.claims??[],items,comparisons:cmp,baseline:[],rosterBound:true,close:xs=>refs(xs),refs,emit,...opts});
 return {out,review,items,rules};
}
const brief=x=>({ability:x.out.currentAbility,axes:x.out.axes.map(a=>[a.axis,a.state]),win:x.out.winPaths.length,place:x.out.placePaths.length,counter:x.out.counterPaths.length,field:x.out.fieldRange,relative:x.out.relative.map(r=>[r.rival,r.reportedState]),holds:x.out.holds,routes:x.out.routes.map(r=>({kind:r.kind,scenario:r.scenario,state:r.state,events:r.events.map(e=>e.event),holds:r.holds})),items:[...x.items].filter(([id,i])=>i.findings.length).map(([id,i])=>[id,i.findings.length]),grade:x.out.formalGrade});

const {reviewFieldInteractions:pair}=await load('normal-field-interactions.mjs');
const {validResponseRank}=await load('normal-eye-response.mjs');
// Existing detached Test14 operands only. Pair witness operands are boundary
// controls, not source records, a race fixture, or a new racing study.
const w={event:'A',horses:['L','R'],grid:'CORNER:2,3,4',runners:[{horse:'L',role:'FORWARD',first:1,last:3},{horse:'R',role:'FORWARD',first:3,last:1}],refs:['A','L','R']};
const inspect=(e,f=field)=>pair({field:f,horse:own,role:'OTHER',pairEvidence:e});
const lr=x=>x.pairs.find(p=>p.horses.includes('L')&&p.horses.includes('R'));
const path=x=>x.out.routes.find(p=>p.kind==='WIN'&&p.scenario==='ORDINAL_OTHER');
const cases={absent:null,empty:[],partial:[{...w,horses:['L','SUBJECT'],runners:[w.runners[0],{horse:own,role:'OTHER',first:2,last:5}]}],sufficient:[w],duplicate:[w,w],conflict:[w,{...w,runners:[{...w.runners[0],last:1},{...w.runners[1],last:3}]}],badGrid:[{...w,grid:null}],badPosition:[{...w,runners:[{...w.runners[0],first:0},w.runners[1]]}],noRefs:[{...w,refs:[]}],missingEvent:[{...w,event:null}],extraRunner:[{...w,runners:[...w.runners,{horse:'X',role:'FORWARD',first:2,last:2}]}]};
const results={};
for(const [key,e] of Object.entries(cases)){const a=inspect(e),b=chain(true,prior,field,rel,{pairEvidence:e}),p=path(b);results[key]={pairCount:a.pairCount,uniquePairs:new Set(a.pairs.map(x=>[...x.horses].sort().join('|'))).size,holds:a.holds,pair:lr(a),ability:b.out.currentAbility,win:b.out.winPaths.length,place:b.out.placePaths.length,routeState:p.state,routeHolds:p.holds,links:p.interactionFindings,routeRefs:p.refs,axes:b.out.axes.map(x=>[x.axis,x.state,x.currentApplicability]),synthesis:b.out.synthesis,items:[65,66,69,70].map(n=>['RANK'+n,b.items.get('RANK'+n).findings.length]),grade:b.out.formalGrade};}
const off=chain(false,prior,field,rel,{pairEvidence:[w]});
console.log('TEST15_PAIR '+JSON.stringify({results,off:{ability:off.out.currentAbility,win:off.out.winPaths.length,place:off.out.placePaths.length,items:[65,66,69,70].map(n=>off.items.get('RANK'+n).findings.length)}}));
t('pair-inventory-six-unique',()=>[results.sufficient.pairCount,results.sufficient.uniquePairs],[6,6]);
t('pair-missing-supply-legacy-path',()=>[results.absent.win,results.absent.items.map(x=>x[1])],[1,[0,0,0,0]]);
t('pair-empty-holds-route',()=>[results.empty.win,results.empty.place,results.empty.pair.state],[0,0,'HELD']);
t('pair-partial-no-forward-witness',()=>[results.partial.win,results.partial.place],[0,0]);
t('pair-sufficient-links-and-paths',()=>[results.sufficient.win,results.sufficient.place,results.sufficient.links.map(x=>x.item)],[1,1,['RANK65','RANK66','RANK69','RANK70']]);
t('pair-link-refs-in-route',()=>results.sufficient.links.every(x=>x.refs.every(z=>results.sufficient.routeRefs.includes(z))),true);
t('pair-aware-off-no-path',()=>[off.out.winPaths.length,off.out.placePaths.length],[0,0]);
t('pair-duplicate-logical-witness',()=>results.duplicate.pair.history.length,1);
t('pair-conflict-held',()=>results.conflict.routeState,'HELD');
for(const key of ['badGrid','badPosition','noRefs','missingEvent','extraRunner'])t('pair-'+key+'-held',()=>results[key].routeState,'HELD');
t('pair-duplicate-roster-id-no-self-pairs',()=>{const x=inspect([], [...field,field[0]]);return x.pairs.every(p=>new Set(p.horses).size===2)&&x.pairCount===6;},true);
const unknown=inspect([w],field.map(x=>x.horse==='R'?{...x,status:'UNKNOWN'}:x));
t('pair-unknown-retains-three-held',()=>unknown.pairs.filter(p=>p.horses.includes('R')&&p.state==='HELD').length,3);
t('pair-held-synthesis-not-axis-vote',()=>[results.empty.synthesis.state,results.empty.synthesis.heldRoutes.length,results.empty.axes.every(x=>x[2]!=null)],['HELD',4,true]);
t('pair-formal-never',()=>Object.values(results).every(x=>x.grade===null),true);
for(const z of [{finish:0},{finish:-1},{finish:1.5},{finish:4,count:3},{finish:25},{finish:1,status:'DID_NOT_FINISH'},{finish:1,starterBound:false}])t('rank-'+JSON.stringify(z),()=>validResponseRank(z),false);
const last=o('LAST','4',{context:{...ctx,goingLiteral:'OTHER'}}),poor=o('A','3',{finish:6,convention:null}),good=o('B','2',{finish:2,convention:null});
const e7=run({history:[last,poor,good],current,field,horse:own}).EYE07;
console.log('TEST15_LEDGER '+JSON.stringify(e7));
t('EYE07-historical-both-current-held',()=>[e7.historical.filter(x=>x.state==='HISTORICAL_SUPPORT').length,e7.historical.filter(x=>x.state==='HISTORICAL_COUNTER').length,e7.support.length,e7.counter.length],[1,1,0,0]);
const peer=(finish,extra={})=>({horse:'PEER',finish:1,winner:true,refs:['peer'],later:[{event:'LATER',comparable:true,complete:true,finish,refs:['later'],...extra}]});
const pr=run({history:[o('A','3',{gap:200,opponents:[peer(6)]}),o('B','2',{gap:500})],current,field,horse:own});
t('EYE04-peer-poor-not-subject-counter',()=>[pr.EYE04.counter.length,pr.EYE04.historical.length,pr.EYE05.counter.length],[0,1,1]);
const invalidPeer=run({history:[o('A','3',{opponents:[peer(2,{count:1,status:'DID_NOT_FINISH'})]})],current,field,horse:own});
t('EYE05-invalid-peer-classification-held',()=>invalidPeer.EYE05.support.length,0);
console.log('TEST15_SUMMARY '+JSON.stringify({total:tests.length,match:tests.filter(x=>x.pass).length,mismatch:tests.filter(x=>!x.pass).length}));

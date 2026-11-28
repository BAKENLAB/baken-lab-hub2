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
const last=o('LAST','4',{context:{...ctx,goingLiteral:'OTHER'}}),a=o('A','3',{finish:2,profile:field,positions:[2,2]}),b=o('B','2',{finish:6,profile:alt,positions:[5,5]}),z=o('Z','1',{finish:3});
const map=JSON.parse(readFileSync(resolve(process.argv[2],'implementation/reborn2-work09/normal-material-115.json'),'utf8')),refs=(...xs)=>[...new Set(xs.flat(Infinity).filter(Boolean))].sort();
function combined(groups=xs=>xs,h=[last,a,b,z]){const rules=run({history:h,current,field,horse:own}),items=new Map(map.items.map(i=>[i.id.startsWith('EYE-')?i.id.replace('-',''):'RANK'+i.id,{category:i.category,findings:[]} ]));let seq=0;const emit=(id,type,value,rs)=>{const f={id:'detached-'+(++seq),type,value,refs:rs};items.get(id).findings.push(f);return f};const result=recalc({rules,history:h,current,field,horse:own,paths:[],comparisons,sourceGroups:groups,rosterBound:true,refs,emit,items});return {rules,result,items};}
// Separate followup, preserving original test and its expectations. A poor
// matched-condition response was a genuine counter in the first control.
const h=[last,a,{...b,finish:3},z],c=combined(xs=>xs,h),shared=combined(xs=>xs.length?['shared']:[],h);
const details=x=>x.rules.EYE15.support.map(q=>({conditions:q.detail.conditions,scenario:q.detail.scenario,responseEvents:q.responseEvents,groups:q.detail.sourceGroups}));
const origin=combined();console.log('TEST13_FOLLOWUP '+JSON.stringify({positive:{support:c.rules.EYE15.support.length,counter:c.rules.EYE15.counter.length,held:c.result.heldCombinations.length,details:details(c),returns:c.result.returned.filter(x=>x.eye==='EYE15'),rank97:c.items.get('RANK97').findings.length,response:c.result.response.currentAbility,routes:c.result.response.routes.map(x=>({kind:x.kind,scenario:x.scenario,state:x.state,events:x.events,holds:x.holds,gradeEligible:x.gradeEligible}))},shared:{support:shared.rules.EYE15.support.length,holds:shared.rules.EYE15.holds},original:{EYE07counter:origin.rules.EYE07.counter.map(q=>q.events),EYE07holds:origin.result.review.find(x=>x.eye==='EYE07').support.map(q=>q.holds),EYE15held:origin.result.heldCombinations}}));
assert(c.rules.EYE15.support.length>0);assert(c.result.returned.some(x=>x.eye==='EYE15'&&x.target==='RANK97'));assert(c.items.get('RANK97').findings.length>0);assert.equal(shared.rules.EYE15.support.length,0);assert(origin.rules.EYE07.counter.length>0);assert.equal(origin.rules.EYE15.support.length,0);

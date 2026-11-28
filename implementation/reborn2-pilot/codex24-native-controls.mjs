// Exact Test11 EXTRA control section, not the preceding fixed Codex21 replay.
// Original source preserved by commit2e74754540885a379d155888c36cbffdc6f93871.
// Original expected 'REJECT' catches produce 'REJECTED:<reason>'; preserve log,
// distinguish literal match from semantic rejection instead of changing expectation.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {verifyCodeLock} from './verify-normal-runtime-codex20.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),p='implementation/reborn2-pilot/',sha=b=>createHash('sha256').update(b).digest('hex'),load=f=>import(pathToFileURL(resolve(root,f)).href);
const checked=verifyCodeLock(root,'1b5243f316c8ec356893a21269a96c124bc822ef38fad0156a3c1a511423822f');
let count=0;for(const f of checked.lock.files){const b=readFileSync(resolve(root,f.path));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),f.gitBlob);if(f.path.endsWith('.mjs')){await load(f.path);count++;}}
assert.equal(count,20);
const l=await load(p+'work33-lineage.mjs'),g=await load(p+'work33-graph-guard.mjs');
const t='2026-11-28T05:55:00.000001Z',event='NAR-32-20261101-01',horse='00000000001',b={event,horseId:horse,pastNo:1,sourcePin:'a'.repeat(64),sourceRef:'https://www.keiba.go.jp/KeibaWeb/TodayRaceInfo/RaceMarkTable?k_babaCode=32&k_raceDate=2026%2F11%2F01&k_raceNo=1',sourceEvent:event,sourceRow:0,pairKey:'b'.repeat(64)},a={observedAt:t,packetDigest:'c'.repeat(64),binding:b},d={observedAt:t,packetDigest:'d'.repeat(64),binding:{...b}};
const pair=(x,y)=>l.pairedOrdinalRoots({unit:'ordinal_sequence_labeled',value:x,root:a},{unit:'corner_labels',value:y,root:d}).length;
const make=(kind,payload,depends=[])=>({kind,payload,depends,id:sha(JSON.stringify([kind,payload,depends]))});
const base=make('DIAGNOSTIC_STAGE1_PACKET',{digest:'e'.repeat(64)}),src=(field,value,unit='ordinal_sequence_labeled',root=a,depends=[base.id])=>make('DIAGNOSTIC_SOURCE_FIELD',{eventId:event,horseId:horse,field,root:{original:{...root,pin:'e'.repeat(64),pointer:'history.0.facts.positions.root'},unit,sourceValue:value}},depends);
const source=src('cornerPositionsLiteral',[1,2]),all=[base.id,source.id].sort(),eye={id:'eye',directRefs:[source.id],refs:all,value:{}},common={id:'common',directRefs:[source.id],refs:all,value:{eyeId:'eye'}},on={items:[{item:'EYE03',findings:[eye]},{item:'RANK74',findings:[common]}]},off={items:[{item:'RANK74',findings:[]}]},feedback={eye:'EYE03',target:'RANK74',eyeId:'eye',findingId:'common',mode:'MODE',scenario:'SCENARIO'},path={state:'SUPPORT',eyeId:'eye',commonFindingId:'common',mode:'MODE',scenario:'SCENARIO',refs:all,counter:[],kind:'WIN'},q={feedback,on,off,addedSupported:[path],affected:new Set(['RANK74']),graph:{cutoff:t,roots:[base,source]}};
const test=(id,f,expected)=>{let actual;try{actual=f()}catch(e){actual='REJECTED:'+e.message;}console.log('TEST11_EXTRA '+JSON.stringify({id,expected,actual,match:JSON.stringify(actual)===JSON.stringify(expected)}));};
test('pair-typed-positive',()=>pair([1,2],[3,4]),1);test('pair-invalid-ordinal-range',()=>pair([0,25],[3,4]),0);test('pair-duplicate-label',()=>pair([1,2],[3,3]),0);test('pair-empty-sequence',()=>pair([],[]),0);
test('eye-typed-positive',()=>Boolean(l.checkEyeClaimLink(q)),true);
test('eye-OFF-related-place-counter',()=>Boolean(l.checkEyeClaimLink({...q,off:{...off,counterPaths:[{...path,kind:'PLACE',state:'COUNTER',counter:[source.id]}]}})),false);
test('eye-unrelated-counter-retained',()=>l.checkEyeClaimLink({...q,on:{...on,counterPaths:[{...path,scenario:'OTHER',state:'COUNTER',counter:[source.id]}]}})?.remainingCounters.length??0,1);
test('graph-source-parent-missing-binding',()=>{const x=src('cornerPositionsLiteral',[1,2],'ordinal_sequence_labeled',a,[]);return g.verifyEvidenceGraph({cutoff:t,roots:[x]}).size;},'REJECT');
test('graph-source-invalid-unit',()=>g.verifyEvidenceGraph({cutoff:t,roots:[base,src('cornerPositionsLiteral',[1,2],'INVALID_UNIT')]}).size,'REJECT');
test('graph-source-after-cutoff',()=>{try{g.verifyEvidenceGraph({cutoff:t,roots:[base,src('cornerPositionsLiteral',[1,2],'ordinal_sequence_labeled',{...a,observedAt:'2026-11-28T05:55:00.000002Z'})]});return true;}catch{return false;}},false);

const {evaluateEyeRules,recalculateEyeClaims}=await load(p+'normal-eye-rules.mjs');
const current={event:null,context:{},refs:[]},rules=evaluateEyeRules({history:[],current,field:[],horse:null});
assert.equal(Object.keys(rules).length,15);assert(Object.values(rules).every(r=>r.support.length===0&&r.counter.length===0&&r.holds.length));
const items=new Map(Object.keys(rules).map(k=>[k,{category:'C',findings:[],state:'HELD'}]));
const eyeReview=recalculateEyeClaims({rules,history:[],current,field:[],horse:null,paths:[],comparisons:[],sourceGroups:()=>[],rosterBound:false,refs:()=>[],emit:()=>{throw Error('EMPTY_DISCOVERY_EMITTED')},items});
assert.equal(eyeReview.review.length,15);assert.equal(eyeReview.returned.length,0);
const {classifySupplyEnvelope}=await load(p+'work-common-contract.mjs');
for(const schema of ['REBORN2_WORK_CODEX_COMMON_MATERIAL_1','REBORN2_WORK_CODEX_COMMON_MATERIAL_2','REBORN2_REAL_SUPPLY_MANIFEST_1','WORK39_CURRENT_CARD_OBSERVATION_1','WORK39_REVISION_DIAGNOSTIC_1','WORK39_CAPTURE_DIAGNOSTIC_1'])assert.equal(classifySupplyEnvelope({schema,analysisAllowed:true}).analysisAllowed,false);
const {runWork33Consumer}=await load(p+'work33-consumer.mjs');let reads=0;await assert.rejects(runWork33Consumer(new Proxy({},{get(){reads++;throw Error('READ')}})),/SOURCE_RIGHTS_AND_NORMAL_ADMISSION_NOT_APPROVED/);assert.equal(reads,0);
console.log(JSON.stringify({loadedModules:count,lockedFiles:checked.files,emptyRuleEvaluations:15,emptyReanalysisReturns:0,actualRaceInvocations:0,actualPositiveEyeInvocations:0,reads,formalAdmission:false}));

// Contract-only mutation of Codex32's fixed detached control's handoff shape.
// No race, no historical or current performance data, no new racing fixture.
import assert from 'node:assert/strict';
import {buildRouteDependencyReview} from './normal-route-dependencies.mjs';
const mandatory=['RANK65','RANK66','RANK69','RANK70'];
const scenario='ORDINAL_OTHER', all=['A','B','L','R','SUBJECT','X'];
const field=['L','SUBJECT','R','X'].map(horse=>({horse,status:'ACTIVE',roles:[horse==='SUBJECT'?'OTHER':'FORWARD']}));
const links=mandatory.map(item=>({item,findingId:'contract-'+item,refs:['A']}));
const route={kind:'WIN',scenario,state:'SUPPORT',refs:all,affirmativeRefs:all,counterRefs:[],diagnosticRefs:[],holds:[],interactionFindings:links,relative:[],commonReturns:[],field,globalField:{coherentEvents:[]},independentReview:{state:'HELD'},mode:'COMMON_REANALYSIS_RESPONSE'};
const items=new Map([...Array.from({length:100},(_,i)=>'RANK'+String(i+1).padStart(2,'0')),...Array.from({length:15},(_,i)=>'EYE'+String(i+1).padStart(2,'0'))].map(item=>[item,{findings:[]} ]));
for(const f of links)items.get(f.item).findings.push({id:f.findingId,type:'COMMON_PAIR_REANALYSIS_'+f.item,value:{scenario},refs:f.refs});
items.get('RANK100').findings.push({id:'contract-RANK100',type:'COMMON_REANALYZED_WIN_RESPONSE',value:{routes:[{scenario,state:'SUPPORT',refs:all,affirmativeRefs:all}]},refs:all});
function inspect(interactionFindings){const r=buildRouteDependencyReview({horse:'SUBJECT',items,routes:[{...route,interactionFindings}],axes:[],close:x=>x,refs:(...x)=>x,issued:null});const p=r.routes[0];assert.equal(r.formalGrade,null);assert.equal(r.fieldReadiness,'NOT_ATTESTED');return {state:p.state,dependencyState:p.dependencyState,defects:p.defects,affirmativeRefs:p.affirmativeRefs.length,fieldLinks:p.dependencies.filter(d=>d.purpose==='FIELD_CONDITIONS').map(d=>d.item),globalHolds:r.globalHolds};}
const results={complete:inspect(links),missingRANK66:inspect(links.filter(x=>x.item!=='RANK66')),duplicateReplacingRANK66:inspect([links[0],links[0],links[2],links[3]]),allMissing:inspect([])};
for(const [id,r] of Object.entries(results)) console.log(JSON.stringify({id,expected:id==='complete'?'BOUND_REVIEWED_REFERENCES':'HELD',actual:r.dependencyState,match:(id==='complete'?'BOUND_REVIEWED_REFERENCES':'HELD')===r.dependencyState,...r}));

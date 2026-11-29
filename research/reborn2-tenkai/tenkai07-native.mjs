import assert from 'node:assert/strict';
import {exactNonemptySet,reviewHistoricalMechanisms} from '../../implementation/reborn2-pilot/tenkai07.mjs';
import {newCurrent,newField,records} from './tenkai06-compact.mjs';
import {current,field,registry} from './tenkai02-fixed-operands.mjs';
// Explicit fixed expected identities and outcomes, not a generated new race.
const expectedHorses=['L','R','SUBJECT','X'];
const expectedKeys=['A','B'].flatMap(e=>expectedHorses.map(h=>JSON.stringify([e,h])));
const result=reviewHistoricalMechanisms({current:newCurrent,field:newField,events:records});
assert.equal(result.state,'HISTORICAL_TARGET_SET_ACCOUNTED');
assert(exactNonemptySet(expectedKeys,result.expected));
assert(exactNonemptySet(expectedKeys,result.actual));
assert(exactNonemptySet(expectedHorses,result.runners.map(r=>r.horse)));
const expectations={L:{rank:2,finish:2,gain:0,gained:[],lost:['SUBJECT'],maintained:['X'],behind:['R']},R:{rank:1,finish:3,gain:-2,gained:[],lost:['L','SUBJECT'],maintained:['X'],behind:[]},SUBJECT:{rank:4,finish:1,gain:3,gained:['L','R','X'],lost:[],maintained:[],behind:[]},X:{rank:3,finish:4,gain:-1,gained:[],lost:['SUBJECT'],maintained:[],behind:['L','R']}};
// L moves from behind R to ahead of R while losing to SUBJECT: net zero.
expectations.L.gained=['R'];expectations.L.behind=[];
const names=a=>a.map(x=>x.horse).sort();
for(const k of expectedKeys){const [event,horse]=JSON.parse(k),rows=result.records.filter(r=>r.event===event&&r.horse===horse);assert.equal(rows.length,1);const r=rows[0],e=expectations[horse];assert.deepEqual([r.checkpointRank,r.finish,r.netGain],[e.rank,e.finish,e.gain]);assert.deepEqual(names(r.gained),e.gained);assert.deepEqual(names(r.lost),e.lost);assert.deepEqual(names(r.keptAhead),e.maintained);assert.deepEqual(names(r.keptBehind),e.behind);assert.equal(r.sourceBound,false);assert.equal(r.conditions.weightG.state,'UNKNOWN');assert.equal(r.checkpoint.state,'PHYSICAL_POINT_UNBOUND');}
const s=result.runners.find(r=>r.horse==='SUBJECT'),r=result.runners.find(r=>r.horse==='R');
assert.deepEqual(s.claims.map(c=>[c.kind,c.success,c.counter]),[['WIN',['A','B'],[]],['PLACE',['A','B'],[]]]);
assert.deepEqual(r.claims.map(c=>[c.kind,c.success,c.counter]),[['WIN',[],['A','B']],['PLACE',['A','B'],[]]]);
const incomplete=reviewHistoricalMechanisms({current,field,events:registry});
assert(exactNonemptySet(expectedKeys,incomplete.expected));assert.equal(incomplete.actual.length,0);assert(exactNonemptySet(expectedKeys,incomplete.missing));
// Empty set is not a positive proof. No new race or fabricated source evidence.
assert.equal(exactNonemptySet([],[]),false);assert.equal(exactNonemptySet(expectedKeys,[]),false);
const summary={node:process.version,expected:result.expected.length,actual:result.actual.length,positiveHistoricalRows:result.records.map(x=>({event:x.event,horse:x.horse,rank:x.checkpointRank,finish:x.finish,netGain:x.netGain,gained:names(x.gained),lost:names(x.lost),maintained:names(x.keptAhead),behind:names(x.keptBehind)})),subject:s.claims,rival:r.claims,weightBound:result.records.filter(x=>x.conditions.weightG.state!=='UNKNOWN').length,physicalPointBound:result.records.filter(x=>x.checkpoint.state==='REPORTED_PHYSICAL_COORDINATES_MATCH').length,sourceAuthenticated:0,originalMissing:incomplete.missing.length,emptySetAccepted:false,currentAffirmativeRefs:result.affirmativeRefs,actualRaceInvocations:0,formalGrade:null};
console.log(JSON.stringify(summary));

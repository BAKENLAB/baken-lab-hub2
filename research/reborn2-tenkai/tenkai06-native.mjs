import assert from 'node:assert/strict';
import {observedRoutes,asOfResiduals,entailedOrder,connectJointMechanisms} from '../../implementation/reborn2-pilot/tenkai06.mjs';
import {field,horse,current,registry,inconsistent,hist} from './tenkai02-fixed-operands.mjs';
import {newCurrent,newField,records} from './tenkai06-compact.mjs';
const h=observedRoutes({current:newCurrent,field:newField,events:records});
const subject=h.ledger.filter(r=>r.horse===horse),rival=h.ledger.filter(r=>r.horse==='R');
assert(subject.length===2&&subject.every(r=>r.netGain===3&&r.gained.length===3&&r.claims[0].requiredNetGain===3&&r.claims[1].requiredNetGain===1&&!r.sourceBound));
assert(rival.every(r=>r.netGain===-2&&r.claims[0].observed==='COUNTER'&&r.claims[1].observed==='SUCCESS'));
assert(observedRoutes({current,field,events:registry}).ledger.every(r=>r.state==='UNUSABLE_FOR_PAIR_MECHANISM'));
assert(!observedRoutes({current:newCurrent,field:newField,events:records,blockedEvents:['A']}).ledger.some(r=>r.event==='A'&&r.state==='OBSERVED_ORDINAL_MECHANISM'));
const chronology=asOfResiduals({observations:hist,holdouts:[],currentCutoffUs:0,horse,measureId:'WHOLE_RACE_ELAPSED_MS',mode:'DIRECT'});
assert.equal(chronology.empiricalResidualMs,null);
// Abstract graph only, no new racing scenario. Transitive implication and cycle detection.
const logic=entailedOrder(['x','y','z'],[{from:'z',to:'y',max:-1},{from:'y',to:'x',max:-1}]);
assert(logic.strictBefore.some(r=>r.before==='x'&&r.after==='z'));
assert.equal(entailedOrder(['x','y'],[{from:'x',to:'y',max:-1},{from:'y',to:'x',max:0}]).state,'INFEASIBLE_NEGATIVE_CYCLE');
const joint=connectJointMechanisms({history:h,field:newField});assert.equal(joint.state,'UNBOUND');
console.log(JSON.stringify({node:process.version,compact:{rows:h.ledger.length,subject:subject.map(r=>({event:r.event,checkpoint:r.checkpointRank,finish:r.finish,netGain:r.netGain,reversals:r.gained.map(p=>p.horse),claims:r.claims,sourceBound:r.sourceBound})),rival:rival.map(r=>({event:r.event,netGain:r.netGain,claims:r.claims}))},original:observedRoutes({current,field,events:registry}).ledger,chronology,logic,joint,actualRaceInvocations:0,positiveCalibrationInvocations:0,positivePhysicalScenarioInvocations:0,formalGrade:null}));

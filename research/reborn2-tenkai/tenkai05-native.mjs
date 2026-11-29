import assert from 'node:assert/strict';
import {directReported,calibrateChronological,feasibleDifferences,reviewJointTiming,createDirectReviewer} from '../../implementation/reborn2-pilot/tenkai05.mjs';
import {reviewTenkai05Projection} from '../../implementation/reborn2-pilot/normal-tenkai05-bridge.mjs';
import {auditDetached} from '../../implementation/reborn2-pilot/tenkai02-fixed.mjs';
import {field,horse,current,hist,witnesses,registry,inconsistent,dd} from './tenkai02-fixed-operands.mjs';
// Fixed Test18 data, no new racing fixture. Detached reports are not source authorization.
const direct=directReported({horse,current,events:registry});
assert.equal(direct.win,2);assert.equal(direct.place,2);assert.equal(direct.denominatorBoundRows.length,0);
const projection=reviewTenkai05Projection({current,events:registry,field});
assert.equal(projection.direct.length,4);assert(projection.routes.every(r=>r.state==='HELD'&&!r.affirmativeRefs.length));
const conflict=auditDetached({field,horse,current,history:hist,eventRegistry:inconsistent,pairEvidence:witnesses,comparison:dd});
assert.equal(conflict.indirect.state,'HELD_CONFLICT');
const calibration=calibrateChronological({observations:hist,targetId:hist[0].event,mode:'DIRECT',measureId:'WHOLE_RACE_ELAPSED_MS'});
assert.equal(calibration.empiricalResidualMs,null);
// Pure graph algorithm controls, not race data: contradictory cycle versus consistent inequality.
const consistent=feasibleDifferences(['x','y'],[{from:'x',to:'y',max:2},{from:'y',to:'x',max:0}]);
const impossible=feasibleDifferences(['x','y'],[{from:'x',to:'y',max:-1},{from:'y',to:'x',max:0}]);
assert.equal(consistent.state,'TIMING_CONSISTENT');assert.equal(impossible.state,'INFEASIBLE_NEGATIVE_CYCLE');
assert.equal(reviewJointTiming({field}).state,'HELD');
assert.equal(createDirectReviewer(()=>null)(Object.freeze({})).state,'HELD');
console.log(JSON.stringify({node:process.version,direct:{win:direct.win,place:direct.place,reportedRows:direct.rows.length,denominatorBoundRows:direct.denominatorBoundRows.length},projection:{state:projection.state,allHorses:projection.direct.length,routes:projection.routes},conflict:conflict.indirect.state,calibration,graph:{consistent:consistent.state,impossible:impossible.state},actualRaceInvocations:0,positiveCalibrationInvocations:0,positivePhysicalScenarioInvocations:0,formalGrade:null}));

// Codex33 additive research adapter. Called only after validateRaceEvidence.
import {directReported,createDirectReviewer} from './tenkai05.mjs';
const arr=x=>Array.isArray(x)?x:[];
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export function reviewTenkai05Projection({current,events,field}){
 const possible=arr(field).filter(r=>!['CANCELLED','EXCLUDED'].includes(r.status));
 const direct=possible.map(r=>directReported({horse:r.horse,current,events}));
 // Codex33 registry does not supply authorized whole-race measurement intervals,
 // calibrated residuals, a complete declared card or a measured joint scenario.
 // Never manufacture them or infer from ranks, leader laps or row count.
 const scope=freeze(structuredClone({current:{event:current.event,venue:current.venue,context:current.context,cutoffUs:current.cutoffUs,declaredCount:current.declaredCount,declaredCountRefs:current.declaredCountRefs,refs:current.refs},field,events,observations:[],scenario:null}));
 const review=createDirectReviewer(x=>x===scope?scope:null)(scope);
 return freeze({state:'HELD',scope:'TENKAI05_DIRECT_OBSERVATIONS_NOT_CURRENT_SUPPORT',direct,review,missing:['SOURCE_BOUND_WHOLE_RACE_TIME_AND_PRECISION','FULL_CONTEXT_AND_CLASS_RULE','HISTORICAL_START_AND_AVAILABILITY_TIMES','CHRONOLOGICAL_CALIBRATION_COVERAGE','ALL_FIELD_JOINT_SECTION_AND_PAIR_CONSTRAINTS','OFFICIAL_FINISH_APPLICABILITY'],routes:['WIN','PLACE'].map(kind=>({kind,state:'HELD',affirmativeRefs:[],formalGrade:null})),formalGrade:null});
}

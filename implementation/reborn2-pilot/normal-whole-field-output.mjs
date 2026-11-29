// Read-only whole-field output for SABC03 and private System03.
// Exact SABC02 research reviewer is reused, not a grade policy adoption.
import {reviewWholeField} from './sabc02-fixed.mjs';
import {validateRaceEvidence} from './normal-global-field.mjs';
const arr=x=>Array.isArray(x)?x:[];
const ids=x=>[...new Set(arr(x))].sort();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
export function buildWholeFieldResearchOutput({current,issued,runners}){
 validateRaceEvidence(issued,current);
 const possible=issued.inventory.possible.map(x=>x.horse), expected=ids(possible);
 const input=arr(runners).filter(r=>expected.includes(r.horse));
 const normalized=input.map(r=>({horse:r.horse,items:r.items,primary:r.decisionEvidence?.integratedDecision?.primaryResearch??r.primary}));
 const holds=['STAGE2_AND_SOURCE_NOT_APPROVED','PRIVATE_SYSTEM_OUTPUT_NOT_RELEASED'];
 if(!same(ids(input.map(r=>r.horse)),expected)||input.length!==expected.length)holds.push('WHOLE_FIELD_SUBJECTS_UNBOUND');
 if(normalized.some(r=>r.primary?.raceEvidence!==issued))holds.push('WHOLE_FIELD_ISSUER_NOT_IDENTICAL');
 const stage2=reviewWholeField({current,runners:normalized,validateRaceEvidence});
 const rows=normalized.map(r=>({horse:r.horse,items:Array.isArray(r.items)?r.items:r.items instanceof Map?[...r.items].map(([item,v])=>({...v,item})):[],axes:r.primary?.axes??[],routeReview:r.primary?.dependencyReview??null,localCurrentAbility:r.primary?.currentAbility??'HELD',formalGrade:null,candidateGrade:null,assessment:'UNASSESSED'}));
 // The object wire format deliberately excludes issuer tokens, raw source
 // bytes, admission grants, and baseline candidate grades. Display only.
 return freeze(structuredClone({schema:'REBORN2_CODEX33_NORMAL_RESEARCH_OUTPUT_1',scope:'PRIVATE_RESEARCH_NOT_PUBLICATION',event:current.event,cutoff:current.cutoff,field:issued.inventory.possible.map(r=>({horse:r.horse,status:r.status,roles:r.roles})),blockedEvents:issued.blockedEvents,diagnosticRefs:issued.diagnosticRefs,runners:rows,stage2,globalHolds:ids([...holds,...stage2.globalHolds,...rows.flatMap(r=>r.routeReview?.globalHolds??['ROUTE_REVIEW_UNBOUND'])]),fieldReadiness:'HELD',formalGrade:null,ranking:null,formal:false,analysisAllowed:false,publicationAllowed:false,persistenceAllowed:false}));
}

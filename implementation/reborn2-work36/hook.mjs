import {inspectBoundary,safeWork35Local} from './boundary.mjs';
import assert from 'node:assert/strict';
const {inspectPacket:prior}=await import(process.env.WORK36_PRIOR_INSPECT);
export function inspectPacket(actual,enriched,inventory){
 const base=prior(actual,enriched,inventory);
 const review=JSON.parse(process.env.WORK36_PDF_REVIEW);
 const boundary=inspectBoundary(actual,process.env.WORK36_PROFILE_PROJECTION,review);
 assert.equal(boundary.formalAnalysisReady,false);assert.equal(boundary.newFormalFacts,0);
 return {...base,boundary};
}

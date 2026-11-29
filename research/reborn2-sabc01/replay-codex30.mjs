// Native reproduction harness; reuses fixed detached controls, not a race.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {reviewStage2} from './stage2-review.mjs';
const original=new URL('../../implementation/reborn2-pilot/codex30-inventory-controls.mjs',import.meta.url);
const bytes=readFileSync(original);
assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),'1e8e3ec8bdc88e9c3b5fe4584b835a94d430d15d');
const source=bytes.toString('utf8').replace(/(from\s+|import\(\s*)(['"])(\.\/[^'"]+)\2/g,(_m,p,q,path)=>p+q+new URL(path,original).href+q)+'\nexport {pFull,pNull,pPartial,pBad,pOff,separated,separated2,horse};';
const fixed=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const reports={};
for(const name of ['pFull','pNull','pPartial','pBad','pOff','separated','separated2']){
 const {out,items}=fixed[name],result=reviewStage2({primary:out,items,horse:fixed.horse});
 assert.equal(result.formalGrade,null);assert.equal(result.candidateGrade,null);
 assert.equal(result.ranking,null);assert.equal(result.itemConsumption.length,115);
 assert(result.commonHolds.includes('FULL_115_ITEM_COVERAGE_UNVERIFIED'));
 assert(result.routes.every(r=>r.defects.length===0));
 assert.equal(result.routes.filter(r=>r.reviewedSupport).length,name==='pFull'?2:0);
 assert.equal(result.gradeReview.A.state,name==='pFull'?'PATH_REVIEW_AVAILABLE':'HELD');
 assert.equal(result.gradeReview.B.state,name==='pFull'?'PATH_REVIEW_AVAILABLE':'HELD');
 assert.equal(result.gradeReview.S.state,'HELD');assert.equal(result.gradeReview.C.state,'HELD');
 assert(result.axes.every(a=>a.independentVote===false));
 assert(result.routes.every(r=>r.eyeReturns.every(e=>e.independentVote===false)));
 reports[name]={supported:result.routes.filter(r=>r.reviewedSupport).map(r=>r.kind+'|'+r.scenario),held:result.heldRoutes,reviewedItems:result.itemConsumption.filter(t=>t.uses.length).map(t=>t.item),formalGrade:null};
}
assert(reports.pFull.reviewedItems.includes('EYE03'));assert(reports.pFull.reviewedItems.includes('RANK74'));
assert(!reports.pOff.reviewedItems.includes('EYE03'));assert(!reports.pOff.reviewedItems.includes('RANK74'));
console.log(JSON.stringify({scope:'EXISTING_DETACHED_CODEX30_OPERANDS_ONLY',reports,formalGrade:null,actualRaceInvocations:0,sourceAdmissions:0}));

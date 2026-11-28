import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [work,codex]=process.argv.slice(2),path='implementation/reborn2-work36/',sha=b=>createHash('sha256').update(b).digest('hex');
const pins={'boundary.mjs':'9056e25fb245a99f79580a57d94b483bfa3f539c75f37ade80f481adc99cbb8d','hook.mjs':'fb5e2d8da42da45f16bed0eedf4f3907e827c844fbd95cfd0d894f52e7cefd5b','run.mjs':'714ebc9b2994160460d2c86b2ebb84fa7ac76a9e7e4951685a87842cf811e77f','receipt.json':'da62787704f14dcf779cfc92249972ed1bf27e66da9657128e11955cdd4e60a2'};
for(const [f,h] of Object.entries(pins))assert.equal(sha(readFileSync(resolve(work,path,f))),h);
const r=JSON.parse(readFileSync(resolve(work,path,'receipt.json'),'utf8'));assert.equal(r.scopes.reduce((n,s)=>n+s.referenceMatches,0),17);assert.equal(r.scopes.reduce((n,s)=>n+s.referenceWitnessCount,0),42);assert.equal(r.scopes.reduce((n,s)=>n+s.roster,0),31);assert.ok(r.scopes.every(s=>!s.formalAnalysisReady&&!s.rawCellIdentityReady&&!s.independentCurrentRosterReady&&!s.analysisInvoked));
const b=await import(pathToFileURL(resolve(work,path,'boundary.mjs')));
const gate=b.safeWork35Local({schema:'REBORN2_NAR_HISTORICAL_MATERIAL_1',formal_analysis_ready:true});assert.equal(gate.inputReportedReady,true);assert.equal(gate.formalAnalysisReady,false);assert.equal(gate.formalAdmission,false);assert.throws(()=>b.safeWork35Local({schema:'INVALID'}),/SCHEMA/);
console.log('TEST10_WORK36 '+JSON.stringify({pins:4,referenceMatches:17,witnesses:42,roster:31,formalReady:false,forcedReadyRejected:true,scope:'receipt and isolated guard, not original input replay'}));
const t={circuit:'LOCAL',track:'佐賀',raceDate:'2026-11-28',raceNo:5,cutoff:'2026-11-28T05:55:00.000001Z',post:'2026-11-28T08:00:00Z'};
// No horse rows or fabricated racing facts. A deliberately invalid URL ensures no source access.
// Different rejection reason proves whether the time boundary was passed.
const inspect=fetched_at=>b.inspectDomCard({ok:true,diagnostic_only:true,runners:[],fetched_at,url:'INVALID'},t);
const early=inspect('2026-11-28T05:55:00.000000Z'),late=inspect('2026-11-28T05:55:00.000002Z'),laterMs=inspect('2026-11-28T05:55:00.001Z');
assert.deepEqual(early.held,['SOURCE_URL_HELD']);assert.deepEqual(laterMs.held,['SOURCE_OR_PRESTART_TIME_HELD']);
assert.equal(late.formalAnalysisReady,false);console.log('TEST10_TIME '+JSON.stringify({early:early.held,lateOneMicrosecond:late.held,laterMillisecond:laterMs.held,expectedLate:['SOURCE_OR_PRESTART_TIME_HELD'],status:late.held[0]==='SOURCE_OR_PRESTART_TIME_HELD'?'PASS':'FAIL',facts:late.facts.length,formalReady:false}));
const q=await import(pathToFileURL(resolve(codex,'implementation/reborn2-pilot/work33-typed-projection.mjs')));
const keys=['legacyScore','legacyRank','legacyMark','odds','popularity','targetResult'];for(const k of keys)assert.throws(()=>q.projectWork33({[k]:'SENTINEL_NOT_DATA'}),new RegExp('UNKNOWN_FIELD:s\\.'+k));
const guard=await import(pathToFileURL(resolve(codex,'implementation/reborn2-pilot/normal-target-isolation.mjs')));
assert.throws(()=>guard.assertTargetOutcomeIsolation({events:[],target:{}}),/TARGET_CARD_COUNT/);
console.log('TEST10_FORBIDDEN '+JSON.stringify({rootKeyRejections:keys,emptyTargetRejected:true,scope:'top-level malformed schema sentinels only, no actual complete packet or nested negative proof'}));

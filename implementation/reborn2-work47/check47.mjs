import assert from 'node:assert/strict';
import {validateWork47EventValue,validSourceValue} from './implementation/reborn2-pilot/normal-value-contract.mjs';
import {projectWork47EventSources} from './implementation/reborn2-pilot/work33-typed-projection.mjs';
import {verifyWork47EventGraph} from './implementation/reborn2-pilot/work33-graph-guard.mjs';
import {prepareWork47HeldSupply} from './implementation/reborn2-pilot/work33-consumer.mjs';
const done=[];const run=(n,f)=>{f();done.push(n);};
run('three_proposed_value_types',()=>{for(const [f,u,s,v] of [['declaredCount','count','DECLARED_FIELD_INCLUDING_WITHDRAWALS',12],['starterCount','count','ACTUAL_STARTERS',12],['classLiteral','literal','PROVIDER_CLASS_AS_REPORTED','原文']]){assert(validateWork47EventValue(f,u,s,v));assert(!validSourceValue(f,u,v));}});
run('semantic_not_alias',()=>assert(!validateWork47EventValue('starterCount','count','REGISTERED_ENTRIES',12)));
run('missing_originals_refused',()=>assert.throws(()=>projectWork47EventSources([],null),/WORK47_ORIGINALS_REQUIRED/));
run('graph_guard_remains_mandatory',()=>assert.throws(()=>verifyWork47EventGraph({},{}),/EMPTY_GRAPH/));
// The local consumer fragment has no legacy body, so only syntax/export is checked.
run('consumer_fragment_exported',()=>assert.equal(typeof prepareWork47HeldSupply,'function'));
console.log(JSON.stringify({schema:'WORK47_FRAGMENT_RECEIPT_1',checks:done,passed:done.length,scope:'TWO_EXACT_BASE_MODULES_PLUS_THREE_APPEND_FRAGMENTS_NOT_FULL_CODEX32',actualOriginals:0,actualLedgerEvents:0,actualRaceInvocations:0,formalAdmission:false,sourceRights:false}));

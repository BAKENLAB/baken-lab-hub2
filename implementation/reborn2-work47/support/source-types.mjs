// Proposed source type contract, not an approved NORMAL value contract.
import assert from 'node:assert/strict';
import {validSourceValue as fixedValue} from './consumer/normal-value-contract.mjs';
export const SCHEMA='WORK46_EVENT_SOURCE_TYPES_PROPOSAL_1';
export const definitions=Object.freeze(Object.fromEntries(Object.entries({
 nominatedCount:['count','NOMINATED_ENTRIES'],registeredCount:['count','REGISTERED_ENTRIES'],
 declaredCount:['count','DECLARED_FIELD_INCLUDING_WITHDRAWALS'],plannedStarterCount:['count','SCHEDULED_STARTERS_AT_VERSION'],
 starterCount:['count','ACTUAL_STARTERS'],classifiedFinisherCount:['count','CLASSIFIED_FINISHERS'],
 physicalFinisherCount:['count','PHYSICAL_FINISHERS'],cancelledCount:['count','CANCELLED_DECLARATIONS'],excludedCount:['count','EXCLUDED_DECLARATIONS'],
 classLiteral:['literal','PROVIDER_CLASS_AS_REPORTED'],classRuleLiteral:['literal','PROVIDER_RULE_AS_REPORTED']
}).map(([k,v])=>[k,Object.freeze(v)])));
const validText=v=>typeof v==='string'&&v.length<=8192&&v.trim().length>0&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v);
export function validProposedSourceValue(field,unit,value){
 if(!Object.hasOwn(definitions,field))return fixedValue(field,unit,value);
 return definitions[field][0]===unit&&(unit==='count'?Number.isSafeInteger(value)&&value>=0&&!Object.is(value,-0):validText(value));
}
// No field aliasing, count inference, suffix guessing or JRA/NAR class equivalence.
// This is a lexical conversion only. Provider-specific semantic mapping must be reviewed separately.
export function convertEventLiteral({field,unit,semantic,literal,issuer}){
 assert(['JRA','NAR'].includes(issuer),'CLASS_COUNT_ISSUER');
 assert(Object.hasOwn(definitions,field)&&definitions[field][0]===unit&&definitions[field][1]===semantic,'FIELD_UNIT_SEMANTIC');
 assert(validText(literal),'SOURCE_LITERAL');let value,normalization;
 if(unit==='count'){
  // Allow only ASCII/fullwidth digits and surrounding ASCII/ideographic spaces.
  const s=literal.replace(/^[ \u3000]+|[ \u3000]+$/gu,'');
  assert(/^[0-9０-９]+$/u.test(s)&&!/[\r\n]/.test(s),'COUNT_LITERAL');
  const normalized=s.replace(/[０-９]/gu,x=>String(x.charCodeAt(0)-0xff10));
  assert(normalized.length<=32,'COUNT_LENGTH');const n=BigInt(normalized);assert(n<=BigInt(Number.MAX_SAFE_INTEGER),'COUNT_RANGE');
  value=Number(n);normalization='TRIM_SPACE_AND_FULLWIDTH_DIGITS_EXACT_INTEGER';
 }else{value=literal;normalization='IDENTITY_LITERAL_NO_CROSS_ISSUER_MAPPING';}
 assert(validProposedSourceValue(field,unit,value),'PROPOSED_VALUE');
 return Object.freeze({schema:SCHEMA,field,unit,semantic,issuer,literal,value,normalization,formalAdmission:false});
}
export function countRelations(v){
 // Inputs are independent observations, not row-derived substitutes. Null means missing.
 const keys=Object.keys(definitions).filter(k=>definitions[k][0]==='count');
 assert(v&&typeof v==='object'&&!Array.isArray(v),'COUNT_SET');for(const [k,n] of Object.entries(v))assert(keys.includes(k)&&(n===null||validProposedSourceValue(k,'count',n)),'COUNT_SET_VALUE');
 const observed=k=>v[k]!==undefined&&v[k]!==null,conflicts=[];
 // Registered/nominated need not share scope; never compare or subtract without a separate provider rule.
 for(const k of ['plannedStarterCount','starterCount','cancelledCount','excludedCount'])if(observed(k)&&observed('declaredCount')&&v[k]>v.declaredCount)conflicts.push(k+'>declaredCount');
 for(const k of ['classifiedFinisherCount','physicalFinisherCount'])if(observed(k)&&observed('starterCount')&&v[k]>v.starterCount)conflicts.push(k+'>starterCount');
 if(['declaredCount','starterCount','cancelledCount','excludedCount'].every(observed)&&BigInt(v.starterCount)+BigInt(v.cancelledCount)+BigInt(v.excludedCount)!==BigInt(v.declaredCount))conflicts.push('DECLARED_CLASSIFICATION_PARTITION');
 return Object.freeze({conflicts:Object.freeze(conflicts),missing:Object.freeze(keys.filter(k=>!observed(k))),inferredCounts:0});
}

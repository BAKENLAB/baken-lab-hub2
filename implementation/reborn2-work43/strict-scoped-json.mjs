// Held-only original JSON duplicate-member guard; never grants source admission.
import assert from 'node:assert/strict';
import {inspectScopedCandidate} from './producer/scoped-candidate.mjs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function strictOriginal(raw){
 assert(Buffer.isBuffer(raw)&&raw.length>0&&raw.length<=8000000,'JSON_BYTES');
 const s=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw);let i=0;
 function ws(){while(i<s.length&&/[ \t\r\n]/.test(s[i]))i++;}
 function string(){ws();assert.equal(s[i++],'"','JSON_STRING');const start=i-1;while(i<s.length){const c=s[i++];if(c==='\\'){assert(i<s.length,'JSON_ESCAPE');i++;}else if(c==='"')return JSON.parse(s.slice(start,i));}throw Error('JSON_STRING_END');}
 function value(depth){assert(depth<=64,'JSON_DEPTH');ws();const c=s[i];if(c==='{'){i++;ws();const keys=new Set();if(s[i]==='}'){i++;return;}while(true){const k=string();assert(!keys.has(k),'DUPLICATE_JSON_MEMBER');keys.add(k);ws();assert.equal(s[i++],':','JSON_COLON');value(depth+1);ws();const sep=s[i++];if(sep==='}')return;assert.equal(sep,',','JSON_OBJECT_SEPARATOR');}}
 if(c==='['){i++;ws();if(s[i]===']'){i++;return;}while(true){value(depth+1);ws();const sep=s[i++];if(sep===']')return;assert.equal(sep,',','JSON_ARRAY_SEPARATOR');}}
 if(c==='"'){string();return;}const m=/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(s.slice(i));assert(m,'JSON_VALUE');i+=m[0].length;if(/^-?\d/.test(m[0])){const n=Number(m[0]);assert(Number.isFinite(n),'NONFINITE_JSON');assert(!Number.isInteger(n)||Number.isSafeInteger(n),'UNSAFE_JSON_INTEGER');}}
 value(0);ws();assert.equal(i,s.length,'JSON_TRAILING_DATA');return JSON.parse(s);
}
export function inspectStrictScopedCandidate(input){
 const original=strictOriginal(input.raw);assert.equal(sha(JSON.stringify(original)),input.record.sourceDigest,'STRICT_JSON_DIGEST');
 // Same immutable bytes read synchronously by the old validator; no authority is conferred.
 const x=inspectScopedCandidate(input);assert.equal(x.analysisAllowed,false);assert.equal(x.formalAdmission,false);return x;
}

// Strict byte parser shared by all Work44 scoped candidate callers.
import assert from 'node:assert/strict';
export function strictOriginal(raw,{integerOnly=false}={}){
 assert(Buffer.isBuffer(raw)&&raw.length>0&&raw.length<=8000000,'JSON_BYTES');
 const s=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw);let i=0;
 function ws(){while(i<s.length&&/[ \t\r\n]/.test(s[i]))i++;}
 function string(){ws();assert.equal(s[i++],'"','JSON_STRING');const start=i-1;while(i<s.length){const c=s[i++];if(c==='\\'){assert(i<s.length,'JSON_ESCAPE');i++;}else if(c==='"')return JSON.parse(s.slice(start,i));}throw Error('JSON_STRING_END');}
 function value(depth){assert(depth<=64,'JSON_DEPTH');ws();const c=s[i];if(c==='{'){i++;ws();const keys=new Set();if(s[i]==='}'){i++;return;}while(true){const k=string();assert(!keys.has(k),'DUPLICATE_JSON_MEMBER');keys.add(k);ws();assert.equal(s[i++],':','JSON_COLON');value(depth+1);ws();const sep=s[i++];if(sep==='}')return;assert.equal(sep,',','JSON_OBJECT_SEPARATOR');}}
 if(c==='['){i++;ws();if(s[i]===']'){i++;return;}while(true){value(depth+1);ws();const sep=s[i++];if(sep===']')return;assert.equal(sep,',','JSON_ARRAY_SEPARATOR');}}
 if(c==='"'){string();return;}const m=/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(s.slice(i));assert(m,'JSON_VALUE');i+=m[0].length;if(/^-?\d/.test(m[0])){if(integerOnly)assert(/^(?:0|-?[1-9]\d*)$/.test(m[0]),'SCOPED_EXACT_INTEGER_TOKEN_REQUIRED');const n=Number(m[0]);assert(Number.isFinite(n),'NONFINITE_JSON');assert(!Number.isInteger(n)||Number.isSafeInteger(n),'UNSAFE_JSON_INTEGER');}}
 value(0);ws();assert.equal(i,s.length,'JSON_TRAILING_DATA');return JSON.parse(s);
}

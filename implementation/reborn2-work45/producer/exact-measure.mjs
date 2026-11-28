// Held-only numeric research. No Number conversion of source decimals.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function exactDecimal(token){
 assert(typeof token==='string'&&token.length<=256,'DECIMAL_LENGTH');
 const m=/^(-?)(0|[1-9]\d*)(?:\.(\d+))?(?:[eE]([+-]?\d{1,4}))?$/.exec(token);
 assert(m&&m[0]===token,'DECIMAL_SYNTAX');
 const exp=m[4]?Number(m[4]):0;assert(Math.abs(exp)<=1000,'DECIMAL_EXPONENT_LIMIT');
 const frac=m[3]??'',digits=(m[2]+frac).replace(/^0+/,'')||'0';
 let scale=frac.length-exp,coefficient=digits;
 if(coefficient==='0')scale=0;else while(coefficient.endsWith('0')){coefficient=coefficient.slice(0,-1);scale--;}
 return Object.freeze({literal:token,coefficient:(m[1]&&coefficient!=='0'?'-':'')+coefficient,scale,negativeZero:m[1]==='-'&&digits==='0',reportedFractionDigits:frac.length,reportedExponent:exp});
}
// Explicit powers of ten only; policy must separately authorize semantic field and units.
const units=Object.freeze({s:Object.freeze(['time',6]),ms:Object.freeze(['time',3]),us:Object.freeze(['time',0]),m:Object.freeze(['length',3]),cm:Object.freeze(['length',1]),mm:Object.freeze(['length',0]),kg:Object.freeze(['mass',3]),g:Object.freeze(['mass',0])});
export function exactMeasurement(token,sourceUnit,targetUnit){
 const d=exactDecimal(token),a=units[sourceUnit],b=units[targetUnit];assert(Object.hasOwn(units,sourceUnit)&&Object.hasOwn(units,targetUnit)&&a[0]===b[0],'UNIT_DOMAIN');
 const shift=a[1]-b[1]-d.scale;assert(Math.abs(shift)<=1300,'MEASURE_SCALE_LIMIT');let n=BigInt(d.coefficient);
 if(shift<0){const div=10n**BigInt(-shift);assert(n%div===0n,'NONINTEGER_TARGET_UNIT_HELD');n/=div;}else n*=10n**BigInt(shift);
 return Object.freeze({literal:token,sourceUnit,targetUnit,decimal:d,integer:n.toString(),safeInteger:n>=BigInt(Number.MIN_SAFE_INTEGER)&&n<=BigInt(Number.MAX_SAFE_INTEGER),scope:'EXACT_ARITHMETIC_ONLY_NOT_MEASUREMENT_ACCURACY',analysisAllowed:false});
}
// Strict UTF-8 JSON token inventory: values remain lexemes, no rounded JSON value tree.
// JSON strings decoded only; path arrays disambiguate nested keys/array indexes.
export function numericTokenInventory(raw){
 assert(Buffer.isBuffer(raw)&&raw.length>0&&raw.length<=8000000,'JSON_BYTES');
 const s=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw);let i=0;const tokens=[];
 function ws(){while(i<s.length&&/[ \t\r\n]/.test(s[i]))i++;}
 function str(){ws();assert(s[i++]==='"','JSON_STRING');const start=i-1;while(i<s.length){const c=s[i++];if(c==='\\'){assert(i<s.length,'JSON_ESCAPE');i++;}else if(c==='"')return JSON.parse(s.slice(start,i));}throw Error('JSON_STRING_END');}
 function val(path,depth){assert(depth<=64,'JSON_DEPTH');ws();const c=s[i];if(c==='{'){i++;ws();const keys=new Set();if(s[i]==='}'){i++;return;}while(true){const k=str();assert(!keys.has(k),'DUPLICATE_JSON_MEMBER');keys.add(k);ws();assert(s[i++]===':','JSON_COLON');val([...path,k],depth+1);ws();const sep=s[i++];if(sep==='}')return;assert(sep===',','JSON_OBJECT_SEPARATOR');}}else if(c==='['){i++;ws();if(s[i]===']'){i++;return;}let n=0;while(true){val([...path,n++],depth+1);ws();const sep=s[i++];if(sep===']')return;assert(sep===',','JSON_ARRAY_SEPARATOR');}}else if(c==='"'){str();}else{const m=/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(s.slice(i));assert(m,'JSON_VALUE');const start=i;i+=m[0].length;if(/^-?\d/.test(m[0])){assert(tokens.length<100000,'TOKEN_LIMIT');tokens.push(Object.freeze({path:Object.freeze(path),offsetUTF16:start,endUTF16:i,decimal:exactDecimal(m[0])}));}}}
 val([],0);ws();assert(i===s.length,'JSON_TRAILING_DATA');return Object.freeze({rawSha256:sha(raw),tokens:Object.freeze(tokens),scope:'HELD_NUMERIC_TOKEN_INVENTORY_NOT_SCOPED_RECORD',analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false});
}

// Shared defensive value and unit contract. No source admission.
export const validOrdinalPair=(p,l)=>Array.isArray(p)&&Array.isArray(l)&&p.length>=2&&p.length<=4&&p.length===l.length&&p.every(n=>Number.isInteger(n)&&n>=1&&n<=24)&&l.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=4&&(!i||n>l[i-1]));
export function validSourceValue(field,unit,v){
 const ranges={distanceM:['m',600,5000,true],finish:['ordinal',1,24,true],finishClockLiteral:['s',20,1200,false],final600Ms:['s',20,90,false],weightG:['kg',40,80,false],bodyWeightKg:['kg',250,800,true],bodyWeightDeltaKg:['kg',-100,100,true]};
 if(ranges[field]){const [u,a,b,i]=ranges[field];return unit===u&&Number.isFinite(v)&&v>=a&&v<=b&&(!i||Number.isInteger(v));}
 if(field==='cornerPositionsLiteral'){
  if(unit==='corner_labels')return Array.isArray(v)&&validOrdinalPair(v.map(()=>1),v);
  return ['ordinal_sequence_labeled','ordinal_sequence_unlabeled'].includes(unit)&&Array.isArray(v)&&v.length>=2&&v.length<=(unit==='ordinal_sequence_labeled'?4:8)&&v.every(n=>Number.isInteger(n)&&n>=1&&n<=24);
 }
 if(field==='leaderLapSlots')return unit==='s_race_level_200m_segments'&&Array.isArray(v)&&v.length>0&&v.length<=25&&v.every(n=>Number.isFinite(n)&&n>=3&&n<=40);
 if(unit!=='literal')return false;
 if(field==='surfaceLiteral')return ['芝','ダート','障害','芝・ダート','芝ダート'].includes(v);
 if(field==='goingLiteral')return ['良','稍重','重','不良'].includes(v);
 if(field==='directionLiteral')return ['右','左','直線','右・左','右回り','左回り','右外','左外','右内','左内'].includes(v);
 if(field==='status')return ['ACTIVE','UNKNOWN','CANCELLED','EXCLUDED','FINISHED','DID_NOT_FINISH','DISQUALIFIED'].includes(v);
 if(['displayName','sexAge'].includes(field))return typeof v==='string'&&v.length>0&&v.length<=(field==='sexAge'?40:2048);
 return false;
}

// Work47 proposal only: original validSourceValue is intentionally unchanged.
import {definitions as work47Defs,validProposedSourceValue as work47Value} from '../reborn2-work47/support/source-types.mjs';
export function validateWork47EventValue(field,unit,semantic,value){return Object.hasOwn(work47Defs,field)&&work47Defs[field][0]===unit&&work47Defs[field][1]===semantic&&work47Value(field,unit,value);}

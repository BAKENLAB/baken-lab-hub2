// Exact old reader -> Work35 projection -> Work36 safe boundary. No analysis, source promotion or persistence.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {safeWork35Local} from './boundary.mjs';
import {epochMicros,before} from './exact-time.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const [base,zip,priorManifest]=process.argv.slice(2);
for(const [name,pin] of [['boundary.mjs', '76d43d847193f36681ca66543dc7c98402ae59005647c422d7d0d3e28837faa4'], ['exact-time.mjs', '0626fe50ff8e397494ed0ac68a0fab33a7b3ca0d41fc9e871f91e4c8572e1cc9'], ['legacy-input.py', '9b4ace35f244447dda58b71ec7b38e972305a391888a6fc4aae0ea55fa5db592']])assert.equal(sha(readFileSync(new URL('./'+name,import.meta.url))),pin);
assert.equal(sha(readFileSync(priorManifest)),'3b7a30184ab3c08a409cb633996c8de7878e29ecc0b6e65d6b2db8862c0fb1be');
const acquired='2026-11-28T21:07:34+09:00',post='2026-11-29T15:40:00+09:00';
const x=spawnSync('python',['-B',fileURLToPath(new URL('./legacy-input.py',import.meta.url)),base,zip,acquired,post],{encoding:'utf8',maxBuffer:16*1024*1024});
if(x.status!==0)throw Error(x.stderr||'LEGACY_FAILED');const {legacy:p,projection:q,reportedReady}=JSON.parse(x.stdout);
const gate=safeWork35Local(p);assert.equal(gate.formalAnalysisReady,false);assert.equal(q.formal_admission,false);assert.equal(reportedReady,false);
// Negative control on actual input metadata only; not a fabricated race or new research scenario.
assert.equal(safeWork35Local({...p,formal_analysis_ready:true}).formalAnalysisReady,false);
assert(epochMicros(acquired)<epochMicros(post));
const source={sha256:p.source.sha256,observedAt:p.source.acquired_at,sourceKind:p.source.kind};
const events=[],holds=[];let statuses={},fields=0,checkpoints=0,lapCount=0;
for(const [i,e] of p.races.entries()){
 const z=q.events[i];assert.deepEqual(z.event,e.race);assert.deepEqual(z.roster,e.runners);
 const r=e.race;assert(r.race_date.match(/^\d{8}$/)&&r.race_date<'20261129');assert(r.evidence.source_sha256===source.sha256&&r.evidence.acquired_at===acquired);
 const event=r.race_id,seen=new Set(),rows=[];
 const groupObservations=[];for(let j=1;j<=8;j++){const label=r['corner_name_'+j],raw=r['corner_order_'+j];if(label&&raw){groupObservations.push({label,raw,unit:'NAR_SOURCE_GROUP_NOT_EXACT_ORDINAL',root:{...source,event,member:r.evidence.member,sourceFields:['コーナー名称'+j,'コーナー通過順'+j]}});checkpoints++;}else if(label||raw)holds.push({event,reason:'CHECKPOINT_PAIR_INCOMPLETE'});}
 const laps=[];for(let j=1;j<=15;j++){const value=r['race_lap_'+j];if(value!==null&&value!==undefined){laps.push({value,unit:'SOURCE_LITERAL_UNVERIFIED',root:{...source,event,member:r.evidence.member,sourceField:'ハロンタイム'+j}});lapCount++;}}
 for(const h of e.runners){const no=Number(h.horse_no);assert(Number.isInteger(no)&&no>0&&no<=24&&!seen.has(no)&&h.race_id===event);seen.add(no);assert.equal(h.evidence.source_sha256,source.sha256);assert.equal(h.evidence.acquired_at,acquired);assert.equal(h.native_horse_id,null);assert(['FINISHED','CANCELLED','EXCLUDED','DID_NOT_FINISH','DISQUALIFIED'].includes(h.result_status));statuses[h.result_status]=(statuses[h.result_status]??0)+1;
  const root={...source,event,pastNo:no,member:h.evidence.member,sourceLocatorSemantics:'CSV_MEMBER_EVENT_NUMBER_NOT_AUTHENTICATED_ID'};
  const f={};for(const [key,unit] of [['finish_literal','source_ordinal_literal'],['time_literal','source_clock_literal'],['final3f_literal','source_last3f_literal'],['reported_gap_literal','source_gap_literal'],['carried_weight','source_kg_literal'],['sire','name_literal'],['dam','name_literal'],['damsire','name_literal'],['jockey_name','name_literal'],['trainer_name','name_literal']])if(h[key]!==null&&h[key]!==undefined&&h[key]!==''){f[key]={value:h[key],unit,root:{...root,sourceField:({finish_literal:'着順',time_literal:'タイム',final3f_literal:'上がり3F',reported_gap_literal:'着差',carried_weight:'負担重量',sire:'父馬名',dam:'母馬名',damsire:'母父馬名',jockey_name:'騎手名',trainer_name:'調教師'})[key]},state:'HELD_NO_NATIVE_ID_OR_SEMANTIC_ADMISSION'};fields++;}
  rows.push({pastNo:no,horseId:null,status:h.result_status,statusRole:'HISTORICAL_RESULT',statusRoot:{...root,sourceFields:['着順','着差'],derivation:'LEGACY_STATUS_MAPPING_CANDIDATE'},facts:f,holds:['ROW_OWNED_NATIVE_ID_REQUIRED']});
 }
 assert.equal(Number(r.reported_finish_field_size),rows.length);
 events.push({event,declaredCountLiteral:r.reported_finish_field_size,rosterScope:'RESULT_ROWS_NOT_PRESTART_ROSTER',rows,groupObservations,laps,independentStarterDenominatorReady:false,root:{...source,event,member:r.evidence.member}});
}
const envelope={schema:'WORK37_LEGACY_HISTORICAL_QUARANTINE_1',source,events,holds,gate,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false};
assert.equal(events.length,23);assert.equal(Object.values(statuses).reduce((a,b)=>a+b,0),240);assert.equal(statuses.FINISHED,234);assert.equal(lapCount,0);
const cut={cutoff:'2026-11-29T05:55:00.123456Z',post:'2026-11-29T05:55:00.123457Z'};
const checks=[before('2026-11-29T05:55:00.123456Z',cut),!before('2026-11-29T05:55:00.123457Z',cut),before('2026-11-29T14:55:00.123455+09:00',cut),epochMicros('2026-02-29T00:00:00Z')===null,epochMicros('2024-02-29T00:00:00Z')!==null,epochMicros('2026-11-29T24:00:00Z')===null,epochMicros('2026-11-29T05:55:00.1234567Z')===null,epochMicros('2026-11-29T05:55:00')===null,epochMicros('2026-11-29T05:55:00-00:00')===null,epochMicros('2026-11-29T05:55:00+14:01')===null,!before('2026-11-29T05:55:00.123456Z',{cutoff:cut.cutoff,post:cut.cutoff})];assert(checks.every(Boolean));
console.log(JSON.stringify({schema:'WORK37_LEGACY_GATE_RECEIPT_1',runtime:process.version,sourceSha256:source.sha256,events:events.length,rows:240,statuses,checkpointLabels:checkpoints,lapValues:lapCount,heldFieldOccurrences:fields,oldReportedReady:reportedReady,gateReady:gate.formalAnalysisReady,forcedReadyMetadataRejected:true,exactTimeChecks:checks.length,priorManifestPinVerified:true,diagnosticEnvelopeDigest:sha(canon(envelope)),formalAdmission:false,analysisInvoked:false},null,2));

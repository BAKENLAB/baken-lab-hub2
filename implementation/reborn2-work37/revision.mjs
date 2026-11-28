// Revision continuity inspection is not proof that the provider's complete stream was acquired.
import {createHash} from 'node:crypto';
import {before,compareTimes} from './exact-time.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
export function inspectRevisions(observations,target){
 const held=[],changes=[];let prior=null;
 for(const [index,entry] of observations.entries()){
  const x=entry.observation,source=x?.source;
  if(x?.schema!=='WORK37_CURRENT_CARD_OBSERVATION_1'||canon(x.target)!==canon(target)||!before(source?.observedAt,target)||!/^[0-9a-f]{64}$/.test(source?.rawSha256??'')||!source?.rawSha256||x.formalAdmission!==false||x.persistenceAllowed!==false||x.publicationAllowed!==false)throw Error('REVISION_SCOPE');
  if(entry.previousRawSha256!==(prior?.source.rawSha256??null))throw Error('REVISION_PARENT');
  if(prior&&compareTimes(prior.source.observedAt,source.observedAt)>=0)throw Error('REVISION_TIME');
  const current=new Map();for(const row of x.rows){if(current.has(row.no)||row.root.rawSha256!==source.rawSha256||row.root.sourceRef!==source.sourceRef||row.root.observedAt!==source.observedAt||canon(row.root.event)!==canon(target))throw Error('ROW_DEPENDENCY');current.set(row.no,row);}
  if(prior){for(const row of prior.rows){const next=current.get(row.no);if(!next){held.push({index,no:row.no,reason:'MISSING_ROW_NOT_CANCELLATION'});continue;}if(row.horseId!==next.horseId)held.push({index,no:row.no,reason:'IDENTITY_REVISION_REQUIRES_AUTHORITY'});if(row.status!==next.status)changes.push({index,no:row.no,from:row.status,to:next.status,previousRawSha256:prior.source.rawSha256,currentRawSha256:source.rawSha256});}}
  prior=x;
 }
 return {schema:'WORK37_REVISION_DIAGNOSTIC_1',target,observations:observations.length,changes,held:[...held,'INDEPENDENT_PROVIDER_STREAM_COMPLETENESS_REQUIRED','DECLARED_ROSTER_AND_ACTIVE_STATUS_REQUIRED','PERMISSION_AND_NORMAL_ADMISSION_REQUIRED'],revisionContinuityChecked:observations.length>0,independentStatusReady:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false,digest:sha(canon(observations))};
}

// Source-specific scoped evidence format proposal, diagnostic only.
// No acquisition, source rights, release, admission, or analysis dispatch.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {checkTimes} from './bridge.mjs';
import {strictOriginal} from './strict-original.mjs';
import {verifyScopedRecord,isVerifiedScopedEye} from '../consumer/normal-eye-scoped.mjs';
import {verifyEvidenceGraph} from '../consumer/work33-graph-guard.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const jhash=x=>sha(JSON.stringify(x));
const exact=(x,k)=>assert(x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).sort().join('|')===k.split(' ').sort().join('|'),'SCOPED_INPUT_SHAPE');
const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
export const roles=Object.freeze({INCIDENT:Object.freeze(['kind','affectedPhase','officialDocumentId']),INCIDENT_CONDITION:Object.freeze(['incidentEvent','incidentKind','scenario','mechanism','requiredField','historicalValue','absentValue']),GEOMETRY:Object.freeze(['shapeId','effectiveFrom','effectiveTo','surface','distanceM']),CLASS_RULE:Object.freeze(['fromEvent','toEvent','relation','effectiveFrom','effectiveTo','ruleId']),TRANSFER:Object.freeze(['fromEvent','toEvent','kind'])});
export const requiredRoles=Object.freeze({EYE06:Object.freeze(['INCIDENT','INCIDENT_CONDITION']),EYE08:Object.freeze(['GEOMETRY']),EYE14:Object.freeze(['CLASS_RULE','TRANSFER'])});
export function describeScopedRequirements(){return {schema:'WORK40_SCOPED_REQUIREMENTS_1',roles,requiredRoles,holds:['SOURCE_SPECIFIC_PERMISSION_REQUIRED','AUTHORIZED_SOURCE_ORIGINAL_AND_VALUE_LOCATOR_REQUIRED','BASE_GRAPH_SOURCE_CLOSURE_REQUIRED','ROLE_SPECIFIC_APPLICABILITY_REQUIRED','CODEX_SCOPED_RELEASE_REQUIRED'],analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false};}
export function validateScopedTiming(meta,cutoff){
 exact(meta,'publishedAt updatedAt capturedAt uncertaintyMicros');const r=checkTimes(meta,cutoff);assert(!r.unknownPublication,'SCOPED_PUBLICATION_REQUIRED_BY_CODEX25');assert(!r.unknownUpdate,'SCOPED_UPDATE_UNKNOWN_HELD');return r;
}
// Future permitted environment only. JSON originals only; no HTML/PDF converter.
// This verifies a candidate record that already has a matching base graph root
// and an exact JSON pointer; it does NOT produce a trusted scoped input or open RELEASE.
export function inspectScopedCandidate(input){
 // Decode a private copy before reading graph or record; no permissive alternate path.
 const supplied=input.raw;assert(Buffer.isBuffer(supplied)&&supplied.length>0&&supplied.length<=8000000,'SCOPED_RAW_BYTES');
 const raw=Buffer.from(supplied),original=strictOriginal(raw,{integerOnly:true});
 const {record,graph,source,baseGraph}=input;
 exact(source,'rawSha256 sourceUrl publishedAt updatedAt capturedAt uncertaintyMicros');
 assert(hex(source.rawSha256)&&sha(raw)===source.rawSha256,'SCOPED_RAW_HASH');
 assert(typeof source.sourceUrl==='string'&&source.sourceUrl.startsWith('https://'),'SCOPED_SOURCE_LOCATOR');
 validateScopedTiming({publishedAt:source.publishedAt,updatedAt:source.updatedAt,capturedAt:source.capturedAt,uncertaintyMicros:source.uncertaintyMicros},graph.cutoff);
 assert(source.publishedAt===record.publishedAt&&source.capturedAt===record.capturedAt,'SCOPED_TIME_BINDING');
 assert(Object.hasOwn(roles,record.role),'SCOPED_ROLE');exact(record.value,roles[record.role].join(' '));
 assert(jhash(original)===record.sourceDigest,'SCOPED_JSON_DIGEST');
 const baseNodes=verifyEvidenceGraph(baseGraph),nodes=verifyEvidenceGraph(graph);
 assert(graph.cutoff===baseGraph.cutoff&&jhash(graph.events)===jhash(baseGraph.events),'SCOPED_BASE_SCOPE');
 assert(nodes.size===baseNodes.size+1&&!baseNodes.has(record.rootId),'SCOPED_EXTENSION_INVENTORY');
 for(const [id,n] of baseNodes)assert(jhash(nodes.get(id))===jhash(n),'BASE_ROOT_CHANGED');
 const root=nodes.get(record.rootId);assert(root&&root.depends.length>0&&root.depends.every(id=>baseNodes.has(id)),'SCOPED_BASE_DEPENDENCIES');
 const extraEvents=record.role==='INCIDENT_CONDITION'?[record.value.incidentEvent]:['CLASS_RULE','TRANSFER'].includes(record.role)?[record.value.fromEvent]:[];
 for(const id of extraEvents){const e=baseGraph.events.find(e=>e.eventId===id);assert(e&&root.depends.includes(e.eventRoot),'SCOPED_RELATED_EVENT_ROOT');if(record.horseId!==null){const r=e.rows.find(r=>r.nativeId===record.horseId);assert(r&&root.depends.includes(r.observations.no.evidenceId),'SCOPED_RELATED_HORSE_ROOT');}}
 const checked=verifyScopedRecord(record,graph,original);assert(!isVerifiedScopedEye(checked),'NO_SCOPED_AUTHORITY');
 const body={schema:'WORK40_SCOPED_CANDIDATE_1',rawSha256:source.rawSha256,sourceDigest:record.sourceDigest,rootId:record.rootId,baseGraphDigest:jhash(baseGraph),source,record:checked,holds:['ORIGINAL_PROVIDER_AUTHENTICITY_AND_RIGHTS_REQUIRED','INDEPENDENT_REVIEW_REQUIRED','SCOPED_RELEASE_NOT_INSTALLED'],formalAdmission:false,publicationAllowed:false,persistenceAllowed:false,analysisAllowed:false};return {...body,digest:jhash(body)};
}

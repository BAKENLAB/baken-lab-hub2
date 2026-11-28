// Signature primitives for future independently reviewed releases.
// No trusted authority keys are installed. This module never opens a data gate.
import assert from 'node:assert/strict';
import {createPublicKey,createHash,verify} from 'node:crypto';
import {epochMicros} from './exact-time.mjs';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const shape=(x,keys)=>assert(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===keys.split(' ').sort().join('|'),'ATTESTATION_SCHEMA');
const sha=b=>createHash('sha256').update(b).digest('hex');
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
export const trustRegistry=null; // Actual independently reviewed immutable registry is absent.
export const limitedRelease=null;
export const formalAdoption=null;
const phases={
 LIMITED_PRIVATE_DIAGNOSTIC:['SOURCE_RIGHTS','MAIN_RESEARCH_ADMISSION','INDEPENDENT_CODE_REVIEW','ENVIRONMENT_SUPERVISOR'],
 FORMAL_ADOPTION:['SOURCE_RIGHTS','MAIN_FORMAL_ACCEPTANCE','INDEPENDENT_ACTUAL_OUTPUT_REVIEW','USER_STAGE2_AND_DEPLOYMENT_APPROVAL','ENVIRONMENT_SUPERVISOR']
};
export function validateAttestationPayload(p,phase,now){
 shape(p,'schema phase releaseId sessionId issuedAt expiresAt codeLockDigest producerDigest consumerDigest inputScopes sourceRightsDigest mainDecisionDigest independentReviewDigest environmentDigest supervisorMeasurementDigest outputPolicyDigest stage2PolicyDigest actualOutputReviewDigest priorLimitedReleaseDigest');
 assert(p.schema==='REBORN2_SIGNED_EXECUTION_ATTESTATION_1'&&p.phase===phase&&Object.hasOwn(phases,phase),'ATTESTATION_PHASE');
 for(const k of ['releaseId','sessionId','codeLockDigest','producerDigest','consumerDigest','sourceRightsDigest','mainDecisionDigest','independentReviewDigest','environmentDigest','supervisorMeasurementDigest','outputPolicyDigest'])assert(hex(p[k]),'ATTESTATION_PIN:'+k);
 assert(Array.isArray(p.inputScopes)&&p.inputScopes.length>0,'ATTESTATION_SCOPE');
 const seen=new Set();
 for(const s of p.inputScopes){shape(s,'eventId canonicalSupplyDigest integrationDigest serializedSupplyDigest');assert(typeof s.eventId==='string'&&/^(JRA|NAR)-\d{2}-\d{8}-\d{2}$/.test(s.eventId)&&!seen.has(s.eventId),'ATTESTATION_EVENT');seen.add(s.eventId);for(const k of ['canonicalSupplyDigest','integrationDigest','serializedSupplyDigest'])assert(hex(s[k]),'ATTESTATION_INPUT_PIN');}
 const i=epochMicros(p.issuedAt),e=epochMicros(p.expiresAt),n=epochMicros(now);assert(i!==null&&e!==null&&n!==null&&i<=n&&n<e&&e-i<=3600000000n,'ATTESTATION_VALIDITY');
 if(phase==='LIMITED_PRIVATE_DIAGNOSTIC')assert(p.stage2PolicyDigest===null&&p.actualOutputReviewDigest===null&&p.priorLimitedReleaseDigest===null,'LIMITED_NOT_FORMAL');
 else for(const k of ['stage2PolicyDigest','actualOutputReviewDigest','priorLimitedReleaseDigest'])assert(hex(p[k]),'FORMAL_PREREQUISITE:'+k);
 return true;
}
// Pure verification only. A verified signature is not an authorization:
// trust anchors, measurement, session consumption and actual scope must be
// supplied by a future independently installed supervisor, not a caller.
export function verifyDetachedEd25519(payloadBytes,signatureBase64,spkiPem,expectedFingerprint){
 assert(Buffer.isBuffer(payloadBytes)&&hex(expectedFingerprint),'SIGNATURE_INPUT');
 assert(typeof signatureBase64==='string'&&/^[A-Za-z0-9+/]{86}==$/.test(signatureBase64),'SIGNATURE_ENCODING');
 const signature=Buffer.from(signatureBase64,'base64');assert(signature.length===64&&signature.toString('base64')===signatureBase64,'SIGNATURE_CANONICAL');
 const key=createPublicKey(spkiPem);assert(key.asymmetricKeyType==='ed25519','KEY_TYPE');
 assert(sha(key.export({type:'spki',format:'der'}))===expectedFingerprint,'KEY_PIN');
 assert(verify(null,payloadBytes,key,signature),'SIGNATURE_INVALID');return true;
}
export function verifyLimitedReleaseEnvelope(envelope,measuredSession,now){
 assert(trustRegistry!==null&&limitedRelease!==null,'INDEPENDENT_TRUST_AND_LIMITED_RELEASE_NOT_INSTALLED');
 shape(envelope,'payload signatures');const p=envelope.payload;
 validateAttestationPayload(p,'LIMITED_PRIVATE_DIAGNOSTIC',now);
 assert(sha(Buffer.from(canon(p)))===limitedRelease.payloadDigest,'RELEASE_PAYLOAD_PIN');
 assert(p.sessionId===measuredSession.sessionId&&p.supervisorMeasurementDigest===measuredSession.digest,'MEASURED_SESSION_PIN');
 assert(p.codeLockDigest===limitedRelease.codeLockDigest&&p.outputPolicyDigest===limitedRelease.outputPolicyDigest,'RELEASE_POLICY_PIN');
 assert(Array.isArray(envelope.signatures)&&envelope.signatures.length===phases.LIMITED_PRIVATE_DIAGNOSTIC.length,'SIGNATURE_ROLES');
 const roles=new Set(),keys=new Set(),bytes=Buffer.from(canon(p));
 for(const s of envelope.signatures){shape(s,'role signature');assert(phases.LIMITED_PRIVATE_DIAGNOSTIC.includes(s.role)&&!roles.has(s.role),'SIGNATURE_ROLE');roles.add(s.role);
  const key=trustRegistry[s.role];assert(key&&!keys.has(key.fingerprint),'INDEPENDENT_KEY_PIN');keys.add(key.fingerprint);
  verifyDetachedEd25519(bytes,s.signature,key.pem,key.fingerprint);
 }
 // A caller can fabricate measuredSession. It is not a trusted live
 // supervisor channel and cannot consume a one-use session atomically.
 throw Error('LIVE_SUPERVISOR_CUSTODY_AND_ONE_USE_SESSION_NOT_INSTALLED');
}

// Formal acceptance has a different signature quorum and must reference
// independently reviewed real results from a legitimate limited release.
// This function does not grant publication or deployment permissions.
export function verifyFormalAdoptionEnvelope(envelope,now){
 assert(trustRegistry!==null&&formalAdoption!==null,'INDEPENDENT_FORMAL_ADOPTION_NOT_INSTALLED');
 shape(envelope,'payload signatures');const p=envelope.payload;
 validateAttestationPayload(p,'FORMAL_ADOPTION',now);
 const bytes=Buffer.from(canon(p));
 assert(sha(bytes)===formalAdoption.payloadDigest&&p.actualOutputReviewDigest===formalAdoption.actualOutputReviewDigest&&p.priorLimitedReleaseDigest===formalAdoption.priorLimitedReleaseDigest&&p.stage2PolicyDigest===formalAdoption.stage2PolicyDigest,'FORMAL_REVIEW_PIN');
 assert(Array.isArray(envelope.signatures)&&envelope.signatures.length===phases.FORMAL_ADOPTION.length,'FORMAL_SIGNATURE_ROLES');
 const roles=new Set(),keys=new Set();
 for(const s of envelope.signatures){shape(s,'role signature');assert(phases.FORMAL_ADOPTION.includes(s.role)&&!roles.has(s.role),'FORMAL_SIGNATURE_ROLE');roles.add(s.role);const key=trustRegistry[s.role];assert(key&&!keys.has(key.fingerprint),'FORMAL_INDEPENDENT_KEY_PIN');keys.add(key.fingerprint);verifyDetachedEd25519(bytes,s.signature,key.pem,key.fingerprint);}
 throw Error('FORMAL_ADOPTION_SUPERVISOR_AND_STAGE8_APPROVAL_NOT_INSTALLED');
}

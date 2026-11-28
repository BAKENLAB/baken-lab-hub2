// Codex17: Work32 exact envelope preflight, not NORMAL admission.
// Native Node, in the existing authorized source runtime only. No file writes,
// network, raw packet output, publication, persistence, or authorization changes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=x=>createHash('sha256').update(x).digest('hex');
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const expected=[
  {
    "scope": "佐賀 5R 2026-11-28",
    "schema": "REBORN2_STAGE1_STORED_FACT_SUPPLY_1",
    "cutoff": "2026-11-28T14:55:00+09:00",
    "post": "2026-11-28T17:00:00+09:00",
    "subjects": 7,
    "histories": 34,
    "archiveEvents": 10,
    "archiveBoundRows": 24,
    "archiveUnboundRows": 79,
    "archiveSourceHeldRows": 0,
    "historyFacts": 454,
    "archiveFacts": 1500,
    "currentFacts": 63,
    "exactNew": 15,
    "exactCorroborated": 60,
    "extraExact": 0,
    "extraCorroborated": 0,
    "conflicts": 1,
    "commonHeld": 0,
    "cancelled": 1,
    "peerRows": 22,
    "localLaps": 1,
    "referenceRows": 8,
    "referenceRelations": 27,
    "scopedReferences": 2,
    "itemSlots": 805,
    "runSlots": 3910,
    "packetCanonicalDigest": "b06bd7062bde3938310e041a9c433d0ae9f1b15e795264ab796108d97239d52b",
    "integrateTargetDigest": "845bceea5e0f8207a658194f0bdfb4f626a7d57f677caf31f2b79bbea5788bb1",
    "serializedBytes": 1456049,
    "serializedSHA256": "c894362d23d57014d6152c9d23557296f61e2a1b5f9c09661c8b1ac89e686682"
  },
  {
    "scope": "佐賀 8R 2026-11-22",
    "schema": "REBORN2_STAGE1_STORED_FACT_SUPPLY_1",
    "cutoff": "2026-11-22T07:16:53.433Z",
    "post": "2026-11-22T10:10:00Z",
    "subjects": 12,
    "histories": 29,
    "archiveEvents": 12,
    "archiveBoundRows": 12,
    "archiveUnboundRows": 87,
    "archiveSourceHeldRows": 0,
    "historyFacts": 162,
    "archiveFacts": 770,
    "currentFacts": 12,
    "exactNew": 18,
    "exactCorroborated": 0,
    "extraExact": 24,
    "extraCorroborated": 0,
    "conflicts": 0,
    "commonHeld": 0,
    "cancelled": 0,
    "peerRows": 13,
    "localLaps": 1,
    "referenceRows": 3,
    "referenceRelations": 3,
    "scopedReferences": 2,
    "itemSlots": 1380,
    "runSlots": 3335,
    "packetCanonicalDigest": "4eae3630627a69942bd99892ab0ff0c0c48dfe3a7697b7914f5a739fb82249a1",
    "integrateTargetDigest": "c6027c128c95a888596925e338745200400d398648ae419e2fe398baca2985b4",
    "serializedBytes": 810485,
    "serializedSHA256": "f2cdca86753e90e9d3c6f229cee5069728ec622b55887befbb8b5a8de644ce24"
  },
  {
    "scope": "東京 9R 2026-11-23",
    "schema": "REBORN2_STAGE1_STORED_FACT_SUPPLY_1",
    "cutoff": "2026-11-23T05:19:59.999Z",
    "post": "2026-11-23T05:20:00Z",
    "subjects": 12,
    "histories": 48,
    "archiveEvents": 34,
    "archiveBoundRows": 336,
    "archiveUnboundRows": 0,
    "archiveSourceHeldRows": 50,
    "historyFacts": 788,
    "archiveFacts": 2717,
    "currentFacts": 169,
    "exactNew": 0,
    "exactCorroborated": 0,
    "extraExact": 0,
    "extraCorroborated": 0,
    "conflicts": 5,
    "commonHeld": 0,
    "cancelled": 0,
    "peerRows": 0,
    "localLaps": 0,
    "referenceRows": 32,
    "referenceRelations": 0,
    "scopedReferences": 3,
    "itemSlots": 1380,
    "runSlots": 5520,
    "packetCanonicalDigest": "50d83a8d521793656cd65b1a58146225d8d176fba5d90f3222088413e9dd6c5e",
    "integrateTargetDigest": "f483e41437cb0bef18601879227e2f82cdaa4cd156442914a92936cc418c2420",
    "serializedBytes": 3652520,
    "serializedSHA256": "8f89f880ed38f681b86ff7d0e5e3d9b6edb993071a201d3300b036ca03ba92e4"
  }
];
const fields=['packetCanonicalDigest','integrateTargetDigest','serializedSHA256'];
const assertKeys=(x,allowed,required=allowed)=>{assert(x&&typeof x==='object'&&!Array.isArray(x),'OBJECT_REQUIRED');for(const k of Object.keys(x))assert(allowed.includes(k),'UNKNOWN_ENVELOPE_KEY');for(const k of required)assert(Object.hasOwn(x,k),'MISSING_ENVELOPE_KEY');};
export function verifyManifestBytes(bytes){
 assert.equal(sha(bytes),'d40ed3fb98397ebbecdd6bdd0745d0efdf96c575c398036b486be0369980bc73','WORK32_MANIFEST_BYTE_PIN');
 const m=JSON.parse(bytes.toString());assert.equal(m.schema,'WORK32_SUPPLEMENT_INSPECTION_1');assert.equal(m.manifests.length,3);
 const all=new Set();for(const [i,p] of expected.entries()){
  const z=m.manifests[i];for(const k of Object.keys(p))assert.deepEqual(z[k],p[k],'MANIFEST_FIELD:'+k);
  for(const k of fields){assert(/^[a-f0-9]{64}$/.test(z[k])&&!all.has(z[k]),'HASH_DOMAIN_COLLISION');all.add(z[k]);}
  for(const k of ['formalAdmission','publicationAllowed','persistenceAllowed'])assert.equal(z[k],false);
  assert.equal(z.transfer,'NOT_AUTHORIZED_BY_PACKET_FLAGS');
 }
 return {scopes:3,domains:all.size,subjects:expected.reduce((n,x)=>n+x.subjects,0),itemSlots:expected.reduce((n,x)=>n+x.itemSlots,0),authority:'MANIFEST_ONLY_NOT_FACT_ADMISSION'};
}
const before=(v,c)=>typeof v==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(v)&&Number.isFinite(Date.parse(v))&&Date.parse(v)<=c;
const checkCount=(a,b,k)=>assert.equal(a,b,'WORK32_COUNT:'+k);
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
const sourcePlan=Object.freeze({
 target:'TYPED_RACE_SCOPE_NO_OUTCOME',roster:'TYPED_ID_STATUS_NO_DECLARED_COUNT_INFERENCE',
 history:'TYPED_FACT_AND_ROOT_PER_CLAIM',archive:'BOUND_ROWS_ONLY_FOR_INDIVIDUAL_CLAIMS_UNBOUND_HELD',
 local:'HISTORICAL_FINISH_RELATION_SEPARATE_FROM_TACTICAL_CORNER',
 cancelled:'STATUS_ONLY_NO_PERFORMANCE',conflicts:'RETAIN_AND_BLOCK_DEPENDENT_CLAIMS',
 held:'RETAIN_NOT_FACT',current:'TYPED_CURRENT_SCOPE_ONLY',
 reference:'REFERENCE_ONLY_NOT_INDIVIDUAL_ABILITY',sourceContextSupplement:'RETROSPECTIVE_GENERAL_REFERENCE_ONLY',
 individualSupplement:'VERIFY_EXACT_FACT_AND_CORROBORATION_NOT_SECOND_VOTE',
 work32IndividualSupplement:'VERIFY_EXACT_FACT_AND_CORROBORATION_NOT_SECOND_VOTE'
});
export function verifyWork32Envelope(actual){
 // Caller MUST already have permission to process these inputs in this runtime.
 // This function checks identity/integrity only, never grants access.
 assert(actual&&actual.supply&&actual.summary&&Array.isArray(actual.subjectItems)&&Array.isArray(actual.held),'ACTUAL_INTEGRATION_REQUIRED_NOT_RECEIPT');
 const s=actual.supply;
 assertKeys(s,['schema','scope','target','roster','history','archive','local','cancelled','conflicts','held','formalAdmission','publicationAllowed','persistenceAllowed','current','reference','sourceContextSupplement','individualSupplement','work32IndividualSupplement','digest']);
 assert.equal(s.schema,'REBORN2_STAGE1_STORED_FACT_SUPPLY_1');
 assert.equal(s.scope,'PRIVATE_PARTIAL_CANDIDATE_NOT_NATIVE');
 for(const k of ['formalAdmission','publicationAllowed','persistenceAllowed'])assert.equal(s[k],false);
 const p=expected.find(x=>x.packetCanonicalDigest===s.digest);
 assert(p,'WORK32_SUPPLY_CANONICAL_PIN_REQUIRED_NOT_INTEGRATION_OR_SERIALIZATION_HASH');
 const {digest,...body}=s;
 assert.equal(sha(canon(body)),p.packetCanonicalDigest,'SUPPLY_CANONICAL_MISMATCH');
 assert.equal(actual.digest,p.integrateTargetDigest,'INTEGRATION_PIN');
 assert.equal(sha(canon({supply:s,subjectItems:actual.subjectItems,held:actual.held})),p.integrateTargetDigest,'INTEGRATION_CANONICAL_MISMATCH');
 const serialized=JSON.stringify(s);assert.equal(Buffer.byteLength(serialized),p.serializedBytes,'SERIALIZED_LENGTH');
 assert.equal(sha(serialized),p.serializedSHA256,'SERIALIZED_HASH');
 assert.equal(canon(JSON.parse(serialized)),canon(s),'SERIALIZATION_ROUNDTRIP');
 const t=s.target;assertKeys(t,['circuit','raceDate','track','raceNo','cutoff','post','expectedCount','rosterTier'],['circuit','raceDate','track','raceNo','cutoff','post','expectedCount']);
 assert.equal(actual.summary.scope,p.scope);assert.equal(t.track+' '+t.raceNo+'R '+t.raceDate,p.scope);
 assert.equal(t.cutoff,p.cutoff);assert.equal(t.post,p.post);assert(before(t.cutoff,Date.parse(t.post))&&Date.parse(t.cutoff)<Date.parse(t.post));
 assert.equal(t.circuit,p.scope.startsWith('東京')?'JRA':'LOCAL');
 const cut=Date.parse(t.cutoff),id=t.circuit==='JRA'?/^\d{10}$/:/^\d{11}$/;
 const trackCodes=t.circuit==='JRA'?new Set(['01','02','03','04','05','06','07','08','09','10']):new Set(['10','11','18','19','20','21','22','23','24','27','28','31','32','36']);
 const prior=e=>{const m=/^(JRA|NAR)-(\d{2})-(\d{8})-(\d{2})$/.exec(e??'');return !!(m&&m[1]===(t.circuit==='JRA'?'JRA':'NAR')&&trackCodes.has(m[2])&&m[3]<t.raceDate.replaceAll('-','')&&Number(m[4])>=1&&Number(m[4])<=14);};
 const byNo=new Map();for(const h of s.roster){assertKeys(h,['no','horseId','name','status','identityRoot','tier'],['no','horseId','status','identityRoot']);assert(Number.isInteger(h.no)&&h.no>=1&&h.no<=24&&id.test(h.horseId)&&!byNo.has(h.no)&&!Array.from(byNo.values()).includes(h.horseId),'ROSTER_ID');assert(['ACTIVE','UNKNOWN','CANCELLED','EXCLUDED'].includes(h.status),'ROSTER_STATUS');assert(before(h.identityRoot?.observedAt??h.identityRoot?.availableBy,cut),'IDENTITY_TIME');byNo.set(h.no,h.horseId);}
 checkCount(byNo.size,p.subjects,'subjects');checkCount(t.expectedCount,p.subjects,'expectedCount');
 const fact=f=>{assert(f&&f.value!==null&&f.value!==undefined&&f.value!==''&&typeof f.unit==='string'&&f.unit.length,'FACT_VALUE_OR_UNIT');assert(before(f.root?.observedAt??f.root?.availableBy,cut),'FACT_TIME');};
 const counts={historyFacts:0,archiveFacts:0,currentFacts:0};
 const rows=new Set();for(const h of s.history){assert(prior(h.event)&&byNo.get(h.currentNo)===h.horseId&&Number.isInteger(h.pastNo)&&h.pastNo>=1&&h.pastNo<=24,'HISTORY_ID_EVENT');const k=[h.event,h.horseId,h.pastNo].join('|');assert(!rows.has(k),'DUPLICATE_HISTORY');rows.add(k);for(const [k,f] of Object.entries(h.facts)){assert(!k.startsWith('current_'),'CURRENT_IN_HISTORY');fact(f);counts.historyFacts++;}}
 checkCount(s.history.length,p.histories,'histories');
 const events=new Set();for(const e of s.archive){assert(prior(e.event)&&!events.has(e.event)&&e.recordedFullFinishField===false&&e.explicitStarterClassification===false,'ARCHIVE_BOUNDARY');events.add(e.event);const past=new Set();for(const r of [...e.rows,...e.unboundRows]){assert(r.event===e.event&&Number.isInteger(r.pastNo)&&r.pastNo>=1&&r.pastNo<=24&&!past.has(r.pastNo),'ARCHIVE_ROW_BOUNDARY');past.add(r.pastNo);if(e.rows.includes(r))assert(id.test(r.horseId),'ARCHIVE_BOUND_ID');else assert(r.horseId===null||r.horseId===undefined,'UNBOUND_ID');for(const f of Object.values(r.facts)){fact(f);counts.archiveFacts++;}}}
 checkCount(events.size,p.archiveEvents,'archiveEvents');checkCount(sum(s.archive,e=>e.rows.length),p.archiveBoundRows,'archiveBoundRows');checkCount(sum(s.archive,e=>e.unboundRows.length),p.archiveUnboundRows,'archiveUnboundRows');
 checkCount(s.reference.archiveAudit?.heldRows.length??0,p.archiveSourceHeldRows,'archiveSourceHeldRows');
 assert.equal(s.current.schema,'STAGE1_CURRENT_CONTEXT_CANDIDATE_1');assert.equal(s.current.formal,false);const current=new Set();for(const h of s.current.byHorse){assert(byNo.get(h.no)===h.horseId&&!current.has(h.no),'CURRENT_OWNER');current.add(h.no);for(const [k,f] of Object.entries(h.facts)){assert(k.startsWith('current_'));assert(f.scope==='CURRENT_RACE'&&f.horseId===null||f.scope==='CURRENT_RUNNER'&&f.horseId===h.horseId,'CURRENT_FACT_SCOPE');assert(f.target&&['circuit','raceDate','track','raceNo'].every(k=>f.target[k]===t[k]),'CURRENT_FACT_TARGET');fact(f);counts.currentFacts++;}}
 checkCount(current.size,p.subjects,'currentSubjects');
 assert.equal(s.reference.schema,'STAGE1_REFERENCE_CANDIDATE_1');assert.equal(s.reference.formal,false);assert.equal(s.sourceContextSupplement.schema,'WORK30_SCOPED_REFERENCE_1');assert.equal(s.sourceContextSupplement.formal,false);
 checkCount(s.reference.rows.length,p.referenceRows,'referenceRows');checkCount(s.reference.relations.length,p.referenceRelations,'referenceRelations');checkCount(s.sourceContextSupplement.references.length,p.scopedReferences,'scopedReferences');
 for(const [layer,n,c] of [[s.individualSupplement,p.exactNew,p.exactCorroborated],[s.work32IndividualSupplement,p.extraExact,p.extraCorroborated]]){
  assert.equal(layer.schema,'WORK31_STORED_RESULT_WITNESS_1');assert.equal(layer.formal,false);assert.equal(layer.heldAfterIntegration.length,0);checkCount(layer.acceptedNewFields.length,n,'new');checkCount(layer.corroborated.length,c,'corroborated');
  for(const x of [...layer.acceptedNewFields,...layer.corroborated]){
   assertKeys(x,['event','pastNo','no','horseId','key']);const h=s.history.find(h=>h.event===x.event&&h.pastNo===x.pastNo&&h.horseId===x.horseId&&h.currentNo===x.no);
   const a=s.archive.find(a=>a.event===x.event)?.rows.find(r=>r.pastNo===x.pastNo&&r.horseId===x.horseId);assert(h&&a,'INDIVIDUAL_WITNESS_ROW');const from=a.facts[x.key],to=h.facts[x.key];assert(from&&to,'INDIVIDUAL_FACT');assert.equal(canon([from.value,from.unit]),canon([to.value,to.unit]),'INDIVIDUAL_VALUE_UNIT');assert(canon(from.root)===canon(to.root)||(to.corroboratingRoots??[]).some(r=>canon(r)===canon(from.root)),'INDIVIDUAL_ROOT_CLOSURE');assert.equal(from.root.sourceTable,'public.official_results');assert.equal(from.root.identityBasis,'EXISTING_ID_EVENT_PASTNO_AND_NAME_WITNESS');assert.equal(from.root.event,x.event);assert.equal(from.root.pastNo,x.pastNo);fact(from);fact(to);
  }
 }
 for(const [k,v] of Object.entries(counts))checkCount(v,p[k],k);
 for(const [k,v] of Object.entries({peerRows:s.local?.peers.length??0,localLaps:s.local?.laps.length??0,conflicts:s.conflicts.length,cancelled:s.cancelled.length,commonHeld:actual.held.length,itemSlots:actual.subjectItems.length,runSlots:actual.index.rows.length}))checkCount(v,p[k],k);
 // Envelope validation is NOT a recursive semantic allowlist. Until exact
 // Work32 field/root/held/reference schemas are inspected in the authorized
 // runtime, no branch is permitted to enter NORMAL via this function.
 return {scope:p.scope,integrity:'EXACT_THREE_DOMAINS_VERIFIED',counts,branchPlan:{...sourcePlan},formalAdmission:false,publicationAllowed:false,persistenceAllowed:false,normalAdmission:'HELD_TYPED_PROJECTION_AND_RIGHTS_REVIEW_REQUIRED'};
}
export function prepareWork32Connection(actual){
 const receipt=verifyWork32Envelope(actual);
 // Intentionally no engine call or raw/derived row output. This is an
 // inert same-runtime preflight; no boolean, digest or manifest can
 // substitute for the separate source-use and NORMAL admission decision.
 return {...receipt,execution:'NOT_EXECUTED',reason:'WORK32_FULL_TYPED_ADMISSION_AND_APPLICABLE_RIGHTS_UNRESOLVED'};
}

// Work36: read-only evidence boundary. No acquisition, score, permission promotion or export.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=x=>createHash('sha256').update(x).digest('hex');
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const tm=x=>typeof x==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(x)&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
const before=(at,t)=>tm(at)!==null&&tm(t.cutoff)!==null&&tm(t.post)!==null&&tm(at)<=tm(t.cutoff)&&tm(t.cutoff)<tm(t.post);
const num=n=>Number.isInteger(n)&&n>0&&n<=24;
const snapshots={'2026-11-28|5':['c66d8b6a-fd27-407b-b750-6650d5ab4269','67d5ae4a8c358e4c53c19ac24711b8b5b1fbee3e2609ce946583875aaa6c03f2'],'2026-11-22|8':['f2274744-6506-49a3-9c85-329ca55c9cac','bef1927a54cb6c13b40472c381a0e0c1539d89ffb6b75104fc800f58921f48eb']};
const projectionPin='5c0f4e80a77fce8114db5c5a5a68833a0f70459164e721fb8d1720b1670f7916';
export function localProfileID(ref){
 if(typeof ref!=='string'||!ref.startsWith('https://www.keiba.go.jp/'))return null;
 let u;try{u=new URL(ref)}catch{return null}
 const k='k_lineageLoginCode',a='k_activeCode';if(u.origin!=='https://www.keiba.go.jp'||u.username||u.password||u.hash||u.pathname!=='/KeibaWeb/DataRoom/HorseMarkInfo'||u.searchParams.getAll(k).length!==1||u.searchParams.getAll(a).length>1||[...u.searchParams.keys()].some(x=>x!==k&&x!==a))return null;
 const id=u.searchParams.get(k);return /^\d{11}$/.test(id??'')?id:null;
}
// A DOM diagnostic is a structured observation, not raw-page authentication.
// Do not treat row_owned_profile_link=true, an arbitrary URL or name-only match as proof.
export function inspectDomCard(d,t){
 const held=[],facts=[];const hold=reason=>({facts:[],held:[reason],identityReady:false,formalAnalysisReady:false});
 if(!d||d.ok!==true||d.diagnostic_only!==true||!Array.isArray(d.runners)||t.circuit!=='LOCAL'||!before(d.fetched_at,t))return hold('SOURCE_OR_PRESTART_TIME_HELD');
 let u;try{u=new URL(d.url)}catch{return hold('SOURCE_URL_HELD')}
 if(u.origin!=='https://www.keiba.go.jp'||u.pathname!=='/KeibaWeb/TodayRaceInfo/DebaTable'||u.username||u.password||u.hash||u.searchParams.size!==3||u.searchParams.get('k_babaCode')!=='32'||t.track!=='佐賀'||u.searchParams.get('k_raceDate')!==t.raceDate.replaceAll('-','/')||u.searchParams.get('k_raceNo')!==String(t.raceNo)||d.race_date!==t.raceDate||d.track!==t.track||d.race_no!==t.raceNo)return hold('EVENT_SCOPE_HELD');
 const header=String(d.race_header_text??'').normalize('NFKC').replace(/\s/g,'');const [y,m,day]=t.raceDate.split('-').map(Number);if(!new RegExp(y+'年0?'+m+'月0?'+day+'日').test(header)||!header.includes(t.track)||!new RegExp('第0?'+t.raceNo+'競走').test(header))return hold('HEADER_HELD');
 const seenNo=new Set(),seenRow=new Set(),seenId=new Set();
 for(const r of d.runners){const n=r.horse_no,name=r.horse_name,links=r.horse_cell_links;if(!num(n)||typeof name!=='string'||!name||!Number.isInteger(r.row_index)||r.row_index<0||!Number.isInteger(r.horse_cell_index)||r.horse_cell_index<0||!Array.isArray(links)||seenNo.has(n)||seenRow.has(r.row_index))return hold('ROW_SCOPE_OR_DUPLICATE_HELD');seenNo.add(n);seenRow.add(r.row_index);
  const candidates=links.filter(l=>l.text===name&&localProfileID(l.href));if(candidates.length!==1){held.push({no:n,reason:'ROW_CELL_PROFILE_LINK_HELD'});continue;}const ref=candidates[0].href,id=localProfileID(ref);if(seenId.has(id))return hold('DUPLICATE_ID_HELD');seenId.add(id);
  facts.push({no:n,horseId:id,name,profileRef:ref,root:{sourceRef:d.url,observedAt:d.fetched_at,rowIndex:r.row_index,horseCellIndex:r.horse_cell_index,sourceKind:'REPORTED_DOM_CELL_LINK_NOT_RAW_AUTHENTICATED'},status:'UNKNOWN',statusHold:'DECLARED_STATUS_AND_CORRECTION_CHAIN_NOT_PROVEN'});
 }
 // Neither the diagnostic count nor an implicit ACTIVE is the official declaration/correction stream.
 return {facts,held:[...held,'INDEPENDENT_DECLARED_ROSTER_AND_STATUS_CHAIN_REQUIRED'],identityReady:facts.length>0&&facts.length===d.runners.length,formalAnalysisReady:false};
}
export function safeWork35Local(packet){
 if(packet?.schema!=='REBORN2_NAR_HISTORICAL_MATERIAL_1')throw Error('SCHEMA');
 return {schema:'WORK36_HISTORICAL_GATE_1',identityReady:false,formalAnalysisReady:false,formalAdmission:false,held:['ROW_OWNED_SOURCE_VALIDATION_REQUIRED','INDEPENDENT_STARTER_DENOMINATOR_REQUIRED','SOURCE_USE_PERMISSION_REQUIRED','FORMAL_ADMISSION_REQUIRED'],inputReportedReady:packet.formal_analysis_ready===true};
}
// Only exact retained projection: this establishes reference consistency, not raw DOM ownership.
export function localRefs(s,projection){
 assert.equal(sha(projection),projectionPin);const t=s.target, pin=snapshots[t.raceDate+'|'+t.raceNo];assert(t.circuit==='LOCAL'&&t.track==='佐賀'&&pin);
 const found=new Map(),holds=[];
 for(const line of projection.trimEnd().split('\n')){const a=line.split('\t');assert.equal(a.length,9);const [snapshot,digest,no,ref,name,method,count,earliest,latest]=a;if(snapshot!==pin[0])continue;assert.equal(digest,pin[1]);assert.equal(method,'OFFICIAL_HORSE_REF');const id=localProfileID(ref);const n=+no,h=s.roster.find(x=>x.no===n);assert(id&&num(n)&&h&&h.horseId===id&&h.name===name&&!found.has(n)&&before(earliest,t)&&before(latest,t)&&tm(earliest)<=tm(latest)&&Number.isInteger(+count)&&+count>0);
  found.set(n,{no:n,horseId:id,name,profileRef:ref,unit:'NAR_NATIVE_ID_REFERENCE',root:{snapshot,digest,projectionSha:projectionPin,observedFrom:earliest,observedAt:latest,count:+count,sourceTable:'private.lab_preclaim_evidence_snapshots_v1',method},tier:'STORED_PROFILE_REFERENCE_MATCH_NOT_RAW_CELL_PROOF'});
 }
 assert.equal(new Set([...found.values()].map(x=>x.horseId)).size,found.size);
 for(const h of s.roster)holds.push({no:h.no,reason:found.has(h.no)?'RAW_HORSE_CELL_OWNERSHIP_UNVERIFIED':'NO_RETAINED_PROFILE_REFERENCE'});
 return {records:[...found.values()],holds,identityReferenceReady:found.size===s.roster.length,rawCellIdentityReady:false,formalAnalysisReady:false};
}
// Reviewed PDF values are retrospective. No new native ID or current availability claim.
export function comparePdf(s,review){
 const event='JRA-08-20251102-07',t=s.target;assert(t.circuit==='JRA'&&t.raceDate==='2026-11-23'&&t.track==='東京'&&t.raceNo===9);
 assert(review.sourceUrl==='https://www.jra.go.jp/datafile/seiseki/report/2025/2025-3kyoto11.pdf'&&review.page===4&&review.event===event&&review.reportedStarters===16&&review.reviewedAtDate>t.raceDate);
 assert.deepEqual(review.labels,[1,2,3,4]);assert(review.rows.length===review.reportedStarters&&new Set(review.rows.map(x=>x.no)).size===16&&new Set(review.rows.map(x=>x.finish)).size===16);
 assert(Array.isArray(review.groupRows)&&review.groupRows.length===4);let memberships=0;for(const [i,g] of review.groupRows.entries()){assert.equal(g.label,review.labels[i]);assert(typeof g.raw==='string'&&/^[0-9(),=\-・]+$/.test(g.raw));const members=[...g.raw.matchAll(/\d+/g)].map(x=>Number(x[0]));assert.equal(members.length,16);assert.equal(new Set(members).size,16);assert(members.every(n=>review.rows.some(r=>r.no===n)));memberships+=members.length;}
 const a=s.archive.find(a=>a.event===event);assert(a&&a.rows.length===16&&new Set(a.rows.map(r=>r.horseId)).size===16);let finish=0,clock=0,status=0;const held=[];
 for(const r of review.rows){assert(num(r.no)&&num(r.finish)&&Number.isFinite(r.clock)&&r.clock>0&&r.status==='FINISHED');const x=a.rows.find(x=>x.pastNo===r.no);assert(x&&/^\d{10}$/.test(x.horseId));if(x.facts.finish?.unit==='ordinal'&&x.facts.finish.value===r.finish)finish++;else held.push({no:r.no,key:'finish'});if(x.facts.clock?.unit==='s'&&x.facts.clock.value===r.clock)clock++;else held.push({no:r.no,key:'clock'});if(x.status===r.status)status++;else held.push({no:r.no,key:'status'});}
 return {event,reportedStarters:16,reviewedRows:16,finishMatches:finish,clockMatches:clock,statusMatches:status,labelCount:review.labels.length,reviewedGroupMemberships:memberships,groupSemantics:"SOURCE_NATIVE_LITERAL_NOT_EXACT_ORDINAL",held,source:{url:review.sourceUrl,page:review.page,reviewedAtDate:review.reviewedAtDate,tier:'RETROSPECTIVE_RENDERED_PAGE_REVIEW_NOT_VERIFIED_BYTE_CAPTURE'},rawCellIdentityReady:false,formalAnalysisReady:false,exactIndividualCheckpointPositionsAdded:0};
}
export function inspectBoundary(actual,projection,review){const s=actual.supply,{digest,...body}=s;assert.equal(sha(canon(body)),digest);assert.equal(sha(canon({supply:s,subjectItems:actual.subjectItems,held:actual.held})),actual.digest);assert.equal(s.schema,'REBORN2_STAGE1_STORED_FACT_SUPPLY_1');for(const k of ['formalAdmission','publicationAllowed','persistenceAllowed'])assert.equal(s[k],false);
 const l=s.target.circuit==='LOCAL'?localRefs(s,projection):null,j=s.target.circuit==='JRA'?comparePdf(s,review):null;
 // The adapter is invoked on the real Work33 packet. Observations live in a separate in-memory diagnostic envelope.
 // Never add late PDF observations to the original prestart evidence or change permission flags.
 const envelope={schema:'WORK36_DIAGNOSTIC_ENVELOPE_1',baseSupplyCanonicalDigest:digest,baseIntegrationDigest:actual.digest,baseSerializedSha256:sha(JSON.stringify(s)),target:s.target,identityReferences:l,pdfReview:j,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false,analysisInvoked:false,holds:['RAW_SOURCE_AUTHENTICATION_PENDING','SOURCE_USE_PERMISSION_PENDING','PRESTART_DECLARATION_AND_CORRECTION_CHAIN_PENDING','CODEx_CONSUMER_ADMISSION_PENDING']};
 const out={scope:actual.summary.scope,baseSupplyCanonicalDigest:digest,diagnosticDigest:sha(canon(envelope)),referenceMatches:l?.records.length??0,referenceWitnessCount:l?.records.reduce((n,r)=>n+r.root.count,0)??0,rawCellHolds:l?.holds.length??0,identityReferenceReady:l?.identityReferenceReady??false,rawCellIdentityReady:false,formalAnalysisReady:false,pdf:j,roster:s.roster.length,unknownCurrentStatuses:s.roster.filter(h=>h.status==='UNKNOWN').length,independentCurrentRosterReady:false,newFormalFacts:0,analysisInvoked:false};
 return out;
}

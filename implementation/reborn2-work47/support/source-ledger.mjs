// Held-only proposal. Existing NORMAL graph and release are unchanged.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyEvidenceGraph} from './consumer/work33-graph-guard.mjs';
import {epochMicros} from './consumer/exact-time.mjs';
import {eventDate,closure,relationRequest} from './relation-boundary.mjs';
import {definitions,convertEventLiteral,countRelations,validProposedSourceValue} from './source-types.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex'),dig=x=>hash(JSON.stringify(x));
const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),uniq=a=>[...new Set(a)].sort();
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const flags={analysisAllowed:false,formalAdmission:false,publicationAllowed:false,persistenceAllowed:false};
const keys=['surfaceLiteral','distanceM','goingLiteral','directionLiteral','classLiteral'];
const issued=new WeakMap();
const t=s=>{const n=epochMicros(s);assert(n!==null&&!/[\r\n]/.test(s),'SOURCE_TIME');return n;};
const id=(e,h)=>typeof h==='string'&&(e.startsWith('JRA-')?/^\d{10}$/:/^\d{11}$/).test(h);
const text=x=>typeof x==='string'&&x.length>0&&x.length<=8192;
export function verifyLiteralSlice(raw,{rawSha256,startByte,endByte,literal}){
 assert(Buffer.isBuffer(raw)&&raw.length>0&&raw.length<=8000000&&hex(rawSha256)&&hash(raw)===rawSha256,'ORIGINAL_BYTES');
 assert(Number.isSafeInteger(startByte)&&Number.isSafeInteger(endByte)&&startByte>=0&&endByte>startByte&&endByte<=raw.length,'SOURCE_SPAN');
 // Only literal UTF-8 text fragments. No claim of DOM/PDF semantics.
 const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});decoder.decode(raw);
 assert(decoder.decode(raw.subarray(startByte,endByte))===literal,'SOURCE_LITERAL_SPAN');return true;
}
// Explicit source map proposal: source field labels/semantics are caller observations, not approved mappings.
// Source roots are held proposal nodes, NEVER DIAGNOSTIC_SOURCE_FIELD or accepted NORMAL facts.
export function prepareEventMaterial({raw,trace},cutoff){
 assert(trace&&trace.format==='UTF8_LITERAL_TEXT'&&trace.mappingState==='UNREVIEWED_PROPOSAL','SOURCE_MAPPING_HOLD');
 assert(Buffer.isBuffer(raw),'RAW_BYTES_REQUIRED');const r=structuredClone(trace),b=Buffer.from(raw);verifyLiteralSlice(b,r);
 verifyLiteralSlice(b,{rawSha256:r.rawSha256,startByte:r.labelStartByte,endByte:r.labelEndByte,literal:r.sourceField});
 const date=eventDate(r.eventId);assert(r.issuer===r.eventId.split('-')[0]&&r.owner===null&&text(r.sourceField)&&text(r.sourceLocator)&&text(r.sourceRef),'EVENT_SOURCE_OWNER');
 const url=new URL(r.sourceRef);assert(url.protocol==='https:'&&!url.username&&!url.password,'SOURCE_URL');
 assert(['TARGET_CARD','HISTORICAL_RESULT','CLASS_RULE'].includes(r.sourceRole),'SOURCE_ROLE');
 assert(r.field==='classRuleLiteral'?(r.sourceRole==='CLASS_RULE'):r.sourceRole!=='CLASS_RULE','RULE_ROLE');
 if(r.sourceRole==='TARGET_CARD')assert(!['starterCount','classifiedFinisherCount','physicalFinisherCount'].includes(r.field),'TARGET_OUTCOME_FIELD');
 if(r.sourceRole==='HISTORICAL_RESULT')assert(r.field!=='plannedStarterCount','PLANNED_COUNT_NOT_RESULT');
 const c=t(cutoff),a=t(r.observedAt);if(r.sourceRole==='HISTORICAL_RESULT')assert(a>=t(date+'T00:00:00+09:00'),'RESULT_OBSERVED_BEFORE_DATE');assert(Number.isSafeInteger(r.uncertaintyUs)&&r.uncertaintyUs>=0&&a+BigInt(r.uncertaintyUs)<=c,'SOURCE_CAPTURE_CUTOFF');
 const temporal=[];for(const k of ['publishedAt','updatedAt'])if(r[k]===null)temporal.push(k+'_UNKNOWN');else assert(t(r[k])<=a,'SOURCE_LATE_'+k);
 if(r.publishedAt!==null&&r.updatedAt!==null)assert(t(r.publishedAt)<=t(r.updatedAt),'SOURCE_PUBLICATION_ORDER');
 assert(text(r.version)&& (r.previousRawSha256===null||hex(r.previousRawSha256)),'SOURCE_VERSION');
 const material=convertEventLiteral(r);
 let rule=null;if(r.field==='classRuleLiteral'){assert(r.rule&&r.rule.issuer===r.issuer&&text(r.rule.jurisdiction)&&text(r.rule.ruleId)&&text(r.rule.appliesToClass),'RULE_SCOPE');const from=t(r.rule.effectiveFrom),to=t(r.rule.effectiveTo),day=t(date+'T00:00:00+09:00');assert(from<=day&&day+86400000000n<=to,'RULE_EFFECTIVE_WHOLE_DAY');rule=r.rule;}else assert(r.rule===null,'RULE_FIELD_ONLY');
 const source=freeze({kind:'WORK46_HELD_EVENT_SOURCE_1',eventId:r.eventId,owner:null,sourceRole:r.sourceRole,sourceField:r.sourceField,sourceLocator:r.sourceLocator,labelStartByte:r.labelStartByte,labelEndByte:r.labelEndByte,sourceRef:r.sourceRef,format:r.format,rawSha256:r.rawSha256,startByte:r.startByte,endByte:r.endByte,observedAt:r.observedAt,publishedAt:r.publishedAt,updatedAt:r.updatedAt,uncertaintyUs:r.uncertaintyUs,version:r.version,previousRawSha256:r.previousRawSha256,mappingState:r.mappingState,material,rule,temporal});
 return freeze({id:dig(source),source,...flags});
}
export function conflictLedger(entries){const m=new Map();for(const x of entries){assert(text(x.key)&&hex(x.ref),'CONFLICT_ENTRY');const a=m.get(x.key)??[];a.push(x);m.set(x.key,a);}return freeze([...m].filter(([,v])=>new Set(v.map(x=>JSON.stringify(x.value))).size>1).map(([key,alternatives])=>({key,alternatives:structuredClone(alternatives)})));}
export function prepareHeldRaceLedger(graph,inputs){
 assert(graph?.scope==='PRIVATE_REPORTED_FACT_GRAPH_ONLY'&&Array.isArray(inputs)&&inputs.length<=256,'LEDGER_SCOPE');
 const g=freeze(structuredClone(graph)),nodes=verifyEvidenceGraph(g),cut=t(g.cutoff),events=new Map();
 assert(Array.isArray(g.events)&&g.target?.eventId,'LEDGER_EVENTS');for(const e of g.events){assert(!events.has(e.eventId),'DUPLICATE_EVENT');events.set(e.eventId,e);}
 const target=events.get(g.target.eventId);assert(target?.role==='TARGET_CARD','LEDGER_TARGET');const targetDate=eventDate(target.eventId);
 assert(cut>=t(targetDate+'T00:00:00+09:00')&&cut<t(targetDate+'T00:00:00+09:00')+86400000000n,'LEDGER_CUTOFF_DATE');
 const sources=inputs.map(x=>prepareEventMaterial(x,g.cutoff));assert(new Set(sources.map(s=>s.id)).size===sources.length,'DUPLICATE_SOURCE');
 const claims=[],byEvent=new Map(),bindings=[];
 const eventFields=new Set([...Object.keys(definitions),...keys]);
 const claim=(e,owner,k,value,ref)=>claims.push({key:JSON.stringify([e,eventFields.has(k)?null:owner,k]),value,ref});
 for(const n of nodes.values())if(n.kind==='DIAGNOSTIC_OBSERVATION'&&n.payload.state==='REPORTED'){const p=n.payload;claim(p.eventId,p.horseId,p.field,p.value,n.id);}else if(n.kind==='DIAGNOSTIC_SOURCE_FIELD'&&eventFields.has(n.payload.field)){const p=n.payload;claim(p.eventId,p.horseId,p.field,p.root.sourceValue,n.id);}
 for(const s of sources){const p=s.source;assert(events.has(p.eventId),'UNKNOWN_SOURCE_EVENT');const e=events.get(p.eventId);assert(p.sourceRole==='CLASS_RULE'||p.sourceRole===e.role,'SOURCE_EVENT_ROLE');if(p.material.field!=='classRuleLiteral')claim(p.eventId,null,p.material.field,p.material.value,s.id);else claim(p.eventId,null,'classRuleLiteral:'+p.rule.issuer+':'+p.rule.jurisdiction+':'+p.rule.ruleId,p.material.value,s.id);const binding={kind:'WORK46_HELD_EVENT_SOURCE_BINDING_1',eventId:p.eventId,field:p.material.field,owner:null,depends:[e.eventRoot,s.id].sort()};bindings.push(freeze({id:dig(binding),...binding}));const a=byEvent.get(p.eventId)??[];a.push(s);byEvent.set(p.eventId,a);}
 const conflicts=conflictLedger(claims),blocked=new Set(conflicts.map(x=>JSON.parse(x.key)[0])),ledger=[],held=[];
 const roots=(ids)=>[...closure(nodes,uniq(ids))];
 function read(e,r,k,refs){const owner=r?.nativeId??null,o=(r??e).observations?.[k];assert(o?.state==='REPORTED_DIAGNOSTIC_FACT','MISSING_'+k);const n=nodes.get(o.evidenceId);assert(n?.payload.eventId===e.eventId&&n.payload.horseId===owner,'OBS_OWNER');const a=roots([o.evidenceId]);refs.push(...a);
 if(k==='no'){assert(n.kind==='DIAGNOSTIC_ROW_IDENTITY'&&n.payload.horseNo===o.value&&a.some(x=>{const n=nodes.get(x);return n.kind==='DIAGNOSTIC_ROW_SOURCE_IDENTITY'&&n.payload.eventId===e.eventId&&n.payload.horseId===owner&&n.payload.horseNo===o.value;}),'ROW_IDENTITY_DEPENDENCY');}
 else {assert(n.kind==='DIAGNOSTIC_OBSERVATION'&&n.payload.field===k&&eq(n.payload.value,o.value),'OBS_VALUE');const ss=a.map(i=>nodes.get(i)).filter(n=>n.kind==='DIAGNOSTIC_SOURCE_FIELD'&&n.payload.eventId===e.eventId&&n.payload.horseId===owner&&n.payload.field===k);assert(ss.length&&ss.every(n=>k==='cornerPositionsLiteral'||eq(n.payload.root.sourceValue,o.value)),'SOURCE_DEPENDENCY_'+k);}
 return o.value;}
 for(const e of g.events){try{
 const date=eventDate(e.eventId),native=e.nativeRaceIdentity,m=/^(JRA|NAR)-(\d{2})-\d{8}-(\d{2})$/.exec(e.eventId),er=nodes.get(e.eventRoot);assert(native?.nativeId===e.eventId&&native.issuer===m[1]&&native.venueId===m[2]&&native.dateJst===date&&native.raceNo===+m[3]&&er?.kind==='DIAGNOSTIC_EVENT_IDENTITY'&&er.payload.id===e.eventId&&er.payload.role===e.role,'EVENT_IDENTITY');
 assert((e===target&&e.role==='TARGET_CARD')||(e.role==='HISTORICAL_RESULT'&&date<targetDate),'EVENT_TIME_ROLE');assert(!blocked.has(e.eventId),'SAME_EVENT_CONFLICT');
 const refs=roots([e.eventRoot]),s=byEvent.get(e.eventId)??[],group=new Map();for(const x of s){const p=x.source,k=p.material.field;if(p.temporal.length)throw Error('SOURCE_PUBLICATION_UPDATE_UNKNOWN');const a=group.get(k)??[];a.push(x);group.set(k,a);}
 // No latest-version guess: multiple versions of same source require separate approved correction stream.
 for(const a of group.values()){assert(a.every(x=>x.source.previousRawSha256===null),'CORRECTION_CHAIN_UNPROVEN');assert(new Set(a.map(x=>x.source.version)).size<=1,'MULTIPLE_SOURCE_VERSIONS_HELD');}
 const field=k=>{const a=group.get(k);assert(a?.length,'TYPED_SOURCE_MISSING_'+k);assert(a.every(x=>eq(x.source.material.value,a[0].source.material.value)),'TYPED_VALUE_CONFLICT');return a[0].source.material.value;};
 const context=Object.fromEntries(keys.map(k=>[k,k==='classLiteral'?field(k):read(e,null,k,refs)]));
 const rules=group.get('classRuleLiteral')??[];assert(rules.length&&rules.every(x=>x.source.rule.appliesToClass===context.classLiteral&&x.source.rule.issuer===native.issuer),'CLASS_RULE_UNBOUND');
 const counts={};for(const k of Object.keys(definitions).filter(k=>definitions[k][0]==='count'))if(group.has(k))counts[k]=field(k);
 const check=countRelations(counts);assert(!check.conflicts.length,'COUNT_CONFLICT');const declared=field('declaredCount');assert(declared>0&&e.rows.length===declared,'DECLARED_ROSTER_COUNT');
 const rows=[],ids=new Set(),nos=new Set(),ranks=new Set();let actual=0,ranked=0,cancelled=0,excluded=0,planned=0;
 for(const r of e.rows){const rr=[],no=read(e,r,'no',rr),status=read(e,r,'status',rr);assert(id(e.eventId,r.nativeId)&&!ids.has(r.nativeId)&&Number.isSafeInteger(no)&&no>0&&!nos.has(no),'ROW_UNIQUE');ids.add(r.nativeId);nos.add(no);
 const history=e.role==='HISTORICAL_RESULT';assert((history?['FINISHED','DID_NOT_FINISH','DISQUALIFIED','CANCELLED','EXCLUDED']:['ACTIVE','CANCELLED','EXCLUDED']).includes(status),'ROW_STATUS');
 if(status==='CANCELLED')cancelled++;else if(status==='EXCLUDED')excluded++;else if(history)actual++;else planned++;
 let finish=null;if(status==='FINISHED'){finish=read(e,r,'finish',rr);assert(Number.isSafeInteger(finish)&&finish>=1&&finish<=field('starterCount')&&!ranks.has(finish),'RANK_UNIQUE_OR_DOMAIN');ranks.add(finish);ranked++;}else assert(r.observations.finish?.state!=='REPORTED_DIAGNOSTIC_FACT','NONFINISH_OR_TARGET_FINISH');
 for(const k of keys)if(r.observations[k]?.state==='REPORTED_DIAGNOSTIC_FACT')assert(eq(r.observations[k].value,context[k]),'ROW_CONTEXT_CONFLICT');
 let grid=null,positions=null,role=null;if(history&&status==='FINISHED'&&r.observations.cornerPositionsLiteral?.state==='REPORTED_DIAGNOSTIC_FACT'){const v=read(e,r,'cornerPositionsLiteral',rr);assert(typeof v==='string'&&/^\d{1,2}(,\d{1,2}){1,3}$/.test(v),'POSITION_LITERAL');positions=v.split(',').map(Number);assert(positions.every(n=>n>=1&&n<=field('starterCount')),'POSITION_DOMAIN');const ss=roots([r.observations.cornerPositionsLiteral.evidenceId]).map(i=>nodes.get(i)).filter(n=>n.kind==='DIAGNOSTIC_SOURCE_FIELD'&&n.payload.field==='cornerPositionsLiteral'&&n.payload.eventId===e.eventId&&n.payload.horseId===r.nativeId);const ls=ss.filter(n=>n.payload.root.unit==='ordinal_sequence_labeled').map(n=>{const p=JSON.parse(n.payload.root.rowPointer);assert(p.unlabeledCorroboration!==true&&eq(n.payload.root.sourceValue,positions),'POSITION_SOURCE');return p.cornerLabels;});assert(ls.length&&ls.every(l=>Array.isArray(l)&&l.length===positions.length&&l.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=4&&(!i||n>l[i-1]))&&eq(l,ls[0])),'POSITION_LABELS');assert(ss.every(n=>n.payload.root.unit==='corner_labels'?eq(n.payload.root.sourceValue,ls[0]):eq(n.payload.root.sourceValue,positions)),'POSITION_SOURCE_CONFLICT');grid='CORNER:'+ls[0].join(',');role=positions[0]<=3?'FORWARD':'OTHER';}
 refs.push(...rr);rows.push({horse:r.nativeId,no,status,finish,grid,positions,role,refs:uniq(rr)});}
 assert(cancelled===field('cancelledCount')&&excluded===field('excludedCount'),'WITHDRAWAL_COUNTS');
 if(e.role==='HISTORICAL_RESULT')assert(actual>0&&actual===field('starterCount')&&ranked===field('classifiedFinisherCount'),'HISTORICAL_CLASSIFICATION');else assert(planned===field('plannedStarterCount'),'PLANNED_COUNT');
 const grids=uniq(rows.filter(r=>r.grid).map(r=>r.grid));assert(grids.length<=1,'CHECKPOINT_GRID_CONFLICT');const placed=rows.filter(r=>r.positions);for(let i=0;i<(placed[0]?.positions.length??0);i++)assert(new Set(placed.map(r=>r.positions[i])).size===placed.length,'CHECKPOINT_RANK_CONFLICT');
 // This view is private, held and never handed to the Codex issuer. No count inferred.
 ledger.push({event:e.eventId,date,venue:native.venueId,role:e.role,context,counts,declaredCount:declared,starterCount:counts.starterCount??null,count:counts.starterCount??null,starterBound:false,rankBound:false,rows,refs:uniq(refs),typedSourceRefs:uniq([...s.map(x=>x.id),...bindings.filter(x=>x.eventId===e.eventId).map(x=>x.id)]),roleComposition:{observedForward:rows.filter(r=>r.role==='FORWARD').length,observedOther:rows.filter(r=>r.role==='OTHER').length,unclassified:rows.filter(r=>['ACTIVE','FINISHED','DID_NOT_FINISH','DISQUALIFIED'].includes(r.status)&&r.role===null).length,scope:'OBSERVED_ORDINAL_ROLE_NOT_PRE_RACE_PACE'}});
 }catch(e2){held.push({event:e.eventId,reason:String(e2.message).split('\n')[0]});}}
 const snapshot=freeze({schema:'WORK46_HELD_TYPED_LEDGER_1',graphDigest:dig(g),sourceDigest:dig(sources),bindingDigest:dig(bindings),ledgerDigest:dig(ledger),conflictDigest:dig(conflicts),events:ledger.length,heldEvents:held.length,conflictCount:conflicts.length,holds:['SOURCE_MAPPING_APPROVAL_REQUIRED','ORIGINAL_HTML_PDF_MAPPER_REQUIRED','INDEPENDENT_HEADCOUNT_AND_PROFILE_REQUIRED','CORRECTION_COMPLETENESS_REQUIRED','CODEX31_TYPED_CONTRACT_APPROVAL_REQUIRED','SOURCE_RIGHTS_AND_CUSTODY_REQUIRED'],...flags});
 issued.set(snapshot,freeze({ledger,held,conflicts,sources,bindings}));return snapshot;
}
export function compareLedgerHistory(snapshot,{event,horse,date,venue,context,count,status,finish,grid,positions,refs}){assert(issued.has(snapshot),'LEDGER_ISSUER');const e=issued.get(snapshot).ledger.find(x=>x.event===event),r=e?.rows.find(x=>x.horse===horse);const match=!!(e&&r&&date===e.date&&venue===e.venue&&eq(context,e.context)&&count===e.count&&status===r.status&&finish===r.finish&&grid===r.grid&&eq(positions,r.positions)&&Array.isArray(refs)&&[...e.refs,...e.typedSourceRefs,...r.refs].every(x=>refs.includes(x)));return freeze({schema:'WORK46_HISTORY_LEDGER_DIAGNOSTIC_1',matches:match,ledgerDigest:snapshot.ledgerDigest,...flags});}
export function inspectLedgerRelation(snapshot,q){assert(issued.has(snapshot),'LEDGER_ISSUER');relationRequest(q);const {ledger}=issued.get(snapshot),card=ledger.find(e=>e.role==='TARGET_CARD'),es=(q.kind==='DIRECT'?[q.event]:q.events).map(id=>ledger.find(e=>e.event===id));assert(card&&es.every(e=>e&&e.role==='HISTORICAL_RESULT'&&e.venue===card.venue&&eq(e.context,card.context)),'LEDGER_RELATION_CONTEXT');assert([q.subject,q.rival].every(h=>card.rows.some(r=>r.horse===h&&r.status==='ACTIVE')),'LEDGER_CURRENT_OWNERS');const rr=q.kind==='DIRECT'?[[es[0],q.subject],[es[0],q.rival]]:[[es[0],q.subject],[es[0],q.peer],[es[1],q.rival],[es[1],q.peer]];const rows=rr.map(([e,h])=>e.rows.find(r=>r.horse===h));assert(rows.every(r=>r?.status==='FINISHED'),'LEDGER_RELATION_ROW');assert([...es,card].flatMap(e=>[...e.refs,...e.typedSourceRefs]).concat(rows.flatMap(r=>r.refs)).every(x=>q.refs.includes(x)),'LEDGER_RELATION_DEPENDENCY');return freeze({schema:'WORK46_RELATION_LEDGER_DIAGNOSTIC_1',ledgerDigest:snapshot.ledgerDigest,occurrences:rows.length,relationScope:q.kind==='DIRECT'?'SAME_EVENT':'TWO_EVENT_NONTRANSITIVE',...flags});}

// Compare reported values of both historical events, rather than trusting an order label.
export function inspectLedgerComparison(snapshot,{request,occurrences,reportedOrder}){
 const binding=inspectLedgerRelation(snapshot,request),{ledger}=issued.get(snapshot);
 const es=(request.kind==='DIRECT'?[request.event]:request.events).map(id=>ledger.find(e=>e.event===id));
 const expected=request.kind==='DIRECT'?[[es[0],request.subject],[es[0],request.rival]]:[[es[0],request.subject],[es[0],request.peer],[es[1],request.rival],[es[1],request.peer]];
 assert(Array.isArray(occurrences)&&occurrences.length===expected.length,'COMPARISON_OCCURRENCES');
 const ranks=expected.map(([e,h],i)=>{const x=occurrences[i];assert(x?.event===e.event&&x.horse===h&&compareLedgerHistory(snapshot,x).matches,'COMPARISON_LEDGER_MISMATCH');return e.rows.find(r=>r.horse===h).finish;});
 const left=Math.sign(ranks[1]-ranks[0]),right=request.kind==='INDIRECT'?Math.sign(ranks[3]-ranks[2]):null;
 const order=request.kind==='DIRECT'?(left>0?'SUPPORT':left<0?'COUNTER':'NEUTRAL'):(left>0&&right<0?'SUPPORT':left<0&&right>0?'COUNTER':'NEUTRAL');
 return freeze({...binding,schema:'WORK46_COMPARISON_LEDGER_DIAGNOSTIC_1',matchesReportedDirection:order===reportedOrder,...flags});
}

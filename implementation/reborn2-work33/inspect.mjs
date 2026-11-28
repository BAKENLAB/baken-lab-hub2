import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {preflight} from './preflight.mjs';
const {inspectPacket:prior}=await import(process.env.WORK33_PRIOR_VERIFY);
const sha=b=>createHash('sha256').update(b).digest('hex');
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const eq=(a,b)=>canon(a)===canon(b);
export function inspectPacket(actual,enriched,inventory){const m=prior(actual,enriched,inventory),s=actual.supply;
 const z=s.work33IndividualSupplement;let exact=0,corroborated=0;const types={};
 if(z){assert.equal(z.formal,false);assert.equal(z.heldAfterIntegration.length,0);assert.equal(z.held.length,0);
 const check=f=>{const h=s.history.find(h=>h.event===f.event&&h.pastNo===f.pastNo&&h.horseId===f.horseId&&h.currentNo===f.no);const a=enriched.input.archive.find(a=>a.event===f.event)?.rows.find(r=>r.pastNo===f.pastNo&&r.horseId===f.horseId);assert(h&&a);const from=a.facts[f.key],to=h.facts[f.key];assert(from&&to&&eq(from.value,to.value)&&from.unit===to.unit);assert(eq(to.root,from.root)||to.corroboratingRoots?.some(r=>eq(r,from.root)));assert.equal(from.root.sourceTable,'public.official_results');assert.equal(from.root.identityBasis,'EXISTING_ID_EVENT_PASTNO_AND_NAME_WITNESS');assert.equal(from.root.projectionSha,'b82cb8b3f26a9c2aef5910c2d3e15e5a92bab9a617284fcbb572141bc6f6581a');assert.equal(from.root.event,f.event);assert.equal(from.root.pastNo,f.pastNo);assert(Date.parse(from.root.observedAt)<=Date.parse(s.target.cutoff));};
 for(const f of z.acceptedNewFields){check(f);exact++;types[f.key]=(types[f.key]??0)+1;}for(const f of z.corroborated){check(f);corroborated++;}}
 // Only transient digest summaries of old value/unit/root/lineage, compared in the parent process. No full packet emitted.
 const fields={};for(const h of s.history)for(const [k,f] of Object.entries(h.facts)){const id=sha(canon([h.event,h.currentNo,h.horseId,h.pastNo,k]));assert(!fields[id]);fields[id]={valueUnit:sha(canon([f.value,f.unit])),roots:[...new Set([f.root,...(f.corroboratingRoots??[])].map(r=>sha(canon(r))))].sort()};}
 return {priorManifest:m,preflight:preflight(actual),fieldHashes:fields,newAudit:{exact,corroborated,types,events:z?.events??0,rows:z?.sourceRows??0,bound:z?.boundRows??0,unbound:z?.unboundRows??0,heldEvents:z?.heldEvents.length??0}};}

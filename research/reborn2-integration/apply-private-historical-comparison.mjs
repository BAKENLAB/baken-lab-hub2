// BAKEN LAB REBORN 2: private historical comparison integration.
// Applies only to the hash-pinned recovery04 baseline. No race data or public grades.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=process.argv[2];
if(!root) throw Error('Provide the isolated reborn2-pilot directory');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const pins={
 'normal-context-v02.mjs':['bc4989f91ac75c4db6a72c435b51a0065973ebaef0a6b9e38d6a04b748cc0294','09427f4a3f5f9c14bdd065209bcba735b1c98e1b391490dd61790613ac4add8b'],
 'normal-primary-reanalysis.mjs':['f13a3437615d3ca6f8c43ac2de4bebeb8f641600640e331dd861f402768f1052','bd8d2bc504733aac0e3d92dc77363f20d533df4655d43ae1d63bee8d00a8195e'],
 'normal-global-field.mjs':['fa1e14eb1ea5056825c8ab2b68ef7157dd1a52d95af0060077639d58a2fe624e','e941cb8fe64cafacd342dfed859165681c6798d6c52d22e86e0e1aa395b6eb35'],
 'sabc-current-candidate.mjs':['2541875bf8ab58d812e7d20bc20b989bb2b17e616915d932d5d8eca40517e7e2','ec34b80ae42c2ef1122bd0ca9d8bf6f373b39047871b13be560498ac678d364d']
};
const files=Object.fromEntries(Object.keys(pins).map(f=>[f,fs.readFileSync(path.join(root,f),'utf8')]));
const original=Object.entries(files).every(([f,s])=>sha(s)===pins[f][0]);
if(Object.entries(files).every(([f,s])=>sha(s)===pins[f][1])){console.log('ALREADY_APPLIED_4_OF_4');process.exit(0);}
if(!original)throw Error('BASELINE_HASH_MISMATCH_NO_WRITE');
function replace(f,a,b){const s=files[f];if(s.split(a).length!==2)throw Error('NON_UNIQUE_ANCHOR '+f);files[f]=s.replace(a,()=>b);}
replace('normal-context-v02.mjs','researchPath:eyeEnabled?work78:null,verifyTerminalHistory:', 'researchPath:eyeEnabled?work78:null,privateHistoricalComparison:privateComparison,verifyTerminalHistory:');
const g='normal-global-field.mjs';
const globalInsertion=`// Source-condition common-opponent review. Historical comparisons are not
// evidence of a transferred target outcome, scenario, or grade.
export function historicalCommonOpponentReview({registry,current,horse,rivals,blockedEvents=[]}){
 const eligible=registryEvents(registry,current).filter(e=>!blockedEvents.includes(e.event)&&e.starterBound===true&&e.rankBound===true&&e.organization===current.organization&&contextKeys.every(k=>knownContext(e.context[k])));
 const get=(e,h)=>{const rs=e.rows.filter(r=>r.horse===h);const r=rs.length===1?rs[0]:null;return r?.status==='FINISHED'&&validResponseRank({...r,count:e.count,starterBound:true})&&boundRefs(r.refs)?r:null;};
 const own=eligible.filter(e=>get(e,horse));const result=[];
 for(const rival of uniq(rivals).filter(r=>r!==horse))for(const a of own)for(const b of eligible.filter(e=>e.event!==a.event&&get(e,rival))){
  if(a.venue!==b.venue||!versionCompatible(a,b)||!contextKeys.every(k=>a.context[k]===b.context[k]))continue;
  const ar=get(a,horse),br=get(b,rival);
  for(const p of a.rows.filter(r=>r.horse!==horse&&r.horse!==rival)){
   const ap=get(a,p.horse),bp=get(b,p.horse);if(!ap||!bp||ar.finish===ap.finish||br.finish===bp.finish)continue;
   const order=ar.finish<ap.finish&&br.finish>bp.finish?'SUPPORT':ar.finish>ap.finish&&br.finish<bp.finish?'COUNTER':'NEUTRAL';
   result.push({rival,peer:p.horse,events:[a.event,b.event],sourceContext:{venue:a.venue,courseVersion:a.courseVersion??null,...a.context},ownFinish:ar.finish,peerA:ap.finish,rivalFinish:br.finish,peerB:bp.finish,order,state:'HISTORICAL_COMPARISON_ONLY',targetApplicability:'UNPROVEN',refs:uniq([...a.refs,...b.refs,...ar.refs,...ap.refs,...br.refs,...bp.refs])});
  }
 }
 return result;
}

`;
replace(g,'export function reviewDirectComparison(',globalInsertion+'export function reviewDirectComparison(');
const p='normal-primary-reanalysis.mjs';
replace(p,"registryEvents} from './normal-global-field.mjs';","registryEvents,historicalCommonOpponentReview} from './normal-global-field.mjs';");
replace(p,'verifyTerminalHistory=()=>false,researchPath=null})','verifyTerminalHistory=()=>false,researchPath=null,privateHistoricalComparison=false})');
const primaryInsertion=` // Private integration only: retain historical RANK36 witnesses without
 // substituting them for adopted target-route evidence.
 if(privateHistoricalComparison&&issued&&items.has('RANK36')){
  const item=items.get('RANK36'),oldState=item.state,oldReason=item.reason;
  for(const q of historicalCommonOpponentReview({registry:verifiedRegistry,current,horse,rivals:possible.map(x=>x.horse),blockedEvents:issued.blockedEvents})){
   emit('RANK36','HISTORICAL_COMMON_OPPONENT_SOURCE_CONTEXT',q,q.refs,['NO_TARGET_CONDITION_TRANSFER','NO_ADDITIONAL_GRADE_VOTE'],'DERIVED_COMPARISON');
  }
  item.state=oldState;item.reason=oldReason;
 }
`;
replace(p,' const supportedItems=[],claimMatches=new Map();',primaryInsertion+' const supportedItems=[],claimMatches=new Map();');
const s='sabc-current-candidate.mjs';
const sabcInsertion=`  // Sealed historical RANK36 evidence reaches axis C without assuming
  // target transfer or substituting for a joint physical scenario.
  const historicalCommonComparison=findings('RANK36','HISTORICAL_COMMON_OPPONENT_SOURCE_CONTEXT').filter(f=>f.value?.state==='HISTORICAL_COMPARISON_ONLY'&&f.value?.targetApplicability==='UNPROVEN');
  for(const f of historicalCommonComparison)use('RANK36',f,'HISTORICAL_SOURCE_CONTEXT_ONLY');
`;
replace(s,'  const reasons=[...fatal];',sabcInsertion+'  const reasons=[...fatal];');
replace(s,"{axis:'C',...normalR1Axis('C')","{axis:'C',...(historicalCommonComparison.length?{historicalCommonComparison:historicalCommonComparison.map(f=>({findingId:f.id,...f.value,refs:f.refs,independentVote:false}))}:{}),...normalR1Axis('C')");
for(const [f,v] of Object.entries(files))if(sha(v)!==pins[f][1])throw Error('TARGET_HASH_MISMATCH_NO_WRITE '+f+' '+sha(v));
for(const [f,v] of Object.entries(files))fs.writeFileSync(path.join(root,f),v);
console.log('APPLIED_4_OF_4_PRIVATE_DIAGNOSTIC_ONLY');

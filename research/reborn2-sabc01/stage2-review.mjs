// Research-only Stage 2 boundary, consumes Codex30 operative primary output.
// No grade issuance, ranking, persistence, source acquisition or admission.
const list=x=>Array.isArray(x)?x:[];
const ids=x=>[...new Set(list(x).filter(v=>typeof v==='string'&&v.length))].sort();
const subset=(a,b)=>a.every(x=>b.includes(x));
const itemIds=[...Array.from({length:100},(_,i)=>'RANK'+String(i+1).padStart(2,'0')),...Array.from({length:15},(_,i)=>'EYE'+String(i+1).padStart(2,'0'))];
const isState=x=>['SUPPORT','COUNTER','MIXED','HELD','UNKNOWN','NEUTRAL','NOT_APPLICABLE'].includes(x);
export function reviewStage2({primary,items,horse=null,scope='DETACHED_RESEARCH_ONLY'}={}){
 const rows=items instanceof Map?[...items].map(([item,v])=>({...v,item})):list(items);
 const index=new Map(rows.map(i=>[i?.item,i]));
 const globalHolds=[];
 if(!primary||primary.scope!=='PRIMARY_PRIVATE_RESEARCH_ANALYSIS_NOT_ADOPTED_SABC'||primary.formalGrade!==null)globalHolds.push('OPERATIVE_PRIMARY_CONTRACT_REQUIRED');
 if(rows.length!==115||index.size!==115||!itemIds.every(i=>index.has(i)))globalHolds.push('FULL_115_ITEM_COVERAGE_UNVERIFIED');
 const axes=['A','B','C','D','E'].map(axis=>{
  const found=list(primary?.axes).filter(a=>a?.axis===axis);
  const a=found[0];return {axis,state:found.length===1&&isState(a?.state)?a.state:'HELD',reason:a?.reason??'AXIS_NOT_BOUND',refs:ids(a?.refs),currentApplicability:a?.currentApplicability??null,independentVote:false};
 });
 if(list(primary?.axes).length!==5||axes.some(a=>a.reason==='AXIS_NOT_BOUND'))globalHolds.push('FIVE_AXIS_CONTRACT_UNVERIFIED');
 const trace=new Map(itemIds.map(id=>[id,{item:id,analysisState:index.get(id)?.state??'UNAVAILABLE',uses:[],reason:index.get(id)?.reason??null}]));
 function use(item,reason,refs,findingId=null){trace.get(item)?.uses.push({reason,refs:ids(refs),findingId});}
 function find(item,id){return list(index.get(item)?.findings).find(f=>f?.id===id);}
 const routeRows=list(primary?.routes).map(r=>{
  const holds=ids(r?.holds),all=ids(r?.refs),affirm=ids(r?.affirmativeRefs),diagnostic=ids(r?.diagnosticRefs);
  const defects=[],target=r?.kind==='WIN'?'RANK100':r?.kind==='PLACE'?'RANK99':null;
  if(!target||typeof r?.scenario!=='string'||!isState(r?.state))defects.push('ROUTE_SHAPE_UNVERIFIED');
  if(affirm.some(x=>diagnostic.includes(x))||!subset(affirm,all))defects.push('AFFIRMATIVE_DEPENDENCY_NOT_ISOLATED');
  if(r?.state==='SUPPORT'&&(!affirm.length||holds.length))defects.push('SUPPORT_WITHOUT_CLOSED_PREMISES');
  if(r?.state!=='SUPPORT'&&affirm.length)defects.push('NON_SUPPORT_WITH_AFFIRMATIVE_REFS');
  const operative=list(index.get(target)?.findings).find(f=>f?.type==='COMMON_REANALYZED_'+r?.kind+'_RESPONSE'&&list(f?.value?.routes).some(q=>q.scenario===r.scenario&&q.state===r.state&&JSON.stringify(ids(q.affirmativeRefs))===JSON.stringify(affirm)&&JSON.stringify(ids(q.refs))===JSON.stringify(all)));
  if(r?.state!=='HELD'&&!operative)defects.push('OPERATIVE_RANK_ROUTE_NOT_BOUND');
  if(operative)use(target,'OPERATIVE_ROUTE',operative.refs,operative.id);
  const interaction=list(r?.interactionFindings).map(q=>{
   const f=find(q?.item,q?.findingId);if(!f)defects.push('FIELD_FINDING_UNBOUND');
   else use(q.item,'FIELD_ROUTE_DEPENDENCY',f.refs,f.id);
   return {item:q?.item,findingId:q?.findingId,bound:!!f};
  });
  if(r?.state==='SUPPORT'&&['RANK65','RANK66','RANK69','RANK70'].some(i=>!interaction.some(q=>q.item===i&&q.bound)))defects.push('FIELD_INTERACTION_INCOMPLETE');
  const eyeReturns=list(r?.commonReturns).map(q=>{
   const f=find(q?.item,q?.findingId);const linked=!!f&&list(index.get(q?.eye)?.findings).some(e=>e.id===f?.value?.eyeId);
   if(!linked)defects.push('EYE_COMMON_RETURN_UNBOUND');
   if(linked){use(q.item,'EYE_REANALYSIS_ROUTE',f.refs,f.id);use(q.eye,'RETURNED_TO_COMMON_ITEM',f.refs,f.value.eyeId);}
   return {eye:q?.eye,item:q?.item,findingId:q?.findingId,bound:linked,independentVote:false};
  });
  const reviewedSupport=r?.state==='SUPPORT'&&!defects.length;
  return {kind:r?.kind,scenario:r?.scenario,state:r?.state,reviewedSupport,refs:all,affirmativeRefs:reviewedSupport?affirm:[],diagnosticRefs:diagnostic,holds,defects:ids(defects),interaction,eyeReturns,counterEvents:list(r?.counter).map(z=>({event:z?.event,refs:ids(z?.refs)})),relative:list(r?.relative).map(q=>({rival:q?.rival,state:q?.state,refs:ids(q?.refs)}))};
 });
 const key=r=>r.kind+'|'+r.scenario;
 if(new Set(routeRows.map(key)).size!==routeRows.length)globalHolds.push('DUPLICATE_ROUTE_IDENTITY');
 if(routeRows.some(r=>r.defects.length))globalHolds.push('ROUTE_DEPENDENCY_AUDIT_FAILED');
 const wins=routeRows.filter(r=>r.kind==='WIN'&&r.reviewedSupport),places=routeRows.filter(r=>r.kind==='PLACE'&&r.reviewedSupport);
 const counters=routeRows.filter(r=>['COUNTER','MIXED'].includes(r.state));
 const held=routeRows.filter(r=>r.state==='HELD'||r.defects.length);
 const commonHolds=ids([...globalHolds,...list(primary?.holds)]);
 const gradeReview={
  S:{state:'HELD',reason:'主な展開での強い相対優位と、合理的な別展開に対する頑健性・重要未知の影響の審査が未承認。',routeKeys:wins.map(key)},
  A:{state:wins.length?'PATH_REVIEW_AVAILABLE':'HELD',reason:wins.length?'条件付き勝ち筋の分析出力あり。現相手への十分な勝ち負けの裏付け・経路強度の承認判定は未実施。':'支持される勝ち筋の確認が必要。',routeKeys:wins.map(key)},
  B:{state:wins.length||places.length?'PATH_REVIEW_AVAILABLE':'HELD',reason:wins.length||places.length?'具体的な上位到達経路の分析出力あり。成立条件の限定性と反証を審査する。勝ち筋もB候補検討の対象。':'支持される上位到達経路の確認が必要。',routeKeys:[...wins,...places].map(key)},
  C:{state:'HELD',reason:'現実的な上位到達経路を十分検討し、実証された劣勢が経路を崩すことと重要未知が結論を覆さないことの審査が必要。',routeKeys:counters.map(key)}
 };
 return {schema:'REBORN2_SABC01_STAGE2_REVIEW_0.1',horse,scope,axes,routes:routeRows,gradeReview,heldRoutes:held.map(key),commonHolds,stage2Approval:'NOT_APPROVED',candidateGrade:null,formalGrade:null,assessment:'UNASSESSED',ranking:null,publicationAllowed:false,persistenceAllowed:false,formal:false,itemConsumption:[...trace.values()].map(t=>({...t,consumptionState:t.uses.length?'ROUTE_REFERENCE_REVIEWED':'NOT_PROVEN_CONSUMED'})),comment:{support:wins.length?'条件付きの勝ち筋を確認した（研究出力）。':places.length?'条件付きの好走筋を確認した（研究出力）。':'今回条件での支持経路は確認できていない。',counter:counters.length?'反証または混在のある経路を別に保持した。':'反証なしとは断定しない。',uncertainty:'第2工程の承認前のため評価保留。未確認は能力劣勢を意味しない。'}};
}
export function reviewNormalStage2(normal){
 const runners=list(normal?.runners);
 return {schema:'REBORN2_SABC01_FIELD_REVIEW_0.1',formal:false,formalGrade:null,fieldCoverage:'NOT_ATTESTED',runners:runners.map(h=>reviewStage2({primary:h?.decisionEvidence?.integratedDecision?.primaryResearch,items:h?.items,horse:h?.horse,scope:normal?.scope??'UNKNOWN'})),ranking:null,publicationAllowed:false,persistenceAllowed:false};
}

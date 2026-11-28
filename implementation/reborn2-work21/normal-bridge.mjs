// Monthly CSV history only; the later daily CSV may never enter this target.
export function bridgeMonthly({card,monthly,archive,inventory,makeSupply,itemSupplyIndex}){
 const need=(v,m)=>{if(!v)throw Error(m)};
 const cut=Date.parse(card.target.cutoff),post=Date.parse(card.target.post);
 need(Number.isFinite(cut)&&cut<post&&card.roster.length===7,'TARGET_ROSTER');
 const convertClock=x=>{const p=String(x).split(':');return p.length===2?Math.round((Number(p[0])*60+Number(p[1]))*10)/10:NaN;};
 const seen=new Set(),added=[],cancellations=[],collisions=[];
 const history=card.history.map(h=>({...h,facts:{...h.facts}}));
 for(const m of monthly){
  const k=[m.event,m.horseId,m.pastNo].join('|');need(!seen.has(k),'DUPLICATE_MONTH');seen.add(k);
  need(/^NAR-\d{2}-\d{8}-\d{2}$/.test(m.event)&&m.event.split('-')[2]<card.target.raceDate.replaceAll('-',''),'PRIOR_DATE');
  need(/^\d{11}$/.test(m.horseId)&&card.roster.some(h=>h.horseId===m.horseId),'CURRENT_ID');
  for(const f of Object.values(m.facts)){need(f.root&&f.unit&&f.root.zipSha256&&f.root.line&&Number.isFinite(Date.parse(f.root.availableBy))&&Date.parse(f.root.availableBy)<cut,'CSV_TIME_OR_ROOT');}
  if(m.status==='CANCELLED'){
   need(card.cancelled.some(h=>h.event===m.event&&h.horseId===m.horseId&&h.pastNo===m.pastNo),'CANCELLATION_WITNESS');cancellations.push(k);continue;
  }
  need(m.status==='FINISHED','RESULT_STATUS');
  const matching=history.filter(h=>h.event===m.event&&h.horseId===m.horseId&&h.pastNo===m.pastNo);
  need(matching.length===1,'EXACT_HISTORY');
  const h=matching[0];need(Number(h.facts.finish?.value)===m.facts.finish.value&&convertClock(h.facts.clock?.value)===m.facts.clock.value&&Number(h.facts.final600?.value)===m.facts.final600.value,'RESULT_MISMATCH');
  const keys=[];
  for(const [key,f] of Object.entries(m.facts)){
   // Group position is not precise ordinal. Preserve separately, never map to positions.
   if(h.facts[key]){if(!['date','clock','finish','final600'].includes(key)&&JSON.stringify(h.facts[key].value)!==JSON.stringify(f.value))collisions.push({k,key,old:h.facts[key].root,new:f.root});continue;}
   h.facts[key]=f;keys.push(key);
  }
  added.push({k,keys});
 }
 const events=archive.map(e=>{
  need(e.recordedFullFinishField===false&&e.rawRowCount>=e.rows.length&&e.rows.every(h=>monthly.some(m=>m.event===e.event&&m.horseId===h.horseId&&m.pastNo===h.pastNo)),'ARCHIVE_PARTIAL');
  return {...e,rows:e.rows.filter(h=>h.status==='FINISHED').map(h=>({...h,root:h.facts.finish.root})),recordedFullFinishField:false,explicitStarterClassification:false};
 });
 const supply=makeSupply({target:card.target,roster:card.roster,history,archive:events,cancelled:card.cancelled,conflicts:card.conflicts});
 const index=itemSupplyIndex(inventory,supply);
 need(supply.roster.length===7&&history.length===card.history.length&&index.rows.length===history.length*115&&!supply.formalAdmission,'BOUNDARY');
 return {supply,index,added,cancellations,collisions,formalAdmission:false};
}

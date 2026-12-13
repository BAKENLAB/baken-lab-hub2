// Read-only HUB API proxy. Only logged-in visitors may use this endpoint.
import { isAuthenticated, isPublicFreeWindow } from '../auth-utils.js';

// Use Web Request/Response API to match middleware and login session parsing.
export const config = { runtime: 'edge' };

const allowed = new Set(['health','updates','lab_next','lab_jockey','lab_blood','lab_course','list','prediction','market','results','reborn2_market','reborn2_owner_morning']);
const head = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };

// A tiny authenticated view of the actual selected EYE's saved evidence.
// Never ship the full audit, other candidates or duplicate raw receipts.
export function displayPrediction(p) {
  if (!p || typeof p !== 'object') return p;
  const result = { ...p };
  if (p.payload && typeof p.payload === 'object') {
    const { audit, ...rest } = p.payload;
    if (audit && typeof audit === 'object') {
      const view = { partial_coverage: audit.partial_coverage === true };
      const n = Number(rest.eye?.horse_no);
      if (Number.isInteger(n) && n > 0 && !(Array.isArray(rest.top5)?rest.top5:[]).some(x=>Number(x.horse_no)===n)) {
        const group = (Array.isArray(audit.eye_positive_factor_audit)?audit.eye_positive_factor_audit:[])
          .find(x=>Number(x.horse_no)===n);
        const candidate = (Array.isArray(audit.eye_candidate_audit)?audit.eye_candidate_audit:[])
          .find(x=>Number(x.horse_no)===n&&x.eye_case===true);
        const safe = x=>typeof x==='string'?x.slice(0,800):'';
        if (group) view.eye_positive_factor_audit = [{horse_no:n,positive_factors:
          (Array.isArray(group.positive_factors)?group.positive_factors:[])
            .filter(x=>x?.current_relevance===true&&typeof x.reason==='string'&&x.reason.trim())
            .map(x=>({category:safe(x.category),reason:safe(x.reason),current_relevance:true}))}];
        if (candidate) view.eye_candidate_audit = [{horse_no:n,eye_case:true,
          hidden_evidence:safe(candidate.hidden_evidence),finish_path:safe(candidate.finish_path),risk:safe(candidate.risk)}];
      }
      result.payload={...rest,audit:view};
    } else result.payload={...rest};
  }
  if (p.integrity && typeof p.integrity === 'object') {
    const { saved, ...receipt } = p.integrity;
    result.integrity = receipt;
  }
  return result;
}

export default async function handler(request) {
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: { ...head, Allow: 'GET' } });
  const secret = process.env.LAB_HUB_SESSION_SECRET;
  const password = process.env.LAB_HUB_ACCESS_PASSWORD;
  if (!isPublicFreeWindow() && (!secret || !password || !await isAuthenticated(request.headers.get('cookie'), secret + ':' + password))) {
    return new Response('Unauthorized', { status: 401, headers: head });
  }
  const input = new URL(request.url);
  const action = input.searchParams.get('action') || 'health';
  if (!allowed.has(action) || input.search.length > 2048) return new Response('Bad request', { status: 400, headers: head });
  const upstream = new URL('https://qjlvsndiqjfsfjinilig.supabase.co/functions/v1/hub2-api');
  if (action === 'reborn2_owner_morning') {
    if (!secret || !password || !await isAuthenticated(request.headers.get('cookie'), secret + ':' + password)) return new Response('Unauthorized', { status: 401, headers: head });
    if (input.searchParams.get('date') === '2026-12-13') {
      try {
        const b64 = [process.env.LAB_REBORN2_1213_FALLBACK_0,process.env.LAB_REBORN2_1213_FALLBACK_1,process.env.LAB_REBORN2_1213_FALLBACK_2,process.env.LAB_REBORN2_1213_FALLBACK_3,process.env.LAB_REBORN2_1213_FALLBACK_4,process.env.LAB_REBORN2_1213_FALLBACK_5,process.env.LAB_REBORN2_1213_FALLBACK_6,process.env.LAB_REBORN2_1213_FALLBACK_7,process.env.LAB_REBORN2_1213_FALLBACK_8,process.env.LAB_REBORN2_1213_FALLBACK_9,process.env.LAB_REBORN2_1213_FALLBACK_10].join('');
        if (b64.length !== 12012) throw Error('SNAPSHOT_LENGTH');
        const sum = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(b64))), b => b.toString(16).padStart(2,'0')).join('');
        if (sum !== '1bade332c8466c9767878fb77aafece004769f05ac2c122abc4e40390997785f') throw Error('SNAPSHOT_DIGEST');
        const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const body = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
        const data = JSON.parse(body);
        if(data.date !== '2026-12-13' || data.scope !== 'OWNER_INTERNAL_ONLY' || data.ready !== 30 || data.heads !== 427 || data.graded !== 411 || !Array.isArray(data.raw) || data.raw.length !== 36) throw Error('SNAPSHOT_SHAPE');
        // Independent pre-start review; never rewrite the stored morning grades.
        try {
          const review=JSON.parse(process.env.LAB_REBORN2_1213_REVIEW||'null');
          if(review?.id==='MAIN63_REVIEW'&&review.date===data.date&&review.scope==='PRE_START_SEPARATE_REVIEW'&&review.evCalibrated===false&&Array.isArray(review.rows)&&review.rows.length<=427&&Number.isFinite(Date.parse(review.issuedAt))) {
            const seen=new Set();
            const valid=review.rows.every(x=>{
              const r=data.raw.find(r=>r[0]===x.track&&r[1]===x.race);
              const h=r?.[9]?.find(h=>h[0]===x.no&&h[1]===x.name);
              const m=/^(\d{1,2})時(\d{2})分$/.exec(r?.[2]||'');
              const post=m?Date.parse(data.date+'T'+m[1].padStart(2,'0')+':'+m[2]+':00+09:00'):NaN;
              const key=[x.track,x.race,x.no,x.kind].join('|');
              const ok=h&&h[5]===x.base&&h[10]==='ACTIVE'&&!seen.has(key)&&Date.parse(review.issuedAt)<post&&Number.isFinite(Date.parse(x.observedAt))&&Date.parse(x.observedAt)<=Date.parse(review.issuedAt)&&((x.kind==='S'&&x.base==='A')||(x.kind==='EYE'&&Number.isFinite(x.odds)&&x.odds>=10));
              seen.add(key);return ok;
            });
            if(valid)data.review=review;
          }
        } catch { /* unchanged morning response remains available */ }
        // Research-only form model. Failed return validation; never sets RANK or EYE.
        try {
          const trial=JSON.parse([process.env.LAB_REBORN2_1213_EVTRIAL_0,process.env.LAB_REBORN2_1213_EVTRIAL_1,process.env.LAB_REBORN2_1213_EVTRIAL_2,process.env.LAB_REBORN2_1213_EVTRIAL_3,process.env.LAB_REBORN2_1213_EVTRIAL_4,process.env.LAB_REBORN2_1213_EVTRIAL_5,process.env.LAB_REBORN2_1213_EVTRIAL_6,process.env.LAB_REBORN2_1213_EVTRIAL_7].join(''));
          if(trial.schema==='MAIN64_EV_TRIAL'&&trial.scope==='RESEARCH_ONLY_FAILED_EV_VALIDATION'&&trial.date===data.date&&trial.validation?.actualRoi===69.27&&Number.isFinite(Date.parse(trial.issuedAt))&&Array.isArray(trial.races)) {
            const seen=new Set();
            const valid=trial.races.every(q=>{
              const [track,no,time,n,rows]=q,r=data.raw.find(r=>r[0]===track&&r[1]===no),m=/^(\d{1,2})時(\d{2})分$/.exec(time);
              const post=m?Date.parse(data.date+'T'+m[1].padStart(2,'0')+':'+m[2]+':00+09:00'):NaN;
              const key=track+'|'+no;if(seen.has(key))return false;seen.add(key);
              return r&&Date.parse(trial.issuedAt)<post&&Array.isArray(rows)&&rows.length===n&&r[9].length===n&&new Set(rows.map(h=>h[0])).size===n&&Math.abs(rows.reduce((s,h)=>s+h[2],0)-1)<0.00002&&rows.every(h=>r[9].some(x=>x[0]===h[0]&&x[1]===h[1]&&x[10]==='ACTIVE')&&Number.isFinite(h[2])&&h[2]>=0&&h[2]<=1&&typeof h[4]==='boolean'&&Number.isFinite(Date.parse(h[5]))&&Date.parse(h[5])<=Date.parse(trial.issuedAt));
            });
            if(valid)data.evTrial=trial;
          }
        } catch { /* keep original display available */ }
        return new Response(JSON.stringify(data),{status:200,headers:{...head,'Content-Type':'application/json; charset=utf-8'}});
      } catch(e) {
        console.error('REBORN2_SNAPSHOT_READ_FAIL',String(e?.message||'unknown').slice(0,100));
      }
    }
    upstream.pathname = '/functions/v1/reborn2-owner-morning-display';
    upstream.searchParams.set('date', input.searchParams.get('date') || '');
  } else if (action === 'reborn2_market') {
    upstream.pathname = '/functions/v1/reborn2-market-display';
    upstream.searchParams.set('date', input.searchParams.get('date') || '');
  } else {
    upstream.search = input.search;
  }
  const upstreamSecret = process.env.LAB_HUB_UPSTREAM_SECRET;
  if (!upstreamSecret || upstreamSecret.length < 40) return new Response('Proxy unavailable', { status: 503, headers: head });
  const headers = new Headers({ Accept: 'application/json', 'X-Lab-Hub-Gate': upstreamSecret });
  try {
    const response = await fetch(upstream.toString(), { headers, method: 'GET', redirect: 'follow' });
    const data = await response.text();
    const type = response.headers.get('content-type') || '';
    if (!type.toLowerCase().includes('application/json')) return new Response(JSON.stringify({ok:false,error:'upstream_non_json'}), { status: 502, headers: { ...head, 'Content-Type': 'application/json; charset=utf-8' } });
    // 'list' duplicates each complete saved prediction in predictions[] AND races[].prediction.
    // LOCAL's 17-item EYE audit contains tens of KB per race. Once many races are
    // frozen, the uncompressed JSON crosses the original 5 MB response guard.
    // Keep only a compact view of the selected EYE evidence in TODAY / RESULT.
    // The official saved payload is untouched.
    const isDisplayCollection = response.ok && (action === 'list' || action === 'results');
    const sourceMax = isDisplayCollection ? 16000000 : 5000000;
    if (data.length > sourceMax) return new Response(JSON.stringify({ok:false,error:'response_too_large'}), { status: 502, headers: { ...head, 'Content-Type': 'application/json; charset=utf-8' } });
    let outbound = data;
    if (isDisplayCollection) {
      const body = JSON.parse(data);
      if (action === 'list') {
        if (Array.isArray(body.predictions)) body.predictions = body.predictions.map(displayPrediction);
        if (Array.isArray(body.races)) body.races = body.races.map(r =>
          r && r.prediction ? { ...r, prediction: displayPrediction(r.prediction) } : r);
      } else if (Array.isArray(body.results)) {
        body.results = body.results.map(r =>
          r && r.prediction ? { ...r, prediction: displayPrediction(r.prediction) } : r);
      }
      outbound = JSON.stringify(body);
    }
    if (outbound.length > 5000000) return new Response(JSON.stringify({ok:false,error:'display_response_too_large'}), { status: 502, headers: { ...head, 'Content-Type': 'application/json; charset=utf-8' } });
    return new Response(outbound, { status: response.status, headers: { ...head, 'Content-Type': 'application/json; charset=utf-8' } });
  } catch (error) {
    // Log only the generic transport error, never URLs, cookies or secret headers.
    console.error('HUB_PROXY_FETCH_FAIL', String(error?.name || 'Error'), String(error?.message || 'unknown').slice(0, 180));
    return new Response(JSON.stringify({ ok: false, error: 'upstream_unavailable' }), {
      status: 502, headers: { ...head, 'Content-Type': 'application/json; charset=utf-8' }
    });
  }
}

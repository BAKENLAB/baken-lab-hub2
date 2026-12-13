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
            if(valid){
              data.review=review;
              // A later evidence-only EYE candidate, not a calibrated positive-EV claim.
              try {
                const add=JSON.parse(process.env.LAB_REBORN2_1213_EYE_ADD||'null');
                if(add?.id==='MAIN68_EYE_ADD'&&add.date===data.date&&add.scope==='PRE_START_EVIDENCE_TRIAL'&&add.evCalibrated===false&&Array.isArray(add.rows)&&add.rows.length<=30&&Number.isFinite(Date.parse(add.issuedAt))&&Date.parse(add.issuedAt)>=Date.parse(review.issuedAt)){
                  const keys=new Set(review.rows.map(x=>[x.track,x.race,x.no,x.kind].join('|')));
                  const ok=add.rows.every(x=>{
                    const r=data.raw.find(r=>r[0]===x.track&&r[1]===x.race),h=r?.[9]?.find(h=>h[0]===x.no&&h[1]===x.name),m=/^(\d{1,2})時(\d{2})分$/.exec(r?.[2]||'');
                    const post=m?Date.parse(data.date+'T'+m[1].padStart(2,'0')+':'+m[2]+':00+09:00'):NaN;
                    const key=[x.track,x.race,x.no,x.kind].join('|');if(keys.has(key))return false;keys.add(key);
                    return h&&h[10]==='ACTIVE'&&h[5]===x.base&&['A','B'].includes(x.base)&&x.kind==='EYE'&&Number.isFinite(x.odds)&&x.odds>=10&&Number.isFinite(Date.parse(x.issuedAt))&&Date.parse(x.issuedAt)===Date.parse(add.issuedAt)&&Date.parse(x.issuedAt)<post&&Number.isFinite(Date.parse(x.observedAt))&&Date.parse(x.observedAt)<=Date.parse(x.issuedAt)&&!review.rows.some(z=>z.kind==='S'&&z.track===x.track&&z.race===x.race&&z.no===x.no);
                  });
                  if(ok)data.review={...review,eyeAddedAt:add.issuedAt,rows:[...review.rows,...add.rows]};
                }
              } catch { /* unchanged original review */ }
            }
          }
        } catch { /* unchanged morning response remains available */ }
        // AXIS is a separate odds-free comparison, never mutates RANK or EYE.
        try {
          const axis=JSON.parse(process.env.LAB_REBORN2_1213_AXIS||'null');
          if(axis?.id==='MAIN65_AXIS_TRIAL'&&axis.date===data.date&&axis.scope==='SEPARATE_PRE_START_AXIS_TRIAL'&&Array.isArray(axis.rows)&&axis.rows.length<=30) {
            const seen=new Set();
            const valid=axis.rows.every(x=>{
              const r=data.raw.find(r=>r[0]===x.track&&r[1]===x.race),h=r?.[9]?.find(h=>h[0]===x.no&&h[1]===x.name),m=/^(\d{1,2})時(\d{2})分$/.exec(r?.[2]||'');
              const post=m?Date.parse(data.date+'T'+m[1].padStart(2,'0')+':'+m[2]+':00+09:00'):NaN;
              const k=x.track+'|'+x.race;if(seen.has(k))return false;seen.add(k);
              const effective=data.review?.rows?.some(z=>z.track===x.track&&z.race===x.race&&z.no===x.no&&z.kind==='S')?'S':h?.[5];
              return h&&h[10]==='ACTIVE'&&h[5]===x.base&&effective===x.grade&&['S','A','B'].includes(x.grade)&&Number.isFinite(Date.parse(x.issuedAt))&&Date.parse(x.issuedAt)<post&&Date.parse(x.issuedAt)<=Date.parse(axis.issuedAt);
            });
            if(valid){
              data.axis=axis;
              try {
                const add=JSON.parse(process.env.LAB_REBORN2_1213_AXIS_ADD||'null');
                if(add?.id==='MAIN66_AXIS_ADD'&&add.date===data.date&&add.scope==='SEPARATE_PRE_START_AXIS_TIEBREAK'&&Array.isArray(add.rows)&&Number.isFinite(Date.parse(add.issuedAt))&&Date.parse(add.issuedAt)>=Date.parse(axis.issuedAt)){
                  const keys=new Set(axis.rows.map(x=>x.track+'|'+x.race));
                  const ok=add.rows.every(x=>{
                    const r=data.raw.find(r=>r[0]===x.track&&r[1]===x.race),h=r?.[9]?.find(h=>h[0]===x.no&&h[1]===x.name),m=/^(\d{1,2})時(\d{2})分$/.exec(r?.[2]||'');
                    const post=m?Date.parse(data.date+'T'+m[1].padStart(2,'0')+':'+m[2]+':00+09:00'):NaN;
                    const k=x.track+'|'+x.race;if(keys.has(k))return false;keys.add(k);
                    return h&&h[10]==='ACTIVE'&&h[5]===x.base&&x.grade===x.base&&['A','B'].includes(x.grade)&&axis.held?.some(z=>z[0]===x.track&&z[1]===x.race)&&Number.isFinite(Date.parse(x.issuedAt))&&Date.parse(x.issuedAt)<post&&Date.parse(x.issuedAt)<=Date.parse(add.issuedAt);
                  });
                  if(ok)data.axis={...axis,issuedAt:add.issuedAt,rows:[...axis.rows,...add.rows],held:axis.held.filter(z=>!add.rows.some(x=>x.track===z[0]&&x.race===z[1]))};
                }
              } catch { /* preserve original AXIS */ }
            }
          }
        } catch { /* keep original morning available */ }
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

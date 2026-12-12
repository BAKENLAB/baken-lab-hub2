// Authenticated owner-only REBORN2 morning display. No source material or EYE rationale.
import { isAuthenticated } from '../auth-utils.js';
export const config = { runtime: 'edge' };
const headers={'Cache-Control':'private, no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
const respond=(body,status)=>new Response(JSON.stringify(body),{status,headers});
export default async function handler(request){
 if(request.method!=='GET')return respond({error:'METHOD'},405);
 const secret=process.env.LAB_HUB_SESSION_SECRET,password=process.env.LAB_HUB_ACCESS_PASSWORD;
 if(!secret||!password||!await isAuthenticated(request.headers.get('cookie'),secret+':'+password))return respond({error:'UNAUTHORIZED'},401);
 const date=new URL(request.url).searchParams.get('date');
 if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date))return respond({error:'DATE'},400);
 const gate=process.env.LAB_HUB_UPSTREAM_SECRET;
 if(!gate||gate.length<40)return respond({error:'PROXY_UNAVAILABLE'},503);
 try{
 const upstream=new URL('https://qjlvsndiqjfsfjinilig.supabase.co/functions/v1/reborn2-owner-morning-display');
 upstream.searchParams.set('date',date);
 const res=await fetch(upstream,{headers:{'X-Lab-Hub-Gate':gate,Accept:'application/json'},redirect:'error',cache:'no-store'});
 if(!res.ok)return respond({error:'UPSTREAM'},res.status===404?404:502);
 const data=await res.json();
 if(data.scope!=='OWNER_INTERNAL_ONLY'||data.date!==date||!Array.isArray(data.raw)||data.raw.length!==36)return respond({error:'FORMAT'},502);
 return respond(data,200);
 }catch{return respond({error:'UPSTREAM'},502)}
}

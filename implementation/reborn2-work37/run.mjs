// Run exact Work33 through the non-admitting integrity hook. Only safe summary emitted.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(readFileSync(process.env.WORK36_PRIOR_MANIFEST)),'3b7a30184ab3c08a409cb633996c8de7878e29ecc0b6e65d6b2db8862c0fb1be');
for(const [name,pin] of [['boundary.mjs', '76d43d847193f36681ca66543dc7c98402ae59005647c422d7d0d3e28837faa4'], ['exact-time.mjs', '0626fe50ff8e397494ed0ac68a0fab33a7b3ca0d41fc9e871f91e4c8572e1cc9'], ['hook.mjs', 'fb5e2d8da42da45f16bed0eedf4f3907e827c844fbd95cfd0d894f52e7cefd5b']])assert.equal(sha(readFileSync(new URL('./'+name,import.meta.url))),pin);
const [work33,...args]=process.argv.slice(2);let src=readFileSync(work33,'utf8');assert.equal(sha(src),'b20045905b85e96a940f1cd6099b1238b4d45e61ac62e3921ca6d5053929b2b7');
const d=dirname(work33);for(const [n,p] of [['inspect.mjs','671793aea29ed94b560889e4cd17d3d1755ef2c2d7b18fdf061022ff6d8ad19e'],['extra-layer.mjs','1315a398a16c0f423040f91d2222285a91d5afc04e5e9864a041f8424e15d54c'],['preflight.mjs','a6b8e813cf50f50671507613e4cb82b4e9a9ae1f7629a618e2f136d1da790ea5']])assert.equal(sha(readFileSync(join(d,n))),p);
const patch=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,b)};
patch("new URL('./inspect.mjs',import.meta.url).href",JSON.stringify(new URL('./hook.mjs',import.meta.url).href));
patch("new URL('./extra-layer.mjs',import.meta.url).href",JSON.stringify(pathToFileURL(join(d,'extra-layer.mjs')).href));
patch('scope:a.scope,baselinePreflight:m.preflight','scope:a.scope,boundary:n.boundary,baselinePreflight:m.preflight');
process.env.WORK36_PRIOR_INSPECT=pathToFileURL(join(d,'inspect.mjs')).href;
const tmp=mkdtempSync(join(tmpdir(),'work36-'));try{const f=join(tmp,'run.mjs');writeFileSync(f,src);const z=spawnSync(process.execPath,[f,...args],{encoding:'utf8',maxBuffer:32*1024*1024});if(z.status!==0)throw Error(z.stderr||'FAILED');const x=JSON.parse(z.stdout),old=JSON.parse(readFileSync(process.env.WORK36_PRIOR_MANIFEST,'utf8'));const stripped=structuredClone(x);for(const s of stripped.scopes)delete s.boundary;assert.deepEqual(stripped,old);const scopes=x.scopes.map(s=>s.boundary);assert.equal(scopes.reduce((n,s)=>n+s.referenceMatches,0),17);assert.equal(scopes.reduce((n,s)=>n+s.referenceWitnessCount,0),42);assert.equal(scopes.reduce((n,s)=>n+s.roster,0),31);assert(scopes.every(s=>!s.formalAnalysisReady&&!s.independentCurrentRosterReady&&!s.analysisInvoked));const j=scopes.find(s=>s.pdf)?.pdf;assert(j&&j.finishMatches===16&&j.clockMatches===16&&j.statusMatches===16&&j.labelCount===4&&j.reviewedGroupMemberships===64&&!j.held.length);console.log(JSON.stringify({schema:'WORK36_BOUNDARY_RECEIPT_1',node:process.version,work33ExactManifestPreserved:true,scopes,newFormalFacts:0,analysisInvoked:false},null,2));}finally{rmSync(tmp,{recursive:true,force:true})}

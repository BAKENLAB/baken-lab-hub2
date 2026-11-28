"""Time/metadata negative controls only; no race or HTML fixture created."""
import json, subprocess, sys, hashlib
from pathlib import Path
from contract import epoch_micros,target
from importlib.util import spec_from_file_location,module_from_spec
here=Path(__file__).resolve().parent
# Real previously stored target metadata only, no performance facts used.
old=json.loads(Path(sys.argv[1]).read_text());base=old[1]['target'];t={k:base[k] for k in ['circuit','raceDate','track','raceNo','cutoff','post']}
assert target(t)==t
valid=[t['cutoff'],t['post'],'2026-11-22T07:16:53.432999Z','2026-11-22T07:16:53.433000Z','2026-11-22T07:16:53.433001Z','2026-11-22T16:16:53.433+09:00','2026-11-22T00:00:00+14:00','2024-02-29T00:00:00Z','0001-01-01T00:00:00+14:00','9999-12-31T23:59:59.999999-14:00']
invalid=['2026-11-22T16:16:53+09:60','2026-11-22T16:16:53+14:01','2026-11-22T16:16:53-00:00','2026-11-22T16:16:53','2026-11-22T16:16:53.4330001Z','2026-02-29T00:00:00Z','2026-11-22T24:00:00Z','2026-11-22T00:00:60Z','0000-01-01T00:00:00Z','2026-13-01T00:00:00Z','2026-11-31T00:00:00Z']
vals=valid+invalid;py=[str(v) if (v:=epoch_micros(s)) is not None else None for s in vals];assert all(x is not None for x in py[:len(valid)]) and all(x is None for x in py[len(valid):]);c=epoch_micros(t['cutoff']);assert [epoch_micros(s)-c for s in valid[2:5]]==[-1,0,1];assert epoch_micros(valid[5])==c
# Metadata controls on one actual scope; mutate only malformed metadata, not a race fixture.
bad=[{**t,'post':'2026-11-23T10:10:00Z'},{**t,'cutoff':t['post']},{**t,'raceNo':True},{**t,'track':'UNKNOWN'},{**t,'arbitrary':True},{**t,'post':'2026-11-22T19:10:00+08:60'}]
for x in bad:
    try: target(x)
    except (ValueError,TypeError):pass
    else: raise AssertionError('PY_TARGET_ACCEPTED_BAD')
# Real Codex contract source inspected separately; no consumer invoked.
js="""import {epochMicros,before} from './exact-time.mjs';import {checkTarget,diagnosticHandoff,validateObservation} from './revision.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';const x=JSON.parse(fs.readFileSync(0,'utf8'));const v=x.vals.map(s=>epochMicros(s)?.toString()??null);checkTarget(x.t);for(const t of x.bad)assert.throws(()=>checkTarget(t));assert.deepEqual(x.vals.slice(2,5).map(s=>before(s,x.t)),[true,true,false]);assert.throws(()=>validateObservation(null,x.t));const h=diagnosticHandoff([],x.t);assert.equal(h.analysisAllowed,false);assert.equal(h.revision.revisionContinuityChecked,false);assert.equal(h.formalAdmission,false);console.log(JSON.stringify(v));"""
p=subprocess.run(['node','--input-type=module','-e',js],cwd=here,input=json.dumps({'vals':vals,'t':t,'bad':bad},ensure_ascii=False),text=True,capture_output=True,check=True);assert json.loads(p.stdout)==py
# Compile check only; no claim of successful real source acquisition.
for n in ['contract.py','raw-card.py']:compile((here/n).read_bytes(),n,'exec')
for n in ['revision.mjs','exact-time.mjs']:subprocess.run(['node','--check',str(here/n)],check=True)
print(json.dumps({'schema':'WORK38_BOUNDED_TECHNICAL_RECEIPT_1','timeParityCases':len(vals),'validTimes':len(valid),'invalidTimes':len(invalid),'boundaryOffsetsMicros':[-1,0,1],'invalidTargetCasesBothRuntimes':len(bad),'nullObservationRejected':True,'emptyRevisionHeld':True,'positiveRawCardTests':0,'profileOriginalTests':0,'newFormalFacts':0,'analysisInvocations':0,'existingPacketChanged':False,'nativeNode':subprocess.check_output(['node','-v'],text=True).strip()},indent=2))

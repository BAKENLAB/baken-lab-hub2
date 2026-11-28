"""Offline held-only intake; run only inside a source-authorized environment.
No network acquisition, permission grant, release, output of source facts or storage.
The child helper alone is not an authentication or admission boundary.
"""
import base64, codecs, hashlib, json, os, runpy, subprocess, sys, sysconfig, unicodedata
from pathlib import Path
import bs4, soupsieve
ROOT=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
    if not x: raise ValueError(m)
def runtime():
    # Observed local runtime fingerprint, not independent runtime attestation.
    def package(mod):
        p=Path(mod.__file__).resolve().parent
        return {str(x.relative_to(p)):sha(x.read_bytes()) for x in sorted(p.rglob('*.py'))}
    return {'python':sys.version,'executable':sha(Path(sys.executable).read_bytes()),'unicode':unicodedata.unidata_version,'bs4':bs4.__version__,'soupsieve':soupsieve.__version__,'bs4Sources':package(bs4),'soupsieveSources':package(soupsieve),'htmlParser':sha(Path(sysconfig.get_path('stdlib'),'html/parser.py').read_bytes()),'htmlEntities':sha(Path(sysconfig.get_path('stdlib'),'html/entities.py').read_bytes())}
def verify_local(expected_pin):
    raw=(ROOT/'runtime-pins.json').read_bytes()
    need(type(expected_pin) is str and len(expected_pin)==64 and sha(raw)==expected_pin,'RUNTIME_MANIFEST_PIN')
    pins=json.loads(raw.decode('utf-8','strict'))
    need(runtime()==pins['pythonRuntime'],'PYTHON_RUNTIME_PIN')
    for rel,d in pins['files'].items():
        p=ROOT/rel;need(p.resolve()==p and p.is_file() and sha(p.read_bytes())==d,'LOCAL_FILE_PIN:'+rel)
    node=Path(pins['nodePath']);need(sha(node.read_bytes())==pins['nodeSHA256'],'NODE_PIN')
    return pins,node

def integrate(entries,expected_pin):
    # No caller-supplied prior material or caller boolean can enable analysis.
    need(type(entries) is list and 1<=len(entries)<=8,'REPARSED_CHAIN_REQUIRED')
    pins,node=verify_local(expected_pin);a=runpy.run_path(str(ROOT/'audit-raw.py'));decode=a['strict_json'];canon=a['canonical'];parse=a['parser']();payload=[];diag=[];total=0
    for item in entries:
        need(type(item) is dict and set(item)=={'raw','meta','claimed','projectionMeta'},'ENTRY_KEYS')
        raw=item['raw'];need(type(raw) is bytes and 0<len(raw)<=8000000,'RAW_BYTES');total+=len(raw);need(total<=24000000,'CHAIN_BYTE_LIMIT')
        for k in ('meta','claimed','projectionMeta'):need(type(item[k]) is bytes and len(item[k])<=8000000,'JSON_BYTE_LIMIT')
        meta=decode(item['meta']);claim=decode(item['claimed']);projection=decode(item['projectionMeta'])
        need(type(meta) is dict and type(claim) is dict and type(projection) is dict,'JSON_OBJECT')
        need(sha(raw)==meta.get('rawSha256'),'RAW_HASH')
        # Narrow to unambiguous UTF-8. Other encodings remain held, never transcoded.
        raw.decode('utf-8','strict');soup=bs4.BeautifulSoup(raw,'html.parser')
        need(soup.original_encoding is not None and codecs.lookup(soup.original_encoding).name=='utf-8' and not soup.contains_replacement_characters,'ENCODING_UNVERIFIED')
        actual=parse(raw,meta);need(canon(actual)==canon(claim),'REPARSED_OBSERVATION_MISMATCH')
        trace=runpy.run_path(str(ROOT/'literal-trace.py'))['locate'](raw,actual,parse)
        trace_bytes=canon(trace);trace_sha=sha(trace_bytes)
        for k in ('formalAdmission','publicationAllowed','persistenceAllowed','rowIdentityObservationReady'):need(actual[k] is False,'NO_AUTHORITY')
        # The JS bridge receives the newly extracted object, not the supplied claim.
        payload.append({'rawB64':base64.b64encode(raw).decode('ascii'),'rawSha256':sha(raw),'observation':actual,'meta':projection,'traceB64':base64.b64encode(trace_bytes).decode('ascii'),'traceSHA256':trace_sha})
        diag.append({'rawSha256':sha(raw),'pythonObservationDigest':sha(canon(actual)),'pythonMetadataDigest':sha(canon(meta)),'encoding':'utf-8','traceSHA256':trace_sha,'projectionMetadataPythonDigest':sha(canon(projection)),'rows':len(actual['rows'])})
    b=json.dumps(payload,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode('utf-8');need(len(b)<=64000000,'PIPE_LIMIT')
    p=subprocess.run([str(node),'--permission','--allow-fs-read='+str(ROOT),str(ROOT/'project-reparsed.mjs')],input=b,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=60,env={'PATH':os.defpath})
    need(p.returncode==0,'HELD_PROJECTION_REJECTED');out=decode(p.stdout)
    need(out['schema']=='WORK43_INTERNAL_HELD_PROJECTION_1' and out['pipeSHA256']==sha(b) and len(out['results'])==len(diag),'OUTPUT_BINDING')
    for d,r in zip(diag,out['results']):need(d['rawSha256']==r['rawSha256'] and d['rows']==r['rows'] and d['traceSHA256']==r['traceSHA256'] and r['state']=='HELD_DIAGNOSTIC_NOT_ANALYSIS_INPUT','OUTPUT_BINDING')
    for k in ('analysisAllowed','formalAdmission','publicationAllowed','persistenceAllowed'):need(out[k] is False,'NO_AUTHORITY')
    return {'schema':'WORK43_REPARSED_HELD_PIPELINE_1','reparse':diag,'projection':out,'analysisAllowed':False,'formalAdmission':False,'publicationAllowed':False,'persistenceAllowed':False,'holds':['SOURCE_RIGHTS_AND_CUSTODY_REQUIRED','PROFILE_ORIGINAL_AND_INDEPENDENT_DENOMINATOR_REQUIRED','OFFICIAL_STATUS_AND_CORRECTION_COMPLETENESS_REQUIRED','REVIEWED_RUNTIME_AND_NORMAL_RELEASE_REQUIRED']}

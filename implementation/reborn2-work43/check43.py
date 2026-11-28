"""Code-only new controls; no racing fixtures or source data."""
import hashlib,json,runpy,subprocess,sys
from pathlib import Path
from bs4 import BeautifulSoup
root=Path(__file__).resolve().parent
m=runpy.run_path(str(root/'integrated.py'));pins,node=m['verify_local'](sys.argv[1]);cases=['new_runtime_pin_matches']
t=runpy.run_path(str(root/'literal-trace.py'));s='  ＡＢ\u3000ｃ  ';assert t['normalize'](s)=='AB c';cases.append('nfkc_whitespace_trace')
node1=BeautifulSoup('<span> Ａ　Ｂ </span>','html.parser').span
r=t['trace_text'](node1,'generic',{'index':0});assert r['decodedLiteral']==' Ａ　Ｂ ' and r['normalized']=='A B' and r['locator']=={'index':0};cases.append('decoded_literal_retained')
assert t['normalize']('カ\u3099')=='ガ';cases.append('unicode_composition')
assert t['normalize'](' \n\t')=='';cases.append('blank_not_value')
# Reparse/locate cannot certify the non-source input; new trace guard is exercised directly.
try:t['locate'](b'generic',{'source':{'rawSha256':'0'*64}},None)
except ValueError as e:assert str(e)=='TRACE_RAW_HASH';cases.append('trace_raw_hash_rejected')
else:raise AssertionError('TRACE_RAW_HASH')
# Syntax/import validation only, not a positive projection.
for name in ['project-reparsed.mjs','strict-scoped-json.mjs','check43.mjs']:subprocess.run([str(node),'--check',str(root/name)],check=True,capture_output=True)
p=subprocess.run([str(node),'--permission','--allow-fs-read='+str(root),str(root/'check43.mjs')],capture_output=True,check=True);j=json.loads(p.stdout);assert j['passed']==len(j['checks'])
print(json.dumps({'schema':'WORK43_CODE_ONLY_DELTA_1','pythonChecks':cases,'nodeChecks':j['checks'],'passed':len(cases)+j['passed'],'actualHtml':0,'actualProfiles':0,'actualRevisions':0,'actualPairWitnesses':0,'actualScopedRecords':0,'actualRaceInvocations':0,'formalAdmission':False,'sourceRights':False},indent=2))

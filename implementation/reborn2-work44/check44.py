"""New Work44 checks only; never execute the old 33/8/17 controls."""
import json,runpy,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parent
m=runpy.run_path(str(root/'integrated.py'));pins,node=m['verify_local'](sys.argv[1]);
p=subprocess.run([str(node),'--permission','--allow-fs-read='+str(root),str(root/'check44.mjs')],capture_output=True,check=True)
j=json.loads(p.stdout);assert j['passed']==len(j['checks']);j['checks'].insert(0,'work44_runtime_pin_matches');j['passed']+=1
print(json.dumps(j,indent=2))

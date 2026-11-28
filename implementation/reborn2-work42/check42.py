"""Code-only controls: no real/synthetic race record or positive source proof."""
import integrated as i,json,subprocess,sys,runpy
from pathlib import Path
ROOT=Path(__file__).resolve().parent
PIN=i.sha((ROOT/'runtime-pins.json').read_bytes())
# Expected runtime manifest pin must come from the independently fixed report in actual use.
assert PIN==sys.argv[1]
checks=[]
def check(name,f):
    f();checks.append(name)
def reject(fn,why):
    try:fn()
    except ValueError as e:assert str(e)==why,(str(e),why)
    else:raise AssertionError(why)
check('runtime_manifest_pin',lambda:i.verify_local(PIN))
check('wrong_runtime_manifest_rejected',lambda:reject(lambda:i.verify_local('0'*64),'RUNTIME_MANIFEST_PIN'))
check('empty_chain_rejected',lambda:reject(lambda:i.integrate([],PIN),'REPARSED_CHAIN_REQUIRED'))
check('supplied_previous_material_rejected',lambda:reject(lambda:i.integrate([{'previous':{}}],PIN),'ENTRY_KEYS'))
check('empty_original_rejected',lambda:reject(lambda:i.integrate([{'raw':b'','meta':b'{}','claimed':b'{}','projectionMeta':b'{}'}],PIN),'RAW_BYTES'))
raw=Path(sys.argv[2]).read_bytes()
assert i.sha(raw)=='0a1441881cf738304c0dfc9c533034c7c0dd04045d4fa46f6c9f444d736ba2ba'
check('actual_code_archive_not_raw_bound',lambda:reject(lambda:i.integrate([{'raw':raw,'meta':b'{}','claimed':b'{}','projectionMeta':b'{}'}],PIN),'RAW_HASH'))
check('duplicate_metadata_rejected',lambda:reject(lambda:i.integrate([{'raw':raw,'meta':b'{"x":1,"x":2}','claimed':b'{}','projectionMeta':b'{}'}],PIN),'DUPLICATE_JSON_MEMBER'))
_,node=i.verify_local(PIN)
def child_empty():
    p=subprocess.run([str(node),'--permission','--allow-fs-read='+str(ROOT),str(ROOT/'project-reparsed.mjs')],input=b'[]',capture_output=True);assert p.returncode!=0 and b'REPARSED_CHAIN_REQUIRED' in p.stderr and not p.stdout
check('native_child_rejects_empty_chain',child_empty)
print(json.dumps({'schema':'WORK42_CODE_ONLY_CONTROL_1','checks':checks,'passed':len(checks),'actualCardInputs':0,'positiveReparsedProjections':0,'actualRaceInvocations':0,'formalAdmission':False,'sourceRightsEstablished':False,'runtimeManifestSHA256':PIN},ensure_ascii=False,indent=2))

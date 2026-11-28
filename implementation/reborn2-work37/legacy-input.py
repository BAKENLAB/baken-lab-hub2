"""Invoke the exact old historical reader and Work35 projection; output only to the local verifier pipe."""
import hashlib, json, sys, copy
from pathlib import Path

PINS = {'nar_daily_csv_bridge.py':'b810cbab8d27ec081e725a6ff584b021736e83784f0280f01187bae536868402', 'common_material_supply.py':'5c1bf40fc6ba9de34d417411356abfd70faa9a1b6a978d745ffade22f25fa17e'}

def require(condition, reason):
    if not condition: raise ValueError(reason)

def read_sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def main():
    base, zip_path, acquired, post = sys.argv[1:]
    base = Path(base).resolve()
    for file, pin in PINS.items(): require(read_sha(base/file)==pin,'LEGACY_DEPENDENCY_SHA')
    require(read_sha(zip_path)=='044931b45373025f5b5dc1fe30050dc8d82d3feb0fa64eddf7a68b9a9d7284c1','ZIP_SHA')
    sys.path.insert(0,str(base))
    from nar_daily_csv_bridge import build_historical_material
    from common_material_supply import project_local, assert_clean
    p=build_historical_material(zip_path,acquired,post)
    # Only the historical source reader is inherited. The old crosswalk/READY is not an authority.
    reported=p.get('formal_analysis_ready') is True
    gated=copy.deepcopy(p)
    gated['formal_analysis_ready']=False
    gated['remaining_gate']='WORK37_IDENTITY_AND_SOURCE_ADMISSION_REQUIRED'
    projected=project_local(gated)
    assert_clean(projected)
    require(projected['formal_admission'] is False,'FORMAL_ADMISSION')
    print(json.dumps({'legacy':p,'projection':projected,'reportedReady':reported},ensure_ascii=False,separators=(',',':')))

if __name__=='__main__': main()

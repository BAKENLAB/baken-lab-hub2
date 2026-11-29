import hashlib,json,pathlib,sys,zipfile
root=pathlib.Path.cwd()
base=pathlib.Path("implementation/reborn2-pilot")
lockpath=base/"normal-runtime-lock-codex34.json"
lock=json.loads(lockpath.read_text())
files={str(lockpath),str(base/"codex34-native-load.mjs"),str(base/"codex34-integration-controls.mjs"),str(base/"codex34-replay.sh"),str(base/"codex34-pack.py"),".github/workflows/reborn2-codex34-native.yml"}
for entry in lock["files"]:
 p=pathlib.Path(entry["path"]); b=p.read_bytes()
 assert hashlib.sha256(b).hexdigest()==entry["sha256"],p
 assert hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()==entry["gitBlob"],p
 files.add(str(p))
import re
runner=(base/"codex34-native-load.mjs").read_text()
probes=json.loads(re.search(r"const originalProbes=(.*?);",runner).group(1))
for e in probes:
 p=pathlib.Path("research/reborn2-independent-tests")/e["name"]; assert hashlib.sha256(p.read_bytes()).hexdigest()==e["sha256"];files.add(str(p))
p=pathlib.Path("research/reborn2-independent-tests/probe-test20-dependency-contract.mjs")
assert hashlib.sha256(p.read_bytes()).hexdigest()=="d948ee087f63f6bdbfad0870622ae0acafc9cf09a43957d6e75bc3cb18ecab13"
files.add(str(p))
log=pathlib.Path(sys.argv[2]).read_bytes()
lines=log.decode().splitlines()
checks=[json.loads(s) for s in lines if s.startswith('{"id":') and '"dependencyState"' in s and '"match"' in s]
assert len(checks)==4 and all(r["match"] for r in checks),checks
assert [r["affirmativeRefs"] for r in checks[1:]]==[0,0,0],checks
payload={p:pathlib.Path(p).read_bytes() for p in sorted(files)}
payload["NATIVE-RECEIPT.log"]=log
payload["README.txt"]=("Codex34 code-only research reproducibility archive\nExecutable Git commit: "+sys.argv[1]+"\nNode v22.16.0 required. Unzip, cd archive root, run bash implementation/reborn2-pilot/codex34-replay.sh. Verify MANIFEST.sha256 with sha256sum -c MANIFEST.sha256. No npm packages or source acquisition. Code-only detached controls, no actual race invocation, no source or formal authorization, no publication/persistence. CI success is not 259/259 match. Work48 not included because fixed artifact unavailable at packaging.\n").encode()
payload["MANIFEST.sha256"]="".join(hashlib.sha256(b).hexdigest()+"  "+p+"\n" for p,b in sorted(payload.items())).encode()
with zipfile.ZipFile("codex34-code-only.zip","w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p,b in sorted(payload.items()):
  i=zipfile.ZipInfo(p,(2026,11,29,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b,compresslevel=9)
print("CODEX34_ZIP_SHA256",hashlib.sha256(pathlib.Path("codex34-code-only.zip").read_bytes()).hexdigest(),"entries",len(payload))

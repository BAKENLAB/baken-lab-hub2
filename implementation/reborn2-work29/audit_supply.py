"""Audit candidate coverage of the pinned Work27 receipt, without scoring or promotion."""
import collections, csv, hashlib, json, pathlib, sys
receipt, inventory, original_csv, out = map(pathlib.Path, sys.argv[1:])
assert hashlib.sha256(receipt.read_bytes()).hexdigest() == '7e5a47ce71dc3fd9ee60870e4aef2c434f2426a73e02957e6001ba35d7ce7c38'
assert hashlib.sha256(inventory.read_bytes()).hexdigest() == '4ce5687ee582caf92c2906920ded6e7aa3ecd18bbb6a7779805a55417abaa459'
assert hashlib.sha256(original_csv.read_bytes()).hexdigest() == 'c69bb5a357df47d7b13fca1926141c231ec48f922d63a779b578f2e85dc9076f'
data=json.loads(receipt.read_bytes()); items=json.loads(inventory.read_bytes()); ids=[i['id'] for i in items]
assert len(ids)==len(set(ids))==115 and data['formalAdmission'] is False
D='DIRECT_LIMIT'; A='ALL_KEYS_SOMEWHERE_NOT_CERTIFIED'; P='PARTIAL_CANDIDATE'; N='NO_REQUIRED_KEY'
counts=collections.Counter(); scopes={}; rows={i:{'counts':collections.Counter(),'missing_key_incidences':collections.Counter(),'formal':0} for i in ids}; seen=set(); missing=collections.Counter()
for r in data['results']:
    assert set(i['id'] for i in r['perItem'])==set(ids)
    scope=r['scope']; c=collections.Counter(); slots=0
    for item in r['perItem']:
        for s in item['subjects']:
            key=(scope,item['id'],s['no']); assert key not in seen; seen.add(key)
            assert s['formal'] is False; slots+=1
            direct=s['direct']=='DIRECT_MEASUREMENT_NOT_PUBLISHED'; present=bool(s['availableEvents'] or s['currentKeys']); status=D if direct else A if not s['missing'] else P if present else N
            counts[status]+=1; c[status]+=1; rows[item['id']]['counts'][status]+=1
            missing.update(s['missing']); rows[item['id']]['missing_key_incidences'].update(s['missing'])
    assert c==collections.Counter(r['counts']); scopes[scope]={'slots':slots,'counts':dict(c)}
with original_csv.open(encoding='utf-8-sig',newline='') as f:
    records=list(csv.DictReader(f)); assert len(records)==len(seen)==3565
    assert {(r['scope'],r['item'],int(r['horse_no'])) for r in records}==seen
    assert collections.Counter(r['status'] for r in records)==counts
assert all(sum(v['counts'].values())==31 for v in rows.values())
result={'schema':'WORK29_CANDIDATE_COVERAGE_AUDIT_1','receipt_sha256':hashlib.sha256(receipt.read_bytes()).hexdigest(),'subjects':31,'items':115,'slots':3565,'counts':dict(counts),'formal_admitted':0,'scopes':scopes,'per_item':rows,'missing_key_incidences':dict(sorted(missing.items(),key=lambda kv:(-kv[1],kv[0]))),'meaning':{'ALL_KEYS_SOMEWHERE_NOT_CERTIFIED':'candidate key presence, not semantic or joint source sufficiency','PARTIAL_CANDIDATE':'partial source material','NO_REQUIRED_KEY':'no candidate key in this retained packet, not global nonpublication','DIRECT_LIMIT':'fixed inventory direct-measurement limitation, not a newly verified publisher refusal or nonpublication','formal_admitted':'no formal authorization or evidence promotion; not a count of factual observations','not_applicable':'not established per slot; do not infer from absence','not_published':'not independently verified per slot','blocked':'record only specific observed gate or source boundary'}}
out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'slots':3565,'counts':dict(counts),'formal_admitted':0,'unique_item_ids':len(rows),'missing_key_incidences':result['missing_key_incidences']},ensure_ascii=False))

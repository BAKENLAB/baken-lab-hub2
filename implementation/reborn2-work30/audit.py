import json, collections, sys, hashlib
old,new=map(lambda p:json.load(open(p)),sys.argv[1:3]); details=[]; a=collections.Counter();b=collections.Counter(); all_items=collections.Counter(); assert len(old['results'])==len(new['results'])==3
for x,y in zip(old['results'],new['results']):
    assert x['scope']==y['scope'] and x['perItem']==y['perItem'] and x['restored']==y['restored'] and x['counts']==y['counts']
    for k in ('peers','laps','currentEvidenceCount','referenceCounts','relations','classReasons','conflictReasons','sourceHeld','sourceRaw','personHeld','actualOwn','lapHeld','lapCount','formal'): assert x[k]==y[k],k
    oldrow={(h['no'],i['id']):h for i in x['perItem'] for h in i['subjects']}; newr=y['referenceAudit']['rows']; assert {(r['no'],r['item']) for r in newr}==set(oldrow) and len(newr)==len(oldrow)
    extra=[r for r in newr if r['referenceKeys'] and not (oldrow[r['no'],r['item']]['availableEvents'] or oldrow[r['no'],r['item']]['currentKeys'])]
    a.update(r['item'] for r in extra);b.update(r['item'] for r in newr if r['referenceKeys']);all_items.update(r['item'] for r in newr)
    details.append({'scope':x['scope'],'oldCandidateSlots':x['subjectAnyWithCurrent'],'referenceSlots':y['referenceAudit']['referenceSlotCount'],'newReferenceOnlySlots':len(extra),'commonSupplyDigest':y['commonSupplyDigest'],'priority':y['referenceAudit']['priority']})
assert len(all_items)==115 and set(all_items.values())=={31}; assert sum(a.values())==217 and sum(b.values())==476
print(json.dumps({'scope':'Retrospective reference layer, no item evidence promotion','details':details,'totalReferenceSlots':sum(b.values()),'newReferenceOnlySlots':sum(a.values()),'newReferenceOnlyByItem':dict(a),'allOldItemsUnchanged':True,'formal':0},ensure_ascii=False,indent=2))

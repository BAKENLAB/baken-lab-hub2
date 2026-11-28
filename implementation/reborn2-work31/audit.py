# Compare exact Work30 and Work31 private native receipts; no semantic promotion.
import json, collections, sys, hashlib
sha=lambda p:hashlib.sha256(open(p,'rb').read()).hexdigest()
assert sha(sys.argv[1])=='abcbc388daad06367768d7e331ffa26337618c5567b769e853b501d83a2a9ee0'
old,new=[json.load(open(p)) for p in sys.argv[1:3]]
assert sha(sys.argv[2])==sha(sys.argv[3])
summary=[]; total=collections.Counter(); item=collections.Counter(); fields=collections.Counter(); ids=collections.Counter()
for a,b in zip(old['results'],new['results']):
    assert a['scope']==b['scope'] and a['referenceAudit']==b['referenceAudit']
    for k in ('peers','laps','currentRows','currentEvidenceCount','referenceCounts','classReasons','conflictReasons','sourceHeld','sourceRaw','personHeld','actualOwn','lapHeld','lapCount','formal','actualZeroDeltaCount'): assert a[k]==b[k],k
    for k in ('roster','idBound','history','cancelled','fullFields','conflicts','subjectSlots','directSlots','runSlots','formal'): assert a['restored'][k]==b['restored'][k],k
    x={(i['id'],h['no']):h for i in a['perItem'] for h in i['subjects']}; y={(i['id'],h['no']):h for i in b['perItem'] for h in i['subjects']}
    assert len(x)==len(y)==b['restored']['subjectSlots'] and set(x)==set(y)
    for k,h in x.items():
        j=y[k]; assert set(h['availableEvents'])<=set(j['availableEvents']) and set(j['missing'])<=set(h['missing']) and h['currentKeys']==j['currentKeys'] and h['direct']==j['direct'] and not j['formal']
    c=lambda rows:{k for k,h in rows.items() if h['availableEvents'] or h['currentKeys']}
    p,q=c(x),c(y); r={(z['item'],z['no']) for z in b['referenceAudit']['rows'] if z['referenceKeys']}; assert p<=q
    z=b['individualAudit']; assert not z['formal'] and not z['held'] and not z['heldAfterIntegration'] and z['boundRows']+z['unboundRows']==z['sourceRows'] and z['completeFields']==0
    assert b['restored']['archiveRows']-a['restored']['archiveRows']==z['sourceRows'];assert b['restored']['archiveBound']-a['restored']['archiveBound']==z['boundRows'];assert b['restored']['archiveEvents']-a['restored']['archiveEvents']==z['events']
    fields.update(f['key'] for f in z['acceptedNewFields']);ids.update(k[0] for k in x);item.update(k[0] for k in q-p)
    d={'slots':len(x),'oldCandidates':len(p),'newCandidates':len(q),'newCandidateSlots':len(q-p),'oldUnion':len(p|r),'newUnion':len(q|r),'newReferenceSlots':0,'removedMissingKeyIncidences':sum(len(set(h['missing'])-set(y[k]['missing'])) for k,h in x.items()),'newFields':len(z['acceptedNewFields']),'corroboratedFields':len(z['corroborated']),'newArchiveEvents':z['events'],'newArchiveRows':z['sourceRows'],'boundRows':z['boundRows'],'unboundRows':z['unboundRows'],'newPartialPairs':b['relations']-a['relations'],'formal':0}
    total.update(d);summary.append({'scope':a['scope'],**d,'digest':b['commonSupplyDigest']})
assert len(ids)==115 and set(ids.values())=={31};assert total['slots']==3565 and total['newFields']==33 and total['newCandidateSlots']==119 and total['newArchiveRows']==55
print(json.dumps({'schema':'WORK31_COVERAGE_COMPARISON_1','receiptSha256':sha(sys.argv[2]),'scopes':summary,'totals':dict(total),'newFieldTypes':dict(fields),'newCandidateSlotsByItem':dict(sorted(item.items())),'allOldCandidateEventsPreserved':True,'formal':0},ensure_ascii=False,indent=2))

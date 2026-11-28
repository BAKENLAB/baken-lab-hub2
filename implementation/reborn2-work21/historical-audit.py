import json,hashlib,sys,collections
from datetime import datetime

def canon(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
def audit(rows,inventory,cutoff):
    inv=[{'id':i['id'],'inputs':i['inputs'],'direct':i.get('work16Status')=='DIRECT_NOT_PUBLISHED' if 'work16Status' in i else bool(i.get('direct'))} for i in (inventory['rows'] if isinstance(inventory,dict) else inventory)]
    assert len(inv)==len({i['id'] for i in inv})==115 and sum(i['direct'] for i in inv)==15
    dt=datetime.fromisoformat; assert dt(cutoff).tzinfo
    assert len({(r['event'],r['pastNo']) for r in rows})==len(rows)
    out=[]
    for r in rows:
        available={k:v for k,v in r['facts'].items() if v.get('value') is not None and v.get('unit') and v.get('root') and dt(v['root']['availableBy'])<dt(cutoff)}
        if 'cornerGroups' in available: available['labels']={**available['cornerGroups'],'value':[{'slot':x['slot'],'label':x['label']} for x in available['cornerGroups']['value']],'unit':'label_only'}
        p=r.get('profileWitness');
        if p and p['horseId']==r['horseId'] and dt(p['observedAt'])<=dt(cutoff) and 'pedigreeLiteral' in available:
            available['official_pedigree']={**available['pedigreeLiteral'],'root':{'csv':available['pedigreeLiteral']['root'],'profile':p},'tier':'PROFILE_FIVE_FIELD_MATCH_CANDIDATE'}
        for i in inv:
            present=[{'key':k,'root':available[k]['root'],'unit':available[k]['unit']} for k in i['inputs'] if k in available]
            # These are historical row candidates, not a present target field. Identity does not equal field_identity.
            missing=[{'key':k,'reason':'HISTORICAL_CORPUS_NO_CURRENT_TARGET' if k.startswith('current_') or k=='field_identity' else 'NOT_PROVIDED_BY_THIS_CSV_SOURCE' if k in ('lap','positions','ordinalUnlabeled','reportedWinnerGap') else 'NOT_OBSERVED_OR_NOT_IMPLEMENTED'} for k in i['inputs'] if k not in available]
            out.append({'event':r['event'],'no':r['pastNo'],'horseId':r['horseId'],'identityStatus':r.get('identityStatus','UNBOUND'),'item':i['id'],'directMeasureStatus':'DIRECT_MEASUREMENT_NOT_PUBLISHED' if i['direct'] else 'NOT_A_DIRECT_MEASUREMENT_LIMIT','candidate':present,'missing':missing,'formal':False})
    return out

if __name__=='__main__':
    x=json.load(open(sys.argv[1])); inventory=json.load(open(sys.argv[2])); a=audit(x['daily'],inventory,'2026-11-29T02:25:17+09:00')
    by=collections.Counter((r['item'],bool(r['candidate']),not r['missing'],bool(r['horseId'])) for r in a)
    print(json.dumps({'rows':len(a),'allHistoricalSubjects':len({(r['event'],r['no']) for r in a}),'idBoundSlots':sum(bool(r['horseId']) for r in a),'idHeldSlots':sum(not r['horseId'] for r in a),'directLimited':sum(r['directMeasureStatus']=='DIRECT_MEASUREMENT_NOT_PUBLISHED' for r in a),'candidateSlots':sum(bool(r['candidate']) for r in a),'allListedSlots':sum(not r['missing'] for r in a),'distinctItemsAny':len({r['item'] for r in a if r['candidate']}),'distinctItemsAllListed':len({r['item'] for r in a if not r['missing']}),'boundCandidateSlots':sum(bool(r['candidate']) and bool(r['horseId']) for r in a),'boundAllListedSlots':sum(not r['missing'] and bool(r['horseId']) for r in a),'formal':0,'digest':hashlib.sha256(canon(a)).hexdigest()},ensure_ascii=False))

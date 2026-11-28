"""Stage1 private operator material bridge; no target outcome, no authority promotion."""
import datetime, collections, re
from crosswalk import validate, convert, event, ident, state, clock, colonclock, CODES

def require(x,m):
    if not x: raise ValueError(m)

def dt(x):
    d=datetime.datetime.fromisoformat(x.replace('Z','+00:00')); require(d.tzinfo is not None,'TZ'); return d

def link_target(target, roster, witnesses, archives):
    cut=dt(target['cutoff']); require(cut<dt(target['post']),'TARGET_TIME')
    require(len(roster)==target['expectedCount'] and len({h['no'] for h in roster})==len(roster),'DENOMINATOR')
    ids=[h['horseId'] for h in roster if h['horseId']];require(len(ids)==len(set(ids)),'DUPLICATE_ID')
    byno={h['no']:h for h in roster}; out=[]; held=[]; conflicts=[]; events={}; anchors=[]; seen=set()
    for w in witnesses:
        k=(w['track'],w['date'],w['raceNo']); no=w['pastNo']; h=byno.get(w['currentNo']); root=w['root']
        require(h and h['horseId']==w['horseId'] and h['name']==w['name'] and re.fullmatch(r'\d{11}',w['horseId']),'WITNESS_IDENTITY')
        require(w['date']<target['raceDate'] and dt(root['observedAt'])<=cut and root.get('sourceRef') and root.get('pin'),'WITNESS_TIME_OR_SOURCE')
        require(w['kind'] in ('REPORTED_CARD_HISTORY','STORED_ID_BOUND_CORNER'),'WITNESS_KIND')
        ek=(k,no,w['horseId']);require(ek not in seen,'DUPLICATE_WITNESS');seen.add(ek)
        candidates=[a for a in archives if k in a['race'] and dt(a['availableBy'])<cut]
        if len(candidates)!=1: held.append({'event':event(k),'pastNo':no,'horseId':w['horseId'],'reason':'CSV_MISSING_OR_MULTIPLE_ARCHIVES'});continue
        a=candidates[0];r=a['race'][k];hs=a['runners'][k]
        try: st,groups=validate(r,hs)
        except ValueError as e: held.append({'event':event(k),'pastNo':no,'horseId':w['horseId'],'reason':str(e)});continue
        matched=[x for x in hs if int(x['馬番'])==no and x['馬名']==w['name']]
        if len(matched)!=1 or not all(ident(matched[0])): held.append({'event':event(k),'pastNo':no,'horseId':w['horseId'],'reason':'EVENT_NUMBER_NAME_OR_TUPLE_MISMATCH'});continue
        row=matched[0]
        if w['kind']=='REPORTED_CARD_HISTORY':
            ok=st[no]=='CANCELLED' if w.get('status')=='CANCELLED' else st[no]=='FINISHED' and int(row['着順'])==w['finish'] and clock(row['タイム'])==colonclock(w['clock']) and float(row['上がり3F'])==w['final600']
            if not ok: held.append({'event':event(k),'pastNo':no,'horseId':w['horseId'],'reason':'RESULT_CONFLICT'});continue
        if w['kind']=='STORED_ID_BOUND_CORNER':
            for label,pos in w['corners']:
                same=[g for (slot,l),g in groups.items() if l in (str(label)+'角',str(label).translate(str.maketrans('1234','１２３４'))+'角')]
                if len(same)==1:
                    offset=0; bounds=None
                    for g in same[0]:
                        if no in g: bounds=(offset+1,offset+len(g));break
                        offset+=len(g)
                    if bounds is None or not bounds[0]<=pos<=bounds[1]: conflicts.append({'event':event(k),'pastNo':no,'horseId':w['horseId'],'label':label,'storedPosition':pos,'csvGroupOrdinalBounds':bounds,'status':'CORNER_SEMANTICS_OR_SOURCE_CONFLICT_HELD','witness':root,'csvSha':a['sha']})
        c=convert(a,k,row,groups,w['horseId']);c['currentNo']=w['currentNo'];c['identityWitness']=root;c['identityStatus']='EXACT_EVENT_NUMBER_NAME_WITH_STORED_NATIVE_ID_CANDIDATE';out.append(c)
        anchors.append({'tuple':ident(row),'horseId':w['horseId'],'event':event(k),'pastNo':no,'witness':root,'csvSha':a['sha'],'csvLine':row['_line']})
        if k not in events:
            events[k]={'event':event(k),'reportedCount':int(r['頭数']),'rawRowCount':len(hs),'rows':[],'recordedFullFinishField':False,'explicitStarterClassification':False}
            for x in hs: events[k]['rows'].append(convert(a,k,x,groups))
    # Same event/no identity witness only; other opponents remain unbound.
    for e in events.values():
        for row in e['rows']:
            match=[r for r in out if r['event']==e['event'] and r['pastNo']==row['pastNo']]
            require(len(match)<=1,'ARCHIVE_ID_CONFLICT')
            if match: row['horseId']=match[0]['horseId'];row['identityWitness']=match[0]['identityWitness']
    return {'target':target,'roster':roster,'matched':out,'held':held,'conflicts':conflicts,'archive':list(events.values()),'anchors':anchors,'formalAdmission':False}

def backlog(daily, existing, anchors):
    idx=collections.defaultdict(set); rev=collections.defaultdict(set)
    for a in anchors: idx[a['tuple']].add(a['horseId']);rev[a['horseId']].add(a['tuple'])
    old={(r['event'],r['pastNo']):r['horseId'] for r in existing}; new=[]; examined=0; conflicts=[]
    for k,hs in daily['runners'].items():
        if k[0] not in ('佐賀','高知'): continue
        ek=event(k)
        for h in hs:
            key=(ek,int(h['馬番']))
            if key not in old or old[key]: continue
            examined+=1;t=ident(h);ids=idx[t]
            if len(ids)==1:
                i=next(iter(ids))
                if rev[i]=={t}: new.append({'event':ek,'pastNo':key[1],'horseId':i,'status':'FULL_TUPLE_WITH_EXACT_PAST_EVENT_ID_CANDIDATE','anchorRefs':[a for a in anchors if a['tuple']==t and a['horseId']==i]})
                else: conflicts.append(key)
            elif len(ids)>1: conflicts.append(key)
    return {'examinedHeldRows':examined,'newCandidates':new,'conflicts':conflicts,'formalAdmission':False}

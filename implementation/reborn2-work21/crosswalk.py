import csv,io,zipfile,hashlib,re,json,collections,datetime,glob

STATUS={'出走取消':'CANCELLED','競走除外':'EXCLUDED','競走中止':'DID_NOT_FINISH','失格':'DISQUALIFIED'}
CODES={'佐賀':'32','高知':'31','船橋':'19','大井':'20','川崎':'21','浦和':'18','園田':'27','姫路':'28','名古屋':'24','笠松':'23','金沢':'22','門別':'36','盛岡':'10','水沢':'11'}
IDENT=('馬名','生年月日','父馬名','母馬名','母父馬名')
RACE={'競馬場':'track','競走年月日':'date','距離':'distance','芝ダート区分':'surface','回り':'direction','馬場':'going','条件':'classLiteral'}
HORSE={'着順':'finish','負担重量':'weight','馬体重':'bodyWeight','馬体重増減':'bodyWeightDelta','枠番':'draw','上がり3F':'final600','着差':'marginLiteral','父馬名':'sire','母馬名':'dam','母父馬名':'damsire'}
UNITS={'date':'YYYYMMDD','distance':'m','finish':'ordinal','weight':'kg','bodyWeight':'kg','bodyWeightDelta':'kg','draw':'ordinal','final600':'s','marginLiteral':'NAR_LITERAL','clock':'s','pedigreeLiteral':'names','cornerGroups':'group_index_not_ordinal'}

def require(x,m):
    if not x: raise ValueError(m)

def key(r):
    d=datetime.datetime.strptime(r['競走年月日'],'%Y%m%d').date(); n=int(r['レース番号']); require(1<=n<=14,'RACE_NO'); return (r['競馬場'],d.isoformat(),n)

def ident(r): return tuple(r[k] for k in IDENT)
def clock(x):
    require(re.fullmatch(r'\d{3,5}',x) is not None and int(x[-3:-1])<60,'CLOCK'); return round(int(x[:-3] or '0')*60+int(x[-3:-1])+int(x[-1])/10,1)
def colonclock(x):
    m,s=x.split(':'); return round(int(m)*60+float(s),1)
def state(r):
    f=r['着順'].strip(); g=r['着差'].strip()
    if f.isdigit() and int(f)>0 and g not in STATUS: return 'FINISHED'
    if not f and g in STATUS: return STATUS[g]
    return 'UNRESOLVED'

def corners(text):
    require(re.fullmatch(r'(?:\(\d+(?:,\d+)+\)|\d+)(?:[,=-](?:\(\d+(?:,\d+)+\)|\d+))*',text) is not None,'CORNER_SYNTAX')
    return [[int(i) for i in (a or b).split(',')] for a,b in re.findall(r'\(([0-9,]+)\)|([0-9]+)',text)]

def load(path, available_by, expected_sha=None):
    sha=hashlib.sha256(open(path,'rb').read()).hexdigest(); require(expected_sha is None or sha==expected_sha,'ZIP_SHA')
    with zipfile.ZipFile(path) as z:
        files=z.namelist(); require(len(files)==len(set(files)) and all('/' not in x and '\\' not in x for x in files),'ZIP_NAMES')
        def read(suffix,width,needed):
            m=[n for n in files if n.endswith(suffix)]; require(len(m)==1,'MEMBER'); raw=z.read(m[0]);require(raw.startswith(b'\xef\xbb\xbf'),'UTF8_BOM')
            c=csv.reader(io.StringIO(raw.decode('utf-8-sig'),newline=''),strict=True); h=next(c); require(len(h)==width and len(set(h))==width and set(needed)<=set(h),'HEADER')
            rows=[]
            for n,v in enumerate(c,2):
                require(len(v)==width,'ROW_WIDTH'); r=dict(zip(h,v)); r.pop('人気',None); r['_line']=n; r['_member']=m[0]; rows.append(r)
            return rows
        rs=read('_racelist.csv',66,list(RACE)+['レース番号','頭数']+[f'コーナー名称{i}' for i in range(1,9)]+[f'コーナー通過順{i}' for i in range(1,9)]+[f'ハロンタイム{i}' for i in range(1,16)])
        hs=read('_horselist.csv',36,list(IDENT)+list(HORSE)+['競馬場','競走年月日','レース番号','馬番','タイム','人気'])
    race={}; runners=collections.defaultdict(list)
    for r in rs:
        k=key(r); require(k not in race,'DUPLICATE_RACE');race[k]=r
    for h in hs:
        k=key(h);require(k in race,'ORPHAN_ROW');runners[k].append(h)
    return {'sha':sha,'availableBy':available_by,'race':race,'runners':runners,'counts':[len(rs),len(hs)]}

def validate(r,hs):
    nos=[int(h['馬番']) for h in hs]; statuses={int(h['馬番']):state(h) for h in hs}; finished={n for n,s in statuses.items() if s=='FINISHED'}; nonstart={n for n,s in statuses.items() if s in ('CANCELLED','EXCLUDED')}
    require(len(nos)==len(set(nos)) and all(1<=n<=24 for n in nos),'HORSE_NUMBERS')
    require(int(r['頭数'])==len(hs),'FIELD_COUNT')
    require('UNRESOLVED' not in statuses.values(),'RESULT_STATUS')
    ranks=sorted(int(h['着順']) for h in hs if state(h)=='FINISHED'); require(ranks==list(range(1,len(ranks)+1)),'FINISH_RANKS_OR_DEAD_HEAT_HELD')
    for h in hs:
        if state(h)=='FINISHED': clock(h['タイム'])
        else: require(h['タイム'] in ('','0') and not h['上がり3F'],'NONFINISH_CONFLICT')
    groups={}
    for i in range(1,9):
        name=r[f'コーナー名称{i}']; raw=r[f'コーナー通過順{i}'];require(bool(name)==bool(raw),'CORNER_LABEL')
        if raw:
            g=corners(raw); a=[n for x in g for n in x];require(len(a)==len(set(a)) and set(a)<=set(nos)-nonstart and finished<=set(a),'CORNER_MEMBERSHIP');groups[(i,name)]=g
    return statuses,groups

def event(k):return 'NAR-'+CODES[k[0]]+'-'+k[1].replace('-','')+'-'+str(k[2]).zfill(2)
def root(archive,row,col):return {'zipSha256':archive['sha'],'availableBy':archive['availableBy'],'sourceKind':'OPERATOR_SUPPLIED_NAR_CSV','member':row['_member'],'line':row['_line'],'sourceColumn':col}
def fact(archive,row,col,k,v=None):return {'value':row[col] if v is None else v,'sourceField':col,'unit':UNITS.get(k,'literal'),'root':root(archive,row,col),'tier':'USER_SUPPLIED_NAR_CSV_NOT_ORIGINAL_AUTHENTICATED'}
def convert(archive,k,h,groups,horse_id=None):
    r=archive['race'][k]; st=state(h);f={v:fact(archive,r,s,v,int(r[s]) if v=='distance' else r[s]) for s,v in RACE.items() if r[s]}
    for s,v in HORSE.items():
        if h[s] and (st=='FINISHED' or v not in ('finish','final600','marginLiteral')):
            if v in ('finish','weight','bodyWeight','bodyWeightDelta','draw','final600'):
                raw=h[s]
                if not re.fullmatch(r'[+-]?\d+(?:\.\d+)?',raw): continue
                value=float(raw) if '.' in raw else int(raw)
                if v!='bodyWeightDelta' and value<=0: continue
                f[v]=fact(archive,h,s,v,value)
            else: f[v]=fact(archive,h,s,v)
    if st=='FINISHED': f['clock']=fact(archive,h,'タイム','clock',clock(h['タイム']))
    if all(h[s] for s in IDENT[2:]): f['pedigreeLiteral']={'value':list(ident(h)[2:]),'root':root(archive,h,'父馬名/母馬名/母父馬名'),'unit':'names','tier':'CSV_PEDIGREE_LITERAL'}
    if h['性'] and h['齢']: f['sex_age']=fact(archive,h,'性','sex_age',h['性']+h['齢'])
    n=int(h['馬番']); cg=[{'slot':slot,'label':label,'group':j+1,'groupSize':len(g)} for (slot,label),gg in groups.items() for j,g in enumerate(gg) if n in g]
    if cg: f['cornerGroups']={'value':cg,'root':root(archive,r,'コーナー名称/通過順'),'unit':UNITS['cornerGroups'],'tier':'GROUP_NOT_PRECISE_ORDINAL'}
    return {'event':event(k),'pastNo':n,'horseId':horse_id,'status':st,'facts':f}

def crosswalk(daily,months,w,corpus_cutoff='2026-11-29T02:25:17+09:00'):
    dt=datetime.datetime.fromisoformat
    require(dt(daily['availableBy'])<dt(corpus_cutoff),'DAILY_AVAILABLE_AFTER_CUTOFF')
    require(all(dt(a['availableBy'])<dt(w['cardObserved']) for a in months.values()),'MONTHLY_AVAILABLE_AFTER_CARD')
    # Each source observation time is separate. Only stored card witness and month archive predate Saga5.
    monthly=[]; month_holds=[]; verified_identity={}; archive_rows={}
    for id,name,d,tr,rn,no,finish,t,final,status in w['pastWitnesses']:
        require(d<w['cardObserved'][:10],'PAST_WITNESS_DATE');k=(tr,d,rn);a=months[d[:7]];r=a['race'][k];hs=a['runners'][k];st,groups=validate(r,hs);h=next(x for x in hs if int(x['馬番'])==no)
        ok=h['馬名']==name and (st[no]=='CANCELLED' if status=='CANCELLED' else st[no]=='FINISHED' and int(h['着順'])==finish and clock(h['タイム'])==colonclock(t) and float(h['上がり3F'])==final)
        if not ok: month_holds.append([id,k,no]);continue
        require(all(ident(h)),'IDENTITY_TUPLE_EMPTY'); verified_identity.setdefault(id,set()).add(ident(h)); c=convert(a,k,h,groups,id); c['identityWitness']={'cardPin':w['cardPin'],'source':w['cardSource'],'observedAt':w['cardObserved'],'exactEventPastNoAndResult':True};monthly.append(c)
        archive_rows[k]={'event':event(k),'rawRowCount':len(hs),'rows':[],'context':{v:fact(a,r,s,v) for s,v in RACE.items() if r[s]},'recordedFullFinishField':False,'explicitStarterClassification':True,'unboundRows':[]}
    for k,e in archive_rows.items():
        a=months[k[1][:7]];r=a['race'][k];hs=a['runners'][k];st,groups=validate(r,hs)
        for h in hs:
            matches=[m for m in monthly if m['event']==e['event'] and m['pastNo']==int(h['馬番'])]; c=convert(a,k,h,groups,matches[0]['horseId'] if len(matches)==1 else None)
            if c['horseId']: e['rows'].append(c)
            else: e['unboundRows'].append(c)
    profiles={}; profile_tuples=collections.defaultdict(set)
    for id,*fields in w['profileViews']:
        require(re.fullmatch(r'\d{11}',id) and all(fields),'PROFILE_ID_FIELDS');profiles.setdefault(tuple(fields),set()).add(id);profile_tuples[id].add(tuple(fields))
    cards={(int(no),name): (id,jockey,kg) for no,id,name,jockey,kg in w['cardRoster']}
    known=collections.defaultdict(set)
    for name,tr,rn,no,id,count,same in w['candidatePairs']:known[name].add(id)
    for no,id,name,jockey,kg in w['cardRoster']:known[name].add(id)
    out=[];holds=[];events=[]
    for k,r in daily['race'].items():
        if k[0] not in ('高知','佐賀'):continue
        require(k[1]<corpus_cutoff[:10],'DAILY_EVENT_DATE')
        hs=daily['runners'][k]
        try: st,groups=validate(r,hs)
        except ValueError as exc: holds.append({'event':event(k),'rows':len(hs),'reason':str(exc)});continue
        bound=[]
        for h in hs:
            n=int(h['馬番']);t=ident(h);ids=set(profiles.get(t,set()))&known[h['馬名']];card=cards.get((n,h['馬名'])) if k==('佐賀','2026-11-28',5) else None
            exact_card=card is not None and card[1]==h['騎手名'] and float(h['負担重量'])==card[2] and st[n] not in ('CANCELLED','EXCLUDED')
            exact_month_ids={i for i,tuples in verified_identity.items() if tuples=={t} and i in known[h['馬名']]}
            if exact_card and (card[0] in ids or card[0] in exact_month_ids): ids.add(card[0])
            if any(profile_tuples[i] and profile_tuples[i]!={t} for i in known[h['馬名']]): reason='PROFILE_FIELD_CONFLICT';i=None
            elif len(known[h['馬名']])>1 or len(ids)>1: reason='AMBIGUOUS_ID';i=None
            elif len(ids)==1 and (k!=('佐賀','2026-11-28',5) or (exact_card and card[0] in ids)): i=next(iter(ids));reason='CARD_AND_PROFILE' if exact_card and i in profiles.get(t,set()) else 'CARD_AND_MULTI_MONTH_EVENT_WITNESS' if exact_card and i in exact_month_ids else 'PROFILE_FIVE_FIELD_MATCH_WITH_STORED_ID_CANDIDATE'
            else:i=None;reason='PROFILE_OR_EVENT_ID_WITNESS_MISSING' if known[h['馬名']] else 'NO_STORED_ID_CANDIDATE'
            c=convert(daily,k,h,groups,i);c['identityStatus']=reason;c['profileWitness']={'horseId':i,'observedAt':corpus_cutoff,'source':('https://sp.keiba.go.jp/KeibaWebSP/DataRoom/S_RaceHorseInfo?k_lineageLoginCode=' if i=='30004409866' else 'https://www.keiba.go.jp/KeibaWeb/DataRoom/RaceHorseInfo?k_activeCode=1&k_lineageLoginCode=')+i,'tier':'REPORTED_OFFICIAL_PROFILE_VIEW_NOT_RAW'} if i in profiles.get(t,set()) else None;out.append(c);bound.append(c)
        events.append({'event':event(k),'rows':len(bound),'bound':sum(bool(c['horseId']) for c in bound),'corners':len(groups),'laps':sum(bool(r[f'ハロンタイム{i}']) for i in range(1,16))})
    return {'daily':out,'dailyEvents':events,'dailyHeldRaces':holds,'monthly':monthly,'monthlyHeld':month_holds,'monthlyArchive':list(archive_rows.values()),'formalAdmission':False}

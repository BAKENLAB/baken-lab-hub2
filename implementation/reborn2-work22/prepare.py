"""Prepare private projections already compared to independently fetched source digests."""
import hashlib,json,re,collections,sys
from pathlib import Path
P=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/work22')
PINS={'jra-runs.tsv':'3029ebee477438fb43c3f68abfbaa0878b2d59d1b3a1ad82954e29b68b299063','jra-roster.tsv':'0fc30c423b1a06cb7ac5115cca3562f44bb1feb2c44e4895f0e9d48da1ae23bb','saga8.tsv':'405364754ba2cff6dec3a9b9cb4e6381899816be7d6539caa7a847b2a72840a1','card.tsv':'0a798ca53137e9093b4240950655fb267446e5d0a7e4a991b42ffee28b1de748','saga5-corners.tsv':'a5a088b2f239c9d6376595528c3d8b8bc78bf35527ed157e82fcc6f164c6637d','jra-archive.tsv':'4fa8481e99c9d8f5078c9d419607eb5addac11c13a46ac8054a5e6b79d4b050e'}
for n,h in PINS.items(): assert hashlib.sha256((P/n).read_bytes()).hexdigest()==h,n
CODES={'佐賀':'32','高知':'31','船橋':'19','大井':'20','川崎':'21','浦和':'18','園田':'27','姫路':'28','名古屋':'24','笠松':'23','金沢':'22','門別':'36','盛岡':'10','水沢':'11'}
JTRACK=dict(zip(['%02d'%i for i in range(1,11)],['札幌','函館','福島','新潟','東京','中山','中京','京都','阪神','小倉']))
def lines(n):return [l.split('\t') for l in (P/n).read_text().splitlines()]
def event(tr,d,n):return 'NAR-'+CODES[tr]+'-'+d.replace('-','')+'-'+str(n).zfill(2)
def ndate(s):return s[:4]+'-'+s[4:6]+'-'+s[6:]
def sec(s):a,b=s.split(':');return round(int(a)*60+float(b),1)
def iso(s):return s.replace(' ','T')+':00' if s.endswith('+00') else s
def facts(root,vals):return {k:{'value':v,'unit':u,'root':{**root,'sourceField':k},'tier':root.get('tier','REPORTED_SOURCE_PROJECTION')} for k,(v,u) in vals.items() if v is not None and v!='' and v!=[]}
def hist(n,i,e,pn,fs,st='FINISHED'):return {'currentNo':n,'horseId':i,'event':e,'pastNo':pn,'status':st,'facts':fs}
x=json.load(open(P/'csv-results.json')); targets=[]
# Saga5: full fixed card projection, independent stored corner witnesses and actual monthly CSV.
y=x['saga5'];base=[]
for j,w in enumerate(x['cardRows']):
 e=event(w['track'],w['date'],w['raceNo']); rt={**w['root'],'projectionSha':PINS['card.tsv'],'index':j,'tier':'REPORTED_CARD_NOT_RAW'}
 fs=facts(rt,{'date':(w['date'],'date'),'track':(w['track'],'literal'),'distance':(w['distance'],'m'),'going':(w['going'],'literal'),'finish':(w['finish'],'ordinal'),'clock':(sec(w['clock']) if w['clock'] else None,'s'),'final600':(w['final600'],'s'),'ordinalUnlabeled':(w['ordinalUnlabeled'],'ordinal_sequence_unlabeled'),'reportedWinnerGap':(w['reportedGap'],'s_reported_card_reference_winner_or_second')})
 base.append(hist(w['currentNo'],w['horseId'],e,w['pastNo'],fs,w['status']))
for no,i,e,pn,labels,positions,t,idx,ref in lines('saga5-corners.tsv'):
 rt={'pin':'c66d8b6a-fd27-407b-b750-6650d5ab4269','digest':'67d5ae4a8c358e4c53c19ac24711b8b5b1fbee3e2609ce946583875aaa6c03f2','observedAt':t,'index':int(idx),'sourceRef':ref,'projectionSha':PINS['saga5-corners.tsv'],'tier':'STORED_ID_BOUND_CORNER_NOT_ORIGINAL'}
 fs=facts(rt,{'labels':([int(v) for v in labels.split(',')],'corner_labels'),'positions':([int(v) for v in positions.split(',')],'ordinal_sequence_labeled')});base.append(hist(int(no),i,e,int(pn),fs,'UNKNOWN'))
targets.append({'target':y['target'],'roster':y['roster'],'history':base+y['matched'],'archive':y['archive'],'sourceConflicts':y['conflicts']})
# Saga8: full 29-row snapshot projection and the monthly CSV matched subset.
y=x['saga8'];base=[]
for w in x['saga8Witnesses']:
 rt={**w['root'],'projectionSha':PINS['saga8.tsv'],'tier':'STORED_ID_BOUND_CORNER_NOT_ORIGINAL'};fs=facts(rt,{'labels':([a[0] for a in w['corners']],'corner_labels'),'positions':([a[1] for a in w['corners']],'ordinal_sequence_labeled')})
 base.append(hist(w['currentNo'],w['horseId'],event(w['track'],w['date'],w['raceNo']),w['pastNo'],fs,'UNKNOWN'))
targets.append({'target':y['target'],'roster':y['roster'],'history':base+y['matched'],'archive':y['archive'],'sourceConflicts':y['conflicts']})
# JRA: actual stored live-run projection, stable native IDs, four prior runs each.
t={'circuit':'JRA','raceDate':'2026-11-23','track':'東京','raceNo':9,'cutoff':'2026-11-23T05:19:59.999Z','post':'2026-11-23T05:20:00Z','expectedCount':12,'rosterTier':'STORED_LIVE_ID_ROWS_NOT_INDEPENDENT_OFFICIAL_STATUS'}
roster=[];rr={};timestamp='2026-11-23T05:11:03.216+00:00';base=[]
for n,rid,i,suffix,name in lines('jra-roster.tsv'):
 n=int(n);root={'rowId':rid,'pin':'17a04666-2932-4304-8eb3-5c54f5a61ec9','sourceRef':'/JRADB/accessU.html?CNAME=pw01dud00'+i+'/'+suffix,'observedAt':timestamp,'updatedAt':timestamp,'projectionSha':PINS['jra-roster.tsv'],'tier':'STORED_JRA_LIVE_ROW'};h={'no':n,'horseId':i,'name':name,'status':'UNKNOWN','identityRoot':root};rr[n]=h;roster.append(h)
indices=collections.Counter()
for n,ref,pn,finish,clock,last,dist,surface,going,cl,cs,weight,body,margin in lines('jra-runs.tsv'):
 n=int(n);m=re.fullmatch(r'pw01sde(?:01|10)(\d{2})(\d{4})(\d{2})(\d{2})(\d{2})(\d{8})/[A-Fa-f0-9]{2}',ref);assert m
 code,year,meet,day,rn,d=m.groups();e='JRA-'+code+'-'+d+'-'+rn; root={**rr[n]['identityRoot'],'sourceRef':'/JRADB/accessS.html?CNAME='+ref,'index':indices[n],'projectionSha':PINS['jra-runs.tsv'],'tier':'STORED_JRA_ATTACHED_HISTORY_NOT_ORIGINAL'};indices[n]+=1
 fs=facts(root,{'date':(ndate(d),'date'),'track':(JTRACK[code],'literal'),'distance':(int(dist),'m'),'surface':(surface,'literal'),'going':(going,'literal'),'classLiteral':(cl,'literal'),'finish':(int(finish) if finish else None,'ordinal'),'clock':(sec(clock) if clock else None,'s'),'final600':(float(last) if last else None,'s'),'ordinalUnlabeled':([int(v) for v in cs.split(',')],'ordinal_sequence_unlabeled'),'weight':(float(weight),'kg'),'bodyWeight':(int(body),'kg'),'reportedMarginRaw':(float(margin) if margin else None,'s_stored_label_semantics_held')})
 base.append(hist(n,rr[n]['horseId'],e,int(pn),fs,'FINISHED' if finish else 'UNKNOWN'))
e='JRA-08-20251102-07';archive=[];rs=[]
for pn,rid,ref,finish,clock,margin,last,cs,updated,created in lines('jra-archive.tsv'):
 i=re.fullmatch(r'pw01dud(?:00|10)(\d{10})/[A-Fa-f0-9]{2}',ref).group(1);root={'rowId':rid,'archiveRaceId':'27168174-2cd2-4d10-8294-a7272cfe6f64','sourceRef':'/JRADB/accessS.html?CNAME=pw01sde1008202503110720251102/90','horseRef':'/JRADB/accessU.html?CNAME='+ref,'observedAt':iso(updated),'updatedAt':iso(updated),'createdAt':iso(created),'projectionSha':PINS['jra-archive.tsv'],'tier':'STORED_JRA_ARCHIVE_ROW_NOT_ORIGINAL'}
 fs=facts(root,{'finish':(int(finish),'ordinal'),'clock':(sec(clock),'s'),'marginLiteral':(margin,'JRA_LITERAL'),'final600':(float(last),'s'),'ordinalUnlabeled':([int(v) for v in cs.split()],'ordinal_sequence_unlabeled')});rs.append({'event':e,'pastNo':int(pn),'horseId':i,'status':'FINISHED','facts':fs,'root':root})
# Source-level lap is recorded but not forced to be individual or full-field certification.
root={'archiveRaceId':'27168174-2cd2-4d10-8294-a7272cfe6f64','sourceRef':'/JRADB/accessS.html?CNAME=pw01sde1008202503110720251102/90','observedAt':'2026-09-19T03:58:02.410Z','updatedAt':'2026-09-19T03:58:02.730Z','createdAt':'2026-09-19T03:58:02.795647Z','tier':'STORED_JRA_ARCHIVE_CONTEXT_NOT_ORIGINAL'}
segments=[12.7,10.9,12.6,13.1,12.8,12.1,12.5,12.2,11.6,11.3,11.5];vals={'distance':(2200,'m'),'surface':('芝','literal'),'going':('良','literal'),'direction':('右','literal'),'classLiteral':('1勝クラス','literal')}
if abs(sum(segments)-next(r['facts']['clock']['value'] for r in rs if r['facts']['finish']['value']==1))<0.051:vals['lap']=(segments,'s_race_level_200m_segments')
archive=[{'event':e,'rawRowCount':16,'reportedCount':16,'rows':rs,'context':facts(root,vals),'recordedFullFinishField':False,'explicitStarterClassification':False,'reportedArchiveComplete':False}]
targets.append({'target':t,'roster':roster,'history':base,'archive':archive,'sourceConflicts':[]})
json.dump(targets,open(P/'targets.json','w'),ensure_ascii=False); print([(z['target']['track'],z['target']['raceNo'],len(z['roster']),len(z['history']),len(z['archive'])) for z in targets])

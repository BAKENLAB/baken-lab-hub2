import sys,json,glob,hashlib,collections
sys.path.insert(0,'/tmp/work21-native')
from crosswalk import load,CODES
from target_csv import link_target,backlog
m=json.load(open('/tmp/work21_manifest.json'));w=json.load(open(m['witnessPath']));prior=json.load(open('/tmp/work21_result.json'))
archives=[load(x['path'],x['availableBy'],x['sha']) for x in m['months'].values()];archives.append(load(glob.glob('/mnt/data/work21/monthly/202605*')[0],'2026-09-18T09:00:00+09:00','c59865f6223e8749fb63d9ee43c41e1a01c3cd3e71f8e50e3647f750173fbb2a'))
daily=load('/mnt/data/20261128_1795867330_race (1)(2).zip',m['daily']['availableBy'],m['daily']['sha'])
t5={'circuit':'LOCAL','raceDate':'2026-11-28','track':'佐賀','raceNo':5,'post':'2026-11-28T17:00:00+09:00','cutoff':w['cardObserved'],'expectedCount':len(w['cardRoster']),'rosterTier':'REPORTED_DOM_CARD_NOT_RAW'}
r5=[{'no':no,'horseId':i,'name':n,'status':'ACTIVE','identityRoot':{'pin':w['cardPin'],'sourceRef':w['cardSource'],'observedAt':w['cardObserved']}} for no,i,n,j,kg in w['cardRoster']]; ids={r['horseId']:r['no'] for r in r5}
w5=[{'kind':'REPORTED_CARD_HISTORY','currentNo':ids[i],'horseId':i,'name':n,'date':d,'track':tr,'raceNo':rn,'pastNo':no,'finish':f,'clock':c,'final600':ff,'status':s,'root':{'pin':w['cardPin'],'sourceRef':w['cardSource'],'observedAt':w['cardObserved'],'priorEvent':(tr,d,rn),'pastNo':no}} for i,n,d,tr,rn,no,f,c,ff,s in w['pastWitnesses']]
t8={'circuit':'LOCAL','raceDate':'2026-11-22','track':'佐賀','raceNo':8,'post':'2026-11-22T10:10:00Z','cutoff':'2026-11-22T07:16:53.433Z','expectedCount':12,'rosterTier':'SNAPSHOT_ACTIVE_SUBJECTS_NOT_OFFICIAL_CARD'}; w8=[]; r8={}
for index,line in enumerate(open('/tmp/work22/saga8.tsv')):
 no,name,i,d,tr,rn,pn,cs,ts=line.rstrip('\n').split('\t'); no,rn,pn=map(int,(no,rn,pn));root={'pin':'f2274744-6506-49a3-9c85-329ca55c9cac','digest':'bef1927a54cb6c13b40472c381a0e0c1539d89ffb6b75104fc800f58921f48eb','sourceRef':'https://www.keiba.go.jp/KeibaWeb/TodayRaceInfo/RaceMarkTable?k_babaCode='+CODES[tr]+'&k_raceDate='+d.replace('-','%2F')+'&k_raceNo='+str(rn),'observedAt':ts,'priorEvent':(tr,d,rn),'pastNo':pn,'projectionRow':index}
 w8.append({'kind':'STORED_ID_BOUND_CORNER','currentNo':no,'horseId':i,'name':name,'date':d,'track':tr,'raceNo':rn,'pastNo':pn,'corners':[[int(v) for v in p.split(':')] for p in cs.split(',')],'root':root})
 rr={'no':no,'horseId':i,'name':name,'status':'UNKNOWN','identityRoot':root};
 if no in r8: assert r8[no]['horseId']==i and r8[no]['name']==name
 else: r8[no]=rr
cardrows=[]
for line in open('/tmp/work22/card.tsv'):
 i,d,tr,rn,no,st,f,c,ff,dist,g,cs,gap=line.rstrip('\n').split('\t');rr=next(z for z in r5 if z['horseId']==i)
 cardrows.append({'kind':'REPORTED_CARD_HISTORY','currentNo':rr['no'],'horseId':i,'name':rr['name'],'date':d,'track':tr,'raceNo':int(rn),'pastNo':int(no),'finish':int(f) if f else None,'clock':c or None,'final600':float(ff) if ff else None,'status':st or 'FINISHED','distance':int(dist),'going':g,'ordinalUnlabeled':[int(v) for v in cs.split(',')] if cs else [],'reportedGap':float(gap) if gap else None,'root':{'pin':w['cardPin'],'sourceRef':w['cardSource'],'observedAt':w['cardObserved'],'priorEvent':(tr,d,int(rn)),'pastNo':int(no)}})
x5=link_target(t5,r5,cardrows,archives);x8=link_target(t8,list(r8.values()),w8,archives);back=backlog(daily,prior['daily'],x5['anchors']+x8['anchors'])
for x in (x5,x8): print(json.dumps({'target':x['target'],'matched':len(x['matched']),'finished':sum(r['status']=='FINISHED' for r in x['matched']),'held':len(x['held']),'conflicts':len(x['conflicts']),'events':len(x['archive']),'archiveRows':sum(e['rawRowCount'] for e in x['archive']),'boundArchiveRows':sum(bool(r['horseId']) for e in x['archive'] for r in e['rows']),'subjectMatches':len(set(r['horseId'] for r in x['matched'])),'heldDetails':collections.Counter(h['reason'] for h in x['held']),'conflictDetails':x['conflicts']},ensure_ascii=False))
print('BACKLOG',json.dumps({'examined':back['examinedHeldRows'],'new':len(back['newCandidates']),'conflicts':len(back['conflicts']),'candidates':[(x['event'],x['pastNo'],x['horseId']) for x in back['newCandidates']]},ensure_ascii=False))
json.dump({'saga5':x5,'saga8':x8,'backlog':back,'saga8Witnesses':w8,'cardRows':cardrows},open('/tmp/work22/csv-results.json','w'),ensure_ascii=False)

import copy,json,sys,collections,hashlib
from crosswalk import load,crosswalk,validate,corners
import importlib
audit=importlib.import_module('historical-audit').audit

# Private input files only; tests mutate real records to check rejection, never create a race.
def run(daily,months,w,inventory):
    x=crosswalk(daily,months,w); a=audit(x['daily'],inventory,'2026-11-29T02:25:17+09:00'); checks=[]
    def ck(name,v):
        assert v,name;checks.append(name)
    def rejected(name,fn,reason):
        try: fn()
        except ValueError as e: ck(name,reason in str(e));return
        raise AssertionError(name)
    ck('denominator',len(a)==240*115)
    ck('ID-bound 10',len([r for r in x['daily'] if r['horseId']])==10)
    ck('no formal',all(not r['formal'] for r in a))
    ck('no lap',all('lap' not in r['facts'] for r in x['daily']))
    ck('no inferred positions',all('positions' not in r['facts'] for r in x['daily']))
    ck('nonfinish clocks missing',all('clock' not in r['facts'] for r in x['daily'] if r['status']!='FINISHED'))
    ck('8 month matches',len(x['monthly'])==8 and not x['monthlyHeld'])
    ck('all held rows retained',sum(not bool(r['horseId']) for r in a)==230*115)
    ck('direct limit',sum(r['directMeasureStatus']=='DIRECT_MEASUREMENT_NOT_PUBLISHED' for r in a)==240*15)
    ck('monthly fields',sum(e['rawRowCount'] for e in x['monthlyArchive'])==54)
    ck('monthly unbound',sum(len(e['unboundRows']) for e in x['monthlyArchive'])==46)
    ck('no month row complete',all(not e['recordedFullFinishField'] for e in x['monthlyArchive']))
    ck('no current target',all('field_identity' not in [z['key'] for z in r['candidate']] for r in a))
    ck('corner grouping',corners('1,(2,3)-4=5')==[[1],[2,3],[4],[5]])
    rejected('invalid corner rejected',lambda:corners('1,(2,3)-x'),'CORNER_SYNTAX')
    ck('zero sentinel not performance',all('clock' not in r['facts'] for r in x['monthly'] if r['status']=='CANCELLED'))
    y=copy.deepcopy(w);y['profileViews'][0][2]='19000101'; z=crosswalk(daily,months,y)
    ck('profile mismatch held',any(r['event']=='NAR-32-20261128-05' and r['pastNo']==1 and r['horseId'] is None and r['identityStatus']=='PROFILE_FIELD_CONFLICT' for r in z['daily']))
    y=copy.deepcopy(w);y['candidatePairs'].append(['ページェント','佐賀',5,1,'00000000000',1,False]);z=crosswalk(daily,months,y)
    ck('duplicate name ID held',any(r['event']=='NAR-32-20261128-05' and r['pastNo']==1 and r['horseId'] is None and r['identityStatus']=='AMBIGUOUS_ID' for r in z['daily']))
    rejected('late day',lambda:crosswalk(daily,months,w,'2026-11-28T20:50:00+09:00'),'DAILY_AVAILABLE_AFTER_CUTOFF')
    k=('佐賀','2026-11-28',5);r=daily['race'][k];hs=daily['runners'][k]
    rejected('missing field row',lambda:validate(r,hs[:-1]),'FIELD_COUNT')
    bad=copy.deepcopy(hs);bad[1]['馬番']=bad[0]['馬番'];rejected('duplicate number',lambda:validate(r,bad),'HORSE_NUMBERS')
    bad=copy.deepcopy(hs);bad[1]['着順']=bad[0]['着順'];rejected('duplicate rank held',lambda:validate(r,bad),'FINISH_RANKS_OR_DEAD_HEAT_HELD')
    bad=copy.deepcopy(r);bad['コーナー通過順1']='24,'+bad['コーナー通過順1'];rejected('unknown corner runner',lambda:validate(bad,hs),'CORNER_MEMBERSHIP')
    return checks

if __name__=='__main__':
    # private manifest: daily {path,availableBy,sha}; months {YYYY-MM:{path,availableBy,sha}}; witnessPath; inventoryPath
    m=json.load(open(sys.argv[1])); read=lambda z:load(z['path'],z['availableBy'],z['sha']);d=read(m['daily']);months={k:read(v) for k,v in m['months'].items()};w=json.load(open(m['witnessPath']));inv=json.load(open(m['inventoryPath']));c=run(d,months,w,inv);print(json.dumps({'passed':len(c),'checks':c,'formalAdmission':False},ensure_ascii=False))

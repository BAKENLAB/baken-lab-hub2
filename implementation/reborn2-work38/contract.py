"""Strict non-admitting capture metadata and microsecond time contract."""
import re
from datetime import datetime, timezone, timedelta, date

TRACKS={'LOCAL':{'門別','盛岡','水沢','浦和','船橋','大井','川崎','金沢','笠松','名古屋','園田','姫路','高知','佐賀'},'JRA':{'札幌','函館','福島','新潟','東京','中山','中京','京都','阪神','小倉'}}

def require(ok,why):
    if not ok: raise ValueError(why)

def epoch_micros(s):
    m=re.fullmatch(r'([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:\.([0-9]{1,6}))?(Z|[+-][0-9]{2}:[0-9]{2})',s) if isinstance(s,str) else None
    if not m:return None
    try:
        y,mo,d,h,mi,se=map(int,m.groups()[:6]);z=m[8];offset=0
        if z!='Z':
            zh,zm=int(z[1:3]),int(z[4:]);require(zh<=14 and zm<=59 and (zh!=14 or zm==0) and z!='-00:00','OFFSET')
            offset=(zh*60+zm)*(1 if z[0]=='+' else -1)
        t=datetime(y,mo,d,h,mi,se,int((m[7] or '').ljust(6,'0')),tzinfo=timezone.utc)
        delta=t-datetime(1970,1,1,tzinfo=timezone.utc)
        return (delta.days*86400+delta.seconds-offset*60)*1000000+delta.microseconds
    except (ValueError,OverflowError):return None

def timestamp(s):
    x=epoch_micros(s);require(x is not None,'INVALID_TIME');return x

def target(t):
    require(type(t) is dict,'TARGET_TYPE')
    base={'circuit','raceDate','track','raceNo','cutoff','post'};extra={'raceName','surface','distance'}
    require(base<=set(t)<=base|extra,'TARGET_KEYS');c=t['circuit']
    require(c in TRACKS and t['track'] in TRACKS[c] and type(t['raceNo']) is int and 1<=t['raceNo']<=12,'TARGET_EVENT')
    require(type(t['raceDate']) is str and re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}',t['raceDate']) and date.fromisoformat(t['raceDate']).isoformat()==t['raceDate'],'TARGET_DATE')
    p=timestamp(t['post']);cut=timestamp(t['cutoff']);require(cut<p,'TARGET_CUTOFF')
    start=timestamp(t['raceDate']+'T00:00:00+09:00');require(start<=p<start+86400000000,'POST_DATE_JST')
    if 'raceName' in t:require(type(t['raceName']) is str and 0<len(t['raceName'])<=200 and t['raceName'].strip(),'RACE_NAME')
    if 'surface' in t:require(t['surface'] in {'芝','ダート'},'SURFACE')
    if 'distance' in t:require(type(t['distance']) is int and 600<=t['distance']<=5000,'DISTANCE')
    if c=='JRA':require(extra<=set(t),'JRA_EXPECTED_CONDITIONS')
    return dict(t)

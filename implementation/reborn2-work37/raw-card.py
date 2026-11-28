"""Offline actual HTML observation adapter. No network, permission or admission authority.
Only exact supported DOM variants; a missing row or label is a hold, not an inference.
"""
import hashlib, json, re, sys, unicodedata
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit, parse_qsl, urljoin
from bs4 import BeautifulSoup

TRACKS={'門別':'36','盛岡':'10','水沢':'11','浦和':'18','船橋':'19','大井':'20','川崎':'21','金沢':'22','笠松':'23','名古屋':'24','園田':'27','姫路':'28','高知':'31','佐賀':'32'}
def req(c,m):
    if not c: raise ValueError(m)
def clean(s): return ' '.join(unicodedata.normalize('NFKC',s).split())
def text(node): return clean(node.get_text(' ',strip=True)) if node else ''
def timestamp(s):
    req(isinstance(s,str) and re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})',s),'TIME_FORMAT')
    req(not s.endswith('-00:00'),'UNKNOWN_OFFSET')
    t=datetime.fromisoformat(s.replace('Z','+00:00'))
    req(abs(t.utcoffset().total_seconds())<=50400,'TIME_OFFSET')
    return t

def official_url(raw,hosts,path):
    u=urlsplit(raw); req(u.scheme=='https' and u.netloc in hosts and u.path==path and not u.fragment,'SOURCE_URL')
    pairs=parse_qsl(u.query,keep_blank_values=True,strict_parsing=True);req(len(pairs)==len(dict(pairs)),'DUPLICATE_QUERY');return dict(pairs)

def profile(ref,source,circuit):
    if not isinstance(ref,str) or not ref or not (ref.startswith('https://') or (ref.startswith('/') and not ref.startswith('//'))) or re.search(r'\s',ref): return None
    url=urljoin(source,ref)
    try:
        if circuit=='LOCAL':
            q=official_url(url,{'www.keiba.go.jp'},'/KeibaWeb/DataRoom/HorseMarkInfo'); v=q.get('k_lineageLoginCode','')
            if set(q)-{'k_lineageLoginCode','k_activeCode'} or not re.fullmatch(r'\d{11}',v): return None
        else:
            q=official_url(url,{'www.jra.go.jp','jra.jp','sp.jra.jp'},'/JRADB/accessU.html');m=re.fullmatch(r'(?:pw|sw)01dud(?:00|10)(\d{10})/[0-9A-Fa-f]{2}',q.get('CNAME',''))
            if set(q)!={'CNAME'} or not m:return None
            v=m[1]
        return v,url
    except ValueError:return None

def observe(raw,meta):
    req(len(raw)>0 and len(raw)<=8_000_000,'BYTE_LIMIT')
    req(hashlib.sha256(raw).hexdigest()==meta.get('rawSha256'),'RAW_SHA_MISMATCH')
    t=meta['target'];c=t['circuit'];url=meta['sourceUrl'];date=t['raceDate'];track=t['track'];n=t['raceNo']
    req(c in {'LOCAL','JRA'} and type(n) is int and 1<=n<=12,'TARGET')
    req(datetime.strptime(date,'%Y-%m-%d').date().isoformat()==date,'DATE')
    req(timestamp(meta['observedAt'])<=timestamp(t['cutoff'])<timestamp(t['post']),'PRESTART_TIME')
    if c=='LOCAL':
        q=official_url(url,{'www.keiba.go.jp'},'/KeibaWeb/TodayRaceInfo/DebaTable')
        req(track in TRACKS and q=={'k_babaCode':TRACKS[track],'k_raceDate':date.replace('-','/'),'k_raceNo':str(n)},'EVENT_URL')
    else:
        q=official_url(url,{'www.jra.go.jp','jra.jp','sp.jra.jp'},'/JRADB/accessD.html')
        req(set(q)=={'CNAME'} and bool(q['CNAME']) and not re.search(r'\s',q['CNAME']),'CARD_REFERENCE')
    req(re.search(br'<(?:html|!doctype\s+html)\b',raw[:4096],re.I),'HTML_REQUIRED')
    soup=BeautifulSoup(raw,'html.parser'); req(soup.body is not None,'BODY_REQUIRED')
    rows=[];holds=[]; seen=set(); ids=set()
    def add(no,name,cell,i,j,markers):
        req(type(no) is int and 1<=no<=24 and no not in seen,'RUNNER_NUMBER_OR_DUPLICATE');seen.add(no)
        name=clean(name); candidates=[]
        for a in cell.find_all('a',href=True):
            if not name or text(a)!=name:continue
            p=profile(a['href'],url,c)
            if p:candidates.append(p)
        state='UNKNOWN';cancel='出走取消' in markers;exclude='競走除外' in markers
        if cancel and exclude:holds.append({'no':no,'reason':'CONFLICTING_STATUS'})
        elif cancel:state='CANCELLED'
        elif exclude:state='EXCLUDED'
        root={'sourceRef':url,'observedAt':meta['observedAt'],'rawSha256':meta['rawSha256'],'rowIndex':i,'horseCellIndex':j,'sourceKind':'OFFLINE_HTML_CELL_OBSERVATION_NOT_AUTHENTICATED_CAPTURE','event':t}
        rec={'no':no,'name':name,'horseId':None,'profileRef':None,'status':state,'root':root}
        if len(candidates)==1:
            ident,ref=candidates[0];req(ident not in ids,'DUPLICATE_NATIVE_ID');ids.add(ident);rec.update(horseId=ident,profileRef=ref)
        else:holds.append({'no':no,'reason':'ROW_CELL_LINK_MISSING_OR_AMBIGUOUS'})
        if state=='UNKNOWN':holds.append({'no':no,'reason':'POSITIVE_CURRENT_STATUS_NOT_PROVEN'})
        rows.append(rec)
    if c=='JRA':
        # Desktop numbered-card selectors from deployed read-only parser; mobile variants not assumed equivalent.
        header=clean(' '.join(text(soup.select_one(k)) for k in ['.race_header','.race_title']))
        y,m,d=map(int,date.split('-'));req(re.search(rf'{y}年0?{m}月0?{d}日',header) and track in header,'CARD_HEADER')
        img=soup.select_one('.race_title .race_number img');req(img is not None and re.fullmatch(rf'/JRADB/img/race_number_main/race_num_0?{n}\.png(?:\?.*)?',img.get('src','')),'CARD_RACE_NUMBER')
        req(isinstance(t.get('raceName'),str) and t['raceName'] and text(soup.select_one('.race_name'))==clean(t['raceName']),'CARD_RACE_NAME')
        course=text(soup.select_one('.race_title .cell.course')); req(course and '障害' not in course,'CARD_COURSE')
        surface='ダート' if 'ダート' in course else '芝' if '芝' in course else None
        dist=re.search(r'(\d{3,4})\s*メートル',course.replace(',',''));req(surface==t.get('surface') and dist and int(dist[1])==t.get('distance'),'CARD_SURFACE_DISTANCE')
        post=re.search(r'発走時刻[:：]?\s*(\d{1,2})時(\d{2})分',header);req(post and timestamp(f'{date}T{int(post[1]):02d}:{post[2]}:00+09:00')==timestamp(t['post']),'CARD_POST')
        table=soup.select_one('table.basic.narrow-xy');req(table is not None,'NUMBERED_TABLE')
        for i,row in enumerate(table.select('tbody tr')):
            cells=row.find_all('td',recursive=False); hors=[(j,x) for j,x in enumerate(cells) if 'horse' in x.get('class',[])];nums=[x for x in cells if 'num' in x.get('class',[])]
            if not hors and not nums:continue
            req(len(hors)==len(nums)==1 and re.fullmatch(r'\d{1,2}',text(nums[0])),'NUMBERED_ROW')
            j,cell=hors[0];links=[a for a in cell.find_all('a',href=True) if profile(a['href'],url,c)];name=text(links[0]) if len(links)==1 else ''
            # Do not read past, odds or entire current row to infer active.
            markers=' '.join(text(x) for x in cells if set(x.get('class',[]))&{'status','cancel','excluded'})
            add(int(text(nums[0])),name,cell,i,j,markers)
    else:
        # Same horse-cell adjacency convention as the retained NAR diagnostic reader.
        for i,row in enumerate(soup.select('table tr')):
            cells=row.find_all(['td','th'],recursive=False); candidates=[]
            for j,cell in enumerate(cells):
                if j<1 or not any(profile(a['href'],url,c) for a in cell.find_all('a',href=True)):continue
                prefix=[text(x) for x in cells[:j]]
                ns=[int(k) for k in prefix if re.fullmatch(r'\d+',k)]
                if 1<=len(ns)<=2 and 1<=ns[-1]<=20:candidates.append((j,ns[-1]))
            if not candidates:continue
            req(len(candidates)==1,'AMBIGUOUS_LOCAL_ROW');j,no=candidates[0]
            # Only the horse cell's explicit cancellation/exclusion literal, not past history.
            cell=cells[j]; links=[a for a in cell.find_all('a',href=True) if profile(a['href'],url,c)];name=text(links[0]) if len(links)==1 else text(cell)
            add(no,name,cell,i,j,text(cell))
        req(rows,'NO_LOCAL_ROWS')
        # Header prefix before the first identified horse; only event verification, no market values emitted.
        body=text(soup.body);name=rows[0]['name'];req(name and name in body,'HEADER_BOUNDARY');header=body.split(name,1)[0]
        y,m,d=map(int,date.split('-'));req(re.search(rf'{y}年0?{m}月0?{d}日',header) and track in header and re.search(rf'第0?{n}競走',header),'CARD_HEADER')
    req(rows,'EMPTY_CARD')
    holds.extend(['INDEPENDENT_DECLARED_DENOMINATOR_REQUIRED','CORRECTION_STREAM_REQUIRED','CAPTURE_AND_SOURCE_USE_PERMISSION_REQUIRED','NORMAL_ADMISSION_REQUIRED'])
    return {'schema':'WORK37_CURRENT_CARD_OBSERVATION_1','target':t,'source':{'sourceRef':url,'rawSha256':meta['rawSha256'],'observedAt':meta['observedAt']},'rows':rows,'holds':holds,'observedRowsHaveLinks':all(r['horseId'] for r in rows),'rowIdentityObservationReady':False,'formalAdmission':False,'publicationAllowed':False,'persistenceAllowed':False}

if __name__=='__main__':
    p,m=sys.argv[1:];result=observe(Path(p).read_bytes(),json.loads(Path(m).read_text()));print(json.dumps(result,ensure_ascii=False,separators=(',',':')))

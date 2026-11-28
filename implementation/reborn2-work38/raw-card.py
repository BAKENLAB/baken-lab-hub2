"""Offline actual HTML observation adapter. No network, permission or admission authority.
Only exact supported DOM variants; a missing row or label is a hold, not an inference.
"""
import hashlib, json, re, sys, unicodedata
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit, parse_qsl, urljoin
from bs4 import BeautifulSoup
from contract import timestamp, target

TRACKS={'門別':'36','盛岡':'10','水沢':'11','浦和':'18','船橋':'19','大井':'20','川崎':'21','金沢':'22','笠松':'23','名古屋':'24','園田':'27','姫路':'28','高知':'31','佐賀':'32'}
def req(c,m):
    if not c: raise ValueError(m)
def clean(s): return ' '.join(unicodedata.normalize('NFKC',s).split())
def text(node): return clean(node.get_text(' ',strip=True)) if node else ''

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
    req(type(meta) is dict and set(meta)=={'target','sourceUrl','rawSha256','observedAt'},'METADATA_KEYS')
    t=target(meta['target']);c=t['circuit'];url=meta['sourceUrl'];date=t['raceDate'];track=t['track'];n=t['raceNo']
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
    rows=[];holds=[]; seen=set(); ids=set(); conditions=[]
    def add(no,name,cell,i,j,markers):
        req(type(no) is int and 1<=no<=24 and no not in seen,'RUNNER_NUMBER_OR_DUPLICATE');seen.add(no)
        name=clean(name); candidates=[]
        for a in cell.find_all('a',href=True):
            if not name or text(a)!=name:continue
            p=profile(a['href'],url,c)
            if p:candidates.append(p)
        state='UNKNOWN';cancel='出走取消' in markers[0];exclude='競走除外' in markers[0]
        if cancel and exclude:holds.append({'no':no,'reason':'CONFLICTING_STATUS'})
        elif cancel:state='CANCELLED'
        elif exclude:state='EXCLUDED'
        root={'sourceRef':url,'observedAt':meta['observedAt'],'rawSha256':meta['rawSha256'],'rowIndex':i,'horseCellIndex':j,'sourceKind':'OFFLINE_HTML_CELL_OBSERVATION_NOT_AUTHENTICATED_CAPTURE','event':t,'role':'CURRENT_RUNNER','statusLocator':{'kind':'BOUNDED_CURRENT_STATUS_TEXT','cellIndices':markers[1]}}
        rec={'no':no,'name':name,'horseId':None,'profileRef':None,'status':state,'root':root}
        if len(candidates)==1:
            ident,ref=candidates[0];req(ident not in ids,'DUPLICATE_NATIVE_ID');ids.add(ident);rec.update(horseId=ident,profileRef=ref)
        else:holds.append({'no':no,'reason':'ROW_CELL_LINK_MISSING_OR_AMBIGUOUS'})
        if not name:holds.append({'no':no,'reason':'NAME_NOT_VERIFIED'})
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
        conditions=[{'key':'current_surface','value':surface,'unit':'literal','selector':'.race_title .cell.course'}, {'key':'current_distance','value':int(dist[1]),'unit':'m','selector':'.race_title .cell.course'}, {'key':'current_race_name','value':text(soup.select_one('.race_name')),'unit':'literal','selector':'.race_name'}]
        tables=soup.select('table.basic.narrow-xy');req(len(tables)==1,'NUMBERED_TABLE');table=tables[0]
        for i,row in enumerate(table.select('tbody tr')):
            cells=row.find_all('td',recursive=False); hors=[(j,x) for j,x in enumerate(cells) if 'horse' in x.get('class',[])];nums=[x for x in cells if 'num' in x.get('class',[])]
            if not hors and not nums:continue
            req(len(hors)==len(nums)==1 and re.fullmatch(r'\d{1,2}',text(nums[0])),'NUMBERED_ROW')
            j,cell=hors[0];links=[a for a in cell.find_all('a',href=True) if profile(a['href'],url,c)];name=text(links[0]) if len(links)==1 else ''
            # Do not read past, odds or entire current row to infer active.
            status_cells=[(k,x) for k,x in enumerate(cells) if set(x.get('class',[]))&{'status','cancel','excluded'}]
            markers=(' '.join(text(x) for _,x in status_cells),[k for k,_ in status_cells])
            add(int(text(nums[0])),name,cell,i,j,markers)
    else:
        # Explicit flat column header variant only. No profile link used to discover a numbered row.
        # Unsupported/merged schema fails the whole observation instead of emitting a partial field.
        matches=[]
        for table in soup.find_all('table'):
            trs=[r for r in table.find_all('tr') if r.find_parent('table') is table]
            for i,row in enumerate(trs):
                cells=row.find_all(['td','th'],recursive=False); labels=[text(x) for x in cells]
                if labels.count('馬番')==1 and labels.count('馬名')==1:
                    req(all(x.get('colspan','1')=='1' and x.get('rowspan','1')=='1' for x in cells),'UNSUPPORTED_MERGED_HEADER')
                    matches.append((trs,i,labels.index('馬番'),labels.index('馬名')))
        req(len(matches)==1,'LOCAL_EXPLICIT_NUMBERED_HEADER_REQUIRED');trs,header_i,no_i,horse_i=matches[0]
        for i,row in enumerate(trs[header_i+1:],header_i+1):
            cells=row.find_all(['td','th'],recursive=False)
            if not cells:continue
            # Flat current rows only; do not silently skip an ambiguous row or guess shifted indices.
            req(len(cells)>max(no_i,horse_i) and all(x.get('colspan','1')=='1' and x.get('rowspan','1')=='1' for x in cells),'UNSUPPORTED_LOCAL_ROW_LAYOUT')
            req(re.fullmatch(r'[0-9]{1,2}',text(cells[no_i])),'LOCAL_ROW_NUMBER_UNVERIFIED')
            cell=cells[horse_i]; links=[a for a in cell.find_all('a',href=True) if profile(a['href'],url,c)]
            name=text(links[0]) if len(links)==1 else ''
            add(int(text(cells[no_i])),name,cell,i,horse_i,(text(cell),[horse_i]))
        req(rows,'NO_LOCAL_ROWS')
        # Read only pre-table heading; never use horse name to establish header boundary.
        table=trs[header_i].find_parent('table'); heading=[]
        for el in soup.body.descendants:
            if el is table:break
            if isinstance(el,str) and el.parent.name not in {'script','style'}:heading.append(str(el))
        header=clean(' '.join(heading));y,m,d=map(int,date.split('-'))
        req(re.search(rf'{y}年0?{m}月0?{d}日',header) and track in header and re.search(rf'第0?{n}競走',header),'CARD_HEADER')
        post=re.search(r'発走(?:時刻)?[:：]?\s*(\d{1,2})[:：時](\d{2})(?:分)?',header)
        req(post and timestamp(f'{date}T{int(post[1]):02d}:{post[2]}:00+09:00')==timestamp(t['post']),'CARD_POST')
    req(rows,'EMPTY_CARD')
    holds.extend(['INDEPENDENT_DECLARED_DENOMINATOR_REQUIRED','CORRECTION_STREAM_REQUIRED','CAPTURE_AND_SOURCE_USE_PERMISSION_REQUIRED','NORMAL_ADMISSION_REQUIRED'])
    return {'schema':'WORK38_CURRENT_CARD_OBSERVATION_1','target':t,'source':{'sourceRef':url,'rawSha256':meta['rawSha256'],'observedAt':meta['observedAt']},'rows':rows,'conditions':conditions,'holds':holds,'observedRowsHaveLinks':all(r['horseId'] for r in rows),'rowIdentityObservationReady':False,'formalAdmission':False,'publicationAllowed':False,'persistenceAllowed':False}

if __name__=='__main__':
    p,m=sys.argv[1:];result=observe(Path(p).read_bytes(),json.loads(Path(m).read_text()));print(json.dumps(result,ensure_ascii=False,separators=(',',':')))

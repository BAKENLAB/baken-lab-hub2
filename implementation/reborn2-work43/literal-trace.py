"""Held-only DOM text trace. Not byte spans, provider authentication or admission."""
import hashlib, re, unicodedata
from bs4 import BeautifulSoup

def require(ok, why):
    if not ok: raise ValueError(why)

def literal(node):
    # Text after HTML decoding, BEFORE NFKC and whitespace collapse.
    return node.get_text(' ', strip=False)

def normalize(s):
    return ' '.join(unicodedata.normalize('NFKC', s).split())

def trace_text(node, field, locator):
    x=literal(node)
    return {'field':field,'locator':locator,'decodedLiteral':x,'normalized':normalize(x),'rule':'BS4_HTML_TEXT_SPACE_NFKC_SPLIT_JOIN_1'}

def locate(raw, observation, parser):
    require(hashlib.sha256(raw).hexdigest()==observation['source']['rawSha256'],'TRACE_RAW_HASH')
    soup=BeautifulSoup(raw,'html.parser'); c=observation['event']['circuit']; url=observation['source']['sourceRef']; tables=soup.find_all('table')
    p=parser.__globals__
    if c=='JRA':
        ts=soup.select('table.basic.narrow-xy');require(len(ts)==1,'TRACE_TABLE'); table=ts[0]; rows=table.select('tbody tr')
    else:
        require(c=='LOCAL','TRACE_CIRCUIT'); matches=[]
        for t in tables:
            rr=[r for r in t.find_all('tr') if r.find_parent('table') is t]
            for row in rr:
                labels=[p['text'](x) for x in row.find_all(['td','th'],recursive=False)]
                if labels.count('馬番')==labels.count('馬名')==1:matches.append((t,rr))
        require(len(matches)==1,'TRACE_TABLE');table,rows=matches[0]
    ti=next(i for i,t in enumerate(tables) if t is table); out=[]
    for r in observation['rows']:
        root=r['root'];i=root['rowIndex'];j=root['horseCellIndex'];n=root['numberCellIndex']; row=rows[i]
        cells=row.find_all('td' if c=='JRA' else ['td','th'],recursive=False)
        def loc(k):return {'tableIndex':ti,'rowIndex':i,'cellIndex':k}
        no=trace_text(cells[n],'number',loc(n)); require(no['normalized']==p['text'](cells[n]) and re.fullmatch(r'[0-9]{1,2}',no['normalized']) and int(no['normalized'])==r['no'],'TRACE_NUMBER')
        cell=cells[j];anchors=cell.find_all('a',href=True); links=[a for a in anchors if p['profile'](a['href'],url,c)]
        name=p['bounded_name'](cell,links);require(name==r['name'],'TRACE_NAME')
        chosen=links[0] if len(links)==1 else cell
        name_trace=trace_text(chosen,'name',{**loc(j),'anchorIndex':next((k for k,a in enumerate(anchors) if a is chosen),None)})
        if name:require(name_trace['normalized']==name,'TRACE_NAME_NORMALIZATION')
        # A rejected/ambiguous name is not upgraded from the cell's literal.
        name_trace['observedValue']=name or None
        candidates=[]
        for k,a in enumerate(anchors):
            if name and p['text'](a)==name:
                v=p['profile'](a['href'],url,c)
                if v:candidates.append({'anchorIndex':k,'hrefLiteral':a['href'],'resolvedProfileRef':v[1],'candidateId':v[0]})
        if len(candidates)==1:require((r['horseId'],r['profileRef'])==(candidates[0]['candidateId'],candidates[0]['resolvedProfileRef']),'TRACE_PROFILE_CANDIDATE')
        else:require(r['horseId'] is None and r['profileRef'] is None,'TRACE_PROFILE_MISSING')
        ss=[trace_text(cells[k],'status',loc(k)) for k in root['statusLocator']['cellIndices']]
        for t in ss:require(t['normalized']==p['text'](cells[t['locator']['cellIndex']]),'TRACE_STATUS_NORMALIZATION')
        markers=' '.join(t['normalized'] for t in ss);cancel='出走取消' in markers;exclude='競走除外' in markers
        status='CANCELLED' if cancel and not exclude else 'EXCLUDED' if exclude and not cancel else 'UNKNOWN'
        require(status==r['status'],'TRACE_STATUS')
        out.append({'no':r['no'],'number':no,'name':name_trace,'profileCandidates':candidates,'statusCells':ss,'observedStatus':status})
    return {'schema':'WORK43_DOM_LITERAL_TRACE_1','rawSha256':observation['source']['rawSha256'],'rows':out,'holds':['DOM_TEXT_NOT_RAW_BYTE_SPAN','PROFILE_ORIGINAL_REQUIRED','INDEPENDENT_DECLARED_COUNT_REQUIRED','OFFICIAL_STATUS_AND_CORRECTION_REQUIRED','HEADER_AND_CONDITION_LITERAL_TRACE_INCOMPLETE'],'analysisAllowed':False}

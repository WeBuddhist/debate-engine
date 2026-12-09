"""Extract the bsdus pa EPUB body into ordered paragraph records (JSONL)."""
import sys, json, re, xml.etree.ElementTree as ET
X='{http://www.w3.org/1999/xhtml}'
src, toc_path, out = sys.argv[1], sys.argv[2], sys.argv[3]
# toc: anchor -> (depth,label)
anchors={}
for line in open(toc_path, encoding='utf-8'):
    m=re.match(r'^( *)(.*?)  \[(.*)\]$', line.rstrip('\n'))
    anchors[m.group(3)]=(len(m.group(1))//2, m.group(2).strip())
root=ET.parse(src).getroot()
SEC={'གཞན་ལུགས་དགག་པ་ལ།':'refutation','རང་ལུགས་བཞག་པ་ལ།':'own_system','རྩོད་པ་སྤོང་བ་ལ།':'dispelling_objections'}
def text_of(el):
    parts=[];under=[];num=None
    def rec(e, ul):
        nonlocal num
        cls=e.get('class','')
        isul='underline' in cls
        if e.text:
            if 'number-color' in cls and num is None and not ''.join(parts).strip(): num=e.text.strip()
            parts.append(('<<' if isul and not ul else '')+e.text)
        elif isul and not ul: parts.append('<<')
        for c in e:
            rec(c, ul or isul)
            if c.tail: parts.append(c.tail)
        if isul and not ul: parts.append('>>')
    rec(el, False)
    t=''.join(parts).replace(' ',' ')
    t=re.sub(r'[ \t\r\n]+',' ',t).strip()
    under=[u.strip() for u in re.findall(r'<<(.*?)>>',t)]
    plain=t.replace('<<','').replace('>>','')
    return plain, under, num
recs=[]; ctx=['']*6; seq=0
for p in root.iter(X+'p'):
    pid=p.get('id'); cls=p.get('class','').split()[0] if p.get('class') else ''
    plain,under,num=text_of(p)
    if pid in anchors:
        d,lab=anchors[pid]; ctx[d]=lab
        for i in range(d+1,6): ctx[i]=''
        continue
    if not plain: continue
    seq+=1
    path=[c for c in ctx if c]
    r={'seq':seq,'path':path,'class':cls,'text':plain}
    if under: r['underlined']=under
    if num and cls.startswith('main-text'):
        r['number']=num
        r['text']=re.sub(r'^'+re.escape(num)+r'\s*','',plain)
    recs.append(r)
with open(out,'w',encoding='utf-8') as f:
    for r in recs: f.write(json.dumps(r,ensure_ascii=False)+'\n')
print(len(recs))

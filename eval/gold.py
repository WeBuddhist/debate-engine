"""Derive gold answers for consequences in the book's debates from the debate markers."""
import sys, json, re
D=[json.loads(l) for l in open(sys.argv[1],encoding='utf-8')]
CQ=re.compile(r'([^།]+?)\s*ཆོས་ཅན།\s*([^།]+?)(?:པར|བར|ར)་?ཐལ།\s*([^།]+?)(?:པའི|བའི|འི)་?ཕྱིར(?:་ཏེ)?(?=།|\s|$|་ཟེར)')
REPLY=[('མ་ཁྱབ','མ་ཁྱབ'),('རྩ་བར་མ་ཁྱབ','མ་ཁྱབ'),('རྟགས་མ་གྲུབ','རྟགས་མ་གྲུབ'),('མ་གྲུབ','རྟགས་མ་གྲུབ'),('ཁྱབ་པ་མ་འབྲེལ','མ་ཁྱབ'),('འདོད་དོ','འདོད'),('འདོད།','འདོད')]
out=[]
for d in D:
    t=d['text']; ms=list(CQ.finditer(t)); prev_s=None; last=None
    for i,m in enumerate(ms):
        before=t[max(0,m.start()-25):m.start()]; before_full=t[max(0,m.start()-200):m.start()]; after=t[m.end():m.end()+30]
        s,p,r=[g.strip() for g in m.groups()]
        s=re.sub(r'^.*(?:ཟེར་ན|ན་རེ|མ་གྲུབ་ན|འདོད་ན|མ་ཁྱབ་ན|ཁས་བླངས་སོ|།)\s*','',s).strip()
        gold=None; why=None
        if d['section']=='refutation' and re.search(r'མ་གྲུབ་ན།\s*$',before): gold,why='འདོད','proof of a reason'
        elif d['section']=='refutation' and re.search(r'འདོད་ན།\s*$',before): gold,why='འདོད','refuting an acceptance'
        elif d['section']=='refutation' and i==0 and re.search(r'པས་ཁྱབ་ཟེར་ན།\s*$',before): gold,why='མ་ཁྱབ',"opponent's false pervasion"
        if re.match(r'[།\s]*་?ཟེར་ན[།\s]*',after):
            rest=re.sub(r'^[།\s]*་?ཟེར་ན[།\s]*','',after)
            for w,a in REPLY:
                if rest.startswith(w): gold,why=a,"author's reply to an objection"; break
        # resolve the abbreviated form "དེ་ཆོས་ཅན། དེར་ཐལ། དེའི་ཕྱིར།"
        if s in ('དེ','དེ་ཉིད') and prev_s: s=prev_s
        if p=='དེ' or r=='དེ':
            cl=re.search(r'(.+?)་?ཡིན་ན[།\s]*(.+?)་?(མ་)?ཡིན་པས་ཁྱབ་(?:ཟེར|ཞེར|ཅེ)་ན།\s*$',before_full)
            if cl and i==0:
                if p=='དེ': p=cl.group(2).split('།')[-1].strip()+'་'+(cl.group(3) or '')+'ཡིན'
                if r=='དེ': r=cl.group(1).split('།')[-1].strip()+'་ཡིན'
            elif p=='དེ' and last and re.search(r'མ་གྲུབ་ན།\s*$',before): p=last[2]
        out.append({'debate':d['id'],'topic':d['topic_id'],'s':s,'p':p,'r':r,'gold':gold,'why':why,'prev':prev_s})
        last=(s,p,r)
        prev_s=s if s not in ('དེ',) else prev_s
json.dump(out,open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False)
import collections
print(len(out),'consequences;',collections.Counter(o['gold'] for o in out))

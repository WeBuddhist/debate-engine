"""Build knowledge-base files from paras.jsonl + toc.txt."""
import sys, json, re, os
paras_p, toc_p, outdir = sys.argv[1:4]
os.makedirs(outdir, exist_ok=True)
TIERS={'བསྡུས་པ་ཆུང་བའི་སྐོར།':'small','བསྡུས་པ་འབྲིང་བའི་སྐོར།':'middle','བསྡུས་པ་ཆེ་བའི་སྐོར།':'great'}
SEC={'གཞན་ལུགས་དགག་པ་ལ།':'refutation','རང་ལུགས་བཞག་པ་ལ།':'own_system','རྩོད་པ་སྤོང་བ་ལ།':'dispelling_objections'}
FRONT={'དཀར་ཆག །':'toc','གླེང་བརྗོད།':'foreword','༄༅། །ཐུན་མོང་བསྡུས་པའི་སྡོམ་ཚིག་བཞུགས་སོ། །':'root_verses',
 '༄༅། །ཐུན་མོང་བསྡུས་པའི་རྣམ་བཤད་འཇམ་དབྱངས་བཞད་པའི་འཛུམ་ཟེར་ཞེས་བྱ་བ་བཞུགས་སོ། །':'commentary_intro','མཇུག་གི་དོན།':'conclusion'}
# topic ids in order
topics=[]; tier=None
for line in open(toc_p,encoding='utf-8'):
    lab=re.sub(r'  \[.*$','',line.rstrip('\n')); d=(len(lab)-len(lab.lstrip(' ')))//2; lab=lab.strip()
    if lab in TIERS: tier=TIERS[lab]; continue
    if d==0 and tier and lab not in FRONT: topics.append((lab,tier))
tid={lab:(f't{i+1:02d}',t) for i,(lab,t) in enumerate(topics)}
P=[json.loads(l) for l in open(paras_p,encoding='utf-8')]
out_p=open(f'{outdir}/paragraphs.jsonl','w',encoding='utf-8')
for r in P:
    top=r['path'][0] if r['path'] else ''
    if top in tid:
        r['topic_id'],r['tier']=tid[top]; r['topic']=top
        r['section']=SEC.get(r['path'][1],'other') if len(r['path'])>1 else 'heading'
    else:
        r['topic_id']=None; r['section']=FRONT.get(top,'front_matter')
    r['id']=f"p{r['seq']:04d}"
    out_p.write(json.dumps({k:r[k] for k in ['id','topic_id','tier','topic','section','class','number','text','underlined'] if k in r},ensure_ascii=False)+'\n')
# ---- debate parsing ----
def clauses(t):
    return [c.strip() for c in re.split(r'(?<=[།])\s*', t) if c.strip() and c.strip()!='།']
def classify(c):
    s=c.rstrip('། ')
    if s.startswith('ཁ་ཅིག་ན་རེ'): return 'opponent_intro'
    if s.endswith('ཟེར་ན') or s.endswith('ཟེར'): return 'opponent_claim'
    if s.endswith('ཆོས་ཅན'): return 'subject'
    if s.startswith('ཁོ་ན་རེ') or s.startswith('ཁོ་རེ'): return 'opponent_intro'
    if s.endswith('མ་གྲུབ་ན'): return 'if_reason_unestablished'
    if s in ('ཁྱབ་སྟེ','ཁྱབ་པ་ཡོད་དེ'): return 'pervasion_established'
    if s in ('རྟགས་གྲུབ་སྟེ',): return 'reason_established'
    if s.startswith('རྩ་བར་འདོད་མི་ནུས'): return 'cannot_accept'
    if s in ('མ་ཁྱབ་ན','ཁྱབ་པ་མ་ཡིན་ན'): return 'if_no_pervasion'
    if s in ('རྩ་བར་འདོད་ན',): return 'if_accept_root'
    if s in ('འདོད་ན','འདོད་ན་') : return 'if_accept'
    if s.startswith('ཁྱབ་པ་འགྲིག') or s.startswith('ཁྱབ་པ་ཁས'): return 'pervasion_asserted'
    if s.startswith('འདོད་མི་ནུས'): return 'cannot_accept'
    if s.endswith('ཐལ'): return 'consequence'
    if s.endswith('ཕྱིར') or s.endswith('ཕྱིར་ཏེ'): return 'reason'
    if s in ('མ་ཁྱབ','རྟགས་མ་གྲུབ','འདོད','མི་འཐད','ཁྱབ'): return 'reply_'+{'མ་ཁྱབ':'no_pervasion','རྟགས་མ་གྲུབ':'reason_unestablished','འདོད':'accept','མི་འཐད':'untenable','ཁྱབ':'pervades'}[s]
    return 'statement'
deb=open(f'{outdir}/debates.jsonl','w',encoding='utf-8'); nd=0
for r in P:
    if 'number' not in r or r.get('section') not in ('refutation','dispelling_objections'): continue
    moves=[]
    for c in clauses(r['text']):
        moves.append({'type':classify(c),'text':c})
    claim=None
    m=re.match(r'^(?:ཁ་ཅིག་ན་རེ།\s*)?(.*?ཟེར་ན།)',r['text'])
    if m: claim=m.group(1)
    rec={'id':f"{r['topic_id']}-{ {'refutation':'R','dispelling_objections':'D'}[r['section']] }{r['number']}",
         'topic_id':r['topic_id'],'topic':r['topic'],'tier':r['tier'],'section':r['section'],'number':r['number'],
         'paragraph_id':r['id'],'opponent_claim':claim,'text':r['text'],'moves':moves}
    deb.write(json.dumps(rec,ensure_ascii=False)+'\n'); nd+=1
# ---- definitions ----
dfn=open(f'{outdir}/definitions.jsonl','w',encoding='utf-8'); nf=0
for r in P:
    if r.get('section')!='own_system' or 'underlined' not in r: continue
    t=r['text']
    # merge underline spans separated only by space/shad
    spans=[];pos=0
    for u in r['underlined']:
        i=t.find(u,pos)
        if i<0: continue
        if spans and re.fullmatch(r'[\s།]*',t[spans[-1][1]:i]): spans[-1][1]=i+len(u)
        else: spans.append([i,i+len(u)])
        pos=i+len(u)
    for a,b in spans:
        u=t[a:b].strip(' །'); i=a; before=t[max(0,i-120):i]
        m=re.search(r'([^།]*?)(?:གྱི|ཀྱི|གི|འི|ཡི)་?\s*མཚན་ཉིད་(?:ཡོད་དེ|ནི)།?\s*$',before)
        rec={'topic_id':r['topic_id'],'topic':r['topic'],'paragraph_id':r['id'],'definition':u,
             'definiendum':m.group(1).strip().split('། ')[-1] if m else None,'context':t[max(0,i-120):i+len(u)+40]}
        dfn.write(json.dumps(rec,ensure_ascii=False)+'\n'); nf+=1
# ---- readable markdown ----
md=open(f'{outdir}/text.md','w',encoding='utf-8')
md.write('# བསྡུས་པ་ཆེ་འབྲིང་ཆུང་གསུམ། (extracted from EPUB)\n\n')
last=(None,None)
for r in P:
    key=(r['topic_id'] or r['section'], r['section'])
    if key!=last:
        if r['topic_id'] and key[0]!=last[0]: md.write(f"\n## {r['topic_id']} {r['topic']} ({r['tier']})\n")
        elif not r['topic_id']: md.write(f"\n## {r['path'][0] if r['path'] else 'front matter'}\n")
        if r['topic_id']: md.write(f"\n### {r['section']}\n")
        last=key
    pre=f"**{r['number']}** " if 'number' in r else ''
    verse=r['class'].startswith('ཚིག་བཅད')
    md.write(('> ' if verse else '')+pre+r['text']+('  \n' if verse else '\n\n'))
json.dump([{'topic_id':v[0],'tier':v[1],'title':k} for k,v in tid.items()],open(f'{outdir}/topics.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('topics',len(tid),'debates',nd,'definitions',nf)

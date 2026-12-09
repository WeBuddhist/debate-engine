import sys, json, re
sys.path.insert(0, sys.argv[1])
from ontology_src import T, DISJOINT
paras=[json.loads(l) for l in open(sys.argv[2],encoding='utf-8')]
ids={t['id'] for t in T}
for t in T:
    for p in t['parents']+t['self_is']: assert p in ids,(t['id'],p)
    # cite the paragraph where the definition is stated
    if t['definition']:
        key=t['definition'].split('།')[-1].strip(' ་') or t['definition']
        hits=[p['id'] for p in paras if p.get('section')=='own_system' and key in p['text']]
        t['source']=hits[:3]
for g in DISJOINT:
    for x in g: assert x in ids,x
json.dump({'terms':T,'disjoint':DISJOINT},open(sys.argv[3],'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(T),'terms;',sum(1 for t in T if t.get('source')),'with cited definitions')

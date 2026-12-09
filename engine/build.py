"""Build ontology.json (v2) from onto/*.py. Each module may define T (terms via helpers), DISJOINT, RELATIONS, PAIRS."""
import sys, json, glob, importlib.util, os
here=os.path.dirname(os.path.abspath(__file__))
terms=[]; disjoint=[]; relations=[]; pairs={}
for f in sorted(glob.glob(os.path.join(here,'onto','t*.py'))):
    spec=importlib.util.spec_from_file_location(os.path.basename(f)[:-3], f); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    terms+=getattr(m,'T',[]); disjoint+=getattr(m,'DISJOINT',[]); relations+=getattr(m,'RELATIONS',[]); pairs.update(getattr(m,'PAIRS',{}))
ids={}
for t in terms:
    assert t['id'] not in ids, 'duplicate id '+t['id']; ids[t['id']]=t
out=[]
for t in terms:
    t=dict(t); d=t.pop('definition',None)
    for k in ('parents','self_is'): t[k]=[p for p in t.get(k,[])]
    for p in t['parents']+t['self_is']: assert p in ids,(t['id'],p)
    out.append(t)
    if d:
        did=t['id']+'_def'
        out.append({'id':did,'bo':d,'en':'definition of '+t['en'],'parents':[],'aliases':[],'kind':t.get('kind','class'),'same':t['id']})
        relations.append(['definition',did,t['id']])
for g in disjoint:
    for x in g: assert x in ids,('disjoint',x)
for r in relations:
    for x in r[1:3]: assert x in ids or x.endswith('_def'),('relation',r)
for k,v in pairs.items():
    for x in v: assert x.split('~')[0] in ids,('pair',k,x)
# cite the paragraph where each definition is stated
if len(sys.argv)>2:
    paras=[json.loads(l) for l in open(sys.argv[2],encoding='utf-8')]
    own=[p for p in paras if p.get('section')=='own_system']
    for t in out:
        if t['id'].endswith('_def'):
            key=t['bo'].split('།')[-1].strip(' ་')
            hits=[p['id'] for p in own if key and key in p['text']]
            if hits: ids[t['same']]['source']=hits[:3]
json.dump({'terms':out,'disjoint':disjoint,'relations':relations,'pairs':pairs},open(sys.argv[1],'w',encoding='utf-8'),ensure_ascii=False,indent=0)
print(len(terms),'terms,',len(relations),'relations,',len(disjoint),'divisions,',len(pairs),'pair abbreviations')

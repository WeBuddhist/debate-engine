"""Build ontology.json (v2) from onto/*.py. Each module may define T (terms via helpers), DISJOINT, RELATIONS, PAIRS."""
import sys, json, glob, importlib.util, os, re
here=os.path.dirname(os.path.abspath(__file__))
terms=[]; disjoint=[]; relations=[]; pairs={}; extra={}; overlays={}
origin={'disjoint':[],'relations':[],'pairs':{},'extra':[]}
def load(f):
    spec=importlib.util.spec_from_file_location(os.path.basename(f)[:-3], f); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
for f in sorted(glob.glob(os.path.join(here,'onto','t*.py'))):
    m=load(f)
    # provenance: every base term records the module (and the book it was taken from); nothing is geshe-reviewed yet
    for t in getattr(m,'T',[]): t.setdefault('prov',{'layer':'base','source':getattr(m,'SOURCE',os.path.basename(f)),'status':'draft'})
    terms+=getattr(m,'T',[]); disjoint+=getattr(m,'DISJOINT',[]); relations+=getattr(m,'RELATIONS',[]); pairs.update(getattr(m,'PAIRS',{}))
    for k,v in getattr(m,'EXTRA',{}).items(): extra.setdefault(k,[]).append(v)
    # per-fact provenance for the typed export (facts.json): which module contributed each group, relation, pair and EXTRA record
    _src=getattr(m,'SOURCE',os.path.basename(f))
    origin['disjoint']+=[_src]*len(getattr(m,'DISJOINT',[])); origin['relations']+=[_src]*len(getattr(m,'RELATIONS',[]))
    for k in getattr(m,'PAIRS',{}): origin['pairs'][k]=_src
    for k,v in getattr(m,'EXTRA',{}).items(): origin['extra'].append((k,v,_src))
# overlays: one per textbook; they change the base only through explicit override records
for f in sorted(glob.glob(os.path.join(here,'onto','overlays','*.py'))):
    m=load(f); overlays.setdefault(m.LAYER,{'source':m.SOURCE,'overrides':[]})['overrides']+=m.OVERRIDES
ids={}
for t in terms:
    assert t['id'] not in ids, 'duplicate id '+t['id']; ids[t['id']]=t
# EXTRA: later modules add aliases/parents to (or remove aliases from) earlier terms
for k,vs in extra.items():
    assert k in ids,('extra',k)
    for v in vs:
        t=ids[k]
        t['aliases']=[a for a in t['aliases'] if a not in v.get('remove_aliases',[])]+[a for a in v.get('aliases',[]) if a not in t['aliases']]
        t['parents']=t['parents']+[p for p in v.get('parents',[]) if p not in t['parents']]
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
for L,o in overlays.items():
    for r in o['overrides']:
        assert r['term'] in ids,('overlay',L,r['term'])
        for p in r.get('add_parents',[])+r.get('remove_parents',[]): assert p in ids,('overlay',L,p)
        assert r.get('source'),('overlay needs a source',L,r)
for k,v in pairs.items():
    for x in v: assert x.split('~')[0] in ids,('pair',k,x)
# cite the paragraph where each definition is stated, on the definiendum's provenance (prov.passages): an own-system
# paragraph that holds the definition's wording and names it as the definiendum's definition (X་ཀྱི་མཚན་ཉིད, X་ལ་མཚན་ཉིད).
# (This used to write to the source dicts in `ids`, not to the copies in `out`, so no citation reached ontology.json.)
# The paragraphs file defaults to data/paragraphs.jsonl, so a build run without the second argument keeps the citations.
cites={}
pfile=sys.argv[2] if len(sys.argv)>2 else os.path.join(here,'..','data','paragraphs.jsonl')
if os.path.exists(pfile):
    paras=[json.loads(l) for l in open(pfile,encoding='utf-8')]
    own=[p for p in paras if p.get('section')=='own_system']
    byid={x['id']:x for x in out}
    for t in out:
        if t['id'].endswith('_def'):
            key=t['bo'].split('།')[-1].strip(' ་'); d=byid[t['same']]
            stated=re.compile(re.escape(d['bo'])+'(?:འི|་ཀྱི|་གྱི|་གི|་ཡི|་ལ)་མཚན་ཉིད')
            hits=[p['id'] for p in own if key and key in p['text'] and stated.search(p['text'])]
            if hits: cites[d['id']]=hits[:3]; d['prov']=dict(d.get('prov') or {},passages=hits[:3])
json.dump({'terms':out,'disjoint':disjoint,'relations':relations,'pairs':pairs,'overlays':overlays},open(sys.argv[1],'w',encoding='utf-8'),ensure_ascii=False,indent=0)
print(len(terms),'terms,',len(relations),'relations,',len(disjoint),'divisions,',len(pairs),'pair abbreviations')
# Typed export (docs/architecture-review.md, Stage A): the same knowledge, one record per fact, each with its own frame,
# layer, source and status. It is written next to ontology.json as facts.json (generated and committed, because the courtyard
# loads it; FACTS=0 skips it). engine/core.js, the fact-based core the courtyard runs on, reads it. A failure here never
# stops the build: ontology.json is already written.
if os.environ.get('FACTS','1')!='0':
    try:
        sys.path.insert(0,here); import export_facts
        n=export_facts.write(os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])),'facts.json'),here,terms,disjoint,relations,pairs,overlays,origin,
                             cites)
        print('facts.json:',n,file=sys.stderr)
    except Exception as e:
        print('WARNING facts.json not written (ontology.json is fine):',repr(e),file=sys.stderr)

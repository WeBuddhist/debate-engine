"""Pull definition / division / illustration / equivalence sentences out of own_system sections."""
import sys, json, re
P=[json.loads(l) for l in open(sys.argv[1],encoding='utf-8')]
want=set(sys.argv[2].split(','))
KEY=re.compile(r'མཚན་ཉིད|དབྱེ་ན|དབྱེ་བ་ལ|མཚན་གཞི|དོན་གཅིག|ཡིན་ཁྱབ|ཁྱབ་མཉམ|འགལ་བ|ལྟ་བུ')
for r in P:
    if r['section']!='own_system' or r['topic_id'] not in want or r['class'].startswith('ཚིག་བཅད'): continue
    t=re.sub(r'“[^”]*”','',r['text'])
    t=re.sub(r'(ཞེས་|ཅེས་)?(གསུངས་པ|པ|བྱུང)?་?ལྟར[།\s]*','',t) if False else t
    sents=re.split(r'(?<=ཕྱིར།)|(?<=ཕྱིར་རོ། །)|(?<=སོ། །)|(?<=ནོ། །)|(?<=དོ། །)',t)
    for s in sents:
        s=s.strip()
        if KEY.search(s) and len(s)<400: print(r['topic_id'],r['id'],s)

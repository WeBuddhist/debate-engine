"""Thubten Gelek Gyatso, བསྡུས་གྲྭའི་སྤྱི་དོན་རིན་ཆེན་སྒྲོན་མེ (BDRC W17162, OCR txt).
It is an explanatory commentary, not a debate manual. It states proofs ("S ཆོས་ཅན། P ཡིན་ཏེ། R ཡིན་པའི་ཕྱིར།")
and analyses pervasions ("R ཡིན་ན་P ཡིན་པས་མ་ཁྱབ་སྟེ། COUNTEREXAMPLE ..."). Both become gold:
  eval/gold_rgd.json       proofs, gold འདོད (the author asserts them)
  eval/perv_rgd.json       pervasions, gold yes/no (with the counterexample text when given)
usage: python3 scripts/rgd/extract.py data/rgd/W17162_ocr.txt"""
import sys, re, json, os
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..')
code = open(os.path.join(here, '..', 'se', 'extract_se.py'), encoding='utf-8').read()
ns = {}; exec(code[code.index('def clean'):code.index('chapters = []')], {'re': re}, ns); clean = ns['clean']
raw = open(sys.argv[1], encoding='utf-8').read()
lines = [l for l in raw.split('\n') if l.strip() and not re.fullmatch(r'[\s༠-༩0-9]+', l)]
text = clean(''.join(l.strip() for l in lines))
text = re.sub(r'([^་།])(ཡིན་ན|ཆོས་ཅན)', r'\1་\2', text)
# sentences end at a shad; keep the shad to rebuild context
proofs, pervs = [], []
for m in re.finditer(r'(?:^|།)\s*([^།]{2,60}?)་?ཆོས་ཅན།\s*([^།]{2,80}?)(མ་ཡིན|ཡིན|ཡོད|མེད)་?(?:ཏེ|དེ)།\s*([^།]{2,90}?)(?:་པ|་བ)?(?:འི|ཡི)་ཕྱིར', text):
    s, p, cop, r = m.group(1).strip('་ '), m.group(2).strip('་ '), m.group(3), m.group(4).strip('་ ')
    if re.search(r'ཁྱོད|^དེ$|ཞེས|སྙམ', s) or not re.search(r'(ཡིན|ཡོད|མེད)$', r): continue
    P = (p + '་' + cop + '་') if p else (cop + '་')
    proofs.append({'debate': 'rgd-%d' % m.start(), 'topic': 'rgd', 's': s + '་', 'p': P, 'r': r + '་', 'gold': 'འདོད', 'why': 'the author proves it', 'prev': None})
for m in re.finditer(r'(?:^|།)\s*([^།]{2,60}?)་?(?:ཡིན|ཡོད)་ན་?([^།]{2,60}?)(མ་ཡིན|ཡིན|ཡོད|མེད)་པས་(?:ཀྱང་)?(མ་)?ཁྱབ་(?:སྟེ|དེ|ཏེ|པའི་ཕྱིར|ཅིང)།?\s*([^།]{0,80})', text):
    R, P, cop, neg, rest = m.group(1).strip('་ '), m.group(2).strip('་ '), m.group(3), m.group(4), m.group(5)
    if re.search(r'^(དེ|ཁྱོད|འོ་ན|གལ་ཏེ)|ཟེར|ཞེས|སྙམ|ཁ་ཅིག', R) or re.search(r'^(དེ|ཁྱོད)', P): continue
    cx = None
    if neg:
        c = re.match(r'(.+?)(?:་?(?:དེ་འདྲ|ཡིན་ཡང|ཡང་ཡིན|གང་ཞིག|ཆོས་ཅན|དེ་ཡང)|་?གཉིས་(?:དེ|ཀ)|་དེ་)', rest)
        cx = c.group(1).strip('་ ') if c else None
    st = m.start() + (1 if text[m.start()] == '།' else 0); en = text.find('། །', m.end()); en = en if 0 < en < m.end() + 400 else m.end() + 200
    pervs.append({'text': text[st:en + 1].strip(), 'id': 'rgd-%d' % m.start(), 'r': R + '་ཡིན་', 'p': (P + '་' + cop + '་') if P else cop + '་', 'gold': 'no' if neg else 'yes', 'cx': cx})
json.dump(proofs, open(os.path.join(root, 'eval', 'gold_rgd.json'), 'w'), ensure_ascii=False, indent=0)
json.dump(pervs, open(os.path.join(root, 'eval', 'perv_rgd.json'), 'w'), ensure_ascii=False, indent=0)
print(len(proofs), 'proofs,', len(pervs), 'pervasions (', sum(p['gold'] == 'no' for p in pervs), 'denied )')

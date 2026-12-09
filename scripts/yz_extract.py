"""Split Phurchok Jampa Gyatso's Yongzin Collected Topics (ཡོངས་འཛིན་བསྡུས་གྲྭ, Sera Jey Rigzod PDF ZKA192002)
into chapters, sections and debates, in the same shape as data/se/.
usage: pdftotext zka.pdf raw.txt; python3 yz_extract.py raw.txt OUTDIR"""
import sys, re, json, collections, os, importlib.util
here = os.path.dirname(os.path.abspath(__file__))
src, outdir = sys.argv[1], sys.argv[2]
L = [l.replace('\x0c', '') for l in open(src, encoding='utf-8').read().split('\n')]
# reuse the Se cleaner without running its main block
code = open(os.path.join(here, 'se', 'extract_se.py'), encoding='utf-8').read()
ns = {}; exec(code[code.index('def clean'):code.index('chapters = []')], {'re': re}, ns); clean = ns['clean']
CH = [  # id, tier, title, heading text (first match after the table of contents)
 ('yz01','small','ཁ་དོག་དཀར་དམར','དང་པོ་རིགས་ལམ་ཆུང་ངུའི་ནང་ཚན་ཁ་དོག'),
 ('yz02','small','གཞི་གྲུབ','གཉིས་པ་གཞི་གྲུབ་ཀྱི་རྣམ་གཞག'),
 ('yz03','small','ལྡོག་པ་ངོས་འཛིན','གསུམ་པ་ལྡོག་པ་ངོས་འཛིན་གྱི་རྣམ་གཞག'),
 ('yz04','small','ཡིན་ལོག་མིན་ལོག','བཞི་པ་ཡིན་ལོག་མིན་ལོག་གི་རྣམ་གཞག'),
 ('yz05','small','རྒྱུ་འབྲས་ཆུང་ངུ','ལྔ་པ་རྒྱུ་འབྲས་ཆུང་ངུའི་རྣམ་གཞག'),
 ('yz06','small','སྤྱི་དང་བྱེ་བྲག','དྲུག་པ་སྤྱི་དང་བྱེ་བྲག་གི་རྣམ་གཞག'),
 ('yz07','small','རྫས་ལྡོག','བདུན་པ་རྫས་ལྡོག་གི་རྣམ་གཞག'),
 ('yz08','middle','འགལ་འབྲེལ','དང་པོ་འགལ་འབྲེལ་ལ།'),
 ('yz09','middle','ཡོད་རྟོགས་མེད་རྟོགས','གཉིས་པ་ཡོད་རྟོགས་མེད་རྟོགས་བར་ཤུན'),
 ('yz10','middle','མཚན་མཚོན','གསུམ་པ་མཚན་མཚོན་གྱི་རྣམ་གཞག'),
 ('yz11','middle','རྒྱུ་འབྲས་ཆེ་བ','བཞི་པ་རྒྱུ་འབྲས་ཆེ་པའི་རྣམ་གཞག'),
 ('yz12','middle','རྗེས་འགྲོ་ལྡོག་ཁྱབ','ལྔ་པར་རྗེས་འགྲོ་ལྡོག་ཁྱབ'),
 ('yz13','great','ཐལ་འགྱུར་ཆུང་བ','ཐལ་འགྱུར་ཆུང་བ་ཞར་བྱུང་དང་བཅས་པའི་རྣམ་གཞག་བཤད་པ།'),
 ('yz14','great','དྲུག་སྒྲ','གཉིས་པ་ཞར་བྱུང་ལ་དྲུག་སྒྲའི་རྣམ་གཞག'),
 ('yz15','great','ཁས་ལེན་སོང་ཚུལ','གཉིས་པ་ཁས་ལེན་སོང་ཚུལ་གྱི་རྣམ་གཞག'),
 ('yz16','great','དགག་གཞི་དང་དྲིས་འཕངས','གསུམ་པ་དགག་གཞི་དང་དྲིས་འཕངས'),
 ('yz17','great','ཐལ་འགྱུར་ཆེ་བ','གཉིས་པ་ཐལ་འགྱུར་ཆེ་བའི་རྣམ་གཞག'),
 ('yz18','great','གཞན་སེལ་དགག་སྒྲུབ','གསུམ་པ་གཞན་སེལ་དགག་སྒྲུབ'),
 ('yz19','great','སེལ་འཇུག་སྒྲུབ་འཇུག','བཞི་པ་སེལ་འཇུག་སྒྲུབ་འཇུག'),
 ('yz20','great','ཡུལ་ཡུལ་ཅན་དང་བློ་རིག','རིགས་ལམ་ཆེ་བ་ཡུལ་ཡུལ་ཅན་དང༌། བློ་རིག'),
 ('yz21','great','རྟགས་རིགས','རིགས་ལམ་ཆེ་བ་རྟགས་རིགས་ཀྱི་རྣམ་གཞག'),
]
toc_end = next(i for i,l in enumerate(L) if l.startswith('བསྡུས་གྲྭའི་རྣམ་གཞག་བཤད་པ་ལ། རིགས་ལམ་ཆུང་ངུ'))
end = max(i for i,l in enumerate(L) if l.startswith('པར་བྱང་སྨོན་ཚིག'))
starts, pos = [], toc_end
for c in CH:
    i = next((i for i in range(pos, end) if L[i].startswith(c[3]) or (c[3] in L[i] and len(L[i]) < 120)), None)
    starts.append(i); pos = i + 1
running = collections.Counter(l.strip() for l in L if l.strip())
def keep(l):
    s = l.strip()
    if not s or re.fullmatch(r'[\d\s.]+|[a-z]', s): return False
    if running[s] > 8 and len(s) < 80: return False      # running heads
    return True
paras, debates, chapters = [], [], []
for ci, c in enumerate(CH):
    stop = starts[ci+1] if ci+1 < len(CH) else end
    text = clean('\n'.join(l for l in L[starts[ci]:stop] if keep(l)))
    tid = c[0]
    marks = []
    m = re.search(r'(?:ཁ་ཅིག|ཁོ)་ན་རེ།', text); marks.append((m.start() if m else 0, 'refutation'))
    m = re.search(r'(?:གཉིས་པ་)?རང་(?:གི་)?ལུགས་ལ།', text);  marks += [(m.start(), 'own_system')] if m else []
    m = re.search(r'(?:གསུམ་པ་)?རྩོད་པ་སྤོང་བ', text); marks += [(m.start(), 'dispelling_objections')] if m else []
    marks = sorted(set(marks))
    chapters.append({'topic_id': tid, 'tier': c[1], 'title': c[2], 'intro': text[:marks[0][0]]})
    for k, (p0, sec) in enumerate(marks):
        seg = text[p0:marks[k+1][0] if k+1 < len(marks) else len(text)]
        paras.append({'id': f'{tid}-{sec}', 'topic_id': tid, 'topic': c[2], 'tier': c[1], 'section': sec, 'text': seg})
        if sec == 'own_system':
            debates.append({'id': f'{tid}-O', 'topic_id': tid, 'topic': c[2], 'section': sec, 'number': 'O', 'text': seg}); continue
        n = 0
        for p in re.split(r'(?=(?:ཁ་ཅིག་ན་རེ|ཁོ་ན་རེ)།)', seg):
            if not re.match(r'(?:ཁ་ཅིག|ཁོ)་ན་རེ', p): continue
            n += 1
            claim = re.match(r'(?:ཁ་ཅིག|ཁོ)་ན་རེ།\s*(.{0,160}?(?:ཟེར་ན།|ཞེར་ན།|ཅེ་ན།))', p)
            debates.append({'id': f'{tid}-{"R" if sec == "refutation" else "D"}{n}', 'topic_id': tid, 'topic': c[2], 'section': sec,
                            'number': n, 'opponent_claim': claim.group(1) if claim else None, 'text': p.strip()})
os.makedirs(outdir, exist_ok=True)
for name, rows in (('paragraphs', paras), ('debates', debates)):
    with open(f'{outdir}/{name}.jsonl', 'w', encoding='utf-8') as f:
        for r in rows: f.write(json.dumps(r, ensure_ascii=False) + '\n')
json.dump(chapters, open(f'{outdir}/chapters.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(debates), 'debates', collections.Counter(d['section'] for d in debates))
for c in CH: print(c[0], c[2], sum(1 for d in debates if d['topic_id'] == c[0]), [p['section'][:3] for p in paras if p['topic_id'] == c[0]])

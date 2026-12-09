"""Pull definitions, illustrations and divisions out of Mugé Samten's ཤེས་བྱའི་རྣམ་གྲངས་བློ་གསལ་རིགས་སྒོ (OCR text).
Pattern in the book: "DEFINITION (དེ)། X་ཀྱི་མཚན་ཉིད། མཚན་གཞི་ནི། A། B་སོགས།" and "X་ལ་དབྱེ་ན། N ཡོད་དེ། ..."
usage: python3 extract_defs.py SOURCE.txt OUTDIR"""
import sys, re, json, os
src, outdir = sys.argv[1], sys.argv[2]
code = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'se', 'extract_se.py'), encoding='utf-8').read()
ns = {}; exec(code[code.index('def clean'):code.index('chapters = []')], {'re': re}, ns); clean = ns['clean']
L = open(src, encoding='utf-8').read().split('\n')
hits = [i for i, l in enumerate(L) if l.startswith('ཤེས་བྱའི་རྣམ་གྲངས་བཤད་པ')]
start = hits[1] if len(hits) > 1 else 0   # skip the table of contents when there is one
text = clean('\n'.join(l for l in L[start:] if not re.fullmatch(r'\s*[\d\s.()（）]*\s*', l)))
text = text.replace('བོ་', 'པོ་').replace('བོའི', 'པོའི').replace('བོ།', 'པོ།').replace('ཕ།', 'པ།')  # this edition writes བོ for པོ
text = re.sub(r'མཚན་ཉིད(?=[^།་\s])', 'མཚན་ཉིད། ', text)          # restore shads the OCR dropped
text = re.sub(r'མཚན་གཞི་ནི(?=[^།་\s])', 'མཚན་གཞི་ནི། ', text)
GEN = r'(?:་ཀྱི|་གྱི|་གི|འི|་ཡི)'
defs = []
for m in re.finditer(r'([^།]+?)' + GEN + r'་མཚན་ཉིད(?:་ནི)?།', text):
    term = m.group(1).strip()
    if len(term) > 40 or not term: continue
    before = text[:m.start()].rstrip(' །')
    # the definition is the clause before, with any "… གང་ཞིག །" clause in front of it
    parts = re.split(r'།\s*', before); d = parts[-1].strip()
    if len(parts) > 1 and parts[-2].strip().endswith('གང་ཞིག'): d = parts[-2].strip() + ' ' + d
    d = re.sub(r'་(?:དེ|ནི)$', '', d).strip()
    after = text[m.end():m.end() + 300]
    ill = []
    mm = re.match(r'\s*མཚན་གཞི་(?:ནི|ལ)།\s*(.+?)(?:་?(?:སོགས|ལྟ་བུ|ལྟར|རྣམས)|་ཡིན་ནོ|[།\s]*(?:སྒྲ་བཤད|དབྱེ་ན|མཚན་ཉིད|ཞེས))', after)
    if mm:
        ill = [x.strip(' ་') for x in re.split(r'[།]|\sདང་|་དང་།?', mm.group(1)) if x.strip(' ་')]
        ill = [x for x in ill if 1 < len(x) < 40 and 'ཆོས་ཅན' not in x]
    if 2 < len(d) < 160: defs.append({'term': term, 'definition': d, 'illustrations': ill})
divs = []
for m in re.finditer(r'([^།]{2,40}?)(?:་ལ)?་དབྱེ་ན།\s*(?:([^།]{1,15}?)\s*ཡོད་དེ[།\s]*)?(.{0,250})', text):
    divs.append({'term': m.group(1).strip(), 'count': (m.group(2) or '').strip(), 'text': m.group(3)})
os.makedirs(outdir, exist_ok=True)
with open(f'{outdir}/definitions.jsonl', 'w', encoding='utf-8') as f:
    for d in defs: f.write(json.dumps(d, ensure_ascii=False) + '\n')
with open(f'{outdir}/divisions.jsonl', 'w', encoding='utf-8') as f:
    for d in divs: f.write(json.dumps(d, ensure_ascii=False) + '\n')
open(f'{outdir}/text.txt', 'w', encoding='utf-8').write(text)
print(len(defs), 'definitions,', sum(len(d['illustrations']) for d in defs), 'illustrations,', len(divs), 'divisions')

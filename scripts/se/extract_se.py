"""Clean the OCR text of Se Ngawang Tashi's Collected Topics (བསེ་བསྡུས་གྲྭ) and split it into
chapters, sections and debates in the same shape as data/debates.jsonl.
usage: python3 extract_se.py SOURCE.txt OUTDIR"""
import sys, re, json, collections
src, outdir = sys.argv[1], sys.argv[2]
L = open(src, encoding='utf-8').read().split('\n')
start = next(i for i,l in enumerate(L) if l.startswith('དང་པོ། དབྱིབས་དང་ཁ་དོག'))
end = next(i for i,l in enumerate(L) if 'དྲིས་ལན་གཏེར་གྱི་ཁ་བྱང་བཞུགས' in l and i > start)
NUM = ['དང་པོ','གཉིས་པ','གསུམ་པ','བཞི་པ','ལྔ་པ','དྲུག་པ','བདུན་པ','བརྒྱད','དགུ་པ','བཅུ་པ','བཅུ་གཅིག་པ','བཅུ་གཉིས་པ',
       'བཅུ་གསུམ་པ','བཅུ་བཞི་པ','བཅོ་ལྔ་པ','བཅུ་དྲུག་པ','བཅུ་བདུན་པ','བཙོ་བརྒྱད་པ','བཅུ་དགུ་པ','ཉི་ཤུ་པ','ཉེར་གཅིག་པ',
       'ཉེར་གཉིས་པ','ཉེར་གསུམ་པ','ཉེར་བཞི་པ','ཉེར་ལྔ་པ','ཉེར་དྲུག་པ']
HEAD = re.compile(r'^(%s)[།་\s]*(.+?)རྣམ་གཞག་བཤད་པ' % '|'.join(NUM))

def clean(t):
    t = t.replace('༏','།').replace('༑','།').replace('༎','།།')
    t = re.sub(r'[^ༀ-࿿\s]', '', t)              # drop Latin/Chinese/digits OCR debris
    t = re.sub(r'་(\s*་)+', '་', t)                        # repeated tshegs
    t = re.sub(r'(?<![།ག])\s+', '', t)                     # spaces only after shad (or ག)
    t = re.sub(r'\s+', ' ', t)
    fixes = [('ཨིན','ཡིན'),('ཨང་','ཡང་'),('ཨན་ལག','ཡན་ལག'),('ཆོསན','ཆོས་ཅན།'),('ཁ་ཐོག','ཁ་དོག'),('ཡིནཔ','ཡིན་པ'),('ཚོས་','ཆོས་'),('རྟོཊ','རྟོག'),('ཚདམ','ཚད་མ'),('པཇི་','པའི་')]
    for a,b in fixes: t = t.replace(a,b)
    # restore shads the OCR dropped after fixed debate formulae
    t = re.sub(r'ཆོས་ཅན(?=[^།་\s])', 'ཆོས་ཅན། ', t)
    t = re.sub(r'ཆོས་ཅན\s+(?=[^།])', 'ཆོས་ཅན། ', t)
    t = re.sub(r'(པར|བར|ར)་ཐལ(?=[^།་])', r'\1་ཐལ། ', t)
    t = re.sub(r'ཕྱིར(?=[^།་ཏ])', 'ཕྱིར། ', t)
    t = re.sub(r'ཁྱབ་པ་ཁས(?=[^།་])', 'ཁྱབ་པ་ཁས། ', t)
    t = re.sub(r'((?:མ་གྲུབ|འདོད|མ་ཁྱབ|ཟེར)་ན)(?=[^།་སཱ])', r'\1། ', t)
    t = re.sub(r'(ན་རེ)(?=[^།་])', r'\1། ', t)
    t = re.sub(r'(?<!ཁ་)(?<!ཁ)ཅིག་ན་རེ', 'ཁ་ཅིག་ན་རེ', t)
    t = re.sub(r'(?<![མ]་)(?<!ཡང་)(?<=[།\s])གྲུབ་ན།', 'མ་གྲུབ་ན།', t)
    t = re.sub(r'(རྩོད་པ་སྤོང་བ་ལ|རང་གི་ལུགས་ལ)(?=[^།་])', r'\1། ', t)
    t = re.sub(r'།(?=[^།\s])', '། ', t)
    return re.sub(r'\s+', ' ', t).strip()

chapters = []
for i in range(start, end):
    m = HEAD.match(L[i].strip())
    if m: chapters.append((i, NUM.index(m.group(1))+1, m.group(2).strip('། ')))
paras, debates, root = [], [], []
for ci,(li,n,title) in enumerate(chapters):
    stop = chapters[ci+1][0] if ci+1 < len(chapters) else end
    body = '\n'.join(l for l in L[li:stop] if not re.fullmatch(r'\s*[\d\s.]*\s*', l))
    text = clean(body)
    tid = 'se%02d' % n
    # sections
    i_ref = text.find('གཞན་ལུགས་དགག་པ།')
    marks = [(i_ref,'refutation')]
    for m in re.finditer(r'རང་གི་ལུགས་ལ།', text): marks.append((m.start(),'own_system')); break
    for m in re.finditer(r'(?:དེ་ལ་)?རྩོད་པ་སྤོང་བ་ལ', text): marks.append((m.start(),'dispelling_objections')); break
    marks = sorted(x for x in marks if x[0] >= 0)
    root.append({'topic_id':tid,'number':n,'title':title,'root_verse':text[:marks[0][0]] if marks else text})
    for k,(pos,sec) in enumerate(marks):
        seg = text[pos:marks[k+1][0] if k+1 < len(marks) else len(text)]
        paras.append({'id':f'{tid}-{sec}','topic_id':tid,'topic':title,'section':sec,'text':seg})
        if sec == 'own_system':
            debates.append({'id':f'{tid}-O','topic_id':tid,'topic':title,'section':sec,'number':'O','text':seg}); continue
        parts = re.split(r'(?=(?:ཁ་ཅིག་ན་རེ|ཁོ་ན་རེ)།)', seg)
        num = 0
        for p in parts:
            if not re.match(r'(?:ཁ་ཅིག|ཁོ)་ན་རེ', p): continue
            num += 1
            claim = re.match(r'(?:ཁ་ཅིག|ཁོ)་ན་རེ།\s*(.{0,160}?(?:ཟེར་ན།|ཞེར་ན།|ཅེ་ན།))', p)
            debates.append({'id':f'{tid}-{"R" if sec=="refutation" else "D"}{num}','topic_id':tid,'topic':title,
                            'section':sec,'number':num,'opponent_claim':claim.group(1) if claim else None,'text':p.strip()})
import os; os.makedirs(outdir, exist_ok=True)
for name,rows in (('paragraphs',paras),('debates',debates)):
    with open(f'{outdir}/{name}.jsonl','w',encoding='utf-8') as f:
        for r in rows: f.write(json.dumps(r,ensure_ascii=False)+'\n')
json.dump(root, open(f'{outdir}/chapters.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(chapters),'chapters;',len(debates),'debates;',collections.Counter(d['section'] for d in debates))
for c in root: print(c['topic_id'], c['title'], sum(1 for d in debates if d['topic_id']==c['topic_id']))

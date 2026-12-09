# Typed facts that the term modules (onto/t*.py) cannot express. Loaded by export_facts.py only; ontology.json and the
# engine do not read them yet, so they change no answer. Every record needs a source; status stays 'draft' until reviewed.
# Literal: an id, or {'node': id, 'neg': True}.
FACTS = [
 # an explicit non-pervasion with the textbook's own counterexample (brief §3.1, rule R7)
 {'kind':'non_pervasion','from':'color','to':'red','counterexample':'manjushri_color','source':"EPUB bsdus pa che 'bring chung gsum: t01-R༡",
  'note':'ཁ་དོག་ཡིན་ན་དམར་པོ་ཡིན་པས་ཁྱབ་ཟེར་ན། འཇམ་དབྱངས་དཀར་པོའི་ཁ་དོག་ཆོས་ཅན།'},
 # comparison facts (brief §3.1): type, whether something is neither, and one illustration per corner. V4 checks them.
 {'kind':'comparison','a':'color','b':'red','type':'3P','wider':'color','neither':'with',
  'illustrations':{'both':'amitabha_color','aNotB':'manjushri_color','neither':'sound'},
  'source':"EPUB bsdus pa che 'bring chung gsum: t01-R༡",'note':'Corners chosen from the graph; VERIFY the standard illustrations.'},
 {'kind':'comparison','a':'permanent','b':'functioning','type':'MX','neither':'with',
  'illustrations':{'aNotB':'space','bNotA':'pot','neither':'rabbit_horn'},
  'source':"EPUB bsdus pa che 'bring chung gsum: t02 (established bases), passage to be cited",'note':'VERIFY: whether a non-existent is what the textbook gives as "neither" here.'},
 {'kind':'comparison','a':'conceptual','b':'valid','type':'4P','neither':'with',
  'illustrations':{'both':'sound_imperm_infer','aNotB':'sound_perm_concept','bNotA':'direct','neither':'blue_snow_consc'},
  'source':'Se Ngawang Tashi, bse bsdus grwa (terms from t21_se_additions.py), passage to be cited','note':'Corners chosen from the graph; VERIFY against a Lorig text. bNotA is a class, not an illustration.'},
]

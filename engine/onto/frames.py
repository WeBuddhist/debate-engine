# Frames: the perspectives under which a fact is asserted. Read by export_facts.py (not an ontology module: build.py loads only onto/t*.py).
# Two independent axes:
#   tenet  : whose system the fact belongs to (grub mtha'). No truth is inherited between systems; a frame sees another
#            frame's facts only through an explicit, sourced `imports` record.
#   layer  : whose reading of it (yig cha / author). 'base' = what every adopted textbook agrees on; overlays override explicitly.
# Everything marked VERIFY needs a geshe before it is relied on.
FRAMES = {
 'logic':        {'kind':'formal','bo':'རྟགས་རིགས་ཀྱི་རྣམ་གཞག','en':'debate formalism (answers, three modes, kinds of pervasion)','extends':[]},
 'vaibhashika':  {'kind':'tenet','bo':'བྱེ་བྲག་སྨྲ་བ','en':'Vaibhāṣika','extends':[]},
 'sautrantika':  {'kind':'tenet','bo':'མདོ་སྡེ་པ','en':'Sautrāntika','extends':[]},
 'sautrantika.agama':   {'kind':'tenet','bo':'ལུང་གི་རྗེས་འབྲང་གི་མདོ་སྡེ་པ','en':'Sautrāntika following scripture','extends':['sautrantika']},
 'sautrantika.reasoning':{'kind':'tenet','bo':'རིགས་པའི་རྗེས་འབྲང་གི་མདོ་སྡེ་པ','en':'Sautrāntika following reasoning','extends':['sautrantika']},
 'cittamatra':   {'kind':'tenet','bo':'སེམས་ཙམ་པ','en':'Cittamātra','extends':[]},
 'cittamatra.true_aspect': {'kind':'tenet','bo':'རྣམ་བདེན་པ','en':'True Aspectarian','extends':['cittamatra']},
 'cittamatra.false_aspect':{'kind':'tenet','bo':'རྣམ་རྫུན་པ','en':'False Aspectarian','extends':['cittamatra']},
 'cittamatra.agama':      {'kind':'tenet','bo':'ལུང་གི་རྗེས་འབྲང་གི་སེམས་ཙམ་པ','en':'Cittamātra following scripture','extends':['cittamatra']},
 'cittamatra.reasoning':  {'kind':'tenet','bo':'རིགས་པའི་རྗེས་འབྲང་གི་སེམས་ཙམ་པ','en':'Cittamātra following reasoning','extends':['cittamatra']},
 'madhyamaka':   {'kind':'tenet','bo':'དབུ་མ་པ','en':'Madhyamaka','extends':[]},
 'svatantrika':  {'kind':'tenet','bo':'རང་རྒྱུད་པ','en':'Svātantrika','extends':['madhyamaka']},
 'svatantrika.sautrantika':{'kind':'tenet','bo':'མདོ་སྡེ་སྤྱོད་པའི་དབུ་མ་རང་རྒྱུད་པ','en':'Sautrāntika-Svātantrika','extends':['svatantrika']},
 'svatantrika.yogacara':   {'kind':'tenet','bo':'རྣལ་འབྱོར་སྤྱོད་པའི་དབུ་མ་རང་རྒྱུད་པ','en':'Yogācāra-Svātantrika','extends':['svatantrika']},
 'prasangika':   {'kind':'tenet','bo':'ཐལ་འགྱུར་བ','en':'Prāsaṅgika','extends':['madhyamaka']},
}
# The frame of everything in onto/t*.py today. The Collected Topics are taught from the standpoint of the Sautrāntika
# following reasoning; the EPUB says so itself for the division of things into matter, consciousness and non-associated
# factors (data/text.md, the passage ending གཟུགས་དང་བེམ་པོ་དོན་གཅིག་ཏུའང་མི་འདོད་དོ།). VERIFY that this holds for every base fact.
DEFAULT_FRAME = 'sautrantika.reasoning'
# Base terms that look as if they belong to another frame. Exported with this frame and `frame_status: 'VERIFY'`.
TERM_FRAME_HINTS = {
 'mmk_conventional':'madhyamaka', 'mmk_ultimate':'madhyamaka',
 'emptiness':'madhyamaka',            # its parent mmk_ultimate is a Madhyamaka category
 'true_existence':'madhyamaka',       # flagged nonexistent in the base; VERIFY what the Sautrāntika frame of the Collected Topics says of བདེན་གྲུབ
}
# Rules of the formalism belong to no tenet system.
LOGIC_MODULE_TERMS = ['statement','consequence_stmt','correct_conseq','pseudo_conseq','syllogism','sign','correct_sign','three_modes',
                      'subject_property','forward_perv','counter_perv','reverse_perv','contra_perv']
# Textbook layers (the second axis). 'subject' says which part of the curriculum the book covers.
LAYERS = {
 'base': {'en':'what every adopted textbook agrees on','subject':'bsdus_grwa'},
 'epub': {'en':"EPUB bsdus pa che 'bring chung gsum (the project's primary textbook)",'subject':'bsdus_grwa'},
 'se':   {'en':'Se Ngawang Tashi, bse bsdus grwa','subject':'bsdus_grwa'},
 'rgd':  {'en':"Thubten Gelek Gyatso, bsdus grwa'i spyi don rin chen sgron me",'subject':'bsdus_grwa'},
}

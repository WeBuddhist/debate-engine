# Seed ontology for the debate engine (small Collected Topics: colours, established bases).
# Each term: id, bo (main Tibetan label), en, parents (is-a), aliases (equivalents / definitions), kind.
# kind: 'class' (a category; can also be a debate subject) or 'instance' (an illustration, mtshan gzhi).
T = []
def c(id, bo, en, parents=(), aliases=(), definition=None, kind='class', self_is=()):
    T.append(dict(id=id, bo=bo, en=en, parents=list(parents), aliases=list(aliases),
                  definition=definition, kind=kind, self_is=list(self_is)))
# --- established bases (t02) ---
c('existent','ཡོད་པ','existent',aliases=['རྟེན་འབྲེལ','བརྟེན་ནས་སྣང་བའི་ཆོས','ལྟོས་ནས་སྣང་བའི་ཆོས','ཤེས་བྱ','གཞལ་བྱ','གཞི་གྲུབ','ཆོས','ཡུལ','དམིགས་པ','ཚད་མས་དམིགས་པ','བློའི་ཡུལ་དུ་བྱ་རུང་བ','ཚད་མས་རྟོགས་པར་བྱ་བ','ཚད་མས་གྲུབ་པ'],
  definition='ཚད་མས་དམིགས་པ', self_is=['permanent'])
c('functioning','དངོས་པོ','functioning thing',['existent'],aliases=['མི་རྟག་པ','འདུས་བྱས','བྱས་པ','སྐྱེས་པ','འཇིག་པ','འཇིག་པའི་ཆོས','རྫས','དོན་བྱེད་ནུས་པ','རང་གི་རྒྱུ་རྐྱེན་ལས་སྐྱེས་པ'],definition='དོན་བྱེད་ནུས་པ')
c('permanent','རྟག་པ','permanent phenomenon',['existent'],aliases=['འདུས་མ་བྱས','མ་བྱས་པ','མ་བྱས','དངོས་མེད','དོན་བྱེད་ནུས་སྟོང','མི་འཇིག་པའི་ཆོས','མ་སྐྱེས་པའི་ཆོས','དོན་བྱེད་ནུས་སྟོང་གི་ཆོས'],definition='མི་འཇིག་པའི་ཆོས')
c('matter','བེམ་པོ','matter',['functioning'],aliases=['རྡུལ་དུ་གྲུབ་པ'],definition='རྡུལ་དུ་གྲུབ་པ')
c('consciousness','ཤེས་པ','consciousness',['functioning'],aliases=['བློ','རིག་པ','བེམ་པོ་ལས་ལོག་པའི་གསལ་ཞིང་རིག་པ'],definition='བེམ་པོ་ལས་ལོག་པའི་གསལ་ཞིང་རིག་པ')
c('nonassoc','ལྡན་མིན་འདུ་བྱེད','non-associated compositional factor',['functioning'],aliases=['གཟུགས་ཤེས་གང་ཡང་མ་ཡིན་པའི་འདུས་བྱས་སུ་དམིགས་པ'],definition='གཟུགས་ཤེས་གང་ཡང་མ་ཡིན་པའི་འདུས་བྱས་སུ་དམིགས་པ')
c('form','གཟུགས','form',['functioning'],aliases=['གཟུགས་སུ་རུང་བ'],definition='གཟུགས་སུ་རུང་བ')
c('ext_matter','ཕྱི་དོན་བེམ་པོ','external matter',['matter','form'],aliases=['ཕྱིའི་རྡུལ་དུ་གྲུབ་པ'],definition='ཕྱིའི་རྡུལ་དུ་གྲུབ་པ')
c('int_matter','ནང་དོན་བེམ་པོ','internal matter (sense power)',['matter','form'],aliases=['དབང་པོ','ནང་གི་རྡུལ་དུ་གྲུབ་པ'],definition='ནང་གི་རྡུལ་དུ་གྲུབ་པ')
# five sense objects
c('visible','གཟུགས་ཀྱི་སྐྱེ་མཆེད','visible form',['ext_matter'],aliases=['མིག་གི་དབང་ཤེས་ཀྱི་དངོས་ཡུལ་དུ་གྱུར་པ'],definition='བེམ་པོ་གང་ཞིག །མིག་གི་དབང་ཤེས་ཀྱི་དངོས་ཡུལ་དུ་གྱུར་པ')
c('sound','སྒྲ','sound',['ext_matter'],aliases=['སྒྲའི་སྐྱེ་མཆེད','རྣ་བའི་དབང་ཤེས་ཀྱི་དངོས་ཡུལ་དུ་གྱུར་པ'],definition='བེམ་པོ་གང་ཞིག །རྣ་བའི་དབང་ཤེས་ཀྱི་དངོས་ཡུལ་དུ་གྱུར་པ')
c('smell','དྲི','smell',['ext_matter'],aliases=['དྲིའི་སྐྱེ་མཆེད'],definition='བེམ་པོ་གང་ཞིག །སྣའི་དབང་ཤེས་ཀྱི་དངོས་ཡུལ་དུ་གྱུར་པ')
c('taste','རོ','taste',['ext_matter'],aliases=['རོའི་སྐྱེ་མཆེད'],definition='བེམ་པོ་གང་ཞིག །ལྕེའི་དབང་ཤེས་ཀྱི་དངོས་ཡུལ་དུ་གྱུར་པ')
c('tangible','རེག་བྱ','tangible object',['ext_matter'],aliases=['རེག་བྱའི་སྐྱེ་མཆེད'],definition='བེམ་པོ་གང་ཞིག །ལུས་ཀྱི་དབང་ཤེས་ཀྱི་དངོས་ཡུལ་དུ་གྱུར་པ')
# colour and shape
c('color','ཁ་དོག','color',['visible'],aliases=['མདོག་ཏུ་རུང་བ'],definition='མདོག་ཏུ་རུང་བ')
c('shape','དབྱིབས','shape',['visible'],aliases=['དབྱིབས་སུ་རུང་བ'],definition='དབྱིབས་སུ་རུང་བ')
c('primary','རྩ་བའི་ཁ་དོག','primary color',['color'],aliases=['རྩ་བའི་མདོག་ཏུ་རུང་བ'])
c('secondary','ཡན་ལག་གི་ཁ་དོག','secondary color',['color'],aliases=['ཡན་ལག་གི་མདོག་ཏུ་རུང་བ'],definition='ཡན་ལག་གི་མདོག་ཏུ་རུང་བ')
for id,bo,en in [('blue','སྔོན་པོ','blue'),('yellow','སེར་པོ','yellow'),('white','དཀར་པོ','white'),('red','དམར་པོ','red')]:
    c(id,bo,en,['primary'],aliases=[bo.replace('པོ','པོའི་མདོག་ཏུ་རུང་བ')],definition=bo.replace('པོ','པོའི་མདོག་ཏུ་རུང་བ'))
for id,bo,en in [('light','སྣང་བ','light (colour of)'),('dark','མུན་པ','darkness'),('smoke','དུ་བའི་ཁ་དོག','smoke (colour of)'),('dust','རྡུལ','dust (colour of)'),('mist','ཁུག་སྣ','mist'),('sunlight','ཉི་མ','sunlight (colour of)'),('shadow','གྲིབ་མ','shadow')]:
    c(id,bo,en,['secondary'])
for id,bo,en in [('long','རིང་པོ','long'),('short','ཐུང་ངུ','short'),('square','ལྷམ་པ','square'),('round','ཟླུམ་པོ','round'),('high','མཐོན་པོ','high'),('low','དམའ་བ','low'),('even','ཕྱ་ལེ་བ','even'),('uneven','ཕྱ་ལེ་མ་ཡིན་པའི་དབྱིབས','uneven shape')]:
    c(id,bo,en,['shape'])
for id,bo,en in [('sweet','མངར་བ','sweet'),('sour','སྐྱུར་བ','sour'),('bitter','ཁ་བ','bitter'),('astringent','བསྐ་བ','astringent'),('hot','ཚ་བ','pungent'),('salty','ལན་ཚྭ་བ','salty')]:
    c(id,bo,en,['taste'])
c('fragrant','དྲི་ཞིམ་པ','fragrant smell',['smell']); c('foul','དྲི་ང་བ','foul smell',['smell'])
c('element','འབྱུང་བ','element',['tangible'],aliases=['འབྱུང་བ་བཞི'])
c('evolute','འབྱུང་འགྱུར','tangible evolute of the elements',['tangible'],aliases=['འབྱུང་འགྱུར་གྱི་རེག་བྱ'])
for id,bo,en,d in [('earth','ས','earth',"སྲ་ཞིང་འཐས་པ"),('water','ཆུ','water','གཤེར་ཞིང་བརླན་པ'),('fire','མེ','fire','ཚ་ཞིང་སྲེག་པ'),('wind','རླུང','wind','རྒྱུན་ཡུལ་གཞན་དང་གཞན་དུ་གཡོ་བ')]:
    c(id,bo,en,['element'],definition=d)
for id,bo,en in [('eyesense','མིག་གི་དབང་པོ','eye sense power'),('earsense','རྣ་བའི་དབང་པོ','ear sense power'),('nosesense','སྣའི་དབང་པོ','nose sense power'),('tonguesense','ལྕེའི་དབང་པོ','tongue sense power'),('bodysense','ལུས་ཀྱི་དབང་པོ','body sense power')]:
    c(id,bo,en,['int_matter'])
# consciousness
c('mind','གཙོ་སེམས','main mind',['consciousness'],aliases=['སེམས','རྣམ་ཤེས'])
c('mentalfactor','སེམས་བྱུང','mental factor',['consciousness'])
for id,bo,en in [('feeling','ཚོར་བ','feeling'),('discrimination','འདུ་ཤེས','discrimination'),('intention','སེམས་པ','intention (mental factor)')]:
    c(id,bo,en,['mentalfactor'])
c('valid','ཚད་མ','valid cognizer',['consciousness'],aliases=['རང་ཡུལ་གསར་དུ་རྟོགས་པའི་བློ'],definition='རང་ཡུལ་གསར་དུ་རྟོགས་པའི་བློ')
c('nonvalid','ཚད་མིན་གྱི་བློ','non-valid awareness',['consciousness'],aliases=['ཚད་མིན','རང་ཡུལ་གསར་དུ་རྟོགས་པ་མ་ཡིན་པའི་བློ'],definition='རང་ཡུལ་གསར་དུ་རྟོགས་པ་མ་ཡིན་པའི་བློ')
c('direct','མངོན་སུམ་ཚད་མ','direct valid perceiver',['valid'],definition='རྟོག་བྲལ་མ་འཁྲུལ་པ་གང་ཞིག །རང་ཡུལ་གསར་དུ་རྟོགས་པ')
c('inferential','རྗེས་དཔག་ཚད་མ','inferential valid cognizer',['valid'])
# the bare negation "non-even" (whatever is not even): a permanent isolate, not a shape (t01-R7)
c('non_even','ཕྱ་ལེ་བ་མ་ཡིན་པ','non-even (whatever is not even)',['existent'],self_is=['permanent'])
# non-associated
c('person','གང་ཟག','person',['nonassoc'],aliases=['སྐྱེས་བུ'])
c('time','དུས','time',['nonassoc'])
c('blackhat_shape','ཞྭ་ནག་མཐོང་བ་དོན་ལྡན་གྱི་དབྱིབས','shape of the Black Hat',['uneven'],kind='instance')
c('cloud_color','སྤྲིན་གྱི་ཁ་དོག','colour of clouds',['color'],aliases=['སྤྲིན་གྱི་མདོག་ཏུ་རུང་བ'])
c('virtue_unintended','བསམ་བཞིན་མ་ཡིན་པའི་དགེ་བ་ཟག་བཅས','unintended contaminated virtue',['functioning'],aliases=['བསམ་བཞིན་མ་ཡིན་པའི་ཟག་བཅས་ཀྱི་དགེ་བ'],kind='instance')
# --- instances (illustrations used in the book's debates) ---
def i(id,bo,en,parents,aliases=()): c(id,bo,en,parents,aliases,kind='instance')
i('manjushri_color','འཇམ་དབྱངས་དཀར་པོའི་ཁ་དོག','colour of White Manjushri',['white'])
i('amitabha_color','སངས་རྒྱས་འོད་དཔག་མེད་ཀྱི་ཁ་དོག','colour of Buddha Amitabha',['red'])
i('ratnasambhava_color','སངས་རྒྱས་རིན་ཆེན་འབྱུང་ལྡན་གྱི་ཁ་དོག','colour of Buddha Ratnasambhava',['yellow'])
i('vairocana_color','སངས་རྒྱས་རྣམ་སྣང་གི་ཁ་དོག','colour of Buddha Vairochana',['white'])
i('akshobhya_color','སངས་རྒྱས་མི་བསྐྱོད་པའི་ཁ་དོག','colour of Buddha Akshobhya',['blue'])
i('conch_color','ཆོས་དུང་དཀར་པོའི་ཁ་དོག','colour of a white conch',['white'])
i('conch','ཆོས་དུང་དཀར་པོ','white conch',['ext_matter'])
i('whitecloud_color','སྤྲིན་དཀར་པོའི་ཁ་དོག','colour of a white cloud',['white'])
c('pot','བུམ་པ','pot',['ext_matter'])
i('goldpot','གསེར་བུམ','golden pot',['pot'])
i('claypot','རྫ་བུམ','clay pot',['pot'])
i('pillar','ཀ་བ','pillar',['ext_matter'])
i('space','འདུས་མ་བྱས་ཀྱི་ནམ་མཁའ','uncompounded space',['permanent'],aliases=['ནམ་མཁའ'])
i('cessation','སོ་སོར་བརྟགས་པའི་འགོག་པ','analytical cessation',['permanent'])
i('year','ལོ','year',['time']); i('month','ཟླ་བ','month',['time'])
i('eyecons','མིག་ཤེས','eye consciousness',['mind'],aliases=['མིག་གི་རྣམ་པར་ཤེས་པ'])
i('sound_of_conch','དུང་སྒྲ','sound of a conch',['sound'])
i('sugar','ཀ་ར་ཡི་རོ','taste of sugar',['sweet'])
i('buddha','སངས་རྒྱས','Buddha',['person'])
i('vairocana','སངས་རྒྱས་རྣམ་སྣང་དཀར་པོ','Buddha Vairochana (white)',['person'],aliases=['རྣམ་སྣང་དཀར་པོ'])
i('devadatta','ལྷས་བྱིན','Devadatta',['person'])
# Divisions whose members are mutually exclusive (no common locus).
DISJOINT = [
 ['functioning','permanent'],
 ['matter','consciousness','nonassoc'],
 ['form','consciousness','nonassoc'],
 ['ext_matter','int_matter'],
 ['visible','sound','smell','taste','tangible'],
 ['color','shape'],
 ['primary','secondary'],
 ['blue','yellow','white','red'],
 ['light','dark','smoke','dust','mist','sunlight','shadow'],
 ['sweet','sour','bitter','astringent','hot','salty'],
 ['fragrant','foul'],
 ['element','evolute'],
 ['earth','water','fire','wind'],
 ['eyesense','earsense','nosesense','tonguesense','bodysense'],
 ['mind','mentalfactor'],
 ['valid','nonvalid'],
 ['direct','inferential'],
 ['person','time'],
 ['even','uneven'], ['long','short'], ['high','low'],
 ['pot','pillar','conch'],
]

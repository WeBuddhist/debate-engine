T=[]
def c(id,bo,en,parents=(),aliases=(),definition=None,kind='class',self_is=(),**kw):
    d=dict(id=id,bo=bo,en=en,parents=list(parents),aliases=list(aliases),definition=definition,kind=kind,self_is=list(self_is)); d.update(kw); T.append(d)
def i(id,bo,en,parents,aliases=(),**kw): c(id,bo,en,parents,aliases,kind='instance',**kw)
# t09 definition/definiendum, t10 cause/effect, t11 three times, t12 realizing existence/non-existence, t13 is-isolate/not-isolate
c('definition_cls','མཚན་ཉིད','definition',['existent'],definition='རྫས་ཡོད་ཆོས་གསུམ་ཚང་བ',self_is=['permanent'],meta='definition')
c('definiendum_cls','མཚོན་བྱ','definiendum',['existent'],definition='བཏགས་ཡོད་ཆོས་གསུམ་ཚང་བ',self_is=['permanent'],meta='definiendum')
c('illustration_cls','མཚན་གཞི','illustration',['existent'],definition='མཚན་ཉིད་ཀྱིས་མཚོན་བྱ་མཚོན་པའི་གཞིར་གྱུར་པ',self_is=['permanent'],meta='illustration')
c('cause_cls','རྒྱུ','cause',['functioning'],aliases=['སྐྱེད་བྱེད'],definition='སྐྱེད་བྱེད')
c('effect_cls','འབྲས་བུ','effect',['functioning'],aliases=['བསྐྱེད་བྱ'],definition='བསྐྱེད་བྱ')
c('substantial_cause','ཉེར་ལེན','substantial cause',['cause_cls'],aliases=['ཉེར་ལེན་གྱི་རྒྱུ'])
c('cooperative_cond','ལྷན་ཅིག་བྱེད་རྐྱེན','cooperative condition',['cause_cls'],definition='འབྲས་བུའི་ཁྱད་པར་སྐྱེད་པ་ལ་གཙོ་བོར་གྱུར་པ')
c('direct_cause','དངོས་རྒྱུ','direct cause',['cause_cls']); c('indirect_cause','བརྒྱུད་རྒྱུ','indirect cause',['cause_cls'])
c('pillar_cause','ཀ་བའི་རྒྱུ','cause of a pillar',['functioning']); c('pot_cause','བུམ་པའི་རྒྱུ','cause of a pot',['functioning'])
c('pot_effect','བུམ་པའི་འབྲས་བུ','effect of a pot',['functioning'])
i('potter','རྫ་མཁན','potter',['person']); i('student','སློབ་མ','student',['person']); i('teacher','བླ་མ','teacher (lama)',['person'])
i('clay','འཇིམ་པ','clay',['ext_matter']); i('seed','ས་བོན','seed',['ext_matter']); i('sprout','མྱུ་གུ','sprout',['ext_matter'])
i('conch_sound_1','དུང་སྒྲ་སྐད་ཅིག་དང་པོ','first moment of a conch sound',['sound'])
c('past','འདས་པ','the past',['permanent'],definition='ཐལ་ཟིན་པ')
c('future','མ་འོངས་པ','the future',['permanent'],definition='མ་སླེབ་ཅིང་ཐལ་མ་ཟིན་པ')
c('present','ད་ལྟ་བ','the present',['functioning'],aliases=['སྐྱེས་ལ་མ་འགགས་པ'],definition='སྐྱེས་ལ་མ་འགག་པ')
# The three times are themselves times, and a time is a present, functioning thing: "the future time" is
# present and a time, yet it is not "the present time" (t11-D4, se18-D6). So they are not aliases of past/future/present.
i('past_time','འདས་པའི་དུས','the past time',['present','time'])
i('future_time','མ་འོངས་པའི་དུས','the future time',['present','time'])
i('present_time','ད་ལྟ་བའི་དུས','the present time',['present','time'])
c('positive','སྒྲུབ་པ','positive phenomenon',['existent'])
c('negative','དགག་པ','negative phenomenon',['existent'])
c('nonaffirming_neg','མེད་དགག','non-affirming negative',['negative','permanent'])
c('affirming_neg','མ་ཡིན་དགག','affirming negative',['negative'])
c('selflessness','བདག་མེད','selflessness',['existent'],self_is=['permanent','nonaffirming_neg'])
c('selflessness_person','གང་ཟག་གི་བདག་མེད','selflessness of persons',['nonaffirming_neg'])
c('selflessness_phen','ཆོས་ཀྱི་བདག་མེད','selflessness of phenomena',['nonaffirming_neg'])
c('emptiness','སྟོང་ཉིད','emptiness',['nonaffirming_neg','mmk_ultimate'],aliases=['སྟོང་པ་ཉིད'])
c('omniscience','རྣམ་མཁྱེན','omniscient mind',['valid','mind'],aliases=['རྣམ་པ་ཐམས་ཅད་མཁྱེན་པ'])
c('nonexistent','མེད་པ','non-existent',[],kind='class',nonexistent=True)
i('rabbit_horn','རི་བོང་རྭ','horn of a rabbit',[],nonexistent=True,aliases=['རི་བོང་གི་རྭ'])
i('barren_son','མོ་གཤམ་གྱི་བུ','son of a barren woman',[],nonexistent=True)
c('manifest','མངོན་གྱུར','manifest phenomenon',['existent'],definition='མངོན་སུམ་ཚད་མས་རྟོགས་པར་བྱ་བ')
c('hidden','ལྐོག་གྱུར','hidden phenomenon',['existent'],definition='རྗེས་དཔག་ཚད་མས་རྟོགས་པར་བྱ་བ')
# Sautrantika, as the Collected Topics teach it (se19, yz02): specifically characterized = functioning thing = ultimate truth
c('specific_char','རང་མཚན','specifically characterized phenomenon',[],same='functioning')
c('generally_char','སྤྱི་མཚན','generally characterized phenomenon',[],same='permanent')
RELATIONS=[['cause','clay','pot','substantial'],['cause','potter','pot','cooperative'],['cause','seed','sprout','substantial'],
 ['cause','pot_cause','pot','direct'],['cause','pillar_cause','pillar','direct'],['cause','pot','pot_effect','direct'],['cause','teacher','student','cooperative']]
DISJOINT=[['past','future','present'],['positive','negative'],['nonaffirming_neg','affirming_neg'],['definition_cls','definiendum_cls'],['manifest','hidden'],
 ['potter','student','teacher'],['clay','seed','sprout','pot','pillar']]
PAIRS={}

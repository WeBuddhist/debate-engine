T=[]
def c(id,bo,en,parents=(),aliases=(),definition=None,kind='class',self_is=(),**kw):
    d=dict(id=id,bo=bo,en=en,parents=list(parents),aliases=list(aliases),definition=definition,kind=kind,self_is=list(self_is)); d.update(kw); T.append(d)
def i(id,bo,en,parents,aliases=(),**kw): c(id,bo,en,parents,aliases,kind='instance',**kw)
# t14 positive/negative concomitance, t15 basis of negation, t16 ways of counting, t17 precedence, t18 rotation,
# t19 consequences, t20 entering the Middle Way view. These topics are mostly about the logic of statements;
# the terms below give the engine and the chat their vocabulary.
c('statement','ངག','verbal statement',['sound'])
c('consequence_stmt','ཐལ་འགྱུར','consequence',['statement'],aliases=['ཐལ་ངག'],definition='ཐལ་འགྱུར་དུ་བཀོད་པ')
c('correct_conseq','ཐལ་འགྱུར་ཡང་དག','correct consequence',['consequence_stmt'])
c('pseudo_conseq','ཐལ་འགྱུར་ལྟར་སྣང','pseudo-consequence',['consequence_stmt'])
c('syllogism','སྦྱོར་ངག','syllogism',['statement'],aliases=['རྟགས་སྦྱོར'])
c('sign','རྟགས','sign (reason)',['existent'])
c('correct_sign','རྟགས་ཡང་དག','correct sign',['sign'],definition='ཚུལ་གསུམ་ཚང་བ')
c('three_modes','ཚུལ་གསུམ','the three modes',['existent'],self_is=['permanent'])
c('subject_property','ཕྱོགས་ཆོས','property of the subject',['existent'],self_is=['permanent'])
c('forward_perv','རྗེས་ཁྱབ','forward pervasion',['existent'],self_is=['permanent'])
c('counter_perv','ལྡོག་ཁྱབ','counter-pervasion',['existent'],self_is=['permanent'])
c('reverse_perv','ཐུར་ཁྱབ','reverse pervasion',['existent'],self_is=['permanent'])
c('contra_perv','འགལ་ཁྱབ','contradictory pervasion',['existent'],self_is=['permanent'])
c('neg_basis','དགག་གཞི','basis of negation',['existent'],self_is=['permanent'])
# the two truths as the Collected Topics teach them (Sautrantika): ultimate = functioning thing, conventional = permanent
c('conventional_truth','ཀུན་རྫོབ་བདེན་པ','conventional truth',[],same='permanent')
c('ultimate_truth','དོན་དམ་བདེན་པ','ultimate truth',[],same='functioning')
# the Middle Way's two truths (t20), kept apart under their own names
c('mmk_conventional','དབུ་མའི་ལུགས་ཀྱི་ཀུན་རྫོབ་བདེན་པ','conventional truth (Middle Way)',['existent'])
c('mmk_ultimate','དབུ་མའི་ལུགས་ཀྱི་དོན་དམ་བདེན་པ','ultimate truth (Middle Way)',['existent'],self_is=['permanent'])
c('true_existence','བདེན་གྲུབ','truly existent',[],nonexistent=True)
DISJOINT=[['correct_conseq','pseudo_conseq'],['consequence_stmt','syllogism'],['mmk_conventional','mmk_ultimate']]

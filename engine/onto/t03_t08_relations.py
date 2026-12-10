T=[]
def c(id,bo,en,parents=(),aliases=(),definition=None,kind='class',self_is=(),**kw):
    d=dict(id=id,bo=bo,en=en,parents=list(parents),aliases=list(aliases),definition=definition,kind=kind,self_is=list(self_is)); d.update(kw); T.append(d)
def i(id,bo,en,parents,aliases=(),**kw): c(id,bo,en,parents,aliases,kind='instance',**kw)
# t03 isolates, t04 substance/isolate phenomena, t05 contradiction, t06 relation, t07 one/different, t08 general/particular
c('isolate','ལྡོག་པ','isolate',['existent'],self_is=['permanent'])
c('self_isolate','རང་ལྡོག','self-isolate',['isolate'])
c('basis_isolate','གཞི་ལྡོག','illustration-isolate',['isolate'])
c('meaning_isolate','དོན་ལྡོག','meaning-isolate',['isolate'])
c('substance_phen','རྫས་ཆོས','substance phenomenon',['existent'],definition='ཁྱོད་ཁྱོད་རང་ཡིན། ཁྱོད་མ་ཡིན་པ་ཁྱོད་མ་ཡིན་པ',self_is=['permanent'],meta='substance_phen')
c('isolate_phen','ལྡོག་ཆོས','isolate phenomenon',['existent'],self_is=['permanent'],meta='isolate_phen')
c('contradictory_cls','འགལ་བ','contradictory (things)',['existent'],aliases=['མི་མཐུན་པར་གནས་པ'],definition='མི་མཐུན་པར་གནས་པ',self_is=['permanent'],meta='contradictory')
c('coexist_incompat_cls','ལྷན་ཅིག་མི་གནས་འགལ','contradictory in the sense of not abiding together',['contradictory_cls'],meta='coexist_incompatible')
c('mutually_excl_cls','ཕན་ཚུན་སྤང་འགལ','mutually exclusive contradictories',['contradictory_cls'],meta='mutually_exclusive')
c('direct_contra','དངོས་འགལ','direct contradictories',['contradictory_cls'],meta='direct_contradictory')
c('indirect_contra','བརྒྱུད་འགལ','indirect contradictories',['contradictory_cls'])
c('related_cls','འབྲེལ་བ','related (things)',['existent'],self_is=['permanent'],meta='related')
c('same_nature_cls','བདག་གཅིག་འབྲེལ','related as same nature',['related_cls'],meta='same_nature')
c('causal_rel_cls','དེ་བྱུང་འབྲེལ','related as arisen from it',['related_cls'],meta='causally_related')
c('one_cls','གཅིག','one',['existent'],aliases=['ཐ་མི་དད་པ'],definition='ཆོས་གང་ཞིག །རྟོག་པ་ལ་ཐ་དད་དུ་མི་འཆར་བ',self_is=['permanent'],meta='one')
c('different_cls','ཐ་དད','different',['existent'],aliases=['ཐ་དད་པ'],self_is=['permanent'],meta='different')
c('same_essence','ངོ་བོ་གཅིག','one in entity',['existent'],aliases=['ངོ་བོ་གཅིག་པ','བདག་ཉིད་གཅིག་པ','རང་བཞིན་གཅིག་པ'],definition='ངོ་བོ་སོ་སོ་བ་མ་ཡིན་པའི་ཆོས',self_is=['permanent'],meta='same_essence')
c('same_type','རིགས་གཅིག','one type',['existent'],aliases=['རིགས་གཅིག་པ'],definition='རིགས་སོ་སོ་བ་མ་ཡིན་པའི་ཆོས',self_is=['permanent'])
c('subst_same_type','རྫས་རིགས་གཅིག','same substantial type',['same_type'],definition='རང་གི་ཉེར་ལེན་གཅིག་ལས་སྐྱེས་པའི་ཐ་དད་པའི་འདུས་བྱས')
c('isolate_same_type','ལྡོག་པ་རིགས་གཅིག','same isolate type',['same_type'],definition='ལྡོག་པ་རིགས་སོ་སོ་བ་མ་ཡིན་པའི་ཆོས')
c('equivalent_cls','དོན་གཅིག','equivalent',['existent'],aliases=['ཡིན་ཁྱབ་མཉམ'],self_is=['permanent'],meta='equivalent')
c('generality_cls','སྤྱི','generality',['existent'],aliases=['དུ་མ་ལ་རྗེས་སུ་འགྲོ་བ'],definition='དུ་མ་ལ་རྗེས་སུ་འགྲོ་བ',self_is=['permanent'],meta='generality')
c('type_generality','རིགས་སྤྱི','type generality',['generality_cls'],definition='རང་གི་རིགས་ཅན་དུ་མ་ལ་རྗེས་སུ་འགྲོ་བའི་ཆོས')
c('collection_generality','ཚོགས་སྤྱི','collection generality',['generality_cls','form'],definition='རང་གི་ཆ་ཤས་དུ་མ་འདུས་པའི་གཟུགས་རགས་པ')
c('meaning_generality','དོན་སྤྱི','meaning generality',['generality_cls','permanent'],definition='རྟོག་པ་ལ་དེ་དང་གཅིག་མ་ཡིན་བཞིན་དུ་གཅིག་ལྟ་བུར་སྣང་བའི་སྒྲོ་བཏགས་ཀྱི་ཆོས')
c('sound_generality','སྒྲ་སྤྱི','sound generality',['generality_cls','permanent'],definition='རྟོག་པ་ལ་མིང་དུ་སྣང་བ་གང་ཞིག །དངོས་པོ་མ་ཡིན་པའི་ཆོས་སུ་དམིགས་པ')
c('particular_cls','བྱེ་བྲག','particular',['existent'],definition='ཁྱོད་ཆོས་དེ་ཡིན། ཁྱོད་ཆོས་དེ་ལ་བདག་གཅིག་ཏུ་འབྲེལ། ཁྱོད་མ་ཡིན་ཞིང་ཆོས་དེ་ཡིན་པ་དུ་མ་གྲུབ་པ',self_is=['permanent'],meta='particular')
# illustrations used in these topics
i('crow','བྱ་རོག','crow',['animal']); i('owl','འུག་པ','owl',['animal'])
c('animal','དུད་འགྲོ','animal',['person'])
i('heat_strong','ཚ་རེག་སྟོབས་ཆེན','strong heat',['tangible'])
c('heat','ཚ་རེག','heat (tangible)',['evolute']); c('cold','གྲང་རེག','cold (tangible)',['evolute'])
c('smoke_obj','དུ་བ་','smoke (the thing)',['ext_matter'],aliases=['དུ་བ་རྫས'])
i('molasses_color','བུ་རམ་གྱི་ཁ་དོག','colour of molasses',['color']); i('molasses_smell','བུ་རམ་གྱི་དྲི','smell of molasses',['smell'])
i('barley_big','ནས་འབྲུ་ཆེ་བ','big barley grain',['ext_matter']); i('barley_small','ནས་འབྲུ་ཆུང་བ','small barley grain',['ext_matter'])
i('copperpot','ཟངས་བུམ','copper pot',['pot'])
i('ox_white','བ་ལང་དཀར་ཟལ','white spotted ox',['animal']); i('ox_black','བ་གླང་ནག་སྒུར','black humped ox',['animal'],aliases=['བ་ལང་ནག་སྒུར'])
i('east_space','ཤར་གྱི་ནམ་མཁའ','eastern space',['permanent']); i('west_space','ནུབ་ཀྱི་ནམ་མཁའ','western space',['permanent'])
RELATIONS=[['harm','fire','water'],['harm','crow','owl'],['harm','heat','cold'],['harm','heat_strong','cold'],
 ['cause','fire','smoke_obj','direct']]
DISJOINT=[['crow','owl'],['heat','cold'],['copperpot','goldpot','claypot'],['molasses_color','molasses_smell'],['ox_white','ox_black'],['barley_big','barley_small'],['east_space','west_space']]
PAIRS={'ཀ་བུམ':['pillar','pot'],'མེ་དུ':['fire','smoke_obj'],'རྟག་དངོས':['permanent','functioning'],'རྟག་མི་རྟག':['permanent','functioning~མི་རྟག་པ'],
 'བྱས་མི་རྟག':['functioning~བྱས་པ','functioning~མི་རྟག་པ'],'མེ་ཆུ':['fire','water'],'ལོ་དང་ཟླ་བ':['year','month'],'ཤར་ནུབ་ཀྱི་ནམ་མཁའ':['east_space','west_space'],
 'བྱ་རོག་དང་འུག་པ':['crow','owl'],'ཀ་བ་དང་བུམ་པ':['pillar','pot'],'གསེར་བུམ་དང་ཟངས་བུམ':['goldpot','copperpot'],'བུ་རམ་གྱི་ཁ་དོག་དང་བུ་རམ་གྱི་དྲི':['molasses_color','molasses_smell'],
 'བ་ལང་དཀར་ཟལ་དང་བ་ལང་ནག་སྒུར':['ox_white','ox_black'],'བ་ལང་དཀར་ཟལ་དང་བ་གླང་ནག་སྒུར':['ox_white','ox_black'],'གནོད་བྱེད་ཚ་རེག་དང་གནོད་བྱ་གྲང་རེག':['heat','cold']}

T=[]
def c(id,bo,en,parents=(),aliases=(),definition=None,kind='class',self_is=(),**kw):
    d=dict(id=id,bo=bo,en=en,parents=list(parents),aliases=list(aliases),definition=definition,kind=kind,self_is=list(self_is)); d.update(kw); T.append(d)
def i(id,bo,en,parents,aliases=(),**kw): c(id,bo,en,parents,aliases,kind='instance',**kw)
# Terms, aliases and definitions added from Se Ngawang Tashi's Collected Topics (data/se/), chapters se01-se26.
# EXTRA adds aliases or parents to terms defined in earlier modules (see build.py).
EXTRA={
 'existent':{'aliases':['ཡོད','ཚད་མའི་གཞལ་བྱ','རྣམ་མཁྱེན་གྱི་གཞལ་བྱ','བློ་ཡུལ་དུ་བྱ་རུང','བློ་ཡུལ་དུ་བྱ་རུང་བ','ཚད་མས་གཞལ་བར་བྱ་བ','ཚད་མས་གཞལ་བྱ','ཡོད་མེད་གང་རུང་མ་ཡིན་པ་མ་ཡིན་པ']},
 'functioning':{'aliases':['སྐད་ཅིག་མ','རྫས་ཡོད་ཀྱི་ཆོས']},
 'form':{'aliases':['གཟུགས་རུང','གཟུགས་སུ་རུང']},
 'color':{'aliases':['ཁ་དོག་གི་གཟུགས']},
 'round':{'aliases':['ཟླུམ་པོའི་གཟུགས']},
 'visible':{'aliases':['མིག་ཤེས་ཀྱི་གཟུང་བྱ']},
 'sound':{'aliases':['རྣ་ཤེས་ཀྱི་མཉན་བྱ','མཉན་བྱ']},
 'smell':{'aliases':['སྣ་ཤེས་ཀྱི་མྱོང་བྱ']},
 'tangible':{'aliases':['ལུས་ཤེས་ཀྱི་མྱོང་བྱ']},
 # wind and lightness: Se (se01-D1) says wind is also light; the EPUB (t01-R9) says it is not. We follow the EPUB.
 'space':{'parents':['nonaffirming_neg']},
 'water':{'aliases':['རླན་ཞིང་གཤེར་བ']},
 'consciousness':{'aliases':['གསལ་ཞིང་རིག་པ']},
 'valid':{'aliases':['གསར་དུ་མི་བསླུ་བའི་རིག་པ']},
 'direct':{'aliases':['མངོན་སུམ་གྱི་ཚད་མ','རྟོག་པ་དང་བྲལ་ཞིང་གསར་དུ་མི་བསླུ་བའི་རིག་པ']},
 'inferential':{'aliases':['རྗེས་དཔག་གི་ཚད་མ','རྗེས་དཔག']},
 'nonexistent':{'aliases':['མེད','ཚད་མས་མི་དམིགས་པ','ཚད་མས་མ་དམིགས་པ']},
 'eyesense':{'aliases':['མིག་དབང','མིག་གི་དབང་པོ']},
 'eyecons':{'parents':['sense_consc']},
 'whitecloud_color':{'parents':['cloud_color']},   # t01-R4: a white cloud's colour is a cloud colour (and white)
 'devadatta':{'aliases':['ལྷས་སྦྱིན']},
 'ox_black':{'aliases':['བ་ལང་ནག་རྒུར','བ་གླང་ནག་རྒུར']},
 'generally_char':{'aliases':['སྒྲ་རྟོག་གིས་བཏགས་པ་ཙམ་ཡིན་གྱི་རང་གི་མཚན་ཉིད་ཀྱིས་མ་གྲུབ་པའི་ཆོས']},
 'negative':{'aliases':['རང་དངོས་སུ་རྟོགས་པའི་བློས་རང་གི་དགག་བྱ་དངོས་སུ་བཅད་ནས་རྟོགས་དགོས་པའི་ཆོས']},
 'mentalfactor':{'aliases':['རང་འཁོར་དུ་འགྲོ་ཡུལ་གྱི་སེམས་ཡོད་པའི་ཤེས་པ']},
 'permanent':{'remove_aliases':['དངོས་མེད','མ་བྱས་པ','མ་བྱས']},   # Se (se02-R2): a rabbit horn is a non-thing, so དངོས་མེད is "not a functioning thing", not "permanent"
 'blue':{'parents':['four_primary']},'yellow':{'parents':['four_primary']},'white':{'parents':['four_primary']},'red':{'parents':['four_primary']},
 **{k:{'parents':['eight_secondary']} for k in ['light','dark','smoke','dust','mist','sunlight','shadow',]},
}
# colours (se01): black is a primary colour though not one of the four; green and orange are colours outside the eight secondaries
c('four_primary','རྩ་བའི་ཁ་དོག་བཞི','the four primary colours',['primary'],aliases=['རྩ་བའི་ཁ་དོག་བཞི་པོ'])
c('eight_secondary','ཡན་ལག་གི་ཁ་དོག་བརྒྱད','the eight secondary colours',['secondary'],aliases=['ཡན་ལག་གི་ཁ་དོག་བརྒྱད་པོ'])
c('black','ནག་པོ','black',['primary'])
c('green','ལྗང་ཁུ','green',['color'],aliases=['ལྗང་གུ','ལྗང་ཁུ་བ'])
c('orange','དམར་སེར','orange (red-yellow)',['secondary'])
i('amitayus_color','སངས་རྒྱས་ཚེ་དཔག་མེད་ཀྱི་ཁ་དོག','colour of Buddha Amitayus',['red'])
i('amoghasiddhi_color','སངས་རྒྱས་དོན་ཡོད་གྲུབ་པའི་ཁ་དོག','colour of Buddha Amoghasiddhi',['green'])
i('manjushri_orange','འཇམ་དབྱངས་དམར་སེར་གྱི་ཁ་དོག','colour of orange Manjushri',['orange'])
i('white_horse_color','རྟ་དཀར་པོའི་ཁ་དོག','colour of a white horse',['white'])
# substances, smells, tastes
i('sandalwood','ཙནྡན','sandalwood',['ext_matter'],aliases=['ཙན་དན'])
i('sandal_smell','ཙནྡན་གྱི་དྲི','smell of sandalwood',['fragrant'],aliases=['ཙན་དན་གྱི་དྲི'])
i('molasses','བུ་རམ','molasses',['ext_matter'])
i('molasses_taste','བུ་རམ་གྱི་རོ','taste of molasses',['sweet'])
i('lightning','གློག','lightning',['ext_matter'])
i('lightning_last','གློག་སྐད་ཅིག་ཐ་མ','last moment of a lightning flash',['ext_matter'])
i('jambu_daylight','འཛམ་བུའི་གླིང་གི་ཉིན་མོའི་སྣང་བ','daylight of Jambudvipa',['light'])
i('pot_space','བུམ་པའི་ནམ་མཁའ','space of a pot',['space'])
i('house_space','ཁང་པའི་ནམ་མཁའ','space of a house',['space'])
i('sandal_free_place','ཙནྡན་མེད་པའི་ས་ཕྱོགས','a place without sandalwood',['ext_matter','affirming_neg'])
i('pot_free_place','རྫ་བུམ་མེད་པའི་ས་ཕྱོགས','a place without a clay pot',['ext_matter','affirming_neg'])
i('pot_clay','རྫ་བུམ་གྱི་ཉེར་ལེན་དུ་གྱུར་པའི་འཇིམ་པ','the clay that is the substantial cause of a clay pot',['ext_matter'])
# beings
c('horse','རྟ','horse',['animal']); c('cow','བ་ལང','cow',['animal'],aliases=['བ་གླང'])
i('amitayus','སངས་རྒྱས་ཚེ་དཔག་མེད','Buddha Amitayus',['person'])
i('buddha_arya','སངས་རྒྱས་འཕགས་པ','a Buddha superior',['person'])
i('pot_maker_person','བུམ་པའི་རྒྱུར་གྱུར་པའི་སྐྱེས་བུ','the person who is a cause of a pot',['person'])
i('bad_life_faculty','ངན་འགྲོའི་སྲོག་དབང','life faculty of a bad migration',['nonassoc'],aliases=['ངན་འགྲོ་བའི་སྲོག་དབང'])
i('consc_seed','རྣམ་ཤེས་ཀྱི་ས་བོན','seed of consciousness',['nonassoc'])
c('liberation','ཐར་པ','liberation',['permanent'])
# minds (se07 object and subject, se20 elimination/collection engagers)
c('subject_cls','ཡུལ་ཅན','object-possessor',['functioning'],definition='རང་ཡུལ་ལ་འཇུག་པའི་ཆོས')
c('conceptual','རྟོག་པ','conceptual consciousness',['consciousness'],aliases=['ཞེན་རིག','རྟོག་བཅས་ཀྱི་ཤེས་པ','སེལ་འཇུག','སེལ་འཇུག་གི་བློ'])
c('nonconceptual','རྟོག་མེད་ཀྱི་ཤེས་པ','non-conceptual consciousness',['consciousness'],aliases=['རྟོག་མེད','སྒྲུབ་འཇུག','སྒྲུབ་འཇུག་གི་བློ'])
c('sense_consc','དབང་ཤེས','sense consciousness',['nonconceptual'],aliases=['དབང་པོའི་ཤེས་པ'])
c('mental_consc','ཡིད་ཤེས','mental consciousness',['consciousness'])
c('self_cognizer','རང་རིག','self-cognizer',['nonconceptual','direct'],aliases=['རང་རིག་མངོན་སུམ'])
i('blue_eye_consc','སྔོ་འཛིན་མིག་ཤེས','eye consciousness apprehending blue',['sense_consc','direct'])
i('blue_selfcog','སྔོ་འཛིན་མིག་ཤེས་ཉམས་མྱོང་གི་རང་རིག','self-cognizer experiencing the eye consciousness apprehending blue',['self_cognizer'])
i('blue_snow_consc','གངས་རི་སྔོན་པོར་སྣང་བའི་དབང་ཤེས','sense consciousness to which a snow mountain appears blue',['sense_consc','nonvalid'])
i('sound_perm_concept','སྒྲ་རྟག་པར་འཛིན་པའི་རྟོག་པ','conception apprehending sound as permanent',['conceptual','nonvalid'])
i('form_concept','གཟུགས་འཛིན་རྟོག་པ','conception apprehending form',['conceptual'])
i('pot_concept','བུམ་འཛིན་རྟོག་པ','conception apprehending a pot',['conceptual'])
i('sound_imperm_infer','སྒྲ་མི་རྟག་པར་རྟོགས་པའི་རྗེས་དཔག','inference realizing sound as impermanent',['conceptual','inferential'])
# expressive sounds (se21)
c('expressive_sound','རྗོད་བྱེད་ཀྱི་སྒྲ','expressive sound',['sound'],definition='བརྡའི་དབང་གིས་རང་ཡུལ་གོ་བར་བྱེད་པའི་མཉན་བྱ')
c('expressed','བརྗོད་བྱ','object of expression',['existent'],definition='བརྡའི་དབང་གིས་གོ་བར་བྱ་བ',self_is=['permanent'])
i('pot_word','བུམ་པ་ཞེས་བརྗོད་པའི་སྒྲ','the sound "pot"',['expressive_sound'])
i('sound_imperm_word','སྒྲ་མི་རྟག་ཅེས་བརྗོད་པའི་སྒྲ','the statement "sound is impermanent"',['expressive_sound','statement'])
i('pot_knowable_word','བུམ་པ་ལ་ཤེས་བྱ་ཞེས་བརྗོད་པའི་སྒྲ','the sound "knowable" said of a pot',['expressive_sound'])
# six causes (se26)
for id,bo,en in [('acting_cause','བྱེད་རྒྱུ','acting cause'),('simultaneous_cause','ལྷན་ཅིག་འབྱུང་བའི་རྒྱུ','simultaneously arising cause'),
  ('equal_fortune_cause','སྐལ་མཉམ་གྱི་རྒྱུ','cause of equal fortune'),('concomitant_cause','མཚུངས་ལྡན་གྱི་རྒྱུ','concomitant cause'),
  ('omnipresent_cause','ཀུན་འགྲོའི་རྒྱུ','omnipresent cause'),('ripening_cause','རྣམ་སྨིན་གྱི་རྒྱུ','ripening cause')]: c(id,bo,en,['cause_cls'])
c('light_weight','ཡང་བ','lightness (tangible)',['tangible'])  # evolute or not: see overlays (epub vs se/rgd)
i('white_horse','རྟ་དཀར་པོ','a white horse',['horse'])
i('cow_word','བ་ལང་ཞེས་བརྗོད་པའི་སྒྲ','the sound "cow"',['expressive_sound'])
c('pot_direct_subst','བུམ་པའི་དངོས་ཀྱི་ཉེར་ལེན','direct substantial cause of a pot',['substantial_cause','pot_cause'])
i('pot_cause_of_thing','དངོས་པོའི་རྒྱུར་གྱུར་པའི་བུམ་པ','a pot that is a cause of a functioning thing',['pot'])
# from the Yongzin Collected Topics (data/yz/)
i('indranila_color','ཡིནྡྲ་ནི་ལའི་ཁ་དོག','colour of sapphire (indranila)',['blue'],aliases=['ཨིནྡྲ་ནཱི་ལའི་ཁ་དོག'])
i('refined_gold_color','གསེར་བཙོ་མའི་ཁ་དོག','colour of refined gold',['yellow'])
i('amoghasiddhi_green','དོན་ཡོད་གྲུབ་པ་ལྗང་ཁུའི་ཁ་དོག','colour of green Amoghasiddhi',['green'])
i('butterlamp_last','མར་མེ་སྐད་ཅིག་ཐ་མ','last moment of a butter lamp',['ext_matter'])
RELATIONS=[['cause','pot_clay','claypot','substantial'],['cause','pot_maker_person','pot','cooperative'],['cause','molasses','molasses_taste','substantial']]
DISJOINT=[['black','four_primary'],['green','primary','secondary'],['conceptual','nonconceptual'],['sense_consc','mental_consc'],['horse','cow'],
 ['pot_space','house_space']]
PAIRS={'བུམ་པའི་ནམ་མཁའ་དང་ཁང་པའི་ནམ་མཁའ':['pot_space','house_space'],'གསེར་བུམ་ཟངས་བུམ':['goldpot','copperpot'],
 'རྟ་དང་བ་ལང':['horse','cow'],'བ་ལང་དཀར་ཟལ་དང་བ་ལང་ནག་རྒུར':['ox_white','ox_black']}

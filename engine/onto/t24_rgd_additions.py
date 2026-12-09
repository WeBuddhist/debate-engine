T=[]
def c(id,bo,en,parents=(),aliases=(),definition=None,kind='class',self_is=(),**kw):
    d=dict(id=id,bo=bo,en=en,parents=list(parents),aliases=list(aliases),definition=definition,kind=kind,self_is=list(self_is)); d.update(kw); T.append(d)
# Terms from Thubten Gelek Gyatso's བསྡུས་གྲྭའི་སྤྱི་དོན་རིན་ཆེན་སྒྲོན་མེ (data/rgd, BDRC W17162), most-missed in eval/perv_rgd.json.
c('perception','མངོན་སུམ','direct perceiver',['nonconceptual'],aliases=['མངོན་སུམ་པ'],definition='རྟོག་པ་དང་བྲལ་ཞིང་མ་འཁྲུལ་བའི་རིག་པ')
c('sense_direct','དབང་མངོན','sense direct perceiver',['perception','sense_consc'],aliases=['དབང་པོའི་མངོན་སུམ','དབང་པོའི་མངོན་སུམ་པ'])
c('mistaken','འཁྲུལ་ཤེས','mistaken consciousness',['consciousness'],aliases=['འཁྲུལ་བའི་ཤེས་པ'])
c('affliction','ཉོན་མོངས','affliction',['mentalfactor'],aliases=['ཉོན་མོངས་པ'])
DISJOINT=[['perception','mistaken'],['perception','conceptual']]
EXTRA={
 'direct':{'parents':['perception']},
 'conceptual':{'parents':['mistaken'],'aliases':['རྟོག་བཅས','རྟོག་བཅས་ཀྱི་བློ']},
 'acting_cause':{'aliases':['བྱེད་རྒྱུ']},
 'simultaneous_cause':{'aliases':['ལྷན་ཅིག་འབྱུང་རྒྱུ','ལྷན་ཅིག་འབྱུང་བའི་རྒྱུ']},
 'omnipresent_cause':{'aliases':['ཀུན་འགྲོའི་རྒྱུ']},
}

const E=require('./engine.js'); const kb=new E.KB(require('./ontology.json'));
let fails=0; const eq=(a,b,m)=>{ if(a!==b){fails++;console.log('FAIL',m,'got',a,'want',b);} else console.log('ok',m); };
const ev=(t)=>{const q=E.parse(kb,t); if(q.type!=='consequence'||!q.s||!q.p||!q.r) {console.log('PARSE',t,JSON.stringify(q)); return null;} return kb.evaluate(q).answer;};
// consequences from the book (t01)
eq(ev('སངས་རྒྱས་འོད་དཔག་མེད་ཀྱི་ཁ་དོག་ཆོས་ཅན། དམར་པོ་མ་ཡིན་པར་ཐལ། ཁ་དོག་ཡིན་པའི་ཕྱིར།'),'མ་ཁྱབ','t01-R2 root');
eq(ev('སངས་རྒྱས་འོད་དཔག་མེད་ཀྱི་ཁ་དོག་ཆོས་ཅན། ཁ་དོག་ཡིན་པར་ཐལ། མདོག་ཏུ་རུང་བ་ཡིན་པའི་ཕྱིར།'),'འདོད','t01-R2 reason proof');
eq(ev('སངས་རྒྱས་འོད་དཔག་མེད་ཀྱི་ཁ་དོག་ཆོས་ཅན། དམར་པོ་ཡིན་པར་ཐལ། དམར་པོའི་མདོག་ཏུ་རུང་བ་ཡིན་པའི་ཕྱིར།'),'འདོད','t01-R2 root-accept refutation');
eq(ev('འཇམ་དབྱངས་དཀར་པོའི་ཁ་དོག་ཆོས་ཅན། དམར་པོ་ཡིན་པར་ཐལ། ཁ་དོག་ཡིན་པའི་ཕྱིར།'),'མ་ཁྱབ','t01-R1');
eq(ev('སྤྲིན་དཀར་པོའི་ཁ་དོག་ཆོས་ཅན། ཡན་ལག་གི་ཁ་དོག་ཡིན་པར་ཐལ། ཁ་དོག་ཡིན་པའི་ཕྱིར།'),'མ་ཁྱབ','t01-R4 like');
eq(ev('འདུས་མ་བྱས་ཀྱི་ནམ་མཁའ་ཆོས་ཅན། དངོས་པོ་ཡིན་པར་ཐལ། ཡོད་པ་ཡིན་པའི་ཕྱིར།'),'མ་ཁྱབ','t02-R9');
eq(ev('བུམ་པ་ཆོས་ཅན། རྟག་པ་ཡིན་པར་ཐལ། གཞི་གྲུབ་པ་ཡིན་པའི་ཕྱིར།'),'མ་ཁྱབ','t02-R4');
eq(ev('རྟག་པ་ཆོས་ཅན། དབྱིབས་ཡིན་པར་ཐལ། ཕྱ་ལེ་བ་ཡིན་པའི་ཕྱིར།'),'རྟགས་མ་གྲུབ','t01-D6 like');
eq(ev('སེམས་པ་ཆོས་ཅན། རླུང་ཡིན་པར་ཐལ། བེམ་པོ་ཡིན་པའི་ཕྱིར།'),'རྟགས་མ་གྲུབ','intention is not matter');
eq(ev('ཀ་བ་ཆོས་ཅན། མི་རྟག་པ་ཡིན་པར་ཐལ། བེམ་པོ་ཡིན་པའི་ཕྱིར།'),'འདོད','pillar impermanent');
eq(ev('ཀ་བ་ཆོས་ཅན། ཤེས་པ་མ་ཡིན་པར་ཐལ། བེམ་པོ་ཡིན་པའི་ཕྱིར།'),'འདོད','negated predicate');
eq(ev('ཤེས་བྱ་ཆོས་ཅན། རྟག་པ་ཡིན་པར་ཐལ། ཡོད་པ་ཡིན་པའི་ཕྱིར།'),'མ་ཁྱབ','existent as subject');
// debate flow: you claim colour -> red
const d=new E.Debate(kb);
let p=E.parse(kb,'ཁ་དོག་ཡིན་ན་དམར་པོ་ཡིན་པས་ཁྱབ'); console.log(p.type,p.r,p.p);
d.youClaim(p.r,p.p,p.pneg).forEach(m=>console.log('BOT',m.bo,'|',m.en));
d.youAnswer('འདོད').forEach(m=>console.log('BOT',m.bo,'|',m.en));
d.youAnswer('རྟགས་མ་གྲུབ').forEach(m=>console.log('BOT',m.bo,'|',m.en));
d.youAnswer('འདོད').forEach(m=>console.log('BOT',m.bo,'|',m.en));
d.youAnswer('འདོད').forEach(m=>console.log('BOT',m.bo,'|',m.en));
console.log('commitments',JSON.stringify(d.commit.you),'over',d.over);
const d2=new E.Debate(kb); d2.youClaim('color','red',false); d2.youAnswer('མ་ཁྱབ').forEach(m=>console.log('BOT2',m.bo,'|',m.en));
const d3=new E.Debate(kb); d3.youClaim('color','red',false); d3.youAnswer('རྟགས་མ་གྲུབ').forEach(m=>console.log('BOT3',m.bo,'|',m.en));
for(let i=0;i<5;i++){const q=E.randomQ(kb); console.log('drill',E.fmtQ(kb,q),kb.evaluate(q).answer);}
console.log(fails?fails+' FAILED':'all passed');

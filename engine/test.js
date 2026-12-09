// node engine/test.js
const E = require('./engine.js'); const kb = new E.KB(require('./ontology.json'));
let fails = 0;
const ev = t => { const q = kb.parse(t); if (q.type !== 'consequence' || !q.s || !q.p || !q.r) return 'PARSE'; return kb.evaluate(q).answer; };
const eq = (t, want) => { const got = ev(t); if (got !== want) { fails++; console.log('FAIL', t, 'got', got, 'want', want); } else console.log('ok  ', want, t); };
eq('འཇམ་དབྱངས་དཀར་པོའི་ཁ་དོག་ཆོས་ཅན། དམར་པོ་ཡིན་པར་ཐལ། ཁ་དོག་ཡིན་པའི་ཕྱིར།', 'མ་ཁྱབ');
eq('སངས་རྒྱས་འོད་དཔག་མེད་ཀྱི་ཁ་དོག་ཆོས་ཅན། ཁ་དོག་ཡིན་པར་ཐལ། མདོག་ཏུ་རུང་བ་ཡིན་པའི་ཕྱིར།', 'འདོད');
eq('བུམ་པ་ཆོས་ཅན། རྟག་པ་ཡིན་པར་ཐལ། ཡོད་པ་ཡིན་པའི་ཕྱིར།', 'མ་ཁྱབ');
eq('རྟག་པ་ཆོས་ཅན། དབྱིབས་ཡིན་པར་ཐལ། ཕྱ་ལེ་བ་ཡིན་པའི་ཕྱིར།', 'རྟགས་མ་གྲུབ');
eq('ཀ་བ་ཆོས་ཅན། ཤེས་པ་མ་ཡིན་པར་ཐལ། བེམ་པོ་ཡིན་པའི་ཕྱིར།', 'འདོད');
eq('ཀ་བུམ་གཉིས་ཆོས་ཅན། འགལ་བ་ཡིན་པར་ཐལ། ཐ་དད་ཡིན་པའི་ཕྱིར།', 'མ་ཁྱབ');
eq('མེ་དུ་གཉིས་ཆོས་ཅན། རྫས་ཆོས་མ་ཡིན་པར་ཐལ། ཁྱོད་ཁྱོད་རང་མ་ཡིན་པའི་ཕྱིར།', 'འདོད');
eq('ཤེས་བྱ་དང་ཤེས་བྱ་མ་ཡིན་པ་གཉིས་ཆོས་ཅན། འགལ་བ་ཡིན་པར་ཐལ། དངོས་འགལ་ཡིན་པའི་ཕྱིར།', 'འདོད');
eq('གཟུགས་ཆོས་ཅན། དངོས་པོ་མ་ཡིན་པ་ལས་ལོག་པ་ཡིན་པར་ཐལ། དངོས་པོ་ཡིན་པའི་ཕྱིར།', 'འདོད');
// a whole round: the engine presses a false pervasion and catches a self-contradiction
const D = new E.Debate(kb);
D.input('ཁ་དོག་ཡིན་ན་དམར་པོ་ཡིན་པས་ཁྱབ།'); D.input('འདོད'); D.input('རྟགས་མ་གྲུབ');
const last = D.input('འདོད').pop();
if (last.end !== 'bot') { fails++; console.log('FAIL round should end with a contradiction', last); } else console.log('ok   round ends with', last.bo);
// insisting on མ་ཁྱབ against a valid pervasion: proof, then a request for a counterexample, then the round ends
{ const D = new E.Debate(kb); D.input('ཁ་དོག་ཡིན་ན་དམར་པོ་ཡིན་པས་ཁྱབ།'); D.input('འདོད');
  const a = D.input('མ་ཁྱབ').pop(), b = D.input('མ་ཁྱབ').pop(), c = D.input('སྔོན་པོ'), d = D.input('མ་ཁྱབ').pop();
  const ok = /འགལ་བའི་ཕྱིར/.test(a.bo) && /^མུ་ཅི་ཡོད/.test(b.bo) && /ཆོས་ཅན/.test(c[0].bo) && d.end === 'bot';
  if (!ok) { fails++; console.log('FAIL repeated མ་ཁྱབ flow', a.bo, b.bo, c[0].bo, d); } else console.log('ok   repeated མ་ཁྱབ: proof, མུ་ཅི་ཡོད, counterexample checked, round ends'); }
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);

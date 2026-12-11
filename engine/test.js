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
eq('ཀ་བུམ་གཉིས་ཆོས་ཅན། འགལ་བ་ཡིན་པར་ཐལ། ཐ་དད་ཡིན་པའི་ཕྱིར།', 'འདོད'); // B2: the thesis is true; མ་ཁྱབ is also correct (judge test below)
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
// build brief §7.1 fixture colors-001: textbook axis and consistency axis are kept apart
{ const D = new E.Debate(kb); D.input('ཁ་དོག་ཡིན་ན་དམར་པོ་ཡིན་པས་ཁྱབ།'); D.input('འདོད'); D.input('འདོད');
  const r = D.review().map(x => [x.textbook, x.consistency, x.preferred]);
  const ok = r[0][0] === 'INCORRECT' && r[0][2] === 'མ་ཁྱབ' && r[0][1] === 'CONSISTENT' && r[1][0] === 'CORRECT' && r[1][1] === 'CONTRADICTION';
  if (!ok) { fails++; console.log('FAIL colors-001 axes', JSON.stringify(r)); } else console.log('ok   colors-001: textbook error, then a correct answer that contradicts the defender'); }
// layers: the textbooks disagree on whether wind is light; each stack answers by its own book, with the override as source
{ const wind = { s: 'wind', p: { k: 'is', t: 'light_weight' } };
  const epub = new E.KB(require('./ontology.json'), { layers: ['base', 'epub'] }), se = new E.KB(require('./ontology.json'), { layers: ['base', 'se'] }), base = new E.KB(require('./ontology.json'), { layers: ['base'] });
  const a = epub.holds('wind', wind.p).v, b = se.holds('wind', wind.p).v, c = base.holds('wind', wind.p).v;
  const src = se.judge({ s: 'wind', p: wind.p, r: null }, 'འདོད').trace.find(t => t.step === 'thesis').trace[0].source;
  if (a !== 'no' || b !== 'yes' || c === 'yes' || src !== 'se:se01-D1') { fails++; console.log('FAIL layers', a, b, c, src); } else console.log('ok   layers: EPUB says wind is not light, Se says it is (source se01-D1), base alone does not assert it'); }
// UNKNOWN passes through: a term with no facts is never guessed
{ const id = kb.addTerm('མིང་མེད་པའི་ཆོས', 'existent'); const j = kb.judge({ s: id, p: { k: 'is', t: 'functioning' }, r: null }, 'འདོད');
  if (j.textbook !== 'UNKNOWN') { fails++; console.log('FAIL unknown guessed', j); } else console.log('ok   an unknown fact is not guessed:', j.textbook); }
// the bot varies its counterexamples: six restatements of a false pervasion get six different subjects
{ const D = new E.Debate(kb); const seen = new Set(); for (let i = 0; i < 6; i++) seen.add(D.input('ཁ་དོག་ཡིན་ན་དམར་པོ་ཡིན་པས་ཁྱབ།')[0].bo);
  if (seen.size < 6) { fails++; console.log('FAIL counterexamples repeat', seen.size); } else console.log('ok   six different counterexamples for "whatever is colour is red"'); }
// B2 (NT, 2026-12-11): a pervasion no text states is not assumed; the thesis is true, so the answer is འདོད (t01-R༣)
{ const r = kb.evaluate(kb.parse('སངས་རྒྱས་རིན་ཆེན་འབྱུང་ལྡན་གྱི་ཁ་དོག་ཆོས་ཅན། སེར་པོའི་མདོག་ཏུ་རུང་བ་ཡིན་པར་ཐལ། སངས་རྒྱས་རིན་ཆེན་འབྱུང་ལྡན་གྱི་ཁ་དོག་དང་གཅིག་ཡིན་པའི་ཕྱིར།'));
  if (r.answer !== 'འདོད' || r.perv.v !== E.UNK || r.perv.closedWorld) { fails++; console.log('FAIL B2 answer from the thesis', r.answer, JSON.stringify(r.perv)); } else console.log('ok   B2: the pervasion stays unknown, and the answer is འདོད because the thesis is true'); }
// a true thesis with a false pervasion: འདོད is preferred, and མ་ཁྱབ is a correct answer too
{ const j = kb.judge(kb.parse('ཀ་བུམ་གཉིས་ཆོས་ཅན། འགལ་བ་ཡིན་པར་ཐལ། ཐ་དད་ཡིན་པའི་ཕྱིར།'), 'མ་ཁྱབ');
  if (j.textbook !== 'CORRECT' || j.preferred !== 'འདོད') { fails++; console.log('FAIL true thesis, false pervasion', j.textbook, j.preferred); } else console.log('ok   true thesis, false pervasion: འདོད is preferred, མ་ཁྱབ is also correct'); }
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);

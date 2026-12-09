// Self-play: random agents on both sides of the courtyard, to catch loops, repeats and dead ends.
// usage: node simulate.js ../engine/engine.js ../engine/ontology.json [rounds=3000] [seed=1] [show=0]
// The challenger states a random pervasion or a consequence from the books; the respondent answers
// with one of several styles (random, always denies the reason, always denies the pervasion, stubborn mix),
// and offers random counterexamples when asked. A round fails if it
//   throws, runs past MAX turns, has the bot say the same line 3 times, proves a reason by itself,
//   prints "undefined"/"[object", or leaves the person with nothing to do.
const E = require(process.argv[2]); const kb = new E.KB(require(process.argv[3]));
const N = +process.argv[4] || 3000; let seed = +process.argv[5] || 1; const SHOW = +process.argv[6] || 0;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = a => a[Math.floor(rnd() * a.length)];
const path = require('path');
const gold = ['gold.json', 'gold_se.json', 'gold_yz.json'].flatMap(f => require(path.join(__dirname, f))).filter(g => g.s && g.p && g.r && !/ཁྱོད|^དེ་$/.test(g.s + g.p + g.r));
const ids = Object.keys(kb.t).filter(id => !kb.t[id].nonexistent && !kb.t[id].meta);
const MAX = 40, ANS = ['འདོད', 'རྟགས་མ་གྲུབ', 'མ་ཁྱབ'];
const STYLES = {
  random: () => pick(ANS),
  denyReason: () => rnd() < 0.85 ? 'རྟགས་མ་གྲུབ' : pick(ANS),
  denyPerv: () => rnd() < 0.85 ? 'མ་ཁྱབ' : pick(ANS),
  stubborn: () => rnd() < 0.5 ? 'རྟགས་མ་གྲུབ' : 'མ་ཁྱབ',
};
function opening() {
  const x = rnd();
  if (x < 0.2) { const S = kb.label(pick(ids)), P = kb.label(pick(ids)), R = kb.label(pick(ids)); return `${S}་ཆོས་ཅན། ${P}་${rnd() < 0.3 ? 'མ་' : ''}ཡིན་པར་ཐལ། ${R}་ཡིན་པའི་ཕྱིར།`; }
  if (x < 0.55) { const g = pick(gold); return `${g.s.replace(/་$/, '')}་ཆོས་ཅན། ${g.p.replace(/་$/, '')}་པར་ཐལ། ${g.r.replace(/་$/, '')}་པའི་ཕྱིར།`; }
  return `${kb.label(pick(ids))}་ཡིན་ན་${kb.label(pick(ids))}་${rnd() < 0.3 ? 'མ་' : ''}ཡིན་པས་ཁྱབ།`;
}
const debates = require(path.join(__dirname, '../site/debates.json')); const opp = {};
const fails = {}; let rounds = 0, turnsTot = 0; const ends = { bot: 0, you: 0, open: 0 };
function fail(kind, log) { (fails[kind] = fails[kind] || []).push(log.join('\n')); }
let D = null;
for (let i = 0; i < N; i++) {
  if (!D || rnd() < 0.3) { D = new E.Debate(kb); D.rnd = rnd; } // seeded: pickCounter otherwise falls back to Math.random and the run is not reproducible
  const style = pick(Object.keys(STYLES)), log = [`style=${style}`];
  const said = {}; let turns = 0, bad = null; D.over = D.over; // a session may hold several rounds
  const run = text => {
    log.push('YOU ' + text);
    let out; try { out = D.input(text); } catch (e) { bad = 'throws: ' + e.message; return; }
    for (const m of out) {
      log.push('BOT ' + m.bo + ' | ' + m.en);
      if (/undefined|\[object|NaN|not: not/.test(m.bo + m.en)) bad = bad || 'garbled text';
      if (m.bo && !/^(མ་གྲུབ་ན།|འདོད་ན།|ལེགས།|བདེན།|ཐེ་ཚོམ།|འདོད།|མ་ཁྱབ།|རྟགས་མ་གྲུབ།)$/.test(m.bo)) { said[m.bo] = (said[m.bo] || 0) + 1; if (said[m.bo] >= 3) bad = bad || 'same line 3 times'; }
      if (m.q && JSON.stringify(m.q.r) === JSON.stringify(m.q.p)) bad = bad || 'proves a thing by itself';
    }
  };
  if (rnd() < 0.4) { // the opponent starts: it holds a pervasion, a random attacker tries to refute it
    let out; try { out = D.botOpens(debates, rnd); } catch (e) { fail('throws: ' + e.message, log); continue; }
    out.forEach(m => log.push('BOT ' + m.bo + ' | ' + m.en)); const pos = D.botHolds;
    const cx = (() => { if (!pos) return null; const c = kb.pervades(pos.r, pos.p).counter; return typeof c === 'string' ? c : null; })();
    const skill = rnd();
    if (!D.botHolds) while (!bad && !D.over) { // a funny consequence to answer
      if (++turns > MAX) { bad = 'too long'; break; }
      if (D.newTerm) run(kb.label(pick(ids)));
      else if (D.awaitCounter) run(rnd() < 0.15 ? 'འདོད' : kb.label(pick(ids)));
      else if (D.waiting()) run(STYLES[style]());
      else { bad = 'stuck: nothing to answer and round not over'; break; }
    }
    while (!bad && !D.over) {
      if (++turns > MAX) { bad = 'too long'; break; }
      if (D.newTerm) { run(kb.label(pick(ids))); continue; }
      const z = rnd(), C = (S, P, R) => `${S}་ཆོས་ཅན། ${P}་པར་ཐལ། ${R}་པའི་ཕྱིར།`;
      if (z < 0.05) { run('འདོད'); continue; }
      if (z < 0.1) { run('ཁ་ཕོར་' + Math.floor(rnd() * 5)); continue; }
      if (z < 0.12) { run('ཕམ'); continue; }
      const s = cx && rnd() < skill ? cx : pick(ids), S = kb.label(s), w = rnd();
      if (!pos || w < 0.3) run(S); // just a subject
      else if (w < 0.5) run(C(S, kb.predBo(pos.r), S + '་ཡིན')); // prove the reason
      else if (w < 0.75) run(C(S, kb.predBo(pos.p), kb.predBo(pos.r))); // the root consequence
      else run(C(S, kb.predBo(pos.p.k === 'not' ? pos.p.p : { k: 'not', p: pos.p }), S + '་ཡིན')); // press the contradiction
    }
    if (bad) { fail(bad, log); continue; }
    rounds++; turnsTot += turns; ends[D.over] = (ends[D.over] || 0) + 1; opp[D.over] = (opp[D.over] || 0) + 1;
    if (SHOW && i < SHOW) console.log(log.join('\n') + '\n');
    D = null; continue;
  }
  run(opening()); if (bad) { fail(bad, log); continue; }
  if (!D.waiting() && !D.awaitCounter) { rounds++; ends.open++; continue; } // the bot answered a statement; nothing to defend
  while (!bad && !D.over) {
    if (++turns > MAX) { bad = 'too long'; break; }
    if (D.awaitCounter) run(rnd() < 0.15 ? 'འདོད' : kb.label(pick(ids)));
    else if (D.waiting()) run(STYLES[style]());
    else { bad = 'stuck: nothing to answer and round not over'; break; }
  }
  if (bad) { fail(bad, log); continue; }
  rounds++; turnsTot += turns; if (turns > (globalThis.maxT || 0)) globalThis.maxT = turns; ends[D.over] = (ends[D.over] || 0) + 1;
  if (SHOW && i < SHOW) console.log(log.join('\n') + '\n');
}
const nf = Object.values(fails).reduce((a, b) => a + b.length, 0);
console.log(`When the opponent started: it won ${opp.bot || 0}, the person won ${opp.you || 0}.`);
console.log(`${N} rounds: ${rounds} clean, ${nf} failed. Bot won ${ends.bot}, person won ${ends.you}, statements answered ${ends.open}. Avg ${(turnsTot / Math.max(1, rounds - ends.open)).toFixed(1)} turns per defended round, longest ${globalThis.maxT}.`);
for (const [k, v] of Object.entries(fails)) { console.log(`\n== ${k}: ${v.length}`); console.log(v.slice(0, 2).join('\n--\n')); }
process.exitCode = nf ? 1 : 0;

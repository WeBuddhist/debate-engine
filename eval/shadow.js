// Shadow run for the fact-based core (Stage B1 of docs/architecture-review.md): engine.js and engine/core.js side by side.
// usage: node eval/shadow.js [rounds=3000]      (from the repository root, after python3 engine/build.py ...)
// For every textbook stack it compares the term table, every node's tree (anc) and qualities (closure) with their chains,
// "s is T" for every subject and term, a sample of comparisons, every gold consequence (answer, reason, pervasion, thesis,
// counterexample, judge) and every commentary pervasion. Then it runs the unit tests on the new core and plays seeded
// self-play on both, comparing every line. Last, what each closed-world default and answer policy carries (the scores with
// it switched away from its default; B2 switched CW-accept off and A-thesis on) and what a strict Sautrāntika view drops. Writes eval/results_shadow.txt; exit code 1 if anything differs.
const path = require('path'), fs = require('fs'), cp = require('child_process');
const R = path.join(__dirname, '..');
const E = require(R + '/engine/engine.js'), C = require(R + '/engine/core.js');
const onto = require(R + '/engine/ontology.json'), F = require(R + '/engine/facts.json');
const ROUNDS = +process.argv[2] || 3000;
const out = [], log = s => { out.push(s); console.log(s); };
let diffs = 0; const shown = {};
const diff = (what, detail) => { diffs++; shown[what] = (shown[what] || 0) + 1; if (shown[what] <= 20) out.push(`DIFF ${what}: ${detail}`); };
const J = x => JSON.stringify(x === undefined ? null : x);
const STACKS = [['base'], ['base', 'epub'], ['base', 'se'], ['base', 'rgd']];
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const ms = f => { const t = process.hrtime.bigint(); f(); return Number(process.hrtime.bigint() - t) / 1e6; };

log(`Shadow run, ${new Date().toISOString().slice(0, 10)}: engine.js (ontology.json) against core.js (facts.json, schema ${F.schema}: ${F.facts.length} facts, ${F.overrides.length} override records, ${F.rules.length} rules)`);
{ const a = [], b = []; for (let i = 0; i < 5; i++) { a.push(ms(() => new E.KB(onto))); b.push(ms(() => new C.KB(F))); }
  const med = x => x.sort((p, q) => p - q)[2].toFixed(0); log(`Build time (median of 5): engine.js ${med(a)} ms, core.js ${med(b)} ms (the closure runs up front)`); }

// ---------- 1. the knowledge each core holds, stack by stack ----------
const FIELDS = ['bo', 'en', 'kind', 'same', 'parents', 'aliases', 'self_is', 'nonexistent', 'meta', 'defines', 'definedBy', 'fun'];
for (const layers of STACKS) {
  const o = new E.KB(onto, { layers }), n = new C.KB(F, { layers }), tag = layers.join('+'); let checks = 0;
  if (J(Object.keys(o.t)) !== J(Object.keys(n.t))) diff('term order', tag);
  for (const id of Object.keys(o.t)) for (const k of FIELDS) { checks++; const a = o.t[id][k], b = (n.t[id] || {})[k]; if (J(a && a.length === 0 ? undefined : a) !== J(b && b.length === 0 ? undefined : b)) diff('term table', `[${tag}] ${id}.${k}: ${J(a)} / ${J(b)}`); }
  for (const k of ['idx', 'kids', 'disj', 'pairs']) { checks++; if (J(o[k]) !== J(n[k])) diff('index ' + k, tag); }
  const ids = Object.keys(o.t), reps = ids.filter(id => !o.t[id].same);
  for (const id of ids) {
    checks += 3;
    if (J(o.anc(id)) !== J(n.anc(id))) diff('anc', `[${tag}] ${id}`);
    if (J(o.closure(id)) !== J(n.closure(id))) diff('closure', `[${tag}] ${id}: ${J(o.closure(id))} / ${J(n.closure(id))}`);
    if (o.exists(id) !== n.exists(id)) diff('exists', `[${tag}] ${id}`);
  }
  const pick = h => J([h.v, h.path, h.via, h.against, h.why]);
  for (const s of ids) for (const T of reps) { checks++; const a = o.isTerm(s, T), b = n.isTerm(s, T); if (pick(a) !== pick(b)) diff('isTerm', `[${tag}] ${s} is ${T}: ${pick(a)} / ${pick(b)}`); }
  const cls = reps.filter(id => o.t[id].kind === 'class');
  for (let i = 0; i < 1500; i++) { checks++; const a = cls[Math.floor(rnd() * cls.length)], b = cls[Math.floor(rnd() * cls.length)]; const x = o.compare(a, b), y = n.compare(a, b); if (J(x) !== J(y)) diff('compare', `[${tag}] ${a} / ${b}: ${J(x)} / ${J(y)}`); }
  const cz = [...new Set(o.rel.cause.flatMap(r => [r[1], r[2]]))].concat(reps.slice(0, 40));
  for (const a of cz) for (const b of cz) for (const k of [undefined, 'direct', 'indirect', 'substantial', 'cooperative']) { checks++; if (o.causes(a, b, k) !== n.causes(a, b, k)) diff('causes', `[${tag}] ${a} → ${b} ${k || ''}`); }
  log(`[${tag}] knowledge: ${checks} checks (term table, indexes, ${ids.length} trees and qualities with their chains, ${ids.length * reps.length} "s is T", 1500 comparisons, causes)`);
}

// ---------- 2. every gold consequence and commentary pervasion ----------
let NOTES = []; try { NOTES = require('./gold_notes.json'); } catch (e) { }
const noted = g => NOTES.find(x => x.debate === g.debate && (!x.s || x.s === g.s));
function score(kb, G) { // the counts eval/score.js prints, and per item the answer with its parts
  const r = { tot: 0, cov: 0, ok: 0, unk: 0, wrong: 0, noted: 0, items: [] };
  for (const g of G) {
    if (!g.gold) continue; r.tot++;
    const prev = g.prev ? kb.parseSubject(g.prev) : null, s = kb.parseSubject(g.s, prev), p = s && kb.parsePred(g.p, s), q = s && kb.parsePred(g.r, s);
    if (!s || !p || !q || s === 'SELF') { r.items.push(null); continue; } r.cov++;
    let ev; try { ev = kb.evaluate({ s, p, r: q }); } catch (e) { ev = { answer: 'error: ' + e.message, reason: {}, perv: {}, thesis: {} }; }
    const j = kb.judge({ s, p, r: q }, g.gold);
    r.items.push({ g, ev, j: [j.textbook, j.correct, j.preferred] });
    if (ev.answer === g.gold) r.ok++; else if (ev.answer === 'unknown') r.unk++; else if (noted(g)) r.noted++; else r.wrong++;
  }
  return r;
}
const line = r => `correct ${r.ok}, unknown ${r.unk}, wrong ${r.wrong}, noted ${r.noted} (of ${r.cov} parsed, ${r.tot} gold)`;
const BOOKS = [['EPUB', 'gold.json', ['base', 'epub']], ['Se', 'gold_se.json', ['base', 'se']], ['Yongzin', 'gold_yz.json', ['base', 'epub']], ['rgd', 'gold_rgd.json', ['base', 'rgd']]];
const base = {};
for (const [name, file, layers] of BOOKS) {
  const G = require('./' + file), o = new E.KB(onto, { layers }), n = new C.KB(F, { layers });
  const a = score(o, G), b = score(n, G); base[name] = b;
  a.items.forEach((x, i) => {
    const y = b.items[i]; if (!x && !y) return; if (!x || !y) { diff('gold parse', `${name} #${i}`); return; }
    const k = e => J([e.answer, e.reason.v, e.perv.v, e.thesis.v, e.perv.counter, !!e.perv.closedWorld]);
    if (k(x.ev) !== k(y.ev)) diff('gold answer', `${name} ${x.g.debate}: ${k(x.ev)} / ${k(y.ev)}`);
    if (J(x.j) !== J(y.j)) diff('gold judge', `${name} ${x.g.debate}: ${J(x.j)} / ${J(y.j)}`);
  });
  log(`${name} gold (${layers.join('+')}): engine.js ${line(a)}; core.js ${line(b)}`);
}
for (const layers of [['base', 'epub'], ['base', 'rgd']]) {
  const G = require('./perv_rgd.json'), o = new E.KB(onto, { layers }), n = new C.KB(F, { layers }); let same = 0, tot = 0;
  for (const g of G) {
    const r = o.parsePred(g.r, null), p = o.parsePred(g.p, null), r2 = n.parsePred(g.r, null), p2 = n.parsePred(g.p, null);
    if (J([r, p]) !== J([r2, p2])) { diff('perv parse', g.id); continue; } if (!r || !p) continue; tot++;
    const x = o.pervades(r, p), y = n.pervades(r2, p2);
    if (J([x.v, x.counter]) !== J([y.v, y.counter])) diff('pervades', `${g.id}: ${J([x.v, x.counter])} / ${J([y.v, y.counter])}`); else same++;
  }
  log(`Commentary pervasions (${layers.join('+')}): ${same} of ${tot} parsed give the same answer and counterexample`);
}

// ---------- 3. the unit tests and self-play, on both ----------
{ const t = cp.spawnSync('node', ['-r', path.join(__dirname, 'use_core.js'), path.join(R, 'engine/test.js')], { encoding: 'utf8' });
  const last = t.stdout.trim().split('\n').pop(); if (t.status !== 0) diff('unit tests', last); log(`engine/test.js on core.js: ${last}`); }
{ const run = pre => cp.spawnSync('node', pre.concat([path.join(__dirname, 'simulate.js'), R + '/engine/engine.js', R + '/engine/ontology.json', String(ROUNDS), '1', String(ROUNDS)]), { encoding: 'utf8', maxBuffer: 1 << 28 });
  const a = run([]), b = run(['-r', path.join(__dirname, 'use_core.js')]);
  const A = a.stdout.split('\n'), B = b.stdout.split('\n'); let first = -1;
  for (let i = 0; i < Math.max(A.length, B.length); i++) if (A[i] !== B[i]) { first = i; break; }
  if (first >= 0) diff('self-play', `first different line ${first + 1}: ${A[first]} / ${B[first]}`);
  log(`Self-play, ${ROUNDS} seeded rounds with every line printed: ${first < 0 ? `the ${A.length} lines are identical` : 'the transcripts differ'}. ${B.filter(Boolean).pop()}`); }

// ---------- 4. derivations: every derived tuple rests on facts of the view ----------
{ const n = new C.KB(F), ids = new Set(n.view.map(f => f.id)); let tuples = 0, bad = 0; const byRule = {};
  for (const [p, rel] of n.C.rels) for (const tp of rel.all) if (tp.d.r) {
    tuples++; byRule[tp.d.r] = (byRule[tp.d.r] || 0) + 1;
    for (const leaf of n.leaves(n.derivation(tp))) if (leaf.fact && !ids.has(leaf.fact)) bad++;
  }
  if (bad) diff('derivations', `${bad} leaves are not facts of the view`);
  log(`Derivations: ${tuples} derived tuples (${Object.entries(byRule).map(([k, v]) => k + ' ' + v).join(', ')}); every leaf is a fact of the view${bad ? ' EXCEPT ' + bad : ''}.`);
  const w = n.why('manjushri_color', 'red'); log(`Example, why the colour of White Mañjuśrī is not red: ${n.leaves(w).map(x => x.fact + ' (' + x.source + ')').join(', ')} by rules ${[...new Set(JSON.stringify(w).match(/"rule":"[^"]+"/g).map(x => x.slice(8, -1)))].join(', ')}`); }

// ---------- 5. what each closed-world default and answer policy carries, and a strict tenet frame ----------
log(`\nClosed-world defaults and answer policies (core.js): the gold scores with each one switched away from its default. Since B2, CW-accept and CW-four are off and A-thesis is on.`);
const used = {}; for (const [name, file, layers] of BOOKS) { const n = new C.KB(F, { layers }); score(n, require('./' + file)); for (const [k, v] of Object.entries(n.used)) used[k] = (used[k] || 0) + v; }
log(`With the defaults, the gold runs used ${Object.entries(used).map(([k, v]) => k + ' ' + v + ' times').join(', ') || 'none of them'}.`);
const VARIANTS = [{ 'CW-accept': true, 'A-thesis': false }, { 'A-thesis': false }, { 'CW-distinct': false }, { 'CW-four': true },
  { 'A-thesis': false, 'CW-distinct': false }];
for (const v of VARIANTS) {
  const tot = { ok: 0, unk: 0, wrong: 0, noted: 0 }, b = { ok: 0, unk: 0, wrong: 0, noted: 0 };
  const parts = BOOKS.map(([name, file, layers]) => { const r = score(new C.KB(F, { layers, rules: v }), require('./' + file)), b0 = base[name];
    for (const k in tot) { tot[k] += r[k]; b[k] += b0[k]; }
    return `${name} ${b0.ok}→${r.ok} correct, ${b0.unk}→${r.unk} unknown, ${b0.wrong}→${r.wrong} wrong`; });
  const name = Object.entries(v).map(([k, on]) => k + (on ? ' on' : ' off')).join(' + ');
  log(`  ${name}: ${parts.join('; ')}. All books: correct ${b.ok}→${tot.ok}, unknown ${b.unk}→${tot.unk}, wrong ${b.wrong}→${tot.wrong}, noted ${b.noted}→${tot.noted}`);
}
{ const n = new C.KB(F, { frame: 'sautrantika.reasoning' }), all = new C.KB(F);
  const dropped = all.view.filter(f => !n.view.includes(f)).map(f => f.id + ' ' + f.kind + ' (' + f.prov.frame + ')');
  const r = score(n, require('./gold.json'));
  log(`Strict frame sautrantika.reasoning: the view drops ${dropped.length} facts tagged with another frame (${dropped.slice(0, 6).join(', ')}${dropped.length > 6 ? ', ...' : ''}); EPUB gold then: ${line(r)}`); }

log(`\n${diffs} differences.`);
fs.writeFileSync(path.join(__dirname, 'results_shadow.txt'), out.join('\n') + '\n');
process.exitCode = diffs ? 1 : 0;

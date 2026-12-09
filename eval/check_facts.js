// Checks on the typed export (engine/facts.json). Exit code 1 on any error.
// usage: node eval/check_facts.js engine/engine.js engine/ontology.json engine/facts.json
//  F1  the export is lossless: for every textbook stack, the is-a edges, equivalences, exclusions, non-existents, causal and
//      harm relations rebuilt from the typed facts (plus that stack's assert / retract records) equal what the engine loads
//  F2  every fact has a source, a known frame and a known layer (brief V5, per fact instead of per term)
//  F3  brief V4: every comparison fact has the illustrations its type needs, and the engine agrees with each of them
//  F4  every explicit non-pervasion has a counterexample that the engine confirms (brief R7)
const path = require('path'); const E = require(path.resolve(process.argv[2])); const onto = require(path.resolve(process.argv[3])); const F = require(path.resolve(process.argv[4]));
let errors = 0; const err = (c, m) => { errors++; console.log(`ERROR ${c}: ${m}`); };
const S = a => [...a].sort().join('|');
const key = f => f.kind === 'quality' ? `q:${f.subject}>${f.pred.node}` : f.kind === 'pervasion' ? `p:${f.from.node}>${f.to.node}` : f.kind === 'mutually_inclusive' ? `m:${f.a}=${f.b.label || f.b}` : null;
// F1
for (const layers of [['base'], ['base', 'epub'], ['base', 'se'], ['base', 'rgd']]) {
  const kb = new E.KB(onto, { layers }), tag = layers.join('+');
  const live = new Set(F.facts.filter(f => key(f) && !f.implicit && !f.level && !f.typed).map(key));
  for (const o of F.overrides) if (layers.includes(o.prov.layer)) { if (o.op === 'assert') live.add(key(o.fact)); else live.delete(key(o.fact)); }
  const parents = {}, aliases = {};
  for (const k of live) { const m = k.match(/^([qpm]):(.+?)[>=](.+)$/); if (m[1] === 'm') (aliases[m[2]] = aliases[m[2]] || []).push(m[3]); else (parents[m[2]] = parents[m[2]] || []).push(m[3]); }
  for (const t of onto.terms) {
    const x = kb.t[t.id];
    if (S(x.parents) !== S(parents[t.id] || [])) err('F1', `[${tag}] parents of ${t.id}: engine ${S(x.parents)} / facts ${S(parents[t.id] || [])}`);
    const want = x.aliases, got = (aliases[t.id] || []).filter(a => !kb.t[a] || kb.t[a].same !== t.id);
    if (S(want) !== S(got)) err('F1', `[${tag}] aliases of ${t.id}: engine ${S(want)} / facts ${S(got)}`);
  }
}
{ const kb = new E.KB(onto, { layers: ['base'] });
  const same = F.facts.filter(f => f.kind === 'mutually_inclusive' && f.basis === 'same').map(f => f.b + '=' + f.a).concat(F.facts.filter(f => f.kind === 'definition').map(f => f.definition + '=' + f.definiendum));
  if (S(same) !== S(onto.terms.filter(t => t.same).map(t => t.id + '=' + t.same))) err('F1', 'equivalents (same) differ');
  if (S(F.facts.filter(f => f.kind === 'exclusion').map(f => f.members.join(','))) !== S(onto.disjoint.map(g => g.join(',')))) err('F1', 'exclusion groups differ');
  if (S(F.facts.filter(f => f.kind === 'existence' && !f.exists).map(f => f.subject)) !== S(onto.terms.filter(t => t.nonexistent).map(t => t.id))) err('F1', 'non-existents differ');
  if (S(F.facts.filter(f => f.kind === 'quality' && f.level === 'category').map(f => f.subject + '>' + f.pred.node)) !== S(onto.terms.flatMap(t => (t.self_is || []).map(p => t.id + '>' + p)))) err('F1', 'category-level qualities (self_is) differ');
  const rel = F.facts.filter(f => f.kind === 'causal').map(f => ['cause', f.cause, f.effect].concat(f.mode ? [f.mode] : []).join(',')).concat(F.facts.filter(f => f.kind === 'harm').map(f => ['harm', f.harmer, f.harmed].join(',')), F.facts.filter(f => f.kind === 'definition').map(f => ['definition', f.definition, f.definiendum].join(',')));
  if (S(rel) !== S(onto.relations.map(r => r.join(',')))) err('F1', 'relations differ');
  if (S(F.facts.filter(f => f.kind === 'category_property').map(f => f.node + ':' + f.prop)) !== S(onto.terms.filter(t => t.meta).map(t => t.id + ':' + t.meta))) err('F1', 'computed category properties differ');
  // F2
  for (const f of F.facts) { const p = f.prov || {}; if (!p.source) err('F2', `${f.id} has no source`); if (!F.frames[p.frame]) err('F2', `${f.id} names an unknown frame ${p.frame}`); if (!F.layers[p.layer]) err('F2', `${f.id} names an unknown layer ${p.layer}`); }
  for (const o of F.overrides) if (!o.prov.source || !F.layers[o.prov.layer]) err('F2', `override without source or layer: ${JSON.stringify(o.fact)}`);
  for (const [id, fr] of Object.entries(F.frames)) for (const x of fr.extends) if (!F.frames[x]) err('F2', `frame ${id} extends unknown frame ${x}`);
  // F3 (V4) and F4, checked on the default stack
  const kd = new E.KB(onto), is = (x, c) => kd.holds(x, { k: 'is', t: c }).v, KIND = { MI: 'equivalent', MX: 'contradictory', '3P': 'three', '4P': 'four' };
  const NEED = { MI: ['both'], MX: ['aNotB', 'bNotA'], '3P': ['both'], '4P': ['both', 'aNotB', 'bNotA'] };
  let nc = 0, np = 0;
  for (const f of F.facts.filter(f => f.kind === 'comparison')) {
    nc++; const il = f.illustrations || {}, tag = `${f.id} ${f.a}/${f.b} ${f.type}`;
    const c = kd.compare(f.a, f.b); if (c.kind !== KIND[f.type]) err('F3', `${tag}: the engine compares them as ${c.kind}`);
    const need = NEED[f.type].concat(f.type === '3P' ? [f.wider === f.a ? 'aNotB' : 'bNotA'] : [], f.neither === 'with' ? ['neither'] : []);
    for (const k of need) if (!il[k]) err('F3', `${tag}: no illustration for ${k}`);
    const want = { both: [E.YES, E.YES], aNotB: [E.YES, E.NO], bNotA: [E.NO, E.YES], neither: [E.NO, E.NO] };
    for (const [k, x] of Object.entries(il)) { const got = [is(x, f.a), is(x, f.b)]; if (got[0] !== want[k][0] || got[1] !== want[k][1]) err('F3', `${tag}: ${x} given as ${k}, but the engine has ${f.a}: ${got[0]}, ${f.b}: ${got[1]}`); }
  }
  for (const f of F.facts.filter(f => f.kind === 'non_pervasion')) {
    np++; const R = { k: 'is', t: f.from }, P = { k: 'is', t: f.to };
    if (kd.pervades(R, P).v !== E.NO) err('F4', `${f.id}: the engine does not deny ${f.from} → ${f.to}`);
    if (!f.counterexample) err('F4', `${f.id}: no counterexample`); else if (kd.holds(f.counterexample, R).v !== E.YES || kd.holds(f.counterexample, P).v !== E.NO) err('F4', `${f.id}: ${f.counterexample} is not a counterexample`);
  }
  const n = k => F.facts.filter(k).length;
  console.log(`${F.facts.length} typed facts, ${F.overrides.length} override records; F1 lossless for 4 stacks; ${nc} comparison facts and ${np} non-pervasions checked.`);
  console.log(`For review: ${n(f => f.implicit)} implicit qualities (a class edge read as "X is itself P"), ${n(f => f.prov.frame_status === 'VERIFY')} facts with a frame marked VERIFY, ${n(f => f.kind === 'definition' && !f.prov.passages)} of ${n(f => f.kind === 'definition')} definitions without a cited passage, ${n(f => /\.py$/.test(f.prov.source))} facts whose source is a module name, not a text.`);
}
console.log(`${errors} errors.`); process.exitCode = errors ? 1 : 0;

// Graph checks from the build brief (V1-V8), run for each textbook stack. Exit code 1 on any error.
// usage: node eval/validate.js engine/engine.js engine/ontology.json
const E = require(require('path').resolve(process.argv[2])); const onto = require(require('path').resolve(process.argv[3]));
const STACKS = [['base'], ['base', 'epub'], ['base', 'se'], ['base', 'rgd']];
let errors = 0; const warn = [];
const err = (v, m) => { errors++; console.log(`ERROR ${v}: ${m}`); };
for (const layers of STACKS) {
  const kb = new E.KB(onto, { layers }); const tag = layers.join('+');
  const ids = Object.keys(kb.t).filter(id => !kb.t[id].same);
  // V1 + V3: nothing is both members of an exclusion (a disjoint division), asserted or derived through is-a
  for (const id of ids) {
    const A = kb.anc(id); const groups = {};
    for (const a of Object.keys(A)) for (const [b, g] of Object.entries(kb.disj[a] || {})) if (A[b]) groups[g] = [a, b];
    for (const [g, [a, b]] of Object.entries(groups)) err('V1/V3', `[${tag}] ${id} is both ${a} and ${b}, which exclude each other`);
  }
  // V2: an asserted pervasion (is-a edge, definition) has no counterexample in the graph
  for (const id of ids) for (const p of kb.t[id].parents) { const r = kb.pervades({ k: 'is', t: id }, { k: 'is', t: p }); if (r.v === E.NO) err('V2', `[${tag}] ${id} → ${p} has counterexample ${JSON.stringify(r.counter)}`); }
  // V7: within the stack each label points to one term (aliases of one term are fine)
  const lab = {};
  for (const id of Object.keys(kb.t)) { const k = E.norm(kb.t[id].bo); const e = kb.ext(id); (lab[k] = lab[k] || new Set()).add(e); }
  for (const [k, s] of Object.entries(lab)) if (s.size > 1) warn.push(`V7 [${tag}] label ${k} names ${[...s].join(', ')}`);
  // V8: an instance never sits under a computed category property (being contradictory, related, a definition...);
  //     its subdivisions (kinds of contradictories) may
  for (const id of ids) for (const p of kb.t[id].parents) if (kb.t[p] && kb.t[p].meta && kb.t[id].kind === 'instance') err('V8', `[${tag}] ${id} inherits the category property ${p}`);
}
// V5: provenance on every base term and every override; count what is still draft (not geshe-reviewed)
let draft = 0;
for (const t of onto.terms) { if (t.same) continue; if (!t.prov) err('V5', `${t.id} has no provenance`); else if (t.prov.status === 'draft') draft++; }
for (const [L, o] of Object.entries(onto.overlays || {})) for (const r of o.overrides) if (!r.source) err('V5', `override in ${L} for ${r.term} has no source`);
// V6: an overlay changes the base only through override records (it defines no terms of its own)
for (const [L, o] of Object.entries(onto.overlays || {})) if (Object.keys(o).some(k => !['source', 'overrides'].includes(k))) err('V6', `overlay ${L} holds more than override records`);
// V4: comparison facts (MI / MX / 3P / 4P with illustrations) are not modelled yet
console.log(`V4 skipped: comparison facts are not in the graph yet.`);
console.log(`${warn.length} V7 warnings (labels shared by different terms)${warn.length ? ', first: ' + warn.slice(0, 5).join(' | ') : ''}`);
console.log(`${draft} base terms are draft (no geshe review yet). ${errors} errors.`);
process.exitCode = errors ? 1 : 0;

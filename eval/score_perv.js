// Score the engine on pervasions a commentary states or denies (eval/perv_rgd.json).
// usage: node score_perv.js ENGINE ONTOLOGY PERV.json [wrong|miss|unk]
const E = require(process.argv[2]); const kb = new E.KB(require(process.argv[3]), process.env.LAYERS ? { layers: process.env.LAYERS.split(',') } : undefined); const G = require(process.argv[4]); const v = process.argv[5];
let NOTES = []; try { NOTES = require(require('path').join(__dirname, 'gold_notes.json')); } catch (e) {} let noted = 0;
let tot = 0, cov = 0, ok = 0, unk = 0, wrong = 0, cxOk = 0, cxN = 0; const miss = {}, ws = [];
for (const g of G) {
  tot++; const r = kb.parsePred(g.r, null), p = kb.parsePred(g.p, null);
  if (!r) miss['R:' + g.r] = (miss['R:' + g.r] || 0) + 1; if (!p) miss['P:' + g.p] = (miss['P:' + g.p] || 0) + 1;
  if (!r || !p) continue; cov++;
  let pv; try { pv = kb.pervades(r, p); } catch (e) { pv = { v: 'unknown' }; }
  const want = g.gold === 'yes' ? 'yes' : 'no';
  if (pv.v === want) ok++; else if (pv.v === 'unknown') { unk++; if (v === 'unk') ws.push(`${g.id} gold=${want} | ${g.r} => ${g.p} | cx ${g.cx}`); } else if (NOTES.some(n => n.debate === g.id)) { noted++; } else { wrong++; ws.push(`${g.id} gold=${want} got=${pv.v} | ${g.r} => ${g.p} | book cx: ${g.cx} | engine cx: ${pv.counter ? kb.en(pv.counter) : ''}`); }
  if (want === 'no' && g.cx) { const s = kb.parseSubject(g.cx); if (s) { cxN++; const a = kb.holds(s, r).v, b = kb.holds(s, p).v; if (a === 'yes' && b === 'no') cxOk++; } }
}
console.log(`pervasions ${tot}; parsed ${cov} (${(100 * cov / tot).toFixed(0)}%); correct ${ok}; unknown ${unk}; wrong ${wrong}; noted ${noted}; book counterexamples parsed ${cxN}, confirmed by the engine ${cxOk}`);
if (v === 'miss') Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 60).forEach(([k, n]) => console.log(n, k));
if (v === 'wrong' || v === 'unk') ws.forEach(w => console.log(w));

// Preload that runs a script of this repository on the fact-based core (engine/core.js) instead of engine.js:
//   node -r ./eval/use_core.js engine/test.js
//   node -r ./eval/use_core.js eval/score.js engine/engine.js engine/ontology.json eval/gold.json
// A require of engine/engine.js gets engine/core.js, and a require of engine/ontology.json gets engine/facts.json.
// core.js itself still loads engine.js, for the parser, the wording and the Debate class it takes over unchanged.
// RULES switches rules for every KB the script builds, e.g. RULES=CW-accept=off,A-thesis=on (the B2 option).
const Module = require('module'), path = require('path');
const ENG = path.resolve(__dirname, '../engine/engine.js'), CORE = path.resolve(__dirname, '../engine/core.js');
const ONTO = path.resolve(__dirname, '../engine/ontology.json'), FACTS = path.resolve(__dirname, '../engine/facts.json');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (req, parent, ...rest) {
  const f = resolve.call(this, req, parent, ...rest);
  if (f === ENG && !(parent && parent.filename === CORE)) return CORE;
  if (f === ONTO) return FACTS;
  return f;
};
if (process.env.RULES) {
  const C = require(CORE), Base = C.KB, rules = {};
  for (const kv of process.env.RULES.split(',')) { const [k, v = 'on'] = kv.split('='); if (k.trim()) rules[k.trim()] = !/^(0|off|false)$/i.test(v.trim()); }
  function KB(F, o) { return new Base(F, Object.assign({}, o, { rules: Object.assign({}, rules, o && o.rules) })); }
  KB.prototype = Base.prototype; C.KB = C.FactKB = KB;
}

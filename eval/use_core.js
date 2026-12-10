// Preload that runs a script of this repository on the fact-based core (engine/core.js) instead of engine.js:
//   node -r ./eval/use_core.js engine/test.js
//   node -r ./eval/use_core.js eval/score.js engine/engine.js engine/ontology.json eval/gold.json
// A require of engine/engine.js gets engine/core.js, and a require of engine/ontology.json gets engine/facts.json.
// core.js itself still loads engine.js, for the parser, the wording and the Debate class it takes over unchanged.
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

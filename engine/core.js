// debate-engine: the fact-based core (Stage B1 of docs/architecture-review.md). The courtyard runs on it; eval/shadow.js checks
// that it still gives the same answers as engine.js.
//
// Same KB API as engine.js, but it reads engine/facts.json (the typed export build.py writes) instead of ontology.json:
//  1. Facts. Each piece of knowledge is one fact with its tenet frame, textbook layer, source and review status.
//  2. A view. A context is a tenet frame and a stack of textbook layers. Its view is the facts that context sees, with each
//     layer's assert / retract records applied in stack order. `frame: null` (the default) sees every frame, as engine.js
//     does; a named frame sees itself, the schools it extends, and the formalism ('logic').
//  3. Rules as data and one closure. The rules come from engine/onto/rules.py (facts.json `rules`). The closure chains them
//     forward to a fixed point and keeps, for each derived tuple, the rule and the tuples it came from, so every answer
//     traces back to fact ids and their sources (`why`, `trace`). A rule marked `mode: 'query'` is run on demand instead.
//  4. Three values. TRUE when derived, FALSE when its strong negation is derived, otherwise UNKNOWN. The closed-world
//     assumptions engine.js made are named defaults (CW-*), each one switchable with {rules: {'CW-distinct': false}}. Since B2
//     (2026-12-11) CW-accept is off and the A-thesis policy answers instead; {rules: {'CW-accept': true, 'A-thesis': false}}
//     gives the closed world before B2. A rule marked `off` stays off unless a run switches it on. `used` counts how often
//     each one decided something.
// The parser, the wording, the doctrine still written as code (rules.py DOCTRINE) and the Debate class come from engine.js
// unchanged. They read the knowledge only through the methods this file replaces.
(function (root) {
  'use strict';
  // (an absolute path, so a preload that maps engine.js to this file, eval/use_core.js, still gives this file engine.js)
  const E = typeof module !== 'undefined' && module.exports ? require(require('path').join(__dirname, 'engine.js')) : root.DebateEngine;
  const { YES, NO, UNK, norm } = E;
  const neg3 = v => v === YES ? NO : v === NO ? YES : UNK;
  const and3 = (a, b) => a === NO || b === NO ? NO : a === YES && b === YES ? YES : UNK;
  const EMPTY = Object.freeze([]), SEP = '\u0001';
  // annotations (the derivation, the rule or the stated fact behind an answer) ride along without changing the answer's shape
  const hide = (o, k, v) => { if (v !== undefined && o && typeof o === 'object') Object.defineProperty(o, k, { value: v, enumerable: false, configurable: true }); return o; };

  // ---------- the rule language: Horn clauses with stratified negation ----------
  // head(X,Y) :- a(X,Z), b(Z,Y), not c(X)   Capitalised words and `_` are variables; anything else is a constant (a node id).
  // Arguments are kept as strings: a variable by its name, a constant prefixed with '='.
  let anon = 0;
  function splitTop(s) { const out = []; let depth = 0, cur = ''; for (const ch of s) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map(x => x.trim()).filter(Boolean); }
  function parseAtom(s) {
    const m = s.trim().match(/^(not\s+)?([a-z][A-Za-z0-9_]*)\s*\((.*)\)$/);
    if (!m) throw new Error('rule: cannot read the atom "' + s + '"');
    const args = m[3].split(',').map(a => a.trim()).map(a => a === '_' ? '_' + (++anon) : /^'.*'$/.test(a) ? '=' + a.slice(1, -1) : /^[A-Z_]/.test(a) ? a : '=' + a);
    return { neg: !!m[1], p: m[2], args };
  }
  const isVar = a => a[0] !== '=';
  function parseRule(r) {
    const i = r.rule.indexOf(':-'); if (i < 0) throw new Error('rule ' + r.id + ': no ":-"');
    const head = parseAtom(r.rule.slice(0, i)), body = splitTop(r.rule.slice(i + 2)).map(parseAtom), bound = new Set();
    for (const a of body) {
      if (a.neg) { for (const x of a.args) if (isVar(x) && !bound.has(x)) throw new Error(`rule ${r.id}: ${x} is not bound before "not ${a.p}"`); }
      else for (const x of a.args) if (isVar(x)) bound.add(x);
    }
    for (const x of head.args) if (isVar(x) && !bound.has(x)) throw new Error(`rule ${r.id}: the head variable ${x} is not bound`);
    return Object.assign({}, r, { head, body });
  }

  // ---------- relations: tuples in the order they were derived, indexed by argument on demand ----------
  function Rel(name) { this.name = name; this.all = []; this.map = new Map(); this.idx = []; }
  Rel.prototype.get = function (args) { return this.map.get(args.join(SEP)); };
  Rel.prototype.add = function (args, d) {
    const k = args.join(SEP); if (this.map.has(k)) return null;
    const t = { rel: this.name, args, d }; this.map.set(k, t); this.all.push(t);
    for (let i = 0; i < this.idx.length; i++) { const m = this.idx[i]; if (!m) continue; const l = m.get(args[i]); if (l) l.push(t); else m.set(args[i], [t]); }
    return t;
  };
  Rel.prototype.by = function (i, v) { // a live list: tuples added later appear in it, which makes a left-linear rule run breadth first
    let m = this.idx[i];
    if (!m) { m = this.idx[i] = new Map(); for (const t of this.all) { const l = m.get(t.args[i]); if (l) l.push(t); else m.set(t.args[i], [t]); } }
    return m.get(v) || EMPTY;
  };

  // ---------- the closure: forward chaining to a fixed point, semi-naive, stratum by stratum ----------
  // A derived tuple keeps d = {r: rule id, from: [premise tuples]}; a base tuple keeps d = {fact} (the fact or override record).
  // The first derivation found is kept. Rules run in the order they are listed, so for the left-linear rules here the first
  // derivation is the shortest chain, found in the same order engine.js walks its tree.
  function Closure(rules) {
    this.rels = new Map(); this.rules = rules;
    const st = {}; for (const r of rules) st[r.head.p] = 0;
    for (let changed = true, n = 0; changed; n++) {
      if (n > rules.length + 1) throw new Error('rules: a relation depends on its own negation');
      changed = false;
      for (const r of rules) for (const a of r.body) { const need = (st[a.p] || 0) + (a.neg ? 1 : 0); if (st[r.head.p] < need) { st[r.head.p] = need; changed = true; } }
    }
    const strata = []; for (const r of rules) (strata[st[r.head.p]] = strata[st[r.head.p]] || []).push(r);
    this.strata = strata.filter(Boolean);
  }
  Closure.prototype.rel = function (p) { let r = this.rels.get(p); if (!r) this.rels.set(p, r = new Rel(p)); return r; };
  // match body[k..] under env; `emit(from)` is called for each complete match and returns true to stop
  Closure.prototype.join = function (body, di, dts, env, from, k, emit) {
    if (k === body.length) return emit(from);
    const a = body[k], val = x => x[0] === '=' ? x.slice(1) : env[x];
    if (a.neg) { if (this.rel(a.p).get(a.args.map(val))) return false; from[k] = null; return this.join(body, di, dts, env, from, k + 1, emit); }
    let bi = -1; for (let i = 0; i < a.args.length; i++) if (!isVar(a.args[i]) || a.args[i] in env) { bi = i; break; }
    const cands = k === di ? dts : bi < 0 ? this.rel(a.p).all : this.rel(a.p).by(bi, val(a.args[bi]));
    for (let j = 0; j < cands.length; j++) {
      const t = cands[j], set = []; let ok = true;
      for (let i = 0; i < a.args.length; i++) {
        const x = a.args[i], v = t.args[i];
        if (!isVar(x)) { if (x.slice(1) !== v) { ok = false; break; } }
        else if (x in env) { if (env[x] !== v) { ok = false; break; } }
        else { env[x] = v; set.push(x); }
      }
      let stop = false;
      if (ok) { from[k] = t; stop = this.join(body, di, dts, env, from, k + 1, emit); }
      for (const x of set) delete env[x];
      if (stop) return true;
    }
    return false;
  };
  // the order to match a body in when atom `first` is the delta: then, at each step, an atom with a bound argument
  function joinOrder(body, first) {
    const order = [first], bound = new Set(body[first].args.filter(isVar)), left = [...body.keys()].filter(i => i !== first);
    while (left.length) {
      let j = left.findIndex(i => body[i].neg ? body[i].args.every(x => !isVar(x) || bound.has(x)) : body[i].args.some(x => !isVar(x) || bound.has(x)));
      if (j < 0) j = left.findIndex(i => !body[i].neg);
      const i = left.splice(j, 1)[0]; order.push(i); body[i].args.forEach(x => isVar(x) && bound.add(x));
    }
    return order;
  }
  // run rule r once: in its written order over everything (di = -1), or from a delta (the tuples of body atom di that are new);
  // the premises are kept in the body's written order whatever order they were matched in
  Closure.prototype.fire = function (r, di, dts, out) {
    const env = Object.create(null), head = this.rel(r.head.p), n = r.body.length;
    if (di >= 0 && !r.orders) r.orders = [];
    const order = di >= 0 ? (r.orders[di] = r.orders[di] || joinOrder(r.body, di)) : null, body = order ? order.map(i => r.body[i]) : r.body;
    this.join(body, di >= 0 ? 0 : -1, dts, env, new Array(n), 0, got => {
      const from = order ? order.reduce((a, i, j) => { a[i] = got[j]; return a; }, new Array(n)) : got;
      const t = head.add(r.head.args.map(x => x[0] === '=' ? x.slice(1) : env[x]), { r: r.id, from: from.filter(Boolean) });
      if (t && out) { const l = out.get(t.rel); if (l) l.push(t); else out.set(t.rel, [t]); }
      return false;
    });
  };
  // run every rule over everything (delta = null), or only what follows from new base tuples (delta: Map relation -> tuples).
  // An incremental run may only add tuples to relations that no rule negates (addTerm adds nodes, never non-existence).
  Closure.prototype.run = function (delta) {
    const changed = new Map(delta || []), note = (m, t) => { const l = m.get(t.rel); if (l) l.push(t); else m.set(t.rel, [t]); };
    for (const S of this.strata) {
      const idb = new Set(S.map(r => r.head.p)); let d = new Map();
      for (const r of S) {
        if (!delta) this.fire(r, -1, null, d);
        else r.body.forEach((a, i) => { if (!a.neg && changed.has(a.p)) this.fire(r, i, changed.get(a.p), d); });
      }
      while (d.size) {
        for (const ts of d.values()) for (const t of ts) note(changed, t);
        const nd = new Map();
        for (const r of S) r.body.forEach((a, i) => { if (!a.neg && idb.has(a.p) && d.has(a.p)) this.fire(r, i, d.get(a.p), nd); });
        d = nd;
      }
    }
    return changed;
  };
  // a rule run on demand: the first derivation of its head with these arguments, as a tuple that is not stored, or null
  Closure.prototype.ask = function (r, args) {
    const env = Object.create(null);
    for (let i = 0; i < args.length; i++) { const x = r.head.args[i]; if (!isVar(x)) { if (x.slice(1) !== args[i]) return null; } else if (x in env) { if (env[x] !== args[i]) return null; } else env[x] = args[i]; }
    let hit = null;
    this.join(r.body, -1, null, env, new Array(r.body.length), 0, from => { hit = { rel: r.head.p, args: args.slice(), d: { r: r.id, from: from.filter(Boolean) } }; return true; });
    return hit;
  };

  // ---------- the knowledge base over one view ----------
  const isPlain = p => p.k === 'is' && typeof p.t === 'string' && p.t !== 'SELF';
  const simp = p => { if (!p || typeof p !== 'object') return p; if (p.k === 'not' && p.p && p.p.k === 'not') return simp(p.p.p); if (p.k === 'not') return { k: 'not', p: simp(p.p) }; return p; };
  const CHAIN = { pv: 1, step: 1, pervasion: 1, qual: 1, catq: 1, q: 1 };
  const srcOf = f => !f ? 'derived' : f.prov ? f.prov.layer + ':' + (f.prov.loc || f.prov.source) : 'derived';

  // opts.layers: the textbook stack (default ['base', 'epub']); opts.frame: a tenet frame id, or null for every frame;
  // opts.rules: {ruleId: false} switches a rule or default off.
  function FactKB(F, opts) {
    if (!F || !F.facts) throw new Error('core.js reads engine/facts.json, the typed export build.py writes, not ontology.json');
    if (!F.rules) throw new Error('engine/facts.json has no rules: rebuild it with python3 engine/build.py engine/ontology.json data/paragraphs.jsonl');
    opts = opts || {};
    this.F = F; this.layers = (opts.layers || ['base', 'epub']).slice(); this.frame = opts.frame || null;
    this.ctx = { frame: this.frame, layers: this.layers.slice() };
    this.info = {}; for (const r of F.rules) this.info[r.id] = r; for (const r of F.doctrine || []) this.info[r.id] = Object.assign({ kind: 'doctrine' }, r);
    this.on = {}; for (const id in this.info) this.on[id] = opts.rules && id in opts.rules ? opts.rules[id] !== false : !this.info[id].off;
    for (const id in opts.rules || {}) if (!this.info[id]) throw new Error('no rule named ' + id);
    this.used = {}; this.notes = []; this.overrides = [];
    this.t = {}; this.idx = {}; this.kids = {}; this.disj = {}; this.rel = { cause: [], harm: [] }; this.pairs = {};
    this.edge = {}; this._anc = {}; this._clo = {};
    const scope = this.scope = this.frameScope(this.frame), sees = fr => !scope || scope.has(fr || F.default_frame);
    this.view = F.facts.filter(f => sees(f.prov && f.prov.frame));
    this.stated = { comparison: [], non_pervasion: [], other: [] };
    const rules = F.rules.filter(r => r.rule && this.on[r.id] && sees(r.frame || 'logic')).map(parseRule);
    this.query = {}; for (const r of rules) if (r.mode === 'query') this.query[r.id] = r;
    this.C = new Closure(rules.filter(r => r.mode !== 'query'));
    this.build();
  }
  FactKB.prototype = Object.create(E.KB.prototype);
  FactKB.prototype.constructor = FactKB;

  FactKB.prototype.frameScope = function (frame) {
    if (!frame) return null;
    const F = this.F.frames || {}; if (!F[frame]) throw new Error('unknown tenet frame ' + frame);
    const out = new Set(['logic']), go = f => { if (out.has(f)) return; out.add(f); for (const x of (F[f] && F[f].extends) || []) go(x); };
    go(frame); return out;
  };
  FactKB.prototype.use = function (id) { this.used[id] = (this.used[id] || 0) + 1; };

  // the node table engine.js reads (labels, parents, aliases, kinds), rebuilt from the facts of the view; then the closure
  FactKB.prototype.build = function () {
    const F = this.F, T = this.t, edge = {}, cat = {}, nexist = {}, groups = [];
    for (const n of F.nodes) { const x = T[n.id] = { id: n.id, bo: n.labels.bo[0], en: n.labels.en[0], parents: [], aliases: [], self_is: [], kind: n.hint === 'instance' ? 'instance' : 'class' }; if (n.fun) x.fun = true; }
    for (const f of this.view) {
      switch (f.kind) {
        case 'pervasion': if (f.from.neg || f.to.neg || !T[f.from.node]) { this.stated.other.push(f); break; } T[f.from.node].parents.push(f.to.node); edge[f.from.node + '>' + f.to.node] = f; break;
        case 'quality':
          if (f.pred.neg || !T[f.subject]) { this.stated.other.push(f); break; }
          if (f.implicit) break; // a class edge read as a quality of the class itself: rule R-class derives it
          if (f.level === 'category') { T[f.subject].self_is.push(f.pred.node); cat[f.subject + '>' + f.pred.node] = f; }
          else { T[f.subject].parents.push(f.pred.node); edge[f.subject + '>' + f.pred.node] = f; }
          break;
        case 'mutually_inclusive': if (f.basis === 'same') T[f.b].same = f.a; else T[f.a].aliases.push(f.b.label); break;
        case 'definition': T[f.definition].same = f.definiendum; (this.rel.definition = this.rel.definition || []).push(['definition', f.definition, f.definiendum]); break;
        case 'existence': if (f.exists === false) { T[f.subject].nonexistent = true; nexist[f.subject] = f; } else this.stated.other.push(f); break;
        case 'category_property': T[f.node].meta = f.prop; break;
        case 'exclusion': groups.push(f); break;
        case 'causal': this.rel.cause.push(['cause', f.cause, f.effect].concat(f.mode ? [f.mode] : [])); break;
        case 'harm': this.rel.harm.push(['harm', f.harmer, f.harmed]); break;
        case 'comparison': this.stated.comparison.push(f); break;
        case 'non_pervasion': this.stated.non_pervasion.push(f); break;
        default: this.stated.other.push(f);
      }
    }
    // the textbook layers of the stack, in stack order: each override asserts or retracts one fact, with its source
    for (const L of this.layers) if (L !== 'base') for (const o of F.overrides || []) {
      if (o.prov.layer !== L) continue;
      const f = o.fact, src = o.prov.loc || o.prov.source;
      if (f.kind === 'pervasion' || f.kind === 'quality') {
        const x = f.kind === 'pervasion' ? f.from.node : f.subject, p = f.kind === 'pervasion' ? f.to.node : f.pred.node, t = T[x]; if (!t) continue;
        if (o.op === 'assert') { if (!t.parents.includes(p)) t.parents.push(p); edge[x + '>' + p] = o; } else t.parents = t.parents.filter(y => y !== p);
        this.overrides.push({ layer: L, term: x, [o.op === 'assert' ? 'add_parents' : 'remove_parents']: [p], source: src, note: o.prov.note });
      } else if (f.kind === 'mutually_inclusive') {
        const t = T[f.a]; if (!t) continue; const a = f.b.label;
        if (o.op === 'assert') { if (!t.aliases.includes(a)) t.aliases.push(a); } else t.aliases = t.aliases.filter(y => y !== a);
        this.overrides.push({ layer: L, term: f.a, [o.op === 'assert' ? 'add_aliases' : 'remove_aliases']: [a], source: src, note: o.prov.note });
      }
    }
    // every alias is a term of its own that shares its main term's extension (as in engine.js)
    for (const x of Object.values(T)) if (!x.same) for (const a of x.aliases) {
      const id = x.id + '~' + norm(a);
      if (!T[id]) T[id] = { id, bo: a, en: (x.en || '') + ' (as "' + a + '")', parents: [], aliases: [], self_is: [], kind: x.kind, same: x.id };
    }
    for (const id in T) { const x = T[id], k = norm(x.bo); if (!this.idx[k]) this.idx[k] = id; if (x.en && !x.same) this.idx['en:' + x.en.toLowerCase()] = id; }
    for (const id in T) for (const p of T[id].parents) (this.kids[p] = this.kids[p] || []).push(id);
    groups.forEach((g, gi) => g.members.forEach(a => g.members.forEach(b => { if (a !== b) (this.disj[a] = this.disj[a] || {})[b] = gi; })));
    for (const a of F.abbreviations || []) this.pairs[norm(a.label)] = a.members;
    for (const r of this.rel.definition || []) { T[r[1]].defines = r[2]; T[r[2]].definedBy = r[1]; }
    // base relations for the closure, one tuple per fact; every node is one extension (aliases and definitions share it)
    const C = this.C, put = (p, args, f) => C.rel(p).add(args, { fact: f || null });
    for (const id in T) {
      const x = T[id]; if (x.same) continue;
      put('node', [id]); put(x.kind === 'instance' ? 'inst' : 'cls', [id]);
      if (x.nonexistent) put('nexist', [id], nexist[id]);
      for (const p0 of x.parents) { const p = this.ext(p0), f = edge[id + '>' + p0]; this.edge[id + '>' + p] = f; put(x.kind === 'instance' ? 'qual' : 'pervasion', [id, p], f); }
      for (const p0 of x.self_is) { const p = this.ext(p0), f = cat[id + '>' + p0]; if (!this.edge[id + '>' + p]) this.edge[id + '>' + p] = f; put('catq', [id, p], f); }
    }
    // exclusions keep their members' own ids, as engine.js does (a member that is an alias never matches)
    for (const g of groups) for (const a of g.members) for (const b of g.members) if (a !== b) put('excl', [a, b], g);
    for (const f of this.view) if (f.kind === 'causal') put('cause', [this.ext(f.cause), this.ext(f.effect), f.mode || 'none'], f);
    C.run(null);
  };

  // ---------- what the closure answers, in the shapes engine.js returns ----------
  // the node chain behind a derived pervasion or quality, as engine.js prints it: [subject, parent, ..., class]
  FactKB.prototype.chain = function (tp) {
    if (tp.path) return tp.path;
    let path = [];
    if (tp.d.r) for (const pr of tp.d.from) if (CHAIN[pr.rel]) { const c = this.chain(pr); path = path.length && path[path.length - 1] === c[0] ? path.concat(c.slice(1)) : path.concat(c); }
    if (!path.length) path = tp.args[0] === tp.args[1] ? [tp.args[0]] : tp.args.slice(0, 2);
    return (tp.path = path);
  };
  FactKB.prototype.anc = function (id) {
    id = this.ext(id); if (this._anc[id]) return this._anc[id];
    const out = {}; for (const tp of this.C.rel('pv').by(0, id)) out[tp.args[1]] = this.chain(tp);
    if (!out[id]) out[id] = [id];
    return (this._anc[id] = out);
  };
  // what a subject is, with the chain behind each: an individual starts from its own label, a class from its node
  FactKB.prototype.closure = function (s) {
    if (this._clo[s]) return this._clo[s];
    const id = this.ext(s), out = {};
    for (const tp of this.C.rel('q').by(0, id)) { const c = this.chain(tp); out[tp.args[1]] = tp.d.r === 'R-class' ? c : [s].concat(c.slice(1)); }
    return (this._clo[s] = out);
  };
  FactKB.prototype.members = function (c, limit) {
    c = this.ext(c); const out = [], q = this.C.rel('q');
    for (const id in this.t) { if (this.t[id].same) continue; if (q.get([id, c])) out.push(id); if (limit && out.length >= limit) break; }
    return out;
  };
  FactKB.prototype.exists = function (n) {
    if (n && n.rc) return YES;                                                                        // D-rc-permanent
    if (n && n.not) return typeof n.not === 'string' && this.ext(n.not) === 'existent' ? NO : YES;    // D-neg-subject
    if (typeof n !== 'string') return and3(this.exists(n.pair[0]), this.exists(n.pair[1]));
    const id = this.ext(n);
    if (this.C.rel('nexist').get([id])) return NO;
    return this.C.rel('exists').get([id]) ? YES : UNK;
  };
  // "s is T" for a plain term T: TRUE if derived, FALSE if derived not, otherwise UNKNOWN (and the named defaults)
  FactKB.prototype.isTerm = function (s, T) {
    if (T && T.rc) return this.holds(s, T.rc);
    if (typeof T === 'string' && this.t[T] && this.t[this.ext(T)].meta && typeof s !== 'string') return this.meta(s, this.t[this.ext(T)].meta);
    if (s && s.rc) { // D-rc-permanent: a class defined by a relation ("what is one with pot") is a permanent generality
      const e = typeof T === 'string' ? this.ext(T) : null;
      if (e === 'existent' || e === 'permanent') return hide({ v: YES }, 'rule', 'D-rc-permanent');
      if (e === 'functioning') return hide({ v: NO, why: 'such a class is permanent' }, 'rule', 'D-rc-permanent');
      return { v: UNK };
    }
    if (T && T.not) { const r = this.isTerm(s, T.not); return hide(hide({ v: neg3(r.v), path: r.path, why: r.why }, 'd', r.d), 'rule', r.rule); }
    if (typeof s !== 'string') {
      if (s.not && this.exists(s) === NO) return { v: T === 'nonexistent' ? YES : NO, why: 'nothing is that' };
      if (s.not) { // D-neg-subject: a negation used as a subject is a permanent, negative phenomenon
        const e = this.ext(T);
        if (typeof T === 'string' && ['existent', 'permanent', 'negative', 'nonaffirming_neg'].includes(e)) return hide({ v: e === 'nonaffirming_neg' ? UNK : YES }, 'rule', 'D-neg-subject');
        if (typeof T === 'string' && e === 'functioning') return hide({ v: NO, why: 'a negation is permanent' }, 'rule', 'D-neg-subject');
        return { v: UNK };
      }
      if (s.pair) { const a = this.isTerm(s.pair[0], T), b = this.isTerm(s.pair[1], T); return { v: and3(a.v, b.v), why: a.v === NO ? a.why : b.why }; }
    }
    if (typeof T !== 'string' || !this.t[T]) return { v: UNK };
    const sid = this.ext(s), tid = this.ext(T), tx = this.t[tid];
    if (tid === 'nonexistent') return { v: neg3(this.exists(s)) };
    if (tx.meta) return this.meta(s, tx.meta);
    if (!this.t[sid]) return { v: UNK };
    if (this.t[sid].nonexistent) return hide({ v: tid === 'nonexistent' ? YES : NO, why: this.label(s) + ' does not exist' }, 'rule', 'D-nonexistent');
    if (tx.nonexistent) return hide({ v: NO, why: this.label(T) + ' does not exist' }, 'rule', 'D-nonexistent');
    const C = this.closure(s);
    if (C[tid]) return hide({ v: YES, path: C[tid] }, 'd', this.C.rel('q').get([sid, tid]));
    const qn = this.query['L-excl'] && this.C.ask(this.query['L-excl'], [sid, tid]);
    if (qn) { const [, , ex] = qn.d.from, a = ex.args[0], b = ex.args[1]; return hide({ v: NO, via: a, against: b, why: `${this.en(s)} is ${this.en(a)}, which excludes ${this.en(b)}` }, 'd', qn); }
    if (this.on['CW-distinct'] && tx.kind === 'instance' && sid !== tid) { this.use('CW-distinct'); return hide({ v: NO, why: 'different individuals' }, 'rule', 'CW-distinct'); }
    return { v: UNK };
  };
  FactKB.prototype.causes = function (c, e, kind) {
    c = this.ext(c); e = this.ext(e);
    const edges = this.rel.cause.filter(r => !kind || r[3] === kind || (kind === 'indirect' && r[3] === 'indirect'));
    if (edges.some(r => this.ext(r[1]) === c && this.ext(r[2]) === e)) return YES;
    const things = () => this.isTerm(c, 'functioning').v === NO || this.isTerm(e, 'functioning').v === NO ? NO : UNK; // D-cause-things
    if (kind && kind !== 'indirect') return things();
    if (this.C.rel('causes').get([c, e])) return YES;
    if (c === e) return NO;
    return things();
  };
  const KIND = { MI: 'equivalent', MX: 'contradictory', '3P': 'three', '4P': 'four' };
  FactKB.prototype.statedComparison = function (ea, eb) {
    for (const f of this.stated.comparison) {
      const a = this.ext(f.a), b = this.ext(f.b); if (!((a === ea && b === eb) || (a === eb && b === ea))) continue;
      const r = { kind: KIND[f.type] }; if (f.type === '3P') r.wider = f.wider; if (f.type === '4P') r.witness = (f.illustrations || {}).both;
      return hide(r, 'fact', f);
    }
    return null;
  };
  // compare two class terms; a comparison a text states outranks what the graph suggests (and a disagreement is noted)
  FactKB.prototype.compare = function (a, b) {
    const g = this.compareGraph(a, b), st = this.statedComparison(this.ext(a), this.ext(b));
    if (!st) return g;
    if (st.kind === g.kind) return hide(g, 'fact', st.fact);
    this.notes.push({ kind: 'comparison', a, b, graph: g.kind, stated: st.kind, fact: st.fact.id }); return st;
  };
  FactKB.prototype.compareGraph = function (a, b) {
    const A = this.anc(a), B = this.anc(b), ea = this.ext(a), eb = this.ext(b);
    if (ea === eb) return { kind: 'equivalent' };
    if (this.conflict(A, B)) return { kind: 'contradictory' };
    if (this.t[ea].kind === 'instance' && this.t[eb].kind === 'instance') { if (!this.on['CW-distinct']) return { kind: UNK }; this.use('CW-distinct'); return hide({ kind: 'contradictory' }, 'rule', 'CW-distinct'); }
    if (A[eb]) return { kind: 'three', wider: b };
    if (B[ea]) return { kind: 'three', wider: a };
    const both = this.members(ea).filter(x => this.closure(x)[eb]);
    if (!both.length) return { kind: UNK };
    if (this.on['CW-four']) { this.use('CW-four'); return hide({ kind: 'four', witness: both[0] }, 'rule', 'CW-four'); }
    const aNotB = this.members(ea).find(x => this.isTerm(x, eb).v === NO), bNotA = this.members(eb).find(x => this.isTerm(x, ea).v === NO);
    return aNotB && bNotA ? { kind: 'four', witness: both[0], aNotB, bNotA } : { kind: UNK };
  };
  FactKB.prototype.statedNonPervasion = function (r, p) {
    const er = this.ext(r), ep = this.ext(p);
    return this.stated.non_pervasion.find(f => this.ext(f.from) === er && this.ext(f.to) === ep) || null;
  };
  FactKB.prototype.pervades = function (R, P, prefer) {
    const r = isPlain(R) ? R.t : null, pn = P.k === 'not' && isPlain(P.p) ? P.p.t : null, pp = isPlain(P) ? P.t : null;
    if (r && pp && this.anc(r)[this.ext(pp)]) return { v: YES, path: this.anc(r)[this.ext(pp)] };
    const rn = R.k === 'not' && isPlain(R.p) ? R.p.t : null;
    if (rn && pn && this.anc(pn)[this.ext(rn)]) return { v: YES }; // not-A ⇒ not-B when every B is A
    if (r && pn && this.conflict(this.anc(r), this.anc(pn))) return { v: YES };
    if (JSON.stringify(R) === JSON.stringify(P)) return { v: YES };
    if (P.k === 'exists' || (pp && this.ext(pp) === 'existent')) return hide({ v: YES }, 'rule', 'D-anything-existent');
    const cands = (prefer ? [prefer] : []).concat(this.universe());
    for (const x of cands) if (this.holds(x, R).v === YES && this.holds(x, P).v === NO) return { v: NO, counter: x };
    const st = r && pp && this.statedNonPervasion(r, pp); // a non-pervasion a text states, with its counterexample
    if (st) return hide({ v: NO, counter: st.counterexample }, 'fact', st);
    return { v: UNK };
  };
  // Evaluate S ཆོས་ཅན། P ཡིན་པར་ཐལ། R ཡིན་པའི་ཕྱིར།
  FactKB.prototype.evaluate = function (q) {
    q = Object.assign({}, q, { p: simp(q.p), r: simp(q.r) });
    const reason = this.holds(q.s, q.r), thesis = this.holds(q.s, q.p);
    let perv = this.pervades(q.r, q.p, typeof q.s === 'string' ? q.s : null);
    if (perv.v === UNK && reason.v === YES && thesis.v === NO) perv = { v: NO, counter: q.s }; // the subject itself (brief R7)
    if (perv.v === UNK && reason.v === YES && thesis.v === YES && this.on['CW-accept']) { this.use('CW-accept'); perv = hide({ v: YES, closedWorld: true }, 'rule', 'CW-accept'); }
    const A = E.ANS; let answer;
    if (reason.v === NO) answer = A.NOT_EST;
    else if (thesis.v === YES && perv.v !== YES && this.on['A-thesis']) { this.use('A-thesis'); answer = A.ACCEPT; } // the policy B2 chose
    else if (perv.v === NO) answer = A.NO_PERV;
    else if (reason.v === YES && perv.v === YES) answer = A.ACCEPT;
    else answer = A.UNKNOWN;
    return { answer, reason, perv, thesis };
  };

  // ---------- traces and derivations: every step names its fact, layer and source ----------
  FactKB.prototype.trace = function (s, pred, h) {
    const out = [];
    if (h && h.path && h.path.length > 1) for (let i = 1; i < h.path.length; i++) {
      const f = this.edge[this.ext(h.path[i - 1]) + '>' + this.ext(h.path[i])];
      out.push(Object.assign({ fact: `pervasion(${h.path[i - 1]} → ${h.path[i]})`, source: f ? srcOf(f) : this.ext(h.path[i]) === 'existent' ? 'rule:R-exist' : 'derived' }, f && f.id ? { id: f.id } : {}));
    }
    if (h && h.via) { const ex = h.d && h.d.d.from[2]; out.push({ fact: `exclusion(${h.via}, ${pred && pred.t || '?'})`, source: ex && ex.d.fact ? srcOf(ex.d.fact) : 'base:division', id: ex && ex.d.fact ? ex.d.fact.id : undefined }); }
    if (h && h.rule) out.push({ rule: h.rule, note: (this.info[h.rule] || {}).en });
    if (h && h.why) out.push({ note: h.why });
    return out;
  };
  FactKB.prototype.judge = function (q, answer, policy) { const j = E.KB.prototype.judge.call(this, q, answer, policy); j.ctx = Object.assign({}, this.ctx); return j; };
  // the derivation behind a tuple, down to its facts: {claim, rule | fact, source, from}
  FactKB.prototype.derivation = function (tp) {
    if (!tp) return null;
    const claim = tp.rel + '(' + tp.args.join(', ') + ')';
    if (tp.d.r) return { claim, rule: tp.d.r, en: (this.info[tp.d.r] || {}).en, from: tp.d.from.map(x => this.derivation(x)) };
    const f = tp.d.fact; return f ? { claim, fact: f.id || null, source: srcOf(f), status: f.prov && f.prov.status } : { claim, fact: null, source: 'node of the view' };
  };
  // why "s is T" holds or fails, as a derivation tree; null when the core can say neither
  FactKB.prototype.why = function (s, T) {
    const h = this.isTerm(s, T);
    if (h.d) return Object.assign({ value: h.v }, this.derivation(h.d));
    return h.rule ? { value: h.v, rule: h.rule, en: (this.info[h.rule] || {}).en } : h.v === UNK ? null : { value: h.v, note: h.why || '' };
  };
  // the facts a derivation rests on, each once
  FactKB.prototype.leaves = function (dv, out) {
    out = out || []; if (!dv) return out;
    if (dv.from) for (const x of dv.from) this.leaves(x, out); else if (dv.fact && !out.some(x => x.fact === dv.fact)) out.push(dv);
    return out;
  };

  // a thing the person names that the books lack: a node of this session only, placed under the kind they say it is
  FactKB.prototype.addTerm = function (bo, parent) {
    const k = norm(bo); if (this.idx[k]) return this.idx[k];
    const id = 'u:' + k; this.t[id] = { id, bo: k, en: k, parents: [parent], aliases: [], self_is: [], kind: 'instance', user: true };
    this.idx[k] = id; (this.kids[parent] = this.kids[parent] || []).push(id);
    const f = { id: 'session:' + id, kind: 'quality', subject: id, pred: { node: parent, neg: false }, prov: { layer: 'session', source: 'named by the person in this debate', status: 'session' } };
    const C = this.C, p = this.ext(parent), d = { fact: f };
    this.edge[id + '>' + p] = f;
    const delta = new Map([['node', [C.rel('node').add([id], { fact: null })]], ['inst', [C.rel('inst').add([id], { fact: null })]], ['qual', [C.rel('qual').add([id, p], d)]]]);
    C.run(delta);
    this._anc = {}; this._clo = {}; this._u = null; return id;
  };

  const api = Object.assign({}, E, { KB: FactKB, FactKB, Closure, parseRule, OldKB: E.KB });
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DebateCore = api;
})(this);

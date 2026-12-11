// debate-engine v2: a three-valued reasoner for the Collected Topics (bsdus grwa).
// Knowledge: terms (each label is its own term), extensions (equivalent terms share one),
// is-a links, mutually exclusive divisions, and explicit relations (cause, harm, definition).
// Predicates are parsed into a small language so the book's compound phrases can be evaluated.
(function (root) {
  'use strict';
  const YES = 'yes', NO = 'no', UNK = 'unknown';
  const neg3 = v => v === YES ? NO : v === NO ? YES : UNK;
  const and3 = (a, b) => a === NO || b === NO ? NO : a === YES && b === YES ? YES : UNK;
  const or3 = (a, b) => a === YES || b === YES ? YES : a === NO && b === NO ? NO : UNK;
  const ANS = { ACCEPT: 'འདོད', NOT_EST: 'རྟགས་མ་གྲུབ', NO_PERV: 'མ་ཁྱབ', UNKNOWN: 'unknown' };

  // ---------- text helpers ----------
  const TS = '་';
  function norm(s) { return (s || '').replace(/[\s།༔]+/g, '').replace(/་+/g, TS).replace(/^་|་$/g, ''); }
  const J = (...xs) => xs.filter(Boolean).map(x => x.replace(/\s+$/, '')).reduce((a, b) => (a === '' ? b : /[།་]$/.test(a) ? a + b : a + TS + b), '');
  const GEN = '(?:ཀྱི|གྱི|གི|འི|ཡི)';

  // ---------- knowledge base ----------
  // opts.layers: the active textbook stack, e.g. ['base', 'epub'] (default). An overlay changes the base only
  // through its explicit override records, which keep their source.
  function KB(onto, opts) {
    this.t = {}; this.idx = {}; this.kids = {}; this.disj = {}; this.rel = { cause: [], harm: [] }; this.pairs = {};
    this.layers = (opts && opts.layers) || ['base', 'epub']; this.overrides = [];
    for (const x of onto.terms) {
      this.t[x.id] = Object.assign({ parents: [], aliases: [], self_is: [], kind: 'class' }, x, { parents: (x.parents || []).slice(), aliases: (x.aliases || []).slice() });
    }
    for (const L of this.layers) if (L !== 'base') {
      const o = (onto.overlays || {})[L]; if (!o) continue;
      for (const r of o.overrides) {
        const t = this.t[r.term]; if (!t) continue;
        t.parents = t.parents.filter(p => !(r.remove_parents || []).includes(p)).concat((r.add_parents || []).filter(p => !t.parents.includes(p)));
        t.aliases = t.aliases.filter(a => !(r.remove_aliases || []).includes(a)).concat((r.add_aliases || []).filter(a => !t.aliases.includes(a)));
        this.overrides.push(Object.assign({ layer: L }, r));
      }
    }
    // every alias becomes its own term that shares the extension of the main term
    for (const x of Object.values(this.t)) if (!x.same) for (const a of (x.aliases || [])) {
      const id = x.id + '~' + norm(a);
      if (!this.t[id]) this.t[id] = { id, bo: a, en: (x.en || '') + ' (as "' + a + '")', parents: [], aliases: [], self_is: [], kind: x.kind, same: x.id };
    }
    for (const id in this.t) {
      const x = this.t[id];
      for (const lab of [x.bo]) { const k = norm(lab); if (!this.idx[k]) this.idx[k] = id; }
      if (x.en && !x.same) this.idx['en:' + x.en.toLowerCase()] = id;
    }
    for (const id in this.t) for (const p of this.t[id].parents) (this.kids[p] = this.kids[p] || []).push(id);
    (onto.disjoint || []).forEach((g, gi) => g.forEach(a => g.forEach(b => { if (a !== b) (this.disj[a] = this.disj[a] || {})[b] = gi; })));
    for (const r of (onto.relations || [])) (this.rel[r[0]] = this.rel[r[0]] || []).push(r);
    for (const k in (onto.pairs || {})) this.pairs[norm(k)] = onto.pairs[k];
    for (const r of this.rel.definition || []) { this.t[r[1]].defines = r[2]; this.t[r[2]].definedBy = r[1]; }
    this._anc = {};
  }
  KB.prototype.ext = function (id) { let x = this.t[id]; while (x && x.same) x = this.t[x.same]; return x ? x.id : id; };
  KB.prototype.label = function (n) {
    if (typeof n === 'string') return this.t[n] ? this.t[n].bo : n;
    if (n.not) return J(this.label(n.not), 'མ་ཡིན་པ');
    if (n.pair) return J(this.label(n.pair[0]), 'དང་') + J(this.label(n.pair[1]), 'གཉིས');
    if (n.rc) return n.raw || '?';
    return '?';
  };
  KB.prototype.en = function (n) {
    if (typeof n === 'string') return this.t[n] ? String(this.t[n].en).replace(/^\(msg[^)]*\)\s*/, '').replace(/^definition of \(msg[^)]*\)\s*/, 'definition of ') : n;
    if (n.not) return 'non-' + this.en(n.not);
    if (n.pair) return this.en(n.pair[0]) + ' and ' + this.en(n.pair[1]);
    if (n.rc) return 'what ' + this.predEn(n.rc);
    return '?';
  };
  // a thing the person names that the book's list lacks: placed under the kind they say it is, for this session only
  KB.prototype.addTerm = function (bo, parent) {
    const k = norm(bo); if (this.idx[k]) return this.idx[k];
    const id = 'u:' + k; this.t[id] = { id, bo: k, en: k, parents: [parent], aliases: [], self_is: [], kind: 'instance', user: true };
    this.idx[k] = id; (this.kids[parent] = this.kids[parent] || []).push(id);
    this._anc = {}; this._u = null; return id;
  };
  KB.prototype.lookup = function (s) {
    let k = norm(s);
    if (!k) return null;
    if (this.idx[k]) return this.idx[k];
    if (this.idx['en:' + s.toLowerCase().trim()]) return this.idx['en:' + s.toLowerCase().trim()];
    for (const suf of ['་པ', '་བ', '་ཉིད', '་དེ', '་རྣམས', '་པོ']) if (k.endsWith(suf) && this.idx[k.slice(0, -suf.length)]) return this.idx[k.slice(0, -suf.length)];
    for (const suf of ['་པ', '་བ', '་པོ']) if (this.idx[k + suf]) return this.idx[k + suf];
    if (k.endsWith('འི') && this.idx[k.slice(0, -2)]) return this.idx[k.slice(0, -2)];
    return null;
  };
  KB.prototype.anc = function (id) {
    id = this.ext(id);
    if (this._anc[id]) return this._anc[id];
    const out = { [id]: [id] }, q = [id];
    while (q.length) { const x = q.shift(); for (const p0 of this.t[x].parents) { const p = this.ext(p0); if (!out[p]) { out[p] = out[x].concat(p); q.push(p); } } }
    return (this._anc[id] = out);
  };
  KB.prototype.exists = function (n) {
    if (n && n.rc) return YES;
    if (n && n.not) return typeof n.not === 'string' && this.ext(n.not) === 'existent' ? NO : YES;
    if (typeof n !== 'string') return and3(this.exists(n.pair[0]), this.exists(n.pair[1]));
    return this.t[this.ext(n)].nonexistent ? NO : YES;
  };
  // what a subject "is": instances get their parents' ancestors; a class used as a subject is itself
  // and its ancestors, plus explicit self_is (e.g. "object of knowledge" is itself permanent).
  KB.prototype.closure = function (s) {
    const id = this.ext(s), x = this.t[id], out = {};
    const add = (st, pre) => { const a = this.anc(st); for (const k in a) if (!out[k]) out[k] = pre.concat(a[k]); };
    if (x.nonexistent) return out;
    if (x.kind === 'instance') x.parents.forEach(p => add(p, [s]));
    else add(id, []);
    (x.self_is || []).forEach(p => add(p, [s]));
    if (!out.existent) Object.assign(out, { existent: [s, 'existent'] });
    return out;
  };
  KB.prototype.conflict = function (A, B) {
    for (const a in A) { const d = this.disj[a]; if (!d) continue; for (const b in B) if (b in d) return { a, b }; }
    return null;
  };
  // a known subject that is a member of class c, other than `but`
  KB.prototype.members = function (c, limit) {
    c = this.ext(c); const out = [];
    for (const id in this.t) { if (this.t[id].same) continue; if (this.closure(id)[c]) out.push(id); if (limit && out.length >= limit) break; }
    return out;
  };

  // ---------- truth of "s is T" for a plain term T ----------
  KB.prototype.isTerm = function (s, T) {
    if (T && T.rc) return this.holds(s, T.rc);
    if (typeof T === 'string' && this.t[T] && this.t[this.ext(T)].meta && typeof s !== 'string') return this.meta(s, this.t[this.ext(T)].meta);
    if (s && s.rc) { // a class defined by a relation, e.g. "what is one with pot": a permanent generality
      const e = typeof T === 'string' ? this.ext(T) : null;
      if (e === 'existent' || e === 'permanent') return { v: YES };
      if (e === 'functioning') return { v: NO, why: 'such a class is permanent' };
      return { v: UNK };
    }
    if (T && T.not) { const r = this.isTerm(s, T.not); return { v: neg3(r.v), path: r.path, why: r.why }; }
    if (typeof s !== 'string') {
      if (s.not && this.exists(s) === NO) return { v: T === 'nonexistent' ? YES : NO, why: 'nothing is that' };
      if (s.not) { // a negation used as a subject: a permanent, negative phenomenon
        const e = this.ext(T);
        if (typeof T === 'string' && ['existent', 'permanent', 'negative', 'nonaffirming_neg'].includes(e)) return { v: e === 'nonaffirming_neg' ? UNK : YES };
        if (typeof T === 'string' && e === 'functioning') return { v: NO, why: 'a negation is permanent' };
        return { v: UNK };
      }
      if (s.pair) { const a = this.isTerm(s.pair[0], T), b = this.isTerm(s.pair[1], T); return { v: and3(a.v, b.v), why: a.v === NO ? a.why : b.why }; }
    }
    if (typeof T !== 'string' || !this.t[T]) return { v: UNK };
    const sid = this.ext(s), tid = this.ext(T), tx = this.t[tid];
    if (tid === 'nonexistent') return { v: neg3(this.exists(s)) };
    if (tx.meta) return this.meta(s, tx.meta);
    if (this.t[sid].nonexistent) return { v: tid === 'nonexistent' ? YES : NO, why: this.label(s) + ' does not exist' };
    if (tx.nonexistent) return { v: NO, why: this.label(T) + ' does not exist' };
    const C = this.closure(s);
    if (C[tid]) return { v: YES, path: C[tid] };
    const c = this.conflict(C, this.anc(tid));
    if (c) return { v: NO, via: c.a, against: c.b, why: `${this.en(s)} is ${this.en(c.a)}, which excludes ${this.en(c.b)}` };
    // a leaf instance is not some other leaf instance
    if (this.t[tid].kind === 'instance' && sid !== tid) return { v: NO, why: 'different individuals' };
    return { v: UNK };
  };

  // ---------- relations between two subjects ----------
  KB.prototype.relation = function (rel, a, b) {
    const ea = typeof a === 'string' ? this.ext(a) : null, eb = typeof b === 'string' ? this.ext(b) : null;
    const same = JSON.stringify(a) === JSON.stringify(b);
    const exA = this.exists(a), exB = this.exists(b);
    const diff = () => same ? NO : and3(exA, exB); // different = two existents that are not the same
    switch (rel) {
      case 'one': return { v: same ? YES : NO };
      case 'different': return { v: diff() };
      case 'equivalent': // དོན་གཅིག / ཡིན་ཁྱབ་མཉམ
        if (same) return { v: NO, why: 'equivalence needs two different things' };
        if (ea && eb) return { v: ea === eb ? YES : (this.compare(a, b).kind === 'equivalent' ? YES : (this.compare(a, b).kind === UNK ? UNK : NO)) };
        return { v: UNK };
      case 'contradictory': { // འགལ་བ: different, with no common locus
        if ((a.not && a.not === b) || (b.not && b.not === a)) return { v: YES, why: 'direct contradictories' };
        if (diff() !== YES) return { v: diff() === NO ? NO : UNK, why: 'contradictories must be two different existents' };
        if (typeof a !== 'string' || typeof b !== 'string') return { v: UNK };
        const k = this.compare(a, b).kind;
        return { v: k === 'contradictory' ? YES : k === UNK ? UNK : NO };
      }
      case 'coexist_incompatible': { // ལྷན་ཅིག་མི་གནས་འགལ
        const h = this.rel.harm.some(r => (this.ext(r[1]) === ea && this.ext(r[2]) === eb) || (this.ext(r[1]) === eb && this.ext(r[2]) === ea));
        return { v: h ? YES : (this.isTerm(a, 'functioning').v === NO || this.isTerm(b, 'functioning').v === NO ? NO : UNK) };
      }
      case 'mutually_exclusive': { // ཕན་ཚུན་སྤང་འགལ
        const c = this.relation('contradictory', a, b).v;
        const nonThing = or3(neg3(this.isTerm(a, 'functioning').v), neg3(this.isTerm(b, 'functioning').v));
        return { v: and3(c, nonThing) };
      }
      case 'related': { // a is related to b: same-nature or causal
        const d = diff(); if (d !== YES) return { v: d === NO ? NO : UNK };
        const s = this.relation('same_nature', a, b).v; if (s === YES) return { v: YES, why: 'same-nature relation' };
        const c = this.relation('causally_related', a, b).v; if (c === YES) return { v: YES, why: 'causal relation' };
        return { v: s === NO && c === NO ? NO : UNK };
      }
      case 'same_nature': { // བདག་གཅིག་འབྲེལ: different, and a is b
        const d = diff(); if (d !== YES) return { v: d === NO ? NO : UNK };
        if (typeof a !== 'string' || typeof b !== 'string') return { v: UNK };
        const r = this.isTerm(a, b).v;
        if (r !== YES) return { v: r };
        if (this.isTerm(a, 'functioning').v === NO && this.isTerm(b, 'functioning').v === NO) return { v: YES };
        return { v: YES };
      }
      case 'causally_related': // དེ་བྱུང་འབྲེལ: a arises from b
        if (typeof a !== 'string' || typeof b !== 'string') return { v: UNK };
        if (this.causes(b, a) === YES) return { v: YES };
        return { v: this.isTerm(a, 'functioning').v === NO || this.isTerm(b, 'functioning').v === NO ? NO : UNK };
    }
    return { v: UNK };
  };
  // does c cause e (directly or indirectly)?
  KB.prototype.causes = function (c, e, kind) {
    c = this.ext(c); e = this.ext(e);
    const edges = this.rel.cause.filter(r => !kind || r[3] === kind || (kind === 'indirect' && r[3] === 'indirect'));
    const direct = edges.filter(r => this.ext(r[1]) === c && this.ext(r[2]) === e);
    if (direct.length) return YES;
    if (kind && kind !== 'indirect') return this.isTerm(c, 'functioning').v === NO || this.isTerm(e, 'functioning').v === NO ? NO : UNK;
    // transitive
    const seen = { [c]: 1 }, q = [c];
    while (q.length) { const x = q.shift(); for (const r of this.rel.cause) if (this.ext(r[1]) === x) { const y = this.ext(r[2]); if (y === e) return YES; if (!seen[y]) { seen[y] = 1; q.push(y); } } }
    if (c === e) return NO;
    return this.isTerm(c, 'functioning').v === NO || this.isTerm(e, 'functioning').v === NO ? NO : UNK;
  };
  // compare two class terms: equivalent / three possibilities / four possibilities / contradictory
  KB.prototype.compare = function (a, b) {
    const A = this.anc(a), B = this.anc(b), ea = this.ext(a), eb = this.ext(b);
    if (ea === eb) return { kind: 'equivalent' };
    if (this.conflict(A, B) || (this.t[ea].kind === 'instance' && this.t[eb].kind === 'instance')) return { kind: 'contradictory' };
    if (A[eb]) return { kind: 'three', wider: b };
    if (B[ea]) return { kind: 'three', wider: a };
    const both = this.members(ea).filter(x => this.closure(x)[eb]);
    if (!both.length) return { kind: UNK };
    // four possibilities only when all three corners are found: both, a but not b, b but not a
    const aNotB = this.members(ea).find(x => this.isTerm(x, eb).v === NO), bNotA = this.members(eb).find(x => this.isTerm(x, ea).v === NO);
    return aNotB && bNotA ? { kind: 'four', witness: both[0], aNotB, bNotA } : { kind: UNK };
  };

  // ---------- "of" relations: S is X's cause / effect / particular / generality / definition ... ----------
  KB.prototype.ofRel = function (rel, s, x) {
    if (typeof s !== 'string' || typeof x !== 'string') return { v: UNK };
    const es = this.ext(s), ex = this.ext(x);
    switch (rel) {
      case 'cause': return { v: this.causes(s, x) };
      case 'effect': return { v: this.causes(x, s) };
      case 'direct_cause': return { v: this.causes(s, x, 'direct') };
      case 'substantial_cause': return { v: this.causes(s, x, 'substantial') };
      case 'cooperative_condition': return { v: this.causes(s, x, 'cooperative') };
      case 'particular': { // s is a particular of x
        if (s === x || es === ex) return { v: NO, why: 'a thing is not a particular of itself or of its synonym' };
        const r = this.isTerm(s, x).v; if (r !== YES) return { v: r };
        const others = this.members(ex, 3).filter(m => m !== es && m !== ex);
        return { v: others.length ? YES : UNK, why: others.length ? `${this.en(others[0])} is also ${this.en(x)}` : '' };
      }
      case 'generality': return this.ofRel('particular', x, s);
      case 'definition': return { v: this.t[es].defines ? (this.ext(this.t[es].defines) === ex ? YES : NO) : (this.t[s].same && this.t[ex].definedBy && this.ext(this.t[ex].definedBy) === es ? YES : NO) };
      case 'definiendum': return this.ofRel('definition', x, s);
      case 'illustration': return s === x ? { v: NO } : { v: this.isTerm(s, x).v };
      case 'isolate': return { v: s === x ? YES : NO };
    }
    return { v: UNK };
  };

  // ---------- predicate language ----------
  // {k:'is',t} {k:'not',p} {k:'rel',rel,o} {k:'of',rel,o} {k:'exists'} {k:'self'} {k:'perv',t} {k:'meta',m}
  KB.prototype.holds = function (s, p, ctx) {
    ctx = ctx || {};
    const self = o => o === 'SELF' ? s : (o && o.not === 'SELF') ? { not: s } : o;
    switch (p.k) {
      case 'not': { const r = this.holds(s, p.p, ctx); return Object.assign({}, r, { v: neg3(r.v) }); }
      case 'is': {
        const t = self(p.t);
        if (typeof t !== 'string' && !t.not && !t.pair) return { v: UNK };
        if (t.pair) { const a = this.holds(s, { k: 'is', t: t.pair[0] }, ctx), b = this.holds(s, { k: 'is', t: t.pair[1] }, ctx); return { v: and3(a.v, b.v), why: a.v === NO ? a.why : b.why }; } // "is A-and-B" means is both
        if (t === s && this.t[this.ext(t)].meta) { const mm = this.meta(s, this.t[this.ext(t)].meta); if (mm.v !== UNK) return mm; } // "definition" is a definiendum, not a definition (t09-R8)
        if (t === s || (typeof t === 'object' && JSON.stringify(t) === JSON.stringify(s))) return { v: this.exists(s) === YES ? YES : NO, why: 'anything that exists is itself' };
        if (typeof s === 'string' && typeof t === 'string' && this.t[this.ext(t)].kind === 'instance' && this.ext(s) !== this.ext(t) && this.t[this.ext(s)].kind !== 'instance') return { v: NO };
        return this.isTerm(s, t);
      }
      case 'exists': return { v: this.exists(s) };
      case 'self': return s.pair ? { v: NO, why: 'nothing is both members of a pair, so the pair is not itself' } : { v: this.exists(s) };
      case 'rel': {
        if (s.pair && p.o === 'PAIR') return this.relation(p.rel, s.pair[0], s.pair[1]);
        return this.relation(p.rel, s, self(p.o));
      }
      case 'of': return this.ofRel(p.rel, s, self(p.o));
      case 'inv': return this.ofRel(p.rel, self(p.o), s); // "X is your particular"
      case 'perv': { // whatever is S is T
        if (typeof s !== 'string') return { v: UNK };
        return { v: this.pervades({ k: 'is', t: s }, { k: 'is', t: self(p.t) }).v };
      }
      case 'meta': return this.meta(s, p.m);
      case 'xis': { const o = self(p.o); return this.holds(o, { k: 'is', t: s }); } // "X is you"
      case 'pervBy': return { v: typeof s === 'string' ? this.pervades({ k: 'is', t: self(p.t) }, { k: 'is', t: s }).v : UNK }; // whatever is X is you
      case 'has': { // you have a generality / definition / particular
        if (p.rel === 'generality') return this.meta(s, 'particular');
        if (p.rel === 'particular') return this.meta(s, 'generality');
        if (p.rel === 'definition') return { v: typeof s === 'string' && this.t[this.ext(s)].definedBy ? YES : UNK };
        if (p.rel === 'cause' || p.rel === 'effect') return this.isTerm(s, 'functioning');
        return { v: UNK };
      }
      case 'possible': { // ཡིན་པ་སྲིད་པ: something can be it
        if (s.pair) return { v: NO, why: 'nothing is both members of a pair' };
        return { v: this.exists(s) };
      }
      case 'common': { const o = self(p.o); if (typeof s !== 'string' || typeof o !== 'string') return { v: UNK }; const k = this.compare(s, o).kind; return { v: k === 'contradictory' ? NO : k === UNK ? UNK : YES }; }
      case 'anyOf': { let v = NO; for (const it of p.items) { v = or3(v, this.isTerm(s, it).v); if (v === YES) break; } return { v }; }
      case 'and': return { v: and3(this.holds(s, p.a, ctx).v, this.holds(s, p.b, ctx).v) };
    }
    return { v: UNK };
  };
  // meta-classes computed from the graph
  KB.prototype.meta = function (s, m) {
    if (typeof s !== 'string') {
      if (s.pair && ['substance_phen', 'definition', 'definiendum'].includes(m)) return { v: NO, why: 'a pair is not itself' };
      if (s.pair && m === 'isolate_phen') return { v: YES };
      if (s.pair && m === 'same_essence') { const [a, b] = s.pair; if (typeof a !== 'string' || typeof b !== 'string') return { v: UNK }; if (a === b) return { v: NO }; const x = or3(this.isTerm(a, b).v, this.isTerm(b, a).v); if (x === YES) return { v: YES }; if (this.relation('contradictory', a, b).v === YES) return { v: NO }; return { v: UNK }; }
      if (s.pair && m === 'direct_contradictory') { const [a, b] = s.pair; return { v: (a.not && a.not === b) || (b.not && b.not === a) ? YES : UNK }; }
      if (s.pair && ['contradictory', 'related', 'different', 'one', 'equivalent', 'same_nature', 'causally_related', 'mutually_exclusive', 'coexist_incompatible'].includes(m)) return this.relation(m, s.pair[0], s.pair[1]);
      return { v: UNK };
    }
    const id = this.ext(s), x = this.t[s];
    switch (m) {
      case 'definiendum': return { v: x.defines ? NO : this.t[id].definedBy ? YES : UNK };
      case 'definition': return { v: x.defines ? YES : this.t[id].definedBy && !x.same ? NO : UNK };
      case 'illustration': return { v: this.t[id].kind === 'instance' ? YES : UNK };
      case 'substance_phen': case 'isolate_phen': { // a substance phenomenon is itself and what is not it is not it (t04-R1)
        if (this.t[id].meta || x.nonexistent) return { v: UNK };
        const selfNeg = this.isTerm({ not: id }, id).v; if (selfNeg === UNK) return { v: UNK };
        const sub = selfNeg === NO;
        return { v: (m === 'substance_phen') === sub ? YES : NO, why: sub ? `what is not ${this.en(id)} is not ${this.en(id)}` : `what is not ${this.en(id)} is itself ${this.en(id)}` };
      }
      case 'contradictory': case 'related': case 'mutually_exclusive': case 'coexist_incompatible': case 'same_nature': case 'causally_related': case 'equivalent': case 'direct_contradictory': return { v: UNK };
      case 'generality': { const ms = this.members(id, 3).filter(y => y !== id); return { v: ms.length >= 2 ? YES : this.t[id].kind === 'instance' && !(this.kids[id] || []).length ? NO : UNK }; }
      case 'particular': if (id === 'existent') return { v: NO, why: 'existent (knowable) has no generality wider than itself (t08-R6)' }; return { v: this.exists(s) === YES ? YES : this.exists(s), why: 'it is a particular of existent' };
    }
    return { v: UNK };
  };
  // the universe of known subjects (for counterexamples)
  KB.prototype.universe = function () {
    if (!this._u) {
      this._u = Object.keys(this.t).filter(id => !this.t[id].same).sort((x, y) => (this.t[x].kind === 'instance' ? 0 : 1) - (this.t[y].kind === 'instance' ? 0 : 1));
      const seen = {}; for (const k in this.pairs) { const key = this.pairs[k].join('|'); if (!seen[key]) { seen[key] = 1; this._u.push({ pair: this.pairs[k].slice() }); } }
    }
    return this._u;
  };
  const isPlain = p => p.k === 'is' && typeof p.t === 'string' && p.t !== 'SELF';
  KB.prototype.pervades = function (R, P, prefer) {
    // structural proof for plain class terms
    const r = isPlain(R) ? R.t : null, pn = P.k === 'not' && isPlain(P.p) ? P.p.t : null, pp = isPlain(P) ? P.t : null;
    if (r && pp && this.anc(r)[this.ext(pp)]) return { v: YES, path: this.anc(r)[this.ext(pp)] };
    const rn = R.k === 'not' && isPlain(R.p) ? R.p.t : null;
    if (rn && pn && this.anc(pn)[this.ext(rn)]) return { v: YES }; // not-A ⇒ not-B when every B is A
    if (r && pn && this.conflict(this.anc(r), this.anc(pn))) return { v: YES };
    if (JSON.stringify(R) === JSON.stringify(P)) return { v: YES };
    if (P.k === 'exists' || (pp && this.ext(pp) === 'existent')) return { v: YES };
    // counterexample search
    const cands = (prefer ? [prefer] : []).concat(this.universe());
    for (const x of cands) {
      if (this.holds(x, R).v === YES && this.holds(x, P).v === NO) return { v: NO, counter: x };
    }
    return { v: UNK };
  };
  // every counterexample the graph can find (up to max), so the bot can vary them
  KB.prototype.counterexamples = function (R, P, max) {
    const out = []; for (const x of this.universe()) { if (this.holds(x, R).v === YES && this.holds(x, P).v === NO) { out.push(x); if (out.length >= (max || 60)) break; } }
    return out;
  };
  // Evaluate S ཆོས་ཅན། P ཡིན་པར་ཐལ། R ཡིན་པའི་ཕྱིར།
  const simp = p => { if (!p || typeof p !== 'object') return p; if (p.k === 'not' && p.p && p.p.k === 'not') return simp(p.p.p); if (p.k === 'not') return { k: 'not', p: simp(p.p) }; return p; };
  KB.prototype.evaluate = function (q) {
    q = Object.assign({}, q, { p: simp(q.p), r: simp(q.r) });
    const reason = this.holds(q.s, q.r), thesis = this.holds(q.s, q.p);
    let perv = this.pervades(q.r, q.p, typeof q.s === 'string' ? q.s : null);
    if (perv.v === UNK && reason.v === YES && thesis.v === NO) perv = { v: NO, counter: q.s };
    // B2 (NT, 2026-12-11): a pervasion no text states is not assumed (it stays unknown). When the reason is not refuted and
    // the thesis is known to be true, the answer is འདོད ([VERIFY] the convention, Perdue 2014 ch. 23). In core.js these are
    // the rules CW-accept (now off) and A-thesis (now on); a change here must be made there too (eval/shadow.js checks it).
    let answer;
    if (reason.v === NO) answer = ANS.NOT_EST;
    else if (thesis.v === YES && perv.v !== YES) answer = ANS.ACCEPT;
    else if (perv.v === NO) answer = ANS.NO_PERV;
    else if (reason.v === YES && perv.v === YES) answer = ANS.ACCEPT;
    else answer = ANS.UNKNOWN;
    return { answer, reason, perv, thesis };
  };

  // ---------- judging an answer (build brief §4.3–4.5): textbook axis, all correct answers, policy, proof trace ----------
  // [VERIFY] the order of answers (Perdue 2014 ch. 23); kept configurable
  const ANSWER_POLICY = { prefer_accept_when_conclusion_true: true, order_when_conclusion_false: ['not_est', 'opposite', 'no_perv'] };
  const A2 = { accept: ANS.ACCEPT, not_est: ANS.NOT_EST, no_perv: ANS.NO_PERV, opposite: 'ཁྱབ་པ་ཕྱིན་ཅི་ལོག', why: 'ཅིའི་ཕྱིར', faulty: 'ཆོས་ཅན་སྐྱོན་ཅན' };
  KB.prototype.trace = function (s, pred, h) { // the is-a chain behind a quality, each step with its source
    const out = [], src = (a, b) => { const x = this.t[this.ext(a)]; const ov = this.overrides.find(o => o.term === this.ext(a) && (o.add_parents || []).includes(this.ext(b))); return ov ? ov.layer + ':' + ov.source : x && x.prov ? x.prov.layer + ':' + x.prov.source : 'base'; };
    if (h && h.path && h.path.length > 1) for (let i = 1; i < h.path.length; i++) out.push({ fact: `pervasion(${h.path[i - 1]} → ${h.path[i]})`, source: src(h.path[i - 1], h.path[i]) });
    if (h && h.via) out.push({ fact: `exclusion(${h.via}, ${pred && pred.t || '?'})`, source: 'base:division' });
    if (h && h.why) out.push({ note: h.why });
    return out;
  };
  KB.prototype.judge = function (q, answer, policy) {
    policy = Object.assign({}, ANSWER_POLICY, policy || {});
    if (!q || !q.s || !q.p || q.s === 'SELF') return { textbook: answer === A2.faulty ? 'CORRECT' : 'UNKNOWN', correct: [A2.faulty], preferred: A2.faulty, trace: [{ note: 'a term does not resolve' }] };
    const twoPart = !q.r, thesis = this.holds(q.s, q.p);
    const correct = [], trace = [];
    if (thesis.v === YES) correct.push(A2.accept);
    if (twoPart) { if (thesis.v === NO) correct.push(A2.why); }
    else {
      const ev = this.evaluate(q);
      if (ev.reason.v === NO) correct.push(A2.not_est);
      if (ev.perv.v === NO) correct.push(A2.no_perv);
      const opp = this.pervades(q.r, q.p.k === 'not' ? q.p.p : { k: 'not', p: q.p }); // [VERIFY] when "the pervasion is opposite" is used
      if (opp.v === YES && ev.reason.v !== NO) correct.push(A2.opposite);
      trace.push({ step: 'reason', value: ev.reason.v, trace: this.trace(q.s, q.r, ev.reason) });
      trace.push({ step: 'pervasion', value: ev.perv.v, counterexample: ev.perv.counter || null, closedWorld: !!ev.perv.closedWorld });
      if (ev.perv.closedWorld) trace.push({ note: 'no counterexample is known: closed-world assumption, not a textbook fact' });
    }
    trace.push({ step: 'thesis', value: thesis.v, trace: this.trace(q.s, q.p, thesis) });
    const key = { [A2.accept]: 'accept', [A2.not_est]: 'not_est', [A2.no_perv]: 'no_perv', [A2.opposite]: 'opposite', [A2.why]: 'why' };
    let preferred = null;
    if (thesis.v === YES && policy.prefer_accept_when_conclusion_true) preferred = A2.accept;
    else for (const k of policy.order_when_conclusion_false) if (correct.some(c => key[c] === k)) { preferred = A2[k]; break; }
    if (!preferred && correct.length) preferred = correct[0];
    const known = correct.length > 0;
    const textbook = answer == null ? null : correct.includes(answer) ? 'CORRECT' : known ? 'INCORRECT' : 'UNKNOWN';
    return { textbook, correct, preferred, trace, layers: this.layers.slice() };
  };
  // ---------- parsing ----------
  const REL_WITH = [ // X དང་ ...
    ['ལྷན་ཅིག་མི་གནས་འགལ', 'coexist_incompatible'], ['ཕན་ཚུན་སྤང་འགལ', 'mutually_exclusive'], ['བདག་གཅིག་འབྲེལ', 'same_nature'], ['དེ་བྱུང་འབྲེལ', 'causally_related'],
    ['ཐ་མི་དད', '!different'], ['ཐ་དད', 'different'], ['མ་འབྲེལ', '!related'], ['འབྲེལ', 'related'], ['མི་འགལ', '!contradictory'], ['འགལ', 'contradictory'],
    ['དོན་གཅིག', 'equivalent'], ['ཡིན་ཁྱབ་མཉམ', 'equivalent'], ['ཁྱབ་མཉམ', 'equivalent'], ['གཅིག', 'one']];
  const REL_OF = [['ལྷན་ཅིག་བྱེད་རྐྱེན', 'cooperative_condition'], ['ཉེར་ལེན', 'substantial_cause'], ['དངོས་རྒྱུ', 'direct_cause'], ['རྒྱུ', 'cause'], ['སྐྱེད་བྱེད', 'cause'],
    ['དངོས་འབྲས', 'effect'], ['འབྲས་བུ', 'effect'], ['བསྐྱེད་བྱ', 'effect'], ['བྱེ་བྲག', 'particular'], ['སྤྱི', 'generality'], ['མཚན་ཉིད', 'definition'], ['མཚོན་བྱ', 'definiendum'], ['མཚན་གཞི', 'illustration'], ['རང་ལྡོག', 'isolate'], ['ལྡོག་པ', 'isolate']];
  const META = [['མཚོན་བྱ', 'definiendum'], ['མཚན་ཉིད', 'definition'], ['སྤྱི', 'generality'], ['བྱེ་བྲག', 'particular'],
    ['འགལ་བ', 'contradictory'], ['འབྲེལ་བ', 'related'], ['ཐ་དད', 'different'], ['གཅིག', 'one'], ['དོན་གཅིག', 'equivalent'], ['བདག་གཅིག་འབྲེལ', 'same_nature'], ['དེ་བྱུང་འབྲེལ', 'causally_related']];

  KB.prototype.parseSubject = function (str, prev) {
    let k = norm(str).replace(/་?(?:ཡིན|ཡོད)$/, '');
    if (!k) return null;
    if (k === 'དེ' || k === 'དེ་ཉིད') return prev && !this._pred ? prev : null;
    if (k === 'ཁྱོད') return 'SELF';
    if (this.pairs[k]) return { pair: this.pairs[k].slice() };
    let m = k.match(/^(.+?)་?དང་(.+?)་གཉིས(?:་པོ|་ཀ)?$/);
    if (m) { const a = this.parseSubject(m[1]), b = this.parseSubject(m[2]); return a && b ? { pair: [a, b] } : null; }
    m = k.match(/^(.+)་གཉིས(?:་པོ|་ཀ)?$/); if (m && this.pairs[m[1]]) return { pair: this.pairs[m[1]].slice() };
    m = k.match(/^(.+?)་?མ་ཡིན་པ$/); if (m) { const b = this.parseSubject(m[1]); return b && typeof b === 'string' ? { not: b } : null; }
    m = k.match(/^(.+?)་?(?:ཡིན་པ་)?ལས་ལོག་པ$/); if (m) { const b = this.parseSubject(m[1]); return b && typeof b === 'string' ? { not: b } : (b && typeof b.not === 'string' ? b.not : null); }
    if (['དངོས་མེད', 'དངོས་མེད་པ', 'མ་བྱས་པ', 'མ་བྱས', 'དོན་བྱེད་མི་ནུས་པ'].includes(k)) return { not: this.lookup('དངོས་པོ') };
    const hit = this.lookup(k); if (hit) return hit;
    if (!this._pred && (m = k.match(/^(.+?)་དང་(.+)$/))) { const p = this.parsePred(k + '་ཡིན', prev); if (p && p.k !== 'is') return { rc: p, raw: k }; }
    return null;
  };
  // a predicate phrase such as "དངོས་པོ་མ་ཡིན", "ཁྱོད་བུམ་པ་དང་འགལ་བ་ཡིན", "བུམ་པའི་རྒྱུ་ཡིན"
  KB.prototype.parsePred = function (str, prev) {
    let k = norm(str), pol = true, m, hasExist = false;
    if (/་མ་ཡིན$/.test(k) && this.lookup(k.replace(/་ཡིན$/, ''))) k = k.replace(/་ཡིན$/, ''); // words ending in མ (སྐད་ཅིག་མ་ཡིན)
    else if ((m = k.match(/^(.*?)་?(མ་ཡིན|མིན)$/))) { k = m[1]; pol = false; }
    else if ((m = k.match(/^(.*?)་?ཡིན$/))) k = m[1];
    else if ((m = k.match(/^(.*?)་?མེད$/))) { const p = this.parsePred(m[1] + '་ཡོད', prev); return p && { k: 'not', p }; }
    else if ((m = k.match(/^(.*?)་?ཡོད$/))) { k = m[1]; hasExist = true; if (!k || k === 'ཁྱོད') return { k: 'exists' }; }
    const wrap = p => p ? (pol ? p : { k: 'not', p }) : null;
    k = k.replace(/ལས་ལོག$/, 'ལས་ལོག་པ');
    // "X ཡིན་པ་གང་ཞིག Y" (both X and Y)
    if ((m = k.match(/^(.+?)་?(ཡིན|མ་ཡིན)་པ་གང་ཞིག[།\s]*(.+)$/)) && !hasExist) { const a = this.parsePred(m[1] + '་' + m[2], prev), b = this.parsePred(m[3] + '་ཡིན', prev); return a && b ? wrap({ k: 'and', a, b }) : null; }
    // "X-ར་རྟོགས་པའི་ཚད་མ་ཡོད" (a valid cognizer realizing it as X exists) = it is X and it exists
    if (hasExist && (m = k.match(/^(.+?)(?:ར|་དུ|་སུ|་ཏུ|་རུ)་རྟོགས་པའི་ཚད་མ$/))) { const a = this.parsePred(m[1] + '་ཡིན', prev); return a && wrap(a); }
    // X ལས་ལོག་པ (isolate from X) = not X ; double negations
    if (hasExist && /ལས་ལོག་པ/.test(k)) return null;
    if ((m = k.match(/^(.+?)་?(?:ཡིན་པ་)?ལས་ལོག་པ$/))) { const inner = this.parsePred(m[1].replace(/་མ$/, '་མ་ཡིན').replace(/་?(?<!མ་)$/, ''), prev); return inner && wrap({ k: 'not', p: m[1].endsWith('མ') ? { k: 'not', p: inner.p || inner } : inner }); }
    if (k === 'ཁྱོད་ཁྱོད་རང' || k === 'ཁྱོད་རང') return wrap({ k: 'self' });
    if ((m = k.match(/^ཁྱོད་ཡིན་ན་(.+?)་?ཡིན་པས་ཁྱབ$/))) { const t = this.parseSubject(m[1], prev); return t && wrap({ k: 'perv', t }); }
    if ((m = k.match(/^(.+?)་?ཡིན་ན་ཁྱོད་ཡིན་པས་ཁྱབ$/))) { const t = this.parseSubject(m[1], prev); return t && wrap({ k: 'pervBy', t }); }
    if ((m = k.match(/^ཁྱོད་ཀྱི་(སྤྱི|བྱེ་བྲག|མཚན་ཉིད|རྒྱུ|འབྲས་བུ)$/)) && hasExist) return wrap({ k: 'has', rel: { 'སྤྱི': 'generality', 'བྱེ་བྲག': 'particular', 'མཚན་ཉིད': 'definition', 'རྒྱུ': 'cause', 'འབྲས་བུ': 'effect' }[m[1]] });
    if ((m = k.match(/^(?:ཁྱོད་)?ཡིན་པ་(མི་)?སྲིད་པའི་(.+)$/))) { const t = this.parseSubject(m[2], prev); if (t) { const p = { k: 'and', a: { k: 'is', t }, b: m[1] ? { k: 'not', p: { k: 'possible' } } : { k: 'possible' } }; return wrap(p); } }
    if ((m = k.match(/^(?:ཁྱོད་དང་)?(.+?)(?:་གཉིས)?(?:་ཀྱི|་གྱི|་གི|འི|་ཡི)་གཞི་མཐུན$/)) && hasExist) { const o = this.parseSubject(m[1].replace(/^ཁྱོད་དང་/, ''), prev); return o && wrap({ k: 'common', o }); }
    if ((m = k.match(/^(.+?)་(?:གཉིས|གསུམ|བཞི|ལྔ|དྲུག|བདུན|བརྒྱད|དགུ|བཅུ|བཅུ་གཅིག)(?:་པོ)?་གང་རུང$/))) {
      const c = this.lookup(m[0].replace(/(?:་པོ)?་གང་རུང$/, '')) || this.lookup(m[1]); if (c && (this.kids[this.ext(c)] || []).length) return wrap({ k: 'anyOf', items: this.kids[this.ext(c)].slice() });
      const pr = this.pairs[norm(m[1])] || (this.pairs[norm(m[1]) + '་གཉིས']); if (pr) return wrap({ k: 'anyOf', items: pr.slice() });
    }
    if ((m = k.match(/^(.+?)་?(?:དང་)?(.+?)་གང་རུང$/))) { const a = this.lookup(m[1]), b = this.lookup(m[2]); if (a && b) return wrap({ k: 'anyOf', items: [a, b] }); const pr = this.pairs[norm(m[1] + m[2])]; if (pr) return wrap({ k: 'anyOf', items: pr.slice() }); }
    k = k.replace(/^ཁྱོད་གཉིས་(?!ཀྱི)/, '').replace(/^ཁྱོད་(?=ཁྱོད་དང)/, '');
    if ((m = k.match(/^(.+?)་ཁྱོད$/))) { const o = m[1] === 'ཁྱོད་མ་ཡིན་པ' ? { not: 'SELF' } : this.parseSubject(m[1], prev); return o && wrap({ k: 'xis', o }); }
    k = k.replace(/^ཁྱོད་(?!ཡིན|ཀྱི|ཁྱོད)/, '');
    if ((m = k.match(/^ཁྱོད་ཀྱི་(.+)$/))) k = 'ཁྱོད་' + m[1];
    // relations "X དང་REL"
    for (const [w, rel] of REL_WITH) {
      const re = new RegExp('^(.+?)་?དང་(?:ཕན་ཚུན་)?' + w + '(?:་བ|་པ)?$');
      if ((m = k.match(re))) {
        const o = m[1] === 'ཁྱོད' ? 'SELF' : this.parseSubject(m[1], prev); if (!o) return null;
        const p = rel[0] === '!' ? { k: 'not', p: { k: 'rel', rel: rel.slice(1), o } } : { k: 'rel', rel, o };
        return wrap(p);
      }
    }
    // "X ཁྱོད་ཀྱི་REL" (X is your REL)
    for (const [w, rel] of REL_OF) {
      const re = new RegExp('^(.+?)་ཁྱོད་ཀྱི་' + w + '(?:་པ)?$');
      if ((m = k.match(re))) { const o = this.parseSubject(m[1], prev); return o && wrap({ k: 'inv', rel, o }); }
    }
    // "X ཡི་REL"
    for (const [w, rel] of REL_OF) {
      const re = new RegExp('^(.+?)' + GEN + '་' + w + '(?:་པ)?$');
      if ((m = k.match(re))) {
        const o = m[1] === 'ཁྱོད' || m[1] === 'ཁྱོད་ཀ' ? 'SELF' : this.parseSubject(m[1], prev);
        // "the definiendum that is triply-qualified-imputed" reads as a kind, not "X's definiendum"
        const cls = this.lookup(w); if (o && cls && typeof o === 'string' && this.ext(o) === this.ext(cls)) return wrap({ k: 'is', t: cls });
        if (o) return wrap({ k: 'of', rel, o });
      }
      const re2 = new RegExp('^ཁྱོད་ཀྱི་' + w + '$');
      if (k.match(re2)) return null;
    }
    if (hasExist) return null;
    for (const [w, mm] of META) if (k === w || k === w + '་བ' || k === w + '་པ') {
      const t = this.lookup(k); if (t && !['contradictory', 'related', 'different', 'one', 'equivalent', 'same_nature', 'causally_related'].includes(mm)) return wrap({ k: 'is', t });
      return wrap({ k: 'meta', m: mm });
    }
    this._pred = true; const t = this.parseSubject(k, prev); this._pred = false;
    return t ? wrap({ k: 'is', t }) : null;
  };
  // parse one line of input
  KB.prototype.parse = function (text, prev) {
    const t = (text || '').trim().replace(/དང་།\s*/g, 'དང་');
    if (/^(འདོད|accept|yes|i accept)\b|^འདོད/i.test(t)) return { type: 'answer', answer: ANS.ACCEPT };
    if (/^(རྟགས་?མ་གྲུབ|མ་གྲུབ|reason (is )?not established|not established)/i.test(t)) return { type: 'answer', answer: ANS.NOT_EST };
    if (/^(མ་ཁྱབ|ཁྱབ་པ་མ་བྱུང|no pervasion|not pervaded|doesn'?t pervade)/i.test(t)) return { type: 'answer', answer: ANS.NO_PERV };
    if (/^(ཅིའི་ཕྱིར|ཅི་ཕྱིར|why\??$)/i.test(t)) return { type: 'answer', answer: 'ཅིའི་ཕྱིར' };
    if (/^(ཆོས་ཅན་སྐྱོན་ཅན|the subject is faulty|subject faulty)/i.test(t)) return { type: 'answer', answer: 'ཆོས་ཅན་སྐྱོན་ཅན' };
    let m = t.match(/^(.+?)\s*ཆོས་ཅན[།\s]*(.+?)(?:པར|བར|ར)་?ཐལ[།\s]*(?:(.+?)(?:པའི|བའི|འི)་?ཕྱིར)?/);
    if (m) {
      const s = this.parseSubject(m[1], prev);
      const p = this.parsePred(m[2], s), r = m[3] ? this.parsePred(m[3], s) : null;
      return { type: 'consequence', s, p, r, raw: { s: m[1], p: m[2], r: m[3] } };
    }
    m = t.match(/^(.+?)(?:་)?ཡིན་?ན[་\s]*(.+?)(?:པས|བས|ས)་?ཁྱབ/);
    if (m) { const r = this.parsePred(m[1] + '་ཡིན'), p = this.parsePred(m[2]); return { type: 'pervasion', r, p, raw: { r: m[1], p: m[2] } }; }
    m = t.match(/^(ཡོད|མེད)་?ན[་\s]*(.+?)(?:པས|བས|ས)་?ཁྱབ/); // ཡོད་ན་ཤེས་བྱ་ཡིན་པས་ཁྱབ: whatever exists
    if (m) { const r = this.parsePred(m[1] === 'ཡོད' ? 'ཡོད་པ་ཡིན' : 'ཡོད་པ་མ་ཡིན'), p = this.parsePred(m[2]); return { type: 'pervasion', r, p, raw: { r: m[1], p: m[2] } }; }
    const term = this.lookup(t);
    if (term) return { type: 'term', id: term };
    return { type: 'unparsed' };
  };

  // ---------- wording ----------
  KB.prototype.predBo = function (p) {
    const L = x => x === 'SELF' ? 'ཁྱོད' : this.label(x);
    switch (p.k) {
      case 'not': { const inner = this.predBo(p.p); if (/(མ་ཡིན|མེད)$/.test(inner)) return inner + '་པ་མ་ཡིན'; return inner.endsWith('ཡིན') ? inner.replace(/ཡིན$/, 'མ་ཡིན') : inner.replace(/ཡོད$/, 'མེད'); }
      case 'is': return J(L(p.t), 'ཡིན');
      case 'exists': return 'ཡོད';
      case 'self': return 'ཁྱོད་ཁྱོད་རང་ཡིན';
      case 'rel': { const w = REL_WITH.find(r => r[1] === p.rel); return J(L(p.o), 'དང་') + J(w ? w[0] : p.rel, 'ཡིན'); }
      case 'of': { const w = REL_OF.find(r => r[1] === p.rel); return J(L(p.o) + 'འི', w ? w[0] : p.rel, 'ཡིན').replace(/([ཀ-ྼ])་འི/, '$1འི'); }
      case 'inv': { const w = REL_OF.find(r => r[1] === p.rel); return J(L(p.o), 'ཁྱོད་ཀྱི', w ? w[0] : p.rel, 'ཡིན'); }
      case 'perv': return J('ཁྱོད་ཡིན་ན', L(p.t), 'ཡིན་པས་ཁྱབ');
      case 'meta': { const w = META.find(r => r[1] === p.m); return J(w ? w[0] : p.m, 'ཡིན'); }
    }
    return '?';
  };
  KB.prototype.predEn = function (p) {
    const L = x => x === 'SELF' ? 'itself' : this.en(x);
    switch (p.k) {
      case 'not': { const x = this.predEn(p.p); if (/^is not /.test(x)) return 'is not something that ' + x; if (x === 'exists') return 'does not exist'; if (x === 'does not exist') return 'is not something that does not exist'; return /^is /.test(x) ? x.replace(/^is /, 'is not ') : 'not: ' + x; }
      case 'is': return 'is ' + L(p.t);
      case 'exists': return 'exists';
      case 'self': return 'is itself';
      case 'rel': return `is ${p.rel.replace(/_/g, ' ')} with ${L(p.o)}`;
      case 'of': return `is a ${p.rel.replace(/_/g, ' ')} of ${L(p.o)}`;
      case 'inv': return `has ${L(p.o)} as its ${p.rel.replace(/_/g, ' ')}`;
      case 'perv': return `is such that whatever is it is ${L(p.t)}`;
      case 'meta': return 'is a ' + p.m.replace(/_/g, ' ');
    }
    return '?';
  };
  const lastTsheg = s => s.replace(/ཡིན$/, '');
  KB.prototype.fmtQ = function (q) {
    const p = this.predBo(q.p), r = q.r ? (q.rlabel ? J(q.rlabel, 'ཡིན') : this.predBo(q.r)) : '';
    return J(this.label(q.s), 'ཆོས་ཅན།') + ' ' + J(p.replace(/(ཡིན|ཡོད|མེད)$/, '$1'), 'པར་ཐལ།').replace(/ཡིན་པར/, 'ཡིན་པར') + (r ? ' ' + J(r, 'པའི་ཕྱིར།') : '');
  };
  KB.prototype.fmtQen = function (q) {
    return `Take ${this.en(q.s)}: it follows that it ${this.predEn(q.p)}` + (q.r ? (q.rlabel ? `, because it fits the definition (${q.rlabel}).` : `, because it ${this.predEn(q.r)}.`) : '.');
  };
  KB.prototype.explain = function (q, ev) {
    const L = [];
    const chain = p => p.map(x => this.en(x)).join(' → ');
    if (ev.reason.v === YES) L.push(`The reason holds${ev.reason.path ? ' (' + chain(ev.reason.path) + ')' : ''}.`);
    if (ev.reason.v === NO) L.push(`The reason does not hold${ev.reason.why ? ': ' + ev.reason.why : ''}.`);
    if (ev.reason.v === UNK) L.push(`I can't settle whether the reason holds.`);
    if (ev.perv.v === YES) L.push(ev.perv.closedWorld ? 'I know of no counterexample to the pervasion.' : 'The pervasion holds.');
    if (ev.perv.v === NO) L.push(`There is no pervasion: ${this.en(ev.perv.counter)} ${this.predEn(q.r)}, but not (${this.predEn(q.p)}).`);
    if (ev.perv.v === UNK && ev.reason.v !== NO) L.push(`I can't settle the pervasion from what I know.`);
    return L.join(' ');
  };

  // Tibetan genitive particle for a label
  const gen = w => { const last = w.replace(/་$/, '').split('་').pop(), f = last.slice(-1);
    if (/[གང]$/.test(f)) return w + '་གི'; if (/[དབས]$/.test(f)) return w + '་ཀྱི'; if (/[ནམརལ]$/.test(f)) return w + '་གྱི';
    return w.replace(/་$/, '') + 'འི'; };
  // why "whatever is R is P" holds, as a Tibetan reason clause ("... ཕྱིར།") and its English gloss
  KB.prototype.pervWhy = function (r, p) {
    const L = x => this.label(x);
    if (r.k === 'is' && typeof r.t === 'string' && p.k === 'is' && typeof p.t === 'string') {
      if (this.ext(r.t) === this.ext(p.t)) return { bo: `${L(r.t)}་དང་${L(p.t)}་གཉིས་དོན་གཅིག་ཡིན་པའི་ཕྱིར།`, en: `${this.en(r.t)} and ${this.en(p.t)} are equivalent.` };
      return { bo: J(L(r.t), gen(L(p.t)), 'བྱེ་བྲག་ཡིན་པའི་ཕྱིར།'), en: `${this.en(r.t)[0].toUpperCase() + this.en(r.t).slice(1)} is a kind of ${this.en(p.t)}.` };
    }
    if (r.k === 'is' && typeof r.t === 'string' && p.k === 'not' && p.p.k === 'is' && typeof p.p.t === 'string') {
      const c = this.conflict(this.anc(r.t), this.anc(p.p.t)), a = c ? c.a : r.t, b = c ? c.b : p.p.t;
      return { bo: `${L(a)}་དང་${L(b)}་གཉིས་འགལ་བའི་ཕྱིར།`, en: `Nothing is both ${this.en(a)} and ${this.en(b)}.` };
    }
    return null;
  };

  // a Tibetan reason clause for why t does not satisfy pred (from holds' result h)
  KB.prototype.whyBo = function (t, pred, h) {
    if (h.via && (typeof t !== 'string' || this.isTerm(t, h.via).v === YES)) return ' ' + J(this.label(h.via), 'ཡིན་པའི་ཕྱིར།');
    if (h.gen && pred.k === 'is') return ' ' + J(gen(this.label(pred.t)), 'སྤྱི་ཡིན་པའི་ཕྱིར།');
    return '';
  };

  // ---------- one debate, chat style ----------
  function Debate(kb) { this.kb = kb; this.stack = []; this.commit = { you: [], bot: [] }; this.over = null; this.prev = null; }
  const ckey = c => JSON.stringify([c.s, c.p]);
  Debate.prototype.commitTo = function (side, s, p, root) { const c = { s, p, root: !!root }; if (!this.commit[side].some(x => ckey(x) === ckey(c))) this.commit[side].push(c); };
  Debate.prototype.clash = function (side, s, p) {
    const opp = p.k === 'not' ? p.p : { k: 'not', p };
    return this.commit[side].find(x => JSON.stringify(x.s) === JSON.stringify(s) && JSON.stringify(x.p) === JSON.stringify(opp)) ||
      (p.k === 'is' && this.commit[side].find(x => JSON.stringify(x.s) === JSON.stringify(s) && x.p.k === 'is' && typeof x.p.t === 'string' && typeof p.t === 'string' && this.kb.conflict(this.kb.anc(x.p.t), this.kb.anc(p.t))));
  };
  // a reason that proves "s (not) is t", one step down the tree
  Debate.prototype.step = function (s, p) {
    const kb = this.kb;
    if (p.k === 'is' && typeof p.t === 'string') {
      const r = kb.holds(s, p);
      if (r.v === YES && r.path) { const i = r.path.indexOf(kb.ext(p.t)); const st = i > 1 ? r.path[i - 1] : null; if (st && st !== s) return { s, p, r: { k: 'is', t: st } }; }
      const def = kb.t[kb.ext(p.t)].definedBy;
      if (r.v === YES && def && kb.ext(def) !== kb.ext(p.t)) return { s, p, r: { k: 'is', t: def } };
    }
    if (p.k === 'not' && p.p.k === 'is') { const r = kb.holds(s, p.p); if (r.v === NO && r.via) return { s, p, r: { k: 'is', t: r.via } }; }
    return null;
  };
  Debate.prototype.say = (bo, en, extra) => Object.assign({ who: 'bot', bo, en }, extra || {});
  Debate.prototype.posit = function (q, origin) { q.origin = origin; this.stack.push(q); return this.say(this.kb.fmtQ(q), this.kb.fmtQen(q), { q, ask: true }); };
  // the person types anything; the engine decides what it is
  // an example the book's list lacks: ask what kind of thing it is, then add it for this session
  Debate.prototype.isNewExample = function (text) { return !!text && /[\u0F40-\u0FBC]/.test(text) && !/ཆོས་ཅན།.*(ཐལ|ཕྱིར)|ཁྱབ/.test(text) && !this.kb.parseSubject(String(text).trim().replace(/[་།\s]+$/, '').replace(/་?ཆོས་ཅན$/, '')); };
  Debate.prototype.askKind = function (text) {
    this.newTerm = String(text).trim().replace(/[་།\s]+$/, '').replace(/་?ཆོས་ཅན$/, '');
    return [this.say(J(this.newTerm, 'ཅི་ཡིན།'), `I don't know ${this.newTerm} yet. What kind of thing is it? Pick its kind.`, { askKind: this.newTerm })];
  };
  Debate.prototype.input = function (text) {
    const kb = this.kb, x = kb.parse(text, this.prev);
    if (this.newTerm) { const nb = this.newTerm; this.newTerm = null; if (x.type === 'term') return this.input(kb.label(kb.addTerm(nb, kb.ext(x.id)))); }
    if (this.awaitCounter) {
      const q = this.awaitCounter; this.awaitCounter = null;
      if (x.type === 'answer') return this.answer(x.answer);
      const t = x.type === 'term' ? x.id : null;
      if (!t && this.isNewExample(text)) { this.awaitCounter = q; return this.askKind(text); }
      if (!t) { this.awaitCounter = q; return [this.say('', 'Name one thing, picked from the list, that you think is the counterexample.', { counter: true })]; }
      let hR = kb.holds(t, q.r); const hP = kb.holds(t, q.p);
      // a wider class offered as the counterexample (functioning thing for shape) is not itself the narrower kind
      if (hR.v === UNK && q.r.k === 'is' && typeof q.r.t === 'string' && kb.t[kb.ext(t)].kind !== 'instance' && kb.ext(t) !== kb.ext(q.r.t) && kb.anc(q.r.t)[kb.ext(t)])
        hR = { v: NO, gen: true, why: `${kb.en(t)} is wider than ${kb.en(q.r.t)}` };
      const isR = hR.v, isP = hP.v, out = [], T = J(kb.label(t), 'ཆོས་ཅན།');
      if (isR === YES && isP === NO) { this.stack.pop(); out.push(this.say('བདེན། ' + T, `Right, ${kb.en(t)} is a counterexample. There is no pervasion.`)); return this.settle(out, q); }
      if (isR === UNK || (isR === YES && isP === UNK)) { this.awaitCounter = q; out.push(this.say('ཐེ་ཚོམ།', `I can't settle whether ${kb.en(t)} is a counterexample. Give another, or accept the pervasion.`, { counter: true })); return out; }
      if (isR === NO) out.push(this.say(T + ' ' + kb.predBo(q.r.k === 'not' ? q.r.p : { k: 'not', p: q.r }) + '་པར་ཐལ།' + kb.whyBo(t, q.r, hR), `${kb.en(t)} is not a counterexample: it does not satisfy the reason (${kb.predEn(q.r)})${hR.why ? '; ' + hR.why : ''}.`));
      else out.push(this.say(T + ' ' + kb.predBo(q.p) + '་པར་ཐལ། ' + kb.predBo(q.r) + '་པའི་ཕྱིར།', `${kb.en(t)} is not a counterexample: it ${kb.predEn(q.p)}, because it ${kb.predEn(q.r)}.`));
      q.counterFailed = true;
      if (out[out.length - 1].bo === kb.fmtQ(q)) { const last = out.pop(); out.push(this.say(last.bo, last.en + ' So the pervasion stands. Answer again.', { q, ask: true })); } // never say the same line twice in a row
      else out.push(this.say(kb.fmtQ(q), 'So the pervasion stands. Back to: ' + kb.fmtQen(q), { q, ask: true }));
      return out;
    }
    if (this.botHolds && !this.over) return this.attack(x, text);
    if (x.type === 'answer') return this.answer(x.answer);
    if (x.type === 'pervasion') {
      if (!x.r || !x.p) return [this.say('', unknownMsg(kb, x))];
      this.over = null; this.stack = [];
      this.commit.you.push({ perv: true, r: x.r, p: x.p });
      const pv = kb.pervades(x.r, x.p);
      if (pv.v === YES) return [this.say('འདོད། ཁྱབ་པ་ཡོད།', 'Agreed, that pervasion holds.')];
      if (pv.v === UNK) return [this.say('ཐེ་ཚོམ།', "I can't find a counterexample, so I won't contest it.")];
      const cx = this.pickCounter(x.r, x.p, pv.counter);
      this.prev = cx;
      return [this.posit({ s: cx, p: x.p, r: x.r, fromYou: true }, 'root')];
    }
    if (x.type === 'consequence') {
      if (!x.s || !x.p || !x.r) return [this.say('', unknownMsg(kb, x))];
      this.prev = x.s;
      const ev = kb.evaluate(x);
      if (ev.answer === ANS.ACCEPT) this.commitTo('bot', x.s, x.p);
      if (ev.answer === ANS.NOT_EST) this.commitTo('bot', x.s, { k: 'not', p: x.r });
      const bo = ev.answer === ANS.UNKNOWN ? 'ཐེ་ཚོམ།' : ev.answer + '།';
      let extra = '';
      if (ev.answer === ANS.NO_PERV && ev.perv.counter && ev.perv.counter !== x.s) extra = ' ' + J(kb.label(ev.perv.counter), 'ཆོས་ཅན།');
      // B2: a consequence accepted while its pervasion is not known to hold is accepted for its thesis
      const why = ev.answer === ANS.ACCEPT && ev.perv.v !== YES ? ` I accept because the thesis is true: ${kb.en(x.s)} ${kb.predEn(x.p)}.` : '';
      return [this.say(bo + extra, kb.explain(x, ev) + why, { ev })];
    }
    if (x.type === 'term') return [this.say(kb.label(x.id), termText(kb, x.id), { term: x.id })];
    return [this.say('', 'I could not read that. Write a consequence (… ཆོས་ཅན། … ཡིན་པར་ཐལ། … ཡིན་པའི་ཕྱིར།), a pervasion (… ཡིན་ན་ … ཡིན་པས་ཁྱབ།), an answer (འདོད / རྟགས་མ་གྲུབ / མ་ཁྱབ), or a single term.')];
  };
  // the consistency axis: does this commitment contradict what this side already holds (directly, or through a pervasion it holds)?
  Debate.prototype.closureClash = function (side, s, p) {
    const c = this.clash(side, s, p); if (c) return [c];
    for (const x of this.commit[side]) if (x.perv && JSON.stringify(x.r) === JSON.stringify(p)) { const d = this.clash(side, s, x.p); if (d) return [x, d]; }
    return null;
  };
  // a fresh counterexample each time: one not used yet this session, preferring illustrations and everyday subjects
  Debate.prototype.pickCounter = function (R, P, fallback) {
    const kb = this.kb, used = this.usedCx = this.usedCx || new Set(), rnd = this.rnd || Math.random;
    const all = kb.counterexamples(R, P, 400).filter(x => typeof x === 'string');
    let pool = all.filter(x => !used.has(kb.ext(x))); if (!pool.length) pool = all;
    const good = pool.filter(x => kb.t[x].kind === 'instance' || kb.t[x].fun); if (good.length && rnd() < 0.8) pool = good;
    const c = pool.length ? pool[Math.floor(rnd() * pool.length)] : fallback;
    if (typeof c === 'string') used.add(kb.ext(c));
    return c;
  };
  Debate.prototype.review = function () { return (this.log || []).slice(); };
  Debate.prototype.answer = function (a) {
    const kb = this.kb, q = this.stack[this.stack.length - 1], out = [];
    if (!q || this.over) return [this.say('', 'There is nothing to answer right now. State a pervasion or a consequence.')];
    { // record both axes for the review (brief §4.3-4.4): textbook truth and consistency with your own commitments
      const j = kb.judge(q, a), made = a === ANS.ACCEPT ? q.p : a === ANS.NOT_EST ? { k: 'not', p: q.r } : null;
      const chain = made ? this.closureClash('you', q.s, made) : null;
      (this.log = this.log || []).push({ q, answer: a, textbook: j.textbook, correct: j.correct, preferred: j.preferred, consistency: chain ? 'CONTRADICTION' : 'CONSISTENT', chain, root: q.origin === 'root', trace: j.trace });
    }
    if (a === 'ཅིའི་ཕྱིར') return [this.say('རྟགས་བཀོད་ཟིན།', 'This consequence already gives its reason, so "why?" does not apply. Answer འདོད, རྟགས་མ་གྲུབ or མ་ཁྱབ.', { ask: true })];
    if (a === 'ཆོས་ཅན་སྐྱོན་ཅན') return [this.say('ཆོས་ཅན་ལ་སྐྱོན་མེད།', 'The subject and every term are well formed and known. Answer again.', { ask: true })];
    const ev = kb.evaluate(q);
    const end = (bo, en, who) => { this.over = who; this.stack = []; out.push(this.say(bo, en, { end: who })); return out; };
    if (a === ANS.ACCEPT) {
      const c = this.clash('you', q.s, q.p); this.commitTo('you', q.s, q.p, q.origin === 'root');
      if (c) return end(c.root ? 'ཁས་བླངས་འགལ། རྩ་བའི་དམ་བཅའ་ཚར། ཚར། ཚར།' : 'ཁས་བླངས་འགལ། ཚར།', c.root ? 'That contradicts your root thesis: it is finished.' : 'That contradicts what you accepted earlier.', 'bot');
      if (ev.thesis.v === NO) { const st = this.step(q.s, q.p.k === 'not' ? q.p.p : { k: 'not', p: q.p }); if (st) { out.push(this.posit(st, 'refute')); return out; } }
      this.stack.pop(); if (ev.thesis.v === YES) out.push(this.say('ལེགས།', 'Right.')); if (q.origin === 'root' && ev.thesis.v === YES) return this.settle(out, q); return this.resume(out);
    }
    if (a === ANS.NOT_EST) {
      this.commitTo('you', q.s, { k: 'not', p: q.r });
      if (ev.reason.v === NO) { this.stack.pop(); out.push(this.say('བདེན།', 'Right, the reason is not established. ' + kb.explain(q, ev))); return this.settle(out, q); }
      if (ev.reason.v === YES) {
        const st = this.step(q.s, q.r);
        if (st && JSON.stringify(st.r) !== JSON.stringify(st.p)) { out.push(this.say('མ་གྲུབ་ན།', 'You say the reason is not established. Then:')); out.push(this.posit(st, 'prove')); return out; }
        // a basic fact with no further reason: assert it once, then end the round if it is denied again (never prove a thing by itself)
        if (q.reasonPressed) return end('གྲུབ་པ་ལ་མ་གྲུབ་ཟེར་བ་མི་འཐད། ཚར།', 'The reason is plainly established, and you denied it again. This round is mine.', 'bot');
        q.reasonPressed = true; const selfR = q.r.k === 'is' && typeof q.r.t === 'string' && typeof q.s === 'string' && kb.ext(q.r.t) === kb.ext(q.s);
        out.push(this.say('རྟགས་མ་གྲུབ་ན། ' + J(kb.label(q.s), 'ཆོས་ཅན།') + ' ' + kb.predBo(q.r) + '་པར་ཐལ། ' + (selfR ? 'ཁྱོད་ཁྱོད་རང་ཡིན་པའི་ཕྱིར།' : kb.predBo(q.r) + '་པར་ཚད་མས་གྲུབ་པའི་ཕྱིར།'), selfR ? `The reason is established: ${kb.en(q.s)} is itself. Answer again.` : `The reason is established: valid cognition establishes that ${kb.en(q.s)} ${kb.predEn(q.r)}. There is nothing more basic to prove it by. Answer again.`, { ask: true }));
        return out;
      }
      this.stack.pop(); out.push(this.say('ཐེ་ཚོམ།', "I can't prove the reason. Your point.")); return this.settle(out, q);
    }
    if (a === ANS.NO_PERV) {
      if (q.fromYou) return end('ཁྱབ་པ་ཁས། ཚར།', 'You stated that pervasion yourself.', 'bot');
      if (ev.perv.v === NO) { this.stack.pop(); out.push(this.say('བདེན། ' + (ev.perv.counter && typeof ev.perv.counter === 'string' ? J(kb.label(ev.perv.counter), 'ཆོས་ཅན།') : ''), 'Right, there is no pervasion. ' + kb.explain(q, ev))); return this.settle(out, q); }
      if (ev.perv.v === YES) {
        const perv = kb.predBo(q.r) + '་ན་' + kb.predBo(q.p) + '་པས་ཁྱབ', en = `Whatever ${kb.predEn(q.r)} ${kb.predEn(q.p)}`;
        if (!q.pervPressed) { // first time: prove the pervasion
          q.pervPressed = true; const w = kb.pervWhy(q.r, q.p);
          out.push(this.say('མ་ཁྱབ་ན། ' + (w ? perv + '་པར་ཐལ། ' + w.bo : 'ཁྱབ་སྟེ། ' + perv + '་པའི་ཕྱིར།'), `There is pervasion: ${en.toLowerCase()}.${w ? ' ' + w.en : ''} Answer again.`, { ask: true }));
          return out;
        }
        if (q.counterFailed) return end('མུ་མ་སྟོན་པར་མ་ཁྱབ་ཟེར་བ་མི་འཐད། ཚར།', 'You could not give a counterexample, so the pervasion stands. This round is mine.', 'bot');
        // second time: ask for the counterexample
        this.awaitCounter = q;
        out.push(this.say('མུ་ཅི་ཡོད། ' + kb.predBo(q.r) + '་ལ་' + kb.predBo(q.p.k === 'not' ? q.p.p : { k: 'not', p: q.p }) + '་པའི་གཞི་མཐུན་ཞིག་སྟོན།', `Then show me the counterexample: something that ${kb.predEn(q.r)} and ${kb.predEn(q.p.k === 'not' ? q.p.p : { k: 'not', p: q.p })}. Type it below.`, { counter: true }));
        return out;
      }
      this.stack.pop(); out.push(this.say('ཐེ་ཚོམ།', "I can't settle the pervasion. Your point.")); return this.settle(out, q);
    }
    return out;
  };
  Debate.prototype.settle = function (out, q) { if (q.origin === 'root') { this.over = 'you'; this.stack = []; out.push(this.say('ཁྱོད་ཀྱི་ལན་ཡང་དག', 'Your answer stands. This round is yours.', { end: 'you' })); return out; } return this.resume(out); };
  Debate.prototype.resume = function (out) {
    const q = this.stack[this.stack.length - 1];
    if (!q) { this.over = this.over || 'bot'; out.push(this.say('ཚར།', 'Settled.', { end: this.over })); return out; }
    out.push(this.say(this.kb.fmtQ(q), 'Back to: ' + this.kb.fmtQen(q), { q, ask: true })); return out;
  };
  // ---------- the bot opens: it holds a pervasion and you try to refute it ----------
  // positions: the opponents' pervasions from the books (refutation sections: "ཁ་ཅིག་ན་རེ། R་ཡིན་ན། P་ཡིན་པས་ཁྱབ་ཟེར་ན"),
  // which are wrong, plus true is-a pervasions, so the bot can lose or win
  KB.prototype.positions = function (debates) {
    if (this._pos) return this._pos;
    const out = [], seen = {};
    for (const d of debates || []) {
      // an opponent's pervasion, or one a commentary denies ("R་ཡིན་ན་P་ཡིན་པས་མ་ཁྱབ་སྟེ")
      const m = (d.text || '').match(/^ཁ་ཅིག་ན་རེ།\s*([^།]+?ཡིན་ན།?\s*[^།]+?པས་ཁྱབ)(?:་པ)?(?:་ཟེར་ན|།)/) || (d.text || '').match(/^([^།]+?ཡིན་ན།?\s*[^།]+?པས་)(?:ཀྱང་)?མ་ཁྱབ་(?:སྟེ|དེ|ཏེ)/); if (!m) continue;
      const x = this.parse(m[1].replace(/\s+/g, ' ').replace(/པས་$/, 'པས་ཁྱབ')); if (x.type !== 'pervasion' || !x.r || !x.p) continue;
      const k = JSON.stringify([x.r, x.p]); if (seen[k]) continue;
      const pv = this.pervades(x.r, x.p); if (pv.v !== NO || /\?/.test(this.predBo(x.r) + this.predBo(x.p))) continue;
      seen[k] = 1; out.push({ r: x.r, p: x.p, src: d.id, holds: false });
    }
    const cls = Object.keys(this.t).filter(id => !this.t[id].same && !this.t[id].meta && !this.t[id].nonexistent && !this.t[id].defines && (this.kids[id] || []).length);
    for (const id of cls) for (const a of Object.keys(this.anc(id))) {
      if (a === id || a === 'existent' || this.t[a].meta || this.t[a].same) continue;
      const r = { k: 'is', t: id }, p = { k: 'is', t: a };
      if (this.pervades(r, p).v === YES) out.push({ r, p, holds: true });
    }
    return (this._pos = out);
  };
  // traps, computed once:
  //  'lookalike': the subject's name contains the predicate's name, but it is not that (the black yak is not black: black is a colour)
  //  'self': a category asked about itself (is "definition" a definition?), where the engine has an explicit answer
  //  'odd-true': a silly-sounding subject with a true, pervaded predicate (the abbot's snoring is impermanent)
  KB.prototype.traps = function () {
    if (this._traps) return this._traps;
    const out = [], ids = Object.keys(this.t).filter(id => !this.t[id].same && !this.t[id].nonexistent && !this.t[id].defines && !/^u:/.test(id));
    const cls = ids.filter(id => this.t[id].kind !== 'instance' && !this.t[id].meta && E2(this.t[id].bo).length >= 2);
    for (const s of ids) {
      const sb = this.t[s].bo; if (!this.t[s].parents.length) continue;
      const R = { k: 'is', t: this.t[s].parents[0] }; if (this.holds(s, R).v !== YES) continue;
      for (const c of cls) {
        if (c === s || this.ext(c) === this.ext(s) || !sb.includes(this.t[c].bo) || this.t[c].bo.length < 2) continue;
        const P = { k: 'is', t: c }; if (this.holds(s, P).v !== NO) continue;
        if (this.pervades(R, P).v !== NO) continue;
        out.push({ kind: 'lookalike', s, p: P, r: R });
      }
    }
    for (const id of ids) if (['definition_cls', 'definiendum_cls'].includes(id)) { // only self-predications a textbook settles (t09-R8); others are [VERIFY]
      const q = { s: id, p: { k: 'is', t: id }, r: { k: 'is', t: 'existent' } }; const ev = this.evaluate(q);
      if (ev.answer !== ANS.UNKNOWN && ev.thesis.v !== UNK) out.push({ kind: 'self', s: q.s, p: q.p, r: q.r });
    }
    for (const s of ids.filter(id => this.t[id].fun)) for (const a of ['functioning', 'form', 'matter', 'consciousness', 'person']) {
      const P = { k: 'is', t: a }; if (this.holds(s, P).v !== YES) continue;
      const R = { k: 'is', t: this.t[s].parents[0] }; if (this.ext(R.t) === this.ext(a) || this.pervades(R, P).v !== YES) continue;
      out.push({ kind: 'odd-true', s, p: P, r: R });
    }
    return (this._traps = out);
  };
  const E2 = x => String(x || '').split('་').filter(Boolean);
  Debate.prototype.botOpens = function (debates, rnd, arena) {
    // arena: { topic: 't01', vocab: Set of term ids } limits the positions to one section of the book
    rnd = rnd || Math.random; const kb = this.kb, inV = p => typeof p.t === 'string' ? arena.vocab.has(kb.ext(p.t)) : p.p ? inV(p.p) : false;
    let all = kb.positions(debates);
    if (arena) { const f = all.filter(x => (x.src && x.src.startsWith(arena.topic + '-')) || (inV(x.r) && inV(x.p))); if (f.length) all = f; }
    const wrong = all.filter(x => !x.holds), right = all.filter(x => x.holds);
    const pool = (rnd() < 0.6 && wrong.length) || !right.length ? wrong : right;
    const pos = pool[Math.floor(rnd() * pool.length)];
    this.over = null; this.stack = []; this.awaitCounter = null; this.botHolds = null; this.newTerm = null; this.tries = 0; this.tried = []; this.unk = 0; this.rep = 0;
    // sneaky openings: traps that look one way and are the other, all checked by the engine (never a bluff)
    const traps = kb.traps(); const pickT = arena ? traps.filter(t => [t.s, t.p.t || (t.p.p && t.p.p.t)].some(x => typeof x === 'string' && (arena.vocab.has(kb.ext(x)) || (kb.t[x] && kb.t[x].fun)))) : traps;
    if (pickT.length && rnd() < 0.4) { const t = pickT[Math.floor(rnd() * pickT.length)]; const q = { s: t.s, p: t.p, r: t.r, trap: t.kind }; return [this.posit(q, 'root')]; }
    // otherwise, half the time: a funny everyday subject in a consequence for you to answer (the books' pervasions, true or false)
    const funs = Object.keys(kb.t).filter(id => kb.t[id].fun);
    if (funs.length && rnd() < 0.5) for (let k = 0; k < 60; k++) {
      const ps = all[Math.floor(rnd() * all.length)], s = funs[Math.floor(rnd() * funs.length)], q = { s, p: ps.p, r: ps.r };
      const hr = kb.holds(s, ps.r).v; if (hr === UNK || (hr === NO && rnd() < 0.75)) continue;
      const ev = kb.evaluate(q); if (ev.answer === ANS.UNKNOWN) continue;
      return [this.posit(q, 'root')];
    }
    this.botHolds = pos; this.commit.bot = [{ perv: true, r: pos.r, p: pos.p, root: true }]; this.moves = 0; this.demanded = [];
    return [this.say(kb.predBo(pos.r) + '་ན་' + kb.predBo(pos.p) + '་པས་ཁྱབ།', `I hold: whatever ${kb.predEn(pos.r)} ${kb.predEn(pos.p)}. Refute me: name something that ${kb.predEn(pos.r)} but ${kb.predEn(pos.p.k === 'not' ? pos.p.p : { k: 'not', p: pos.p })}.${pos.src ? ' (The opponent\'s position in ' + pos.src + '.)' : ''}`, { holds: true })];
  };
  // you attack the bot's position with a subject (or a whole consequence); the bot defends it honestly
  // the opponent defends its position. You challenge with consequences; it answers like a stubborn defender:
  //  - a reason that is true but not immediate it denies until you prove it (རྟགས་མ་གྲུབ: "prove it", a withholding)
  //  - anything that follows from the pervasion it holds it must accept, even if false (it cannot say མ་ཁྱབ to its own thesis)
  //  - everything else it answers by the textbook
  //  - when its answers contradict each other it concedes. Long, sneaky, never a bluff about the facts it states.
  Debate.prototype.attack = function (x, text) {
    const kb = this.kb, pos = this.botHolds, out = [], neg = p => p.k === 'not' ? p.p : { k: 'not', p }, Jq = o => JSON.stringify(o);
    const end = (bo, en, who) => { this.over = who; this.botHolds = null; out.push(this.say(bo, en, { end: who })); return out; };
    const reveal = (bo0, en0) => { const c = pos.holds ? null : this.pickCounter(pos.r, pos.p, kb.pervades(pos.r, pos.p).counter);
      if (pos.holds || !c) return end(bo0 + ' ཁྱབ་པ་ཡོད། ཚར།', en0 + ' My pervasion holds. This round is mine.', 'bot');
      return end(bo0 + ' མུ་ནི། ' + J(kb.label(c), 'ཆོས་ཅན།') + ' ' + kb.predBo(pos.r) + '་ཡང་ཡིན། ' + kb.predBo(neg(pos.p)) + '་པའི་ཕྱིར། ཚར།', en0 + ` The counterexample was ${kb.en(c)}: it ${kb.predEn(pos.r)} but ${kb.predEn(neg(pos.p))}. This round is mine.`, 'bot'); };
    if (x.type === 'answer' && x.answer === ANS.ACCEPT) { // you accept the bot's pervasion
      if (pos.holds) return end('ལེགས། ཁྱབ་པ་ཡོད།', 'Right: the pervasion holds, so there was nothing to refute. This round is yours.', 'you');
      return reveal('', 'You accepted a wrong pervasion.');
    }
    if (/^(ཕམ|ཕམ་སོང|i give up|give up)/i.test(String(text || '').trim())) return reveal('', 'You give up.');
    // the challenge: a whole consequence, or just a subject (then it is "S, it follows that P, because R" with my own R and P)
    let q = null;
    if (x.type === 'consequence' && x.s && x.p && x.r) q = { s: x.s, p: x.p, r: x.r };
    else {
      let s = x.type === 'term' ? x.id : x.s || null;
      if (!s && text) s = kb.parseSubject(String(text).trim().replace(/[་།\s]+$/, '').replace(/་?ཆོས་ཅན$/, ''));
      if (!s && this.isNewExample(text)) return this.askKind(text);
      if (s && s !== 'SELF') q = { s, p: pos.p, r: pos.r };
    }
    if (!q) return [this.say('', 'Challenge me with a consequence (subject, predicate, reason), or just name a subject.', { holds: true })];
    const key = Jq([q.s, q.p, q.r]); this.tried = this.tried || [];
    if (this.tried.includes(key)) { const n = this.rep = (this.rep || 0) + 1; if (n >= 6) return reveal('', 'You keep repeating yourself.'); return [this.say(['དེ་སྔར་བརྗོད་ཟིན།', 'དེ་ལན་ཐེངས་གཅིག་བཏབ་ཟིན།', 'ཡང་བསྐྱར་མ་དགོས།'][(n - 1) % 3], ['You already put that to me. Try another consequence.', 'I answered that one already. Something new?', 'Same consequence again. Change the subject or the reason.'][(n - 1) % 3], { holds: true })]; }
    this.tried.push(key);
    if ((this.moves = (this.moves || 0) + 1) > 15) return reveal('ཐལ་འགྱུར་བཅོ་ལྔ་སོང་།', 'Fifteen consequences and my position still stands.');
    const S = kb.label(q.s), T = J(S, 'ཆོས་ཅན།'), held = this.commit.bot;
    let hR = kb.holds(q.s, q.r);
    if (hR.v === UNK && q.r.k === 'is' && typeof q.r.t === 'string' && typeof q.s === 'string' && kb.t[kb.ext(q.s)].kind !== 'instance' && kb.ext(q.s) !== kb.ext(q.r.t) && kb.anc(q.r.t)[kb.ext(q.s)])
      hR = { v: NO, why: `${kb.en(q.s)} is wider than ${kb.en(q.r.t)}` };
    const granted = held.some(c => !c.perv && Jq(c.s) === Jq(q.s) && Jq(c.p) === Jq(q.r));
    const isRoot = Jq(q.r) === Jq(pos.r) && Jq(q.p) === Jq(pos.p);
    const unsure = () => { const n = this.unk = (this.unk || 0) + 1, lines = ['ཐེ་ཚོམ།', 'དེ་ལ་ཐག་གཅོད་མ་ནུས།', 'དེ་ཡང་ཐེ་ཚོམ་ཟ།'];
      if (n >= 5) return reveal('', 'We are going in circles.');
      out.push(this.say(lines[(n - 1) % 3], `I can't settle that one about ${kb.en(q.s)}, so it doesn't count. Try another.`, { holds: true })); return out; };
    // 1. the reason
    if (!granted) {
      if (hR.v === NO) { out.push(this.say(T + ' ' + kb.predBo(q.r) + '་པའི་རྟགས་མ་གྲུབ།' + kb.whyBo(q.s, q.r, hR), `${kb.en(q.s)} ${kb.predEn(neg(q.r))}. Try again.`, { holds: true })); return out; }
      if (hR.v === UNK) return unsure();
      const immediate = !hR.path || hR.path.length <= 2 || (q.r.k === 'is' && kb.ext(q.r.t) === kb.ext(q.s));
      this.demanded = this.demanded || [];
      if (!immediate && !this.demanded.includes(Jq([q.s, q.r]))) { // sneaky: make you prove it, one step at a time
        this.demanded.push(Jq([q.s, q.r])); this.tried.pop(); this.moves--;
        out.push(this.say('རྟགས་མ་གྲུབ།', `Prove it: why ${kb.en(q.s)} ${kb.predEn(q.r)}? Give me a consequence with that as its predicate.`, { holds: true, prove: { s: q.s, p: q.r } })); return out;
      }
      this.commitTo('bot', q.s, q.r);
    }
    // 2. the thesis: what my position forces on me, else the textbook
    let forced = isRoot || held.some(c => c.perv && Jq(c.r) === Jq(q.r) && Jq(c.p) === Jq(q.p));
    const hP = kb.holds(q.s, q.p);
    let ans, made = null;
    if (forced) { ans = 'འདོད།'; made = q.p; }
    else if (hP.v === YES) { ans = 'འདོད།'; made = q.p; }
    else if (hP.v === NO) { const pv = kb.pervades(q.r, q.p); ans = pv.v === YES ? null : 'མ་ཁྱབ།'; }
    else return unsure();
    if (ans === null) { // the textbook says the reason proves a false thesis: impossible unless my reason grant was wrong
      return unsure();
    }
    if (made) {
      const chain = this.closureClash('bot', q.s, made);
      if (chain) { // cornered: the answer I must give contradicts what I already granted
        const was = chain[chain.length - 1];
        return end('ཁས་བླངས་འགལ། ' + T + ' ' + kb.predBo(made) + '་པར་ཁས་བླངས་ན། ' + kb.predBo(was.p) + '་པར་ཡང་ཁས་བླངས་ཟིན། ངའི་རྩ་བའི་དམ་བཅའ་ཚར། ཁྱོད་རྒྱལ།',
          `I would have to accept that ${kb.en(q.s)} ${kb.predEn(made)}, but I already granted that it ${kb.predEn(was.p)}. My root thesis is finished. You win.`, 'you');
      }
      this.commitTo('bot', q.s, made, forced && isRoot);
      out.push(this.say(ans, forced ? `Granted: ${kb.en(q.s)} ${kb.predEn(q.p)}. It follows from my position.` : `Yes, ${kb.en(q.s)} ${kb.predEn(q.p)}.`, { holds: true })); return out;
    }
    const c0 = kb.pervades(q.r, q.p).counter, cx = typeof c0 === 'string' ? this.pickCounter(q.r, q.p, c0) || c0 : c0;
    out.push(this.say(ans + (typeof cx === 'string' ? ' ' + J(kb.label(cx), 'ཆོས་ཅན།') : ''), `No pervasion: not everything that ${kb.predEn(q.r)} ${kb.predEn(q.p)}${typeof cx === 'string' ? ` (take ${kb.en(cx)})` : ''}.`, { holds: true })); return out;
  };
  Debate.prototype.waiting = function () { return !this.over && !this.awaitCounter && this.stack.length > 0; };

  function unknownMsg(kb, x) {
    const miss = Object.entries(x.raw || {}).filter(([k, v]) => v && !x[k]).map(([, v]) => v.trim());
    return miss.length ? `I don't know these terms yet: ${miss.join(', ')}.` : 'Please give every part.';
  }
  function termText(kb, id) {
    const t = kb.t[id], e = kb.t[kb.ext(id)];
    const parts = [t.en || ''];
    if (e.definedBy) parts.push('Definition: ' + kb.label(e.definedBy));
    if (t.defines) parts.push('This is the definition of ' + kb.label(t.defines));
    if (e.parents.length) parts.push('Is a: ' + e.parents.map(p => kb.label(p)).join(', '));
    if ((kb.kids[e.id] || []).length) parts.push('Divisions: ' + kb.kids[e.id].map(p => kb.label(p)).join(', '));
    return parts.filter(Boolean).join('. ');
  }
  const api = { KB, Debate, ANS, A2, ANSWER_POLICY, norm, YES, NO, UNK };
  if (typeof module !== 'undefined') module.exports = api; else root.DebateEngine = api;
})(this);

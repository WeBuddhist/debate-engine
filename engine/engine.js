// Debate reasoning engine for the Collected Topics (bsdus grwa).
// Pure functions over an ontology: is-a links + mutually exclusive divisions.
// Three-valued: 'yes' | 'no' | 'unknown'. The engine never guesses.
(function (root) {
  const ANS = { ACCEPT: 'འདོད', NOT_EST: 'རྟགས་མ་གྲུབ', NO_PERV: 'མ་ཁྱབ', UNKNOWN: 'unknown' };

  function KB(onto) {
    this.terms = {}; this.index = {}; this.children = {};
    for (const t of onto.terms) {
      this.terms[t.id] = t; this.children[t.id] = this.children[t.id] || [];
      for (const lab of [t.bo, ...(t.aliases || [])]) this.index[norm(lab)] = this.index[norm(lab)] || t.id;
      if (t.en) this.index[t.en.toLowerCase()] = this.index[t.en.toLowerCase()] || t.id;
    }
    for (const t of onto.terms) for (const p of t.parents) (this.children[p] = this.children[p] || []).push(t.id);
    this.disj = {}; // id -> {otherId: groupIndex}
    onto.disjoint.forEach((g, gi) => g.forEach(a => g.forEach(b => { if (a !== b) (this.disj[a] = this.disj[a] || {})[b] = gi; })));
    this._anc = {};
  }
  function norm(s) { return (s || '').replace(/[\s།༔]+/g, '').replace(/་+$/, '').replace(/་+/g, '་'); }

  KB.prototype.lookup = function (label) {
    let k = norm(label);
    if (this.index[k]) return this.index[k];
    if (this.index[label && label.toLowerCase && label.toLowerCase().trim()]) return this.index[label.toLowerCase().trim()];
    // strip common trailing particles
    for (const suf of ['་ཉིད', '་དེ', '་ཡང', '་ཀྱང', '་པ', '་བ']) if (k.endsWith(suf) && this.index[k.slice(0, -suf.length)]) return this.index[k.slice(0, -suf.length)];
    for (const suf of ['་པ', '་བ']) if (this.index[k + suf]) return this.index[k + suf];
    return null;
  };
  KB.prototype.label = function (id) { return this.terms[id] ? this.terms[id].bo : id; };
  KB.prototype.en = function (id) { return this.terms[id] ? this.terms[id].en : id; };

  // ancestors-or-self of a class, with the path used to reach each
  KB.prototype.ancestors = function (id) {
    if (this._anc[id]) return this._anc[id];
    const out = { [id]: [id] }, q = [id];
    while (q.length) { const x = q.shift(); for (const p of this.terms[x].parents) if (!out[p]) { out[p] = out[x].concat(p); q.push(p); } }
    return (this._anc[id] = out);
  };
  // What a subject "is": for an instance, its parents and their ancestors; for a class used as
  // a subject (e.g. "colour"), itself and its ancestors, plus any explicit self_is classes.
  KB.prototype.closure = function (s) {
    const t = this.terms[s], out = {};
    const add = (start, prefix) => { const a = this.ancestors(start); for (const k in a) if (!out[k]) out[k] = prefix.concat(a[k]); };
    if (t.kind === 'instance') t.parents.forEach(p => add(p, [s]));
    else add(s, []);
    (t.self_is || []).forEach(p => add(p, [s]));
    return out;
  };
  // find a pair (a in A, b in B) that are in one mutually exclusive division
  KB.prototype.conflict = function (A, B) {
    for (const a in A) { const d = this.disj[a]; if (!d) continue; for (const b in B) if (b in d) return { a, b }; }
    return null;
  };
  // Is subject s a P?  neg=true means "is not a P".
  KB.prototype.isA = function (s, p, neg) {
    const C = this.closure(s); let r;
    if (C[p]) r = { v: 'yes', path: C[p] };
    else { const c = this.conflict(C, this.ancestors(p)); r = c ? { v: 'no', via: c.a, against: c.b, path: C[c.a] } : { v: 'unknown' }; }
    if (neg) r = Object.assign({}, r, { v: r.v === 'yes' ? 'no' : r.v === 'no' ? 'yes' : 'unknown' });
    return r;
  };
  KB.prototype.subjects = function () { return Object.keys(this.terms); };
  // Does being R entail being P (or not-P)?  Returns proof or counterexample.
  KB.prototype.pervades = function (r, p, neg, prefer) {
    const A = this.ancestors(r);
    if (!neg && A[p]) return { v: 'yes', path: A[p] };
    if (neg) { const c = this.conflict(A, this.ancestors(p)); if (c) return { v: 'yes', via: c.a, against: c.b }; }
    // counterexample: something that is R but fails the predicate
    const cands = (prefer ? [prefer] : []).concat(this.subjects().sort((x, y) => (this.terms[x].kind === 'instance' ? 0 : 1) - (this.terms[y].kind === 'instance' ? 0 : 1)));
    for (const x of cands) {
      if (this.isA(x, r).v === 'yes' && this.isA(x, p, neg).v === 'no') return { v: 'no', counter: x };
    }
    return { v: 'unknown' };
  };
  // Evaluate "S ཆོས་ཅན། (not) P ཡིན་པར་ཐལ། R ཡིན་པའི་ཕྱིར།" and choose the correct reply.
  KB.prototype.evaluate = function (q) {
    const reason = this.isA(q.s, q.r, q.rneg);
    const perv = q.rneg ? { v: 'unknown' } : this.pervades(q.r, q.p, q.pneg, q.s);
    const thesis = this.isA(q.s, q.p, q.pneg);
    let answer;
    if (reason.v === 'no') answer = ANS.NOT_EST;
    else if (perv.v === 'no') answer = ANS.NO_PERV;
    else if (reason.v === 'yes' && perv.v === 'yes') answer = ANS.ACCEPT;
    else if (reason.v === 'yes' && thesis.v === 'no') answer = ANS.NO_PERV; // S itself is the counterexample
    else answer = ANS.UNKNOWN;
    return { answer, reason, perv, thesis };
  };

  // ---------- wording ----------
  const B = (kb, id) => kb.label(id);
  const J = (...xs) => xs.filter(Boolean).map(x => x.replace(/\s+$/, '')).reduce((a, b) => (a === '' ? b : /[།་]$/.test(a) ? a + b : a + '་' + b), '');
  function fmtQ(kb, q) {
    return J(B(kb, q.s), 'ཆོས་ཅན།') + ' ' + J(B(kb, q.p), q.pneg ? 'མ་' : '', 'ཡིན་པར་ཐལ།') + (q.r ? ' ' + J(q.rlabel || B(kb, q.r), q.rneg ? 'མ་' : '', 'ཡིན་པའི་ཕྱིར།') : '');
  }
  function fmtQen(kb, q) {
    return `Take ${kb.en(q.s)}: it follows that it is ${q.pneg ? 'not ' : ''}${kb.en(q.p)}` + (q.r ? (q.rlabel ? `, because it fits its definition (${q.rlabel}).` : `, because it is ${q.rneg ? 'not ' : ''}${kb.en(q.r)}.`) : '.');
  }
  function explain(kb, q, ev) {
    const L = [];
    const chain = p => p.map(x => kb.en(x)).join(' → ');
    if (ev.reason.v === 'yes') L.push(`Reason holds: ${kb.en(q.s)} is ${q.rneg ? 'not ' : ''}${kb.en(q.r)}${ev.reason.path ? ' (' + chain(ev.reason.path) + ')' : ''}.`);
    if (ev.reason.v === 'no') L.push(`Reason fails: ${kb.en(q.s)} is ${kb.en(ev.reason.via)}, and ${kb.en(ev.reason.via)} excludes ${kb.en(ev.reason.against)}.`);
    if (ev.reason.v === 'unknown') L.push(`The knowledge base cannot settle whether ${kb.en(q.s)} is ${kb.en(q.r)}.`);
    if (ev.perv.v === 'yes') L.push(`Pervasion holds: whatever is ${kb.en(q.r)} is ${q.pneg ? 'not ' : ''}${kb.en(q.p)}.`);
    if (ev.perv.v === 'no') L.push(`No pervasion: ${kb.en(ev.perv.counter)} is ${kb.en(q.r)} but is ${q.pneg ? '' : 'not '}${kb.en(q.p)}.`);
    return L.join(' ');
  }
  // Tibetan justification line for the engine's answer
  function justifyBo(kb, q, ev) {
    if (ev.answer === ANS.NOT_EST && ev.reason.via) return J(B(kb, q.s), 'ཆོས་ཅན།') + ' ' + J(B(kb, ev.reason.via), 'ཡིན་པས།') + ' ' + J(B(kb, ev.reason.against), 'མ་ཡིན།');
    if (ev.answer === ANS.NO_PERV && ev.perv.counter) return J(B(kb, ev.perv.counter), 'ཆོས་ཅན།') + ' ' + J(B(kb, q.r), 'ཡིན་ཡང་') + J(B(kb, q.p), q.pneg ? 'ཡིན་པའི་ཕྱིར།' : 'མ་ཡིན་པའི་ཕྱིར།');
    return '';
  }

  // ---------- parsing ----------
  function parse(kb, text) {
    const t = text.trim();
    const ansMap = [[/^(འདོད|accept|i accept|yes)/i, ANS.ACCEPT], [/^(རྟགས་?མ་གྲུབ|reason (is )?not established|not established)/i, ANS.NOT_EST], [/^(མ་ཁྱབ|no pervasion|not pervaded)/i, ANS.NO_PERV]];
    for (const [re, a] of ansMap) if (re.test(t)) return { type: 'answer', answer: a };
    let m = t.match(/^(.+?)\s*ཆོས་ཅན[།\s]*(.+?)(་མ་|\s+མ་)?(?:ཡིན|ཡོད)་?པར་ཐལ[།\s]*(?:(.+?)(་མ་|\s+མ་)?ཡིན་?པའི་ཕྱིར)?/);
    if (m) {
      const subj = m[1] === 'དེ' ? 'PREV' : kb.lookup(m[1]);
      return { type: 'consequence', s: subj, p: kb.lookup(m[2]), pneg: !!m[3], r: m[4] ? kb.lookup(m[4]) : null, rneg: !!m[5], raw: { s: m[1], p: m[2], r: m[4] } };
    }
    m = t.match(/^(.+?)(?:་)?ཡིན་?ན[་\s]*(.+?)(་མ་|\s+མ་)?ཡིན་?པས་ཁྱབ/);
    if (m) return { type: 'pervasion', r: kb.lookup(m[1]), p: kb.lookup(m[2]), pneg: !!m[3], raw: { r: m[1], p: m[2] } };
    return { type: 'unparsed' };
  }

  // ---------- debate state ----------
  function Debate(kb) { this.kb = kb; this.stack = []; this.commit = { you: [], bot: [] }; this.over = null; this.score = { you: 0, bot: 0 }; }
  const key = c => c.type === 'thesis' ? `T|${c.s}|${c.p}|${c.neg ? 1 : 0}` : `P|${c.r}|${c.p}|${c.neg ? 1 : 0}`;
  Debate.prototype.commitTo = function (side, c) { if (!this.commit[side].some(x => key(x) === key(c))) this.commit[side].push(c); };
  // does a new thesis contradict something this side already accepted?
  Debate.prototype.contradiction = function (side, c) {
    const kb = this.kb;
    for (const x of this.commit[side]) if (x.type === 'thesis' && x.s === c.s && x.p === c.p && x.neg !== c.neg) return x;
    for (const x of this.commit[side]) {
      if (x.type !== 'thesis' || x.s !== c.s) continue;
      if (!x.neg && !c.neg && kb.conflict(kb.ancestors(x.p), kb.ancestors(c.p))) return x;
    }
    return null;
  };
  // a reason the bot can give for "S is (not) P", one step down the tree
  Debate.prototype.proofStep = function (s, p, neg) {
    const kb = this.kb, r = kb.isA(s, p, neg);
    if (!neg && r.v === 'yes') {
      const path = r.path; // s ... p
      const i = path.indexOf(p);
      const step = i > 1 ? path[i - 1] : null;
      if (step && step !== s) return { s, p, pneg: false, r: step };
      const def = kb.terms[p].definition;
      return { s, p, pneg: false, r: p, rlabel: def || kb.label(p) };
    }
    if (neg && r.v === 'yes') { // s is not p: give the excluding class
      const ex = kb.isA(s, p, false);
      return { s, p, pneg: true, r: ex.via };
    }
    return null;
  };
  Debate.prototype.say = function (who, bo, en, extra) { return Object.assign({ who, bo, en }, extra || {}); };
  Debate.prototype.posit = function (q, origin) {
    q.origin = origin || 'bot'; this.stack.push(q);
    return this.say('bot', fmtQ(this.kb, q), fmtQen(this.kb, q), { q });
  };
  // You state a pervasion; the bot looks for a counterexample.
  Debate.prototype.youClaim = function (r, p, pneg) {
    const kb = this.kb, out = [];
    this.commitTo('you', { type: 'perv', r, p, neg: pneg });
    const pv = kb.pervades(r, p, pneg);
    if (pv.v === 'yes') { out.push(this.say('bot', 'འདོད། ཁྱབ་པ་ཡོད།', `I accept: whatever is ${kb.en(r)} is ${pneg ? 'not ' : ''}${kb.en(p)}.`)); return out; }
    if (pv.v === 'unknown') { out.push(this.say('bot', 'ཐེ་ཚོམ།', `I can't find a counterexample in my knowledge base, so I won't contest it.`)); return out; }
    out.push(this.say('bot', J(kb.label(r), 'ཡིན་ན་') + J(kb.label(p), pneg ? 'མ་' : '', 'ཡིན་པས་ཁྱབ་ཟེར་ན།'), `You say: whatever is ${kb.en(r)} is ${pneg ? 'not ' : ''}${kb.en(p)}.`));
    out.push(this.posit({ s: pv.counter, p, pneg, r }, 'root'));
    return out;
  };
  // The bot challenges you with a consequence.
  Debate.prototype.challenge = function (q) { return [this.posit(q, 'root')]; };
  Debate.prototype.youAnswer = function (answer) {
    const kb = this.kb, out = [], q = this.stack[this.stack.length - 1];
    if (!q || this.over) return [this.say('bot', '', 'There is no open consequence. Make a claim or start a new challenge.')];
    const ev = kb.evaluate(q);
    const right = ev.answer === answer;
    const win = (bo, en) => { this.over = 'bot'; this.score.bot++; out.push(this.say('bot', bo, en, { end: true })); };
    if (answer === ANS.ACCEPT) {
      const c = { type: 'thesis', s: q.s, p: q.p, neg: !!q.pneg };
      const clash = this.contradiction('you', c);
      this.commitTo('you', c);
      if (clash) { win(`ཁས་བླངས་འགལ། ཙཱ་ཐ།`, `Contradiction with your own commitments: you already accepted that ${kb.en(clash.s)} is ${clash.neg ? 'not ' : ''}${kb.en(clash.p)}.`); return out; }
      if (ev.thesis.v === 'no') { // push the contradiction
        const step = this.proofStep(q.s, q.p, !q.pneg);
        if (step) { out.push(this.posit(step, 'refute')); return out; }
      }
      if (ev.thesis.v === 'yes') { out.push(this.say('bot', 'ལེགས།', 'Correct, that follows.')); this.stack.pop(); return this.resume(out); }
      out.push(this.say('bot', 'ཐེ་ཚོམ།', 'My knowledge base cannot settle that thesis, so I will not press it.')); this.stack.pop(); return this.resume(out);
    }
    if (answer === ANS.NOT_EST) {
      this.commitTo('you', { type: 'thesis', s: q.s, p: q.r, neg: !q.rneg });
      if (ev.reason.v === 'no') { this.score.you++; out.push(this.say('bot', 'རྟགས་མ་གྲུབ་པ་བདེན།', 'Right, the reason is not established. ' + explain(kb, q, ev))); this.stack.pop(); return this.resolveRoot(out, q); }
      if (ev.reason.v === 'yes') { const step = this.proofStep(q.s, q.r, !!q.rneg); out.push(this.say('bot', 'མ་གྲུབ་ན།', 'You say the reason is not established. Then:')); out.push(this.posit(step, 'prove-reason')); return out; }
      out.push(this.say('bot', 'ཐེ་ཚོམ།', 'I cannot prove the reason from my knowledge base. Point to you.')); this.stack.pop(); return this.resolveRoot(out, q);
    }
    if (answer === ANS.NO_PERV) {
      if (this.commit.you.some(x => x.type === 'perv' && x.r === q.r && x.p === q.p && x.neg === !!q.pneg)) { win('ཁྱབ་པ་ཁས། ཙཱ་ཐ།', `You yourself asserted that whatever is ${kb.en(q.r)} is ${q.pneg ? 'not ' : ''}${kb.en(q.p)}.`); return out; }
      if (ev.perv.v === 'no' || (ev.answer === ANS.NO_PERV)) { this.score.you++; out.push(this.say('bot', 'མ་ཁྱབ་པ་བདེན།', 'Right, there is no pervasion. ' + explain(kb, q, ev))); this.stack.pop(); return this.resolveRoot(out, q); }
      if (ev.perv.v === 'yes') { this.commitTo('bot', { type: 'perv', r: q.r, p: q.p, neg: !!q.pneg }); out.push(this.say('bot', J(kb.label(q.r), 'ཡིན་ན་') + J(kb.label(q.p), q.pneg ? 'མ་' : '', 'ཡིན་པས་ཁྱབ་སྟེ།'), 'There is pervasion. ' + explain(kb, q, ev) + ' Answer the consequence again.')); return out; }
      out.push(this.say('bot', 'ཐེ་ཚོམ།', 'I cannot settle the pervasion. Point to you.')); this.stack.pop(); return this.resolveRoot(out, q);
    }
    return out;
  };
  Debate.prototype.resolveRoot = function (out, q) { if (q.origin === 'root') { this.over = 'you'; out.push(this.say('bot', 'ཁྱོད་ཀྱི་ལན་ཡང་དག', 'Your answer stands. This round is yours.', { end: true })); return out; } return this.resume(out); };
  // after a sub-proof is settled, go back to the consequence it supported
  Debate.prototype.resume = function (out) {
    const q = this.stack[this.stack.length - 1];
    if (!q) { this.over = this.over || 'bot'; out.push(this.say('bot', 'ཚར།', 'The debate is settled.', { end: true })); return out; }
    out.push(this.say('bot', (q.origin === 'root' ? 'རྩ་བར། ' : '') + fmtQ(this.kb, q), 'Back to: ' + fmtQen(this.kb, q), { q }));
    return out;
  };
  // Random consequence for drill mode
  function randomQ(kb, rnd) {
    rnd = rnd || Math.random;
    const ids = kb.subjects(), pick = a => a[Math.floor(rnd() * a.length)];
    for (let k = 0; k < 200; k++) {
      const s = pick(ids.filter(x => kb.terms[x].kind === 'instance'));
      const C = Object.keys(kb.closure(s)).filter(x => x !== s && x !== 'existent');
      const r = rnd() < 0.75 ? pick(C) : pick(ids.filter(x => kb.terms[x].kind === 'class'));
      const other = pick(ids.filter(x => kb.terms[x].kind === 'instance' && x !== s));
      const near = Object.keys(kb.closure(other)).filter(x => kb.terms[x].kind === 'class' && x !== 'existent');
      const p = rnd() < 0.7 && near.length ? pick(near) : pick(ids.filter(x => kb.terms[x].kind === 'class' && x !== r));
      if (p === r) continue;
      const q = { s, p, pneg: rnd() < 0.2, r };
      if (kb.evaluate(q).answer !== ANS.UNKNOWN) return q;
    }
    return null;
  }
  // Answer a consequence the user posits to the bot
  function botAnswer(kb, q) {
    const ev = kb.evaluate(q);
    return { ev, bo: ev.answer === ANS.UNKNOWN ? 'ཐེ་ཚོམ། (ཤེས་བྱའི་གཞི་ལ་མེད།)' : ev.answer + (justifyBo(kb, q, ev) ? ' ' + justifyBo(kb, q, ev) : ''), en: explain(kb, q, ev) };
  }
  const api = { KB, Debate, parse, fmtQ, fmtQen, explain, randomQ, botAnswer, ANS, norm };
  if (typeof module !== 'undefined') module.exports = api; else root.DebateEngine = api;
})(this);

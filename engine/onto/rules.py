# Rules as data (Stage B1 of docs/architecture-review.md). Read by export_facts.py into facts.json; run by engine/core.js.
# Not an ontology module: build.py loads only onto/t*.py.
#
# A rule is a Horn clause over the relations engine/core.js builds from the typed facts of one view:
#   head(X,Y) :- body1(X,Z), body2(Z,Y), not body3(X)
# Words that start with a capital letter are variables, `_` is a variable nobody reads, anything else is a node id.
# `not` may only name a relation that is complete before the rule runs (stratified negation).
#
# Relations built from the facts of a view (one tuple per fact, so every derivation ends in fact ids):
#   node(X)          X is a node of the view (one per extension: aliases and definitions share their definiendum's node)
#   inst(X), cls(X)  X is an individual / a class (the node's hint)
#   pervasion(X,P)   a stated pervasion: whatever is X is P (a class edge of the term graph)
#   qual(X,P)        a stated quality of an individual: X is P
#   catq(X,P)        a quality of a category itself, not of its members (self_is)
#   nexist(X)        X does not exist
#   excl(A,B)        A and B exclude each other (both members of one exclusive division)
#   cause(C,E,M)     C causes E (M: direct, indirect, substantial, cooperative or none)
#
# kind:  logic   the debate formalism (the build brief's R1-R9), frame 'logic'
#        reading how the term graph is read as facts; each needs review (the brief's R8)
#        default a closed-world assumption the old engine made. Each can be switched: new KB(facts, {rules: {'CW-distinct': false}}).
#                B2 retires them, one at a time, with the shadow run (eval/shadow.js) measuring what each one carries.
#        policy  how an answer is chosen once the facts are known.
# `off: True` means off unless a run switches it on, e.g. new KB(facts, {rules: {'CW-accept': true}}) for the closed world before B2.
# A rule with `rule` runs in the closure, or on demand for one question when it has `mode: 'query'`.
# A default without `rule` is applied by the core at query time, in the method named by `where`.

RULES = [
 {'id':'L-step', 'kind':'logic', 'rule':'step(X,P) :- pervasion(X,P)',
  'en':'A stated pervasion is one step up the tree.', 'source':'build brief R2'},
 {'id':'A-leaf', 'kind':'reading', 'status':'VERIFY', 'rule':'step(X,P) :- inst(X), qual(X,P)',
  'en':"An individual's stated qualities pervade it: whatever is that individual is them.",
  'source':'engine.js KB.anc reads the parents of an instance as tree edges'},
 {'id':'L-refl', 'kind':'logic', 'rule':'pv(X,X) :- node(X)',
  'en':'Whatever is X is X.', 'source':'build brief R2'},
 {'id':'L-trans', 'kind':'logic', 'rule':'pv(A,C) :- pv(A,B), step(B,C)',
  'en':'Whatever is A is B, and whatever is B is C, so whatever is A is C.', 'source':'build brief R2'},
 {'id':'CW-exist', 'kind':'default', 'rule':'exists(S) :- node(S), not nexist(S)',
  'en':'Every node that is not stated to be non-existent exists, including a term a person has just named.',
  'source':'engine.js KB.exists', 'note':'No fact states existence today, so switching this off leaves every subject unknown.'},
 {'id':'R-inst', 'kind':'logic', 'rule':'q(S,P) :- inst(S), exists(S), qual(S,Q), pv(Q,P)',
  'en':'An individual is each of its stated qualities and whatever they are kinds of.', 'source':'build brief R1'},
 {'id':'R-class', 'kind':'reading', 'status':'VERIFY', 'rule':'q(S,P) :- cls(S), exists(S), pv(S,P)',
  'en':'A class used as a subject is itself and whatever it is a kind of.',
  'source':'build brief R8; engine.js KB.closure', 'note':'The 249 implicit qualities that check_facts.js lists rest on this.'},
 {'id':'R-cat', 'kind':'logic', 'rule':'q(S,P) :- exists(S), catq(S,Q), pv(Q,P)',
  'en':'A category is each quality stated of the category itself (not inherited by its members).', 'source':'build brief R1'},
 {'id':'R-exist', 'kind':'logic', 'rule':'q(S,existent) :- exists(S)',
  'en':'Whatever exists is an existent.', 'source':'definition of existent (ཡོད་པ)'},
 {'id':'L-excl', 'kind':'logic', 'mode':'query', 'rule':'qn(S,T) :- q(S,A), pv(T,B), excl(A,B)',
  'en':'If S is A and A excludes B, S is not anything that is a kind of B.', 'source':'build brief R4',
  'note':'Run on demand for one subject and term (mode query): stored for every pair it would hold tens of thousands of tuples.'},
 {'id':'L-cause', 'kind':'logic', 'rule':'causes(C,E) :- cause(C,E,_)',
  'en':'A stated cause is a cause.', 'source':'onto relations'},
 {'id':'L-cause-trans', 'kind':'logic', 'rule':'causes(C,E) :- causes(C,X), cause(X,E,_)',
  'en':'A cause of a cause is a cause (an indirect cause).', 'source':'engine.js KB.causes'},
 # closed-world defaults applied at query time
 {'id':'CW-accept', 'kind':'default', 'where':'evaluate', 'off': True,
  'en':'If the reason and the thesis hold of this subject and no counterexample is known, the pervasion is granted.',
  'source':'engine.js KB.evaluate (before B2)',
  'note':'Off since 2026-12-11 (B2, NT\'s decision): a pervasion is no longer assumed; A-thesis answers instead. It carried 114 correct gold answers.'},
 {'id':'CW-distinct', 'kind':'default', 'where':'isTerm, compare',
  'en':'Two different individuals are not each other, and two individuals are contradictory.',
  'source':'engine.js KB.isTerm, KB.compare'},
 # the answer policy that replaced CW-accept in B2
 {'id':'A-thesis', 'kind':'policy', 'where':'evaluate',
  'en':'When the reason is not refuted and the thesis is known to be true, the answer is འདོད; the pervasion stays unknown unless a text states it.',
  'source':'the answer policy judge() already uses (ANSWER_POLICY.prefer_accept_when_conclusion_true); [VERIFY] the convention (Perdue 2014, ch. 23)',
  'note':'On since 2026-12-11 (B2, NT\'s decision, with CW-accept off): 393 correct, 95 unknown, 5 wrong on the four books, against 382, 102, 5 before.'},
 {'id':'CW-four', 'kind':'default', 'where':'compare', 'off': True,
  'en':'Two classes with one known common member and no pervasion either way are four possibilities, without checking the other corners.',
  'source':'engine.js KB.compare', 'note':'Off, the core answers four possibilities only when it finds all three corners.'},
]

# Doctrine still written as code. The fact-based core applies the first group itself and names the entry in its traces;
# the rest live in methods the core still takes over from engine.js unchanged. B3 moves each into RULES with its source.
DOCTRINE = [
 {'id':'D-rc-permanent', 'where':'isTerm', 'en':'A class defined by a relation ("what is one with pot") is permanent.'},
 {'id':'D-neg-subject', 'where':'isTerm, exists', 'en':'A negation used as a subject ("non-pot") exists and is permanent and a negative phenomenon.'},
 {'id':'D-nonexistent', 'where':'isTerm', 'en':'A non-existent is nothing but non-existent.'},
 {'id':'D-cause-things', 'where':'causes', 'en':'Cause and effect hold only between functioning things.'},
 {'id':'D-anything-existent', 'where':'pervades', 'en':'Whatever is anything is an existent.'},
 {'id':'D-relations', 'where':'relation (engine.js)', 'en':'The definitions of different, contradictory, not abiding together, mutually exclusive, related, same nature and causally related.'},
 {'id':'D-phan-tshun', 'where':'relation (engine.js)', 'en':'Mutually exclusive (ཕན་ཚུན་སྤང་འགལ): contradictory, and at least one is not a functioning thing.', 'source':'EPUB p0951; Ra-tö differs'},
 {'id':'D-substance-isolate', 'where':'meta (engine.js)', 'en':'Substance and isolate phenomena are told apart by whether what is not X is X.', 'source':'EPUB t04-R1'},
 {'id':'D-existent-no-generality', 'where':'meta (engine.js)', 'en':'Existent has no generality wider than itself.', 'source':'EPUB t08-R6'},
 {'id':'D-def-self', 'where':'holds (engine.js)', 'en':'"Definition" is a definiendum, not a definition.', 'source':'EPUB t09-R8'},
 {'id':'D-possible', 'where':'holds (engine.js)', 'en':'"Possible to be" (ཡིན་པ་སྲིད་པ) means it exists and is not a pair.'},
 {'id':'D-dngos-med', 'where':'parseSubject (engine.js)', 'en':'དངོས་མེད means "not a functioning thing" (Se), though the base also lists it as an alias of permanent.'},
 {'id':'D-class-not-individual', 'where':'holds (engine.js)', 'en':'A class is never an individual (closed world).'},
 {'id':'D-leaf-not-generality', 'where':'meta (engine.js)', 'en':'An individual with no divisions is not a generality (closed world).'},
]

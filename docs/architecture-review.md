# Debate engine: review of the data model and a path to Pramāṇa and Madhyamaka

Reviewed at `origin/main fd37da8`, 9 December 2026, by Claude Fable 5.2, and cross-checked against the code by Claude Opus 5.5 (Appendix B). File references are `file:line` in that commit. Doctrinal points I could not settle from the texts in the repository are marked **[VERIFY]** and collected in section 6.

## Summary

The engine is a good Collected Topics (བསྡུས་གྲྭ, bsdus grwa) engine. Its three-valued logic, its tests drawn from four real textbooks, its self-play and its textbook overlays are worth keeping. It cannot yet become a general debate engine, for one structural reason: **the knowledge is a tree of terms, and everything that is not a tree is written as JavaScript.** Relations, existence, negation, comparison, "possible to be", and what a non-existent or a negation "is" are all decided by code in `engine/engine.js`, and that code encodes the positions of one tenet system as read by one textbook. Lorig, Tagrig, Pramāṇa and Madhyamaka are mostly made of exactly those things.

The five recommendations, in order:

1. **Make the fact the unit of knowledge, not the term.** Every statement (X is P, whatever is R is P, A and B are mutually exclusive, A causes B, this mind apprehends that object) becomes one typed record with its own source, frame and review status. Stage A already produces this as an export without changing any answer.
2. **Give every fact a context with two axes:** the tenet system (གྲུབ་མཐའ, grub mtha') and the textbook (ཡིག་ཆ, yig cha). The present base layer is not neutral. It is the Sautrāntika following reasoning as the EPUB teaches it, with a few Madhyamaka terms mixed in.
3. **Replace the special cases in code with one closure over typed facts and rules kept as data.** Then TRUE means "derived", FALSE means "the negation is derived", and everything else is UNKNOWN. The same closure, run over a defender's commitments, gives the consistency axis and the full contradiction chain.
4. **Treat a debater's commitments as one more perspective.** A textbook, a tenet system and "what this defender has accepted" are all sets of facts. A Prāsaṅgika consequence is then a consequence evaluated only against the opponent's set. No separate machinery is needed.
5. **Encode arguments as data:** root-text reasonings with their three modes, and the textbooks' debates as branching graphs that say who holds each statement. The repository already holds 806 debates with typed moves; today they are used only as test labels.

Stage A items A1 to A4, and the definition-citation fix from A5, are now on main. Every test, score and self-play result is unchanged, and `engine/engine.js` and `site/index.html` were not touched (appendix A).

B1, the fact-based core, is built (`engine/core.js`), and the courtyard runs on it. It reads only the typed facts and rules as data, and it gives the same answers as `engine.js`: 0 differences in about 1.08 million checks, on every gold set, and on 3,000 seeded self-play rounds compared line by line. B2 followed on 11 December, at NT's decision: no pervasion is assumed any more, and when the thesis is known to be true the answer is འདོད. That gives 393 correct answers on the four books, against 382 before, with the same 5 wrong (appendix C).

---

## 1. The data model as built

### 1.1 What is stored

`engine/build.py` merges the modules `engine/onto/t*.py` into `engine/ontology.json`, which has five keys: `terms`, `disjoint`, `relations`, `pairs`, `overlays` (`build.py:56`).

| Stored | Count | Meaning in the engine |
|---|---|---|
| term with `parents` | 366 terms, 394 edges | is-a. For a class the edge means both "whatever is X is P" and "X itself is P" (`engine.js:101-110`). For an instance it means "x is P". |
| `aliases`, `same`, `definition` | 189 aliases, 113 definitions | Each becomes its own term that shares the extension of the main term (`engine.js:39-42`, `build.py:32-35`). Synonym, equivalent (དོན་གཅིག, don gcig) and definition are one mechanism. |
| `self_is` | 28 | A fact about the category itself, for example "existent is permanent". Not inherited. |
| `nonexistent`, `meta`, `fun`, `kind` | 4, 18, 34 | Flags read by code. `meta` names a JavaScript function that computes the property (`engine.js:307-332`). |
| `disjoint` groups | 47 | No common locus among the members. |
| `relations` | 11 cause, 4 harm | Used by `causes` and by "not abiding together" (`engine.js:178-181`, `209-220`). |
| `pairs` | 19 | Abbreviations such as ཀ་བུམ (ka bum, pillar and pot). |
| overlay overrides | 3 | A textbook adds or removes a parent or an alias of an existing term (`engine.js:29-36`). |

### 1.2 How truth is computed

- **"S is T"** (`isTerm`, `engine.js:123-156`): YES if T is in the upward closure of S; NO if something in S's closure is in a disjoint group with something in T's ancestry; otherwise UNKNOWN. This core is sound and three-valued.
- **"Whatever is R is P"** (`pervades`, `engine.js:342-358`): YES by an is-a path, a contraposed path or a disjoint group; NO if a counterexample is found by searching every known term; otherwise UNKNOWN.
- **Everything else** (`relation`, `causes`, `compare`, `ofRel`, `holds`, `meta`, `engine.js:159-332`) is a `switch` statement per relation.
- **Judging** (`evaluate`, `judge`, `engine.js:365-418`) follows the brief: all correct answers, a preferred one by a configurable policy, and a trace with sources.
- **Consistency** (`clash`, `closureClash`, `engine.js:614-617`, `691-695`): a direct contradiction, or one step through a pervasion the defender stated.

### 1.3 Where the closed-world assumptions are

The brief says missing knowledge is UNKNOWN. These places answer YES or NO from absence:

| Where | What it assumes |
|---|---|
| `engine.js:371` | If the reason and thesis hold of this subject and no counterexample is known, the pervasion is YES. `docs/brief-gaps.md` lists this as open. I measured it: **113 of the 378 correct gold answers rest on it** (EPUB 50 of 162, Se 44 of 158, Yongzin 19 of 58). |
| `engine.js:97`, `108` | Every term not flagged `nonexistent` exists. This includes a term the user has just typed (`addTerm`, `engine.js:70-75`). |
| `engine.js:154`, `225` | Two different instances are never each other and are always contradictory. |
| `engine.js:229-230` | Two classes with one known common member and no is-a path are "four possibilities" (མུ་བཞི, mu bzhi), with no check of the other corners. Of the 52 class pairs the engine calls four possibilities, only 7 have all three positive corners in the graph. |
| `engine.js:169` | "Not equivalent" is returned whenever `compare` returns anything but equivalent. |
| `engine.js:271`, `328` | A class is never an instance-term; a leaf instance is never a generality. |
| `engine.js:146-147` | A non-existent is nothing except non-existent. |

### 1.4 Where doctrine lives in code

The brief says doctrine is data. These are doctrinal positions written in `engine.js`:

- A class defined by a relation ("what is one with pot") is permanent (`engine.js:127-130`).
- Any negation used as a subject ("non-pot") is existent, permanent and a negative phenomenon (`engine.js:133-139`).
- The definitions of different, contradictory, not abiding together, mutually exclusive, related, same nature and causally related (`engine.js:159-206`). Line 184 is the EPUB's own definition of ཕན་ཚུན་སྤང་འགལ (phan tshun spang 'gal): contradictory, and at least one of the two is not a functioning thing (`data/paragraphs.jsonl` p0951). The same book notes that the Ra-tö Collected Topics places fire and water under it. So this is one textbook's position, in code, outside the overlay system.
- Cause and effect hold only between functioning things (`engine.js:214`, `219`, `293`).
- Substance phenomenon and isolate phenomenon are computed by a rule cited to t04-R1 (`engine.js:321-326`); "existent has no generality" is cited to t08-R6 (`engine.js:329`); self-predication of definition and definiendum to t09-R8 (`engine.js:269`, `805`).
- "Possible to be" (ཡིན་པ་སྲིད་པ, yin pa srid pa) is read as "exists and is not a pair" (`engine.js:296-298`).
- "Whatever is anything is existent" (`engine.js:350`), which makes མེད་པ་ཡིན་ན་ཡོད་པ་ཡིན་པས་ཁྱབ come out YES while རི་བོང་རྭ་ཡིན་ན་རྟག་པ་ཡིན་པས་ཁྱབ comes out UNKNOWN.
- The parser decides that དངོས་མེད (dngos med) means "not a functioning thing" (`engine.js:440`), while `t01_t02_seed.py:12` lists the same word as an alias of permanent. The README records that this was settled in Se's favour; it is settled in two places with two meanings.

### 1.5 What is good and should be kept

- Three-valued logic with `and3`, `or3`, `neg3` throughout (`engine.js:7-10`).
- The test corpus: 1,731 gold consequences from three debate manuals and 325 pervasions from a commentary, each book scored with its own layer stack. This is the project's most valuable asset. Any new core must reproduce it.
- Self-play (`eval/simulate.js`) as a guard against loops and dead ends.
- Overlays with a sourced override record per change, and V1–V8 graph checks (`eval/validate.js`).
- Python modules as the authoring format. They are short, diffable and reviewable by someone who reads Tibetan.
- `judge` returning every correct answer, a preferred answer and a trace (`engine.js:392-418`).
- The extracted books in `data/`, with sections (refutation, own system, dispelling objections) and typed moves.

---

## 2. What blocks generalizing, ranked

**1. A fact is not a first-class thing.** Provenance is attached to a term, and its `source` is the name of a Python file (`build.py:10`). An is-a edge, a disjoint group, a causal relation and a pair have no provenance at all (`build.py:11`). A parent added to an old term by a later module through `EXTRA` is recorded under the old term's module (`build.py:20-25`). So the trace cannot say which book asserts "whatever is a colour is a visible form", and a geshe cannot review one statement at a time. In the typed export, 1,061 of 1,065 facts have a file name as their source. Related bug: `build.py:55` writes the cited paragraph ids onto the wrong dictionary, so no term in `ontology.json` carries the definition citation the README describes.

**2. An overlay can change only parents and aliases** (`engine.js:33-34`). It cannot override a disjoint group, a relation, a `self_is`, a definition, an existence flag, or any rule in section 1.4. The seven textbook disagreements listed as `books` in `eval/gold_notes.json` (substance and isolate phenomena in Se, Cha-pa's system) cannot be expressed, which is why they are notes and not overrides.

**3. The base layer is one tenet system, unmarked.** The EPUB says so itself: dividing things into matter, consciousness and non-associated factors is the Sautrāntika system, and the Vaibhāṣikas hold thing and existent to be equivalent and do not hold form and matter to be equivalent (`data/paragraphs.jsonl` p0514). The base encodes functioning thing = impermanent = product (`t01_t02_seed.py:11`), ultimate truth = functioning thing (`t14_t20_great.py:23-24`), and a valid cognizer as a *new* realizer (`t01_t02_seed.py:50`). Each of these is denied by some other system the engine is meant to debate. The same base also holds Madhyamaka terms: བདེན་གྲུབ (bden grub) flagged non-existent, and emptiness under a "Middle Way ultimate truth" (`t14_t20_great.py:26-28`, `t09_t13_middle.py:34`). Asked "pot, it follows it is not truly established, because of being a functioning thing", the engine accepts, with the pervasion supplied by the closed-world rule.

**4. Terms are atoms.** སྒྲ་རྟག་པར་འཛིན་པའི་རྟོག་པ (the conception apprehending sound as permanent) is one opaque id (`t21_se_additions.py:78`). The engine does not know that sound is its object or permanence its mode of apprehension. Lorig is the study of exactly this structure. The Yongzin text's own Lorig and Tagrig chapters are already in `data/yz`: of their 39 gold consequences, 1 parses.

**5. Relations are code** (section 1.4). Each new relation needs a new `case`, a new regular expression in `parsePred` (`engine.js:446-510`) and new wording code. Lorig alone needs realizes, apprehends, appears to, and four kinds of object.

**6. Closed-world shortcuts** (section 1.3). In the Collected Topics the graph is dense enough that they are usually right. In Madhyamaka most interesting questions are ones where "nothing known to the contrary" is not evidence.

**7. Existence and predication are tied together.** A non-existent subject is nothing (`engine.js:147`). But the Yongzin Tagrig chapter in the repository says a rabbit's horn is a similar example, and that whether or not a base is established, it is pervaded by being selfless (`data/yz/paragraphs.jsonl`, topic yz21, the passage beginning མཐུན་དཔེའི་མཚན་ཉིད). Madhyamaka debate is largely about subjects whose mode of existence is the point in dispute.

**8. Arguments are not data.** `data/debates.jsonl` has typed moves (`opponent_claim`, `if_reason_unestablished`, `if_accept_root`, and so on), but the engine uses them only to derive gold labels and the bot's opening positions (`engine.js:768-786`). Nine of the sixteen notes in `eval/gold_notes.json` are "artifact": consequences the author draws from the opponent's own acceptance and does not hold himself. The data model has no way to say who holds a statement.

**9. The engine receives raw text.** `Debate.input(text)` parses inside the engine (`engine.js:640`), against the brief's first invariant. An LLM layer needs a structured entry point.

**10. Consistency is one step deep** (`engine.js:691-695`). This is listed in `docs/brief-gaps.md`. It falls out of recommendation 3.

Smaller defects found on the way:

- `eval/simulate.js` is not reproducible for a given seed. `pickCounter` falls back to `Math.random` (`engine.js:698`) because the simulator never sets `D.rnd`. Three runs of main gave "bot won" 1028, 1024, 1031. "3000 clean, 0 failed" is stable; the win counts in the baseline are not.
- "Form, it follows it is equivalent with matter" gets NO. The Yongzin own-system section says གཟུགས་དང་བེམ་པོ་གཉིས་དོན་གཅིག (`data/yz/paragraphs.jsonl`, yz01), and the EPUB passage above attributes the denial to the Vaibhāṣikas. The NO comes from `engine.js:229-230` and `169`, not from any fact. **[VERIFY]** the EPUB's own position.
- The pair key བ་ལང་ནག་སྒུར maps to *both* oxen (`t03_t08_relations.py:50`) and is also the alias of the black ox alone. `parseSubject` checks pairs first (`engine.js:434`), so the black ox as a subject is read as the pair.
- All 362 base terms are `draft`. Brief V5 says a draft fact may not be used in a user-facing verdict without a debug flag. Today every verdict uses drafts.

---

## 3. Target data model

### 3.1 The envelope

Every fact has the same wrapper. `ctx` says under which perspective it is asserted; `prov` says where it comes from and who has reviewed it.

```json
{ "id": "f0412",
  "kind": "pervasion",
  "from": {"node": "color"}, "to": {"node": "visible_form"},
  "ctx":  {"frame": "sautrantika.reasoning", "layer": "base"},
  "prov": {"text": "yongs 'dzin bsdus grwa", "loc": "yz01, own system", "quote": "…",
           "status": "draft", "reviewer": null} }
```

A literal is `{"node": id, "neg": true|false, "qual": …}`. `neg` is "is not". `qual` is a qualifier (3.6). Missing `qual` means unqualified.

### 3.2 Nodes and compound terms

A node is either an atom or an expression built by a declared constructor. Constructors are data: each has typed slots, a Tibetan template for the parser and renderer, and the facts it entails.

```python
# engine/onto/schemas/lorig.py
CONSTRUCTORS = [
 {'id':'apprehender',                      # X་འཛིན་པའི་ K   (X 'dzin pa'i K)
  'slots':{'object':'node','kind':'node<=consciousness'},
  'bo':'{object}་འཛིན་པའི་{kind}',
  'entails':[ {'kind':'quality','subject':'$self','pred':{'node':'$kind'}},
              {'kind':'relation','rel':'apprehends','roles':{'mind':'$self','object':'$object'}} ]},
 {'id':'apprehender_as',                   # S་ P ར་འཛིན་པའི་ K  (S P-r 'dzin pa'i K)
  'slots':{'basis':'node','aspect':'literal','kind':'node<=consciousness'},
  'bo':'{basis}་{aspect}ར་འཛིན་པའི་{kind}',
  'entails':[ {'kind':'relation','rel':'apprehends_as','roles':{'mind':'$self','basis':'$basis','aspect':'$aspect'}} ]},
 {'id':'negation_of',                      # X་མ་ཡིན་པ  (X ma yin pa)
  'slots':{'of':'node'}, 'bo':'{of}་མ་ཡིན་པ', 'entails':[]},   # what it "is" comes from facts, not code
]
```

སྔོན་པོ་འཛིན་པའི་མིག་ཤེས (sngon po 'dzin pa'i mig shes, the eye consciousness apprehending blue) is then `apprehender(object=blue, kind=eye_consciousness)`. The engine knows without being told that it is an eye consciousness and that it apprehends blue. The present `{not: …}`, `{pair: …}` and `{rc: …}` shapes (`engine.js:429-443`) become three constructors among others, and lines 127–139 become facts.

The brief's rule "do not split nodes into categories and instances" is met by dropping `kind` from inference. `hint: "illustration"` stays for choosing counterexamples.

### 3.3 Fact types

One worked example for each. The first group is the brief's section 3.1, which is right as it stands.

**Quality, pervasion, non-pervasion, exclusion, definition.** As in the brief. The class edge of today splits into two facts: `pervasion(color → visible_form)` and, only where a text says so, `quality(color, visible_form)`. The export shows 249 places where the engine currently assumes the second from the first. **[VERIFY]** that this is safe everywhere (the brief's R8).

**Division** (དབྱེ་བ, dbye ba), with what the text actually claims:

```json
{"kind":"division","whole":"color","parts":["primary_color","secondary_color"],
 "exclusive":true, "exhaustive":true, "basis":"ངོ་བོའི་སྒོ་ནས"}
```

`exhaustive: true` is the only licence the engine has to reason "it is a colour and not primary, so it is secondary". This replaces the global closed world with closure where a text asserts it.

**Comparison** (the brief's MI / MX / 3P / 4P), with one illustration per corner:

```json
{"kind":"comparison","a":"color","b":"red","type":"3P","wider":"color","neither":"with",
 "illustrations":{"both":"amitabha_color","aNotB":"manjushri_color","neither":"sound"}}
```

The engine derives the pervasions and non-pervasions from it, and V4 checks every illustration against the other facts. A stated comparison then outranks `compare()`'s guess.

**Existence** (ཡོད་པ, yod pa) apart from being (ཡིན་པ, yin pa):

```json
{"kind":"existence","subject":"rabbit_horn","exists":false}
{"kind":"quality","subject":"rabbit_horn","pred":{"node":"selfless"}}
```

Both can be asserted. No rule may go from "does not exist" to "is nothing". Excluded middle applies only to subjects with `existence: true` (the brief's R9). བདག་མེད (bdag med) currently names one node meaning "selflessness", a non-affirming negative under existent (`t09_t13_middle.py:31`). The category "the selfless", which the Yongzin passage treats as covering non-established bases too, needs its own node. **[VERIFY]**

**Instantiability**, for ཡིན་པ་སྲིད་པ:

```json
{"kind":"instantiable","node":"pair(pillar,pot)","value":false,"note":"ཀ་བུམ་གཉིས་ཡིན་པ་མི་སྲིད"}
```

TRUE is derived from any existent subject known to be it. FALSE is only ever stated. Necessity needs no new type: "necessarily" is pervasion.

**Causal:**

```json
{"kind":"causal","cause":"clay","effect":"pot","directness":"direct",
 "role":"substantial"}            // ཉེར་ལེན (nyer len); the potter would be "cooperative", ལྷན་ཅིག་བྱེད་རྐྱེན
```

`directness` (direct དངོས་རྒྱུ / indirect བརྒྱུད་རྒྱུ) and `role` are separate fields; today they share one slot (`engine.js:211`). "Only functioning things are causes" becomes a rule (3.7), not lines 214 and 219.

**Relation with named roles**, for everything with more than two places or with places that are not plain terms:

```json
{"kind":"relation","rel":"object_of","roles":{
   "mind":"apprehender(object=pot, kind=conceptual_consciousness)",
   "appearing_object":"meaning_generality(pot)",
   "referent_object":"pot",
   "engaged_object":"pot"},
 "ctx":{"frame":"sautrantika.reasoning","layer":"base"}}
```

This says that for the conception apprehending pot (བུམ་འཛིན་རྟོག་པ, bum 'dzin rtog pa), the appearing object (སྣང་ཡུལ, snang yul) is the meaning generality of pot (བུམ་པའི་དོན་སྤྱི), while the referent object (ཞེན་ཡུལ, zhen yul) and the object of engagement (འཇུག་ཡུལ, 'jug yul) are pot. For a direct perceiver the apprehended object (གཟུང་ཡུལ, gzung yul) is a further role. The relation vocabulary (`object_of`, `realizes` རྟོགས, `apprehends` འཛིན, `appears_to` སྣང) is declared as data, each with its role types and Tibetan template. The parser's `REL_WITH` and `REL_OF` tables (`engine.js:420-427`) are the beginning of this table; they need to move out of the engine and gain role types.

**Epistemic**, saying by what and for whom something is established:

```json
{"kind":"established","what":{"kind":"quality","subject":"sound","pred":{"node":"product"}},
 "by":"direct_perception", "for":"correct_opponent(arg.sound_impermanent)"}
```

`for` may name a kind of person or a party in the current debate. This is what the property of the subject (ཕྱོགས་ཆོས, phyogs chos) requires in Tagrig: the opponent has ascertained that sound is a product and still wonders whether it is impermanent. Hidden and manifest phenomena are the same fact type with `by` constrained.

**Negative phenomena.** Two things must not be confused. Logical negation is `neg` on a literal. The type of a negative *phenomenon* is a fact about a node:

```json
{"kind":"negative","node":"selflessness_of_persons","type":"med_dgag",
 "negandum":"self_of_persons"}
{"kind":"negative","node":"fat_devadatta_not_eating_by_day","type":"ma_yin_dgag",
 "negandum":"eating_by_day","projects":"eating_at_night","how":"shugs"}
```

མེད་དགག (med dgag, non-affirming negative) projects nothing in place of what it negates. མ་ཡིན་དགག (ma yin dgag, affirming negative) projects another phenomenon, explicitly, implicitly or both. Whether `negation_of(pot)` is one or the other is then a reviewed fact. **[VERIFY]**, replacing `engine.js:133-139`.

### 3.4 Perspectives: tenet frames and textbook layers

**Two axes.** `ctx.frame` says whose system. `ctx.layer` says whose reading.

```python
# engine/onto/frames.py (in the Stage A prototype)
FRAMES = {
 'vaibhashika':            {'bo':'བྱེ་བྲག་སྨྲ་བ',  'extends':[]},
 'sautrantika':            {'bo':'མདོ་སྡེ་པ',      'extends':[]},
 'sautrantika.agama':      {'bo':'ལུང་གི་རྗེས་འབྲང་གི་མདོ་སྡེ་པ',  'extends':['sautrantika']},
 'sautrantika.reasoning':  {'bo':'རིགས་པའི་རྗེས་འབྲང་གི་མདོ་སྡེ་པ', 'extends':['sautrantika']},
 'cittamatra':             {'bo':'སེམས་ཙམ་པ',      'extends':[]},
 'cittamatra.true_aspect': {'bo':'རྣམ་བདེན་པ',     'extends':['cittamatra']},
 'cittamatra.false_aspect':{'bo':'རྣམ་རྫུན་པ',     'extends':['cittamatra']},
 'madhyamaka':             {'bo':'དབུ་མ་པ',        'extends':[]},
 'svatantrika':            {'bo':'རང་རྒྱུད་པ',     'extends':['madhyamaka']},
 'svatantrika.sautrantika':{'bo':'མདོ་སྡེ་སྤྱོད་པའི་དབུ་མ་རང་རྒྱུད་པ',   'extends':['svatantrika']},
 'svatantrika.yogacara':   {'bo':'རྣལ་འབྱོར་སྤྱོད་པའི་དབུ་མ་རང་རྒྱུད་པ', 'extends':['svatantrika']},
 'prasangika':             {'bo':'ཐལ་འགྱུར་བ',     'extends':['madhyamaka']},
 'logic':                  {'bo':'—', 'extends':[]},   # the debate formalism itself
}
```

**No inheritance between systems.** `extends` links only a sub-school to its school. A higher system does not inherit the lower system's facts, because it refutes many of them. What a system shares with another is brought in by an explicit, sourced import, which is the same idea as today's override records:

```python
IMPORTS = [
 {'into':'prasangika', 'from':'sautrantika.reasoning',
  'facts':{'modules':['t01_colors','t05_cause_effect']},       # whole modules, by name
  'except':[ {'kind':'definition','definiendum':'valid'} ],    # Prāsaṅgika does not require newness [VERIFY]
  'source':'…', 'status':'draft'},
]
```

**The present base is Sautrāntika following reasoning.** Stage A tags every existing fact `frame: sautrantika.reasoning, frame_status: assumed`, and tags the Madhyamaka-looking terms and the formalism terms for review. **[VERIFY]** the frame of the whole base.

**Textbooks for the higher subjects use the same layer axis.** A layer declares its subject and the frames it speaks about:

```python
LAYERS = {
 'base':     {'subject':'*'},
 'epub':     {'subject':'bsdus_grwa'}, 'se': {...}, 'rgd': {...}, 'yz': {...},
 'jetsunpa.dbu_ma': {'subject':'dbu_ma', 'college':['Sera Je','Ganden Jangtse'], 'speaks_of':['prasangika','svatantrika','cittamatra']},
}
```

So yes, the colleges' textbooks need their own layers, but not a new mechanism. "Prāsaṅgika as Jetsunpa reads it" is `ctx = {frame: prasangika, layer: jetsunpa.dbu_ma}`. A textbook's report of a lower system's view ("the Cittamātrins say…") is a fact with `frame: cittamatra` in that textbook's layer.

**Evaluating "according to X".** A question carries a context `C = (frame F, layer stack L)`. The default is agreed at the start of a debate, which is what the preparation phase (སྦྱོར་བ) is for. The engine builds a *view*:

1. Take facts whose frame is F, an ancestor of F by `extends`, `logic`, or imported into F; and whose layer is in L.
2. Apply retractions. The more specific wins: a sub-school over its school, a textbook layer over `base`.
3. If two facts of equal specificity contradict, the build fails, unless they are recorded as a dispute (below).
4. Run the closure (3.7) on the view.

**Conflicts are records, not silence:**

```json
{"kind":"dispute","question":{"kind":"quality","subject":"wind","pred":{"node":"light_weight"}},
 "positions":[ {"layer":"epub","value":false,"source":"t01-R9"},
               {"layer":"se",  "value":true, "source":"se01-D1"},
               {"layer":"rgd", "value":true, "source":"rgd-410020"} ]}
```

With a stack that includes one of these layers the answer is that layer's. With `base` alone the answer is UNKNOWN, with the note "the textbooks differ: …". This is today's behaviour for wind (`engine/test.js`, the layers test), made general. The same record across frames lets the bot say "for the Vaibhāṣika a permanent thing exists; for the Sautrāntika whatever is a thing is impermanent".

**Provenance is orthogonal to context.** `ctx` is whose position it is. `prov` is which page says so and who checked it. A Geluk textbook's statement of a Vaibhāṣika position has `ctx.frame: vaibhashika` and `prov.text` naming the Geluk textbook.

### 3.5 A debater's commitments are a perspective too

A defender's commitment store is a small layer on top of the view: his asserted facts and his explicit rejections. Consistency is the closure of that layer plus the common ground he accepted. This gives three results at once:

- the full contradiction chain (the derivation that reaches L and not-L), which closes item 5 of `docs/brief-gaps.md`;
- the bot as a "stubborn defender" (`engine.js:846-911`) becomes ordinary evaluation in a view where the bot's false thesis is a fact;
- a consequence that relies only on what the opponent accepts (3.8) is evaluation in the opponent's view.

### 3.6 Qualifiers and modes of establishment

Two different devices are needed.

**Modes of establishment are ordinary predicate nodes** whose relations differ by frame:

```python
# frame: prasangika   — all of these are the object of negation and equivalent  [VERIFY the list]
MI = ['bden_par_grub_pa','don_dam_par_grub_pa','rang_bzhin_gyis_grub_pa',
      'rang_gi_mtshan_nyid_kyis_grub_pa','rang_ngos_nas_grub_pa']        # བདེན་པར་གྲུབ་པ … རང་ངོས་ནས་གྲུབ་པ
{'kind':'instantiable','node':'bden_par_grub_pa','value':False,'ctx':{'frame':'prasangika'}}

# frame: svatantrika  — established by way of its own character conventionally, not truly  [VERIFY]
{'kind':'pervasion','from':{'node':'existent'},'to':{'node':'rang_gi_mtshan_nyid_kyis_grub_pa'},'ctx':{'frame':'svatantrika'}}
{'kind':'instantiable','node':'bden_par_grub_pa','value':False,'ctx':{'frame':'svatantrika'}}

# frame: sautrantika.reasoning — truly established is equivalent with functioning thing  [VERIFY]
{'kind':'comparison','a':'bden_par_grub_pa','b':'functioning','type':'MI','ctx':{'frame':'sautrantika.reasoning'}}
```

The single base flag `true_existence … nonexistent=True` (`t14_t20_great.py:28`) becomes three frame-specific facts. In the Collected Topics frame the present flag is probably wrong.

**Qualifiers on a literal**, for དོན་དམ་དུ (don dam du, ultimately) and ཐ་སྙད་དུ (tha snyad du, conventionally):

```json
{"kind":"existence","subject":"pot","exists":true, "qual":"conventionally","ctx":{"frame":"prasangika"}}
{"kind":"existence","subject":"pot","exists":false,"qual":"ultimately",    "ctx":{"frame":"prasangika"}}
```

Rules for the engine: a qualified literal and an unqualified one are different literals; no rule drops or adds a qualifier unless a frame-specific rule says so; `pot exists (ultimately: false)` does not contradict `pot exists`. A defender who accepts "pot does not exist ultimately" and "pot exists" has not contradicted himself. Whether "exists" unqualified means "exists conventionally" in a given frame is a per-frame rule. **[VERIFY]**

### 3.7 Rules as data

The rules R1–R9 of the brief and the doctrinal rules of section 1.4 are written in one small rule language, each with a context and a source:

```python
RULES = [
 {'id':'R1','if':['quality(X,R)','pervasion(R,P)'],'then':'quality(X,P)','ctx':{'frame':'logic'}},
 {'id':'R3','if':['pervasion(A,B)'],'then':'pervasion(not B, not A)','ctx':{'frame':'logic'}},
 {'id':'R7','if':['quality(X,R)','quality(X,not P)','existence(X,true)'],'then':'non_pervasion(R,P,cx=X)','ctx':{'frame':'logic'}},
 {'id':'cause-is-thing','if':['causal(C,E)'],'then':['quality(C,functioning)','quality(E,functioning)'],
  'ctx':{'frame':'sautrantika.reasoning'},'source':'…'},
 {'id':'phan-tshun-spang-gal','if':['exclusion(A,B)','quality(A,not functioning)'],'then':'relation(mutually_exclusive,A,B)',
  'ctx':{'frame':'sautrantika.reasoning','layer':'epub'},'source':'p0951'},
]
```

The last rule is `engine.js:184` moved to where the brief wants it: in the EPUB layer, with its paragraph, overridable by a Ra-tö layer.

### 3.8 Arguments

**A reasoning from a root text**, with its three modes as references to facts, so the engine can check each mode in a view:

```json
{"id":"arg.sprout.dependent_arising",
 "kind":"syllogism",
 "subject":"sprout",
 "predicate":{"node":"bden_par_grub_pa","neg":true},
 "sign":{"node":"dependent_arising"},
 "bo":"མྱུ་གུ་ཆོས་ཅན། བདེན་པར་མེད་དེ། རྟེན་འབྲེལ་ཡིན་པའི་ཕྱིར།",
 "sign_type":"…",
 "example":{"similar":"reflection"},
 "modes":{"phyogs_chos":"f2101","rjes_khyab":"f2102","ldog_khyab":"f2103"},
 "for":"an opponent who has ascertained that a sprout arises dependently and wonders whether it truly exists",
 "ctx":{"frame":"madhyamaka"},
 "prov":{"text":"…","loc":"…","status":"draft"}}
```

`sign_type` is one of effect sign (འབྲས་རྟགས, 'bras rtags), nature sign (རང་བཞིན་གྱི་རྟགས, rang bzhin gyi rtags) and non-observation sign (མ་དམིགས་པའི་རྟགས, ma dmigs pa'i rtags), with the subtypes the Tagrig text gives. I left it blank above on purpose: the classification of each Madhyamaka reasoning should come from the textbook. **[VERIFY]** "Smoky pass, fire, because smoke" is the standard effect sign and "sound, impermanent, because product" the standard nature sign.

A correct sign is then *derived*: the argument is correct in a view when its three mode facts are TRUE there and the `established … for` condition holds. A pseudo-reason is classified by which mode fails: not established (མ་གྲུབ་པ), contradictory (འགལ་བ), uncertain (མ་ངེས་པ). This is the same computation as the brief's section 4.3.

**Consequence versus autonomous syllogism.** One field distinguishes them:

```json
{"id":"conseq.sprout.self_production",
 "kind":"consequence",
 "subject":"sprout",
 "predicate":{"node":"pointlessly_produced_again"},
 "reason":{"node":"existing_at_the_time_of_its_cause"},
 "premise_basis":"opponent",
 "against":{"position":"pos.samkhya.production_from_self"},
 "implies_proof":null,
 "ctx":{"frame":"prasangika"}, "prov":{"text":"…","status":"draft"}}
```

- `premise_basis: "own"` is a syllogism (རང་རྒྱུད, rang rgyud): the three modes must hold in the speaker's view.
- `premise_basis: "opponent"` is a consequence (ཐལ་འགྱུར, thal 'gyur): the reason and the pervasion must be in the *opponent's* commitments or follow from them, and the predicate must be something he rejects. The engine checks this in his view (3.5) and does not ask whether the speaker's frame holds them.
- `implies_proof` holds the reverse syllogism where the textbook says the consequence implies one, and `null` where it does not. Whether a Prāsaṅgika consequence implies a proof, and whether Prāsaṅgikas use reasons "renowned to the other" (གཞན་གྲགས), are well-known points of dispute. **[VERIFY]** per textbook; the schema leaves both open.

**Debates as graphs.** Each textbook debate becomes a tree whose edges are the defender's possible answers:

```json
{"id":"t01-R1","section":"refutation","layer":"epub",
 "position":{"holder":"opponent","kind":"pervasion","from":{"node":"color"},"to":{"node":"red"}},
 "root":{"id":"n1","move":{"subject":"manjushri_color","predicate":{"node":"red"},"reason":{"node":"color"}},
   "stance":"drawn_from_opponent",
   "branches":{
     "reason_not_established":{"id":"n2","move":{"subject":"manjushri_color","predicate":{"node":"color"},"reason":{"node":"primary_color"}},
        "stance":"asserted_by_author", "branches":{…}},
     "accept":{"id":"n5","move":{…},"stance":"asserted_by_author"},
     "no_pervasion":{"end":"contradicts_position"}}}}
```

`stance` is the missing piece: `asserted_by_author` moves are gold for the textbook-truth axis; `drawn_from_opponent` moves are not, which removes the nine "artifact" notes. The challenger can replay a graph against a user who takes the opponent's position (the brief's phase 1), and the defender can draw the author's own replies from the dispelling-objections sections. The move types already extracted in `data/debates.jsonl` map onto this directly.

### 3.9 What the engine and judge must change

1. **A fact store and a view builder** replace the `KB` constructor's merging (`engine.js:22-49`).
2. **One closure** over the view: forward chaining to a fixed point over typed facts and the rules in scope, recording for each derived fact the facts and rule that produced it. At a few thousand facts this is milliseconds in plain JavaScript; no external solver is needed.
3. **Three values by construction.** A query is TRUE if derived, FALSE if its strong negation is derived, else UNKNOWN. There is no "not found, therefore no". Completeness is used only where a fact grants it (`exhaustive`, a stated comparison, a stated `instantiable: false`).
4. **`judge(ctx, move, answer, store)`** takes the context as an argument and returns it in the verdict. The trace is the derivation, each leaf a fact id with its `prov`.
5. **The closed-world accept (`engine.js:371`) goes.** The 113 answers that rest on it are recovered honestly: the debates themselves state those pervasions, so they become sourced `pervasion` facts.
6. **Parser and wording move out** of the engine into a language module driven by the constructor and relation tables. `Debate.input(text)` becomes a thin wrapper over `Debate.move(structured)`.
7. **`Debate`** keeps its dialogue policy (when to ask for a counterexample, when to end a round). Its special cases for "wider class" (`engine.js:651-652`, `873-874`) and "immediate reason" (`engine.js:884`) read the derivation instead of the tree.

---

## 4. Where an LLM fits

Unchanged from the brief: the LLM is the voice, the engine is the referee. Five jobs, each behind a narrow interface.

| Job | Engine interface it needs | LLM does |
|---|---|---|
| Parse free Tibetan or English into a move | `moveSchema()` (JSON Schema for the brief's section 5.2, extended with `frame` and compound terms); `Debate.move(m)` | Fills the schema with structured output. Never sees or returns truth values. |
| Link terms to nodes | `candidates(surface, k)` returns up to k nodes or constructor instances with labels and one-line glosses | Chooses only among the candidates, or returns "none". Ambiguity goes to the user as buttons. |
| Render | `render(move, lang)` produces the formula from templates; `parse(render(m)) == m` is checked by the engine | Writes only the sentence around the formula. |
| Explain | `judge(...)` returns the derivation with fact ids, sources and context | Paraphrases the trace. A post-check rejects any explanation that names a node or source absent from the trace. |
| Capture knowledge | `proposeFacts(passage) → Proposal[]`; `dryRun(proposals)` runs V1–V8 and reports conflicts with existing facts | Reads a textbook passage and proposes typed facts and argument graphs, each with the exact quote. |

Proposals are written with `status: "proposed"` to a separate folder. The runtime never loads them. A geshe sees the quote, the proposed fact and the `dryRun` result, and accepts, edits or rejects. Only `reviewed` facts reach users; `draft` facts are for the debug flag (brief V5).

Capture is where the LLM saves the most work. The rule-based extractors parse 19–46% of gold consequences into known terms, and the Mugé Samten importer guesses a term's genus from the last word of its definition (`scripts/msg/to_onto.py:21`). An LLM that proposes and a geshe who disposes will do better on both.

If a model is named in configuration, the default is Claude Opus 5.5 (`claude-opus-5-5`), with structured outputs (`output_config.format`) for the parse and proposal schemas.

The brief's pushback suite (section 5.5) applies as written. The engine's verdict is never an input the LLM can change.

---

## 5. Migration plan

### Stage A: can land now, no answer changes

| # | Change | Files | State |
|---|---|---|---|
| A1 | Typed fact export. `build.py` records which module contributed each group, relation, pair and `EXTRA` record, then calls a new exporter that writes `engine/facts.json`: 1,065 facts of 11 kinds, each with `prov {frame, layer, source, status}`, plus overrides as assert / retract records. `ontology.json` keeps its shape. `facts.json` is generated and git-ignored, and a failure in the export never stops the build. | `engine/build.py`, new `engine/export_facts.py` | **On main** |
| A2 | Frames registry: the tenet frames above (plus Cittamātra following scripture and following reasoning), the default frame of the base, the terms whose frame is suspect, the textbook layers with their subject. | new `engine/onto/frames.py` | **On main** |
| A3 | Typed facts the term modules cannot express (comparison, non-pervasion), and a checker: F1 the export is lossless for all four stacks, F2 every fact has a source and a known frame and layer, F3 is the brief's V4, F4 every stated non-pervasion has a confirmed counterexample. | new `engine/onto/facts/f01_sample.py`, new `eval/check_facts.js` | **On main**; V4 no longer has to be skipped |
| A4 | Seed the simulator: `D.rnd = rnd` after `new E.Debate(kb)`. | `eval/simulate.js` (1 line) | **On main**; runs are now identical |
| A5 | Real sources. Fix `build.py:55` so definition citations reach the output: **on main**, with stricter matching (the paragraph must name the passage as that term's definition, X་ཀྱི་མཚན་ཉིད or X་ལ་མཚན་ཉིད), so 31 of 113 definitions now cite their passage in `prov.passages`. A module-level `SOURCE` string per `onto/t*.py` was **not** added: several modules mix material from more than one book, so a single label would be wrong. Per-fact sources come with Stage B. | `engine/build.py` | Citations on main |
| A6 | Structured entry point: `Debate.prototype.move(m)` taking node ids, with `input(text)` calling it; `KB.prototype.candidates(surface, k)`. Additive. | `engine/engine.js` | Wait for the other session to land |
| A7 | Gather the hard-coded node ids and textbook rules of section 1.4 into one `DOCTRINE` table at the top of `engine.js`, each entry with its source. No behaviour change; it makes the list reviewable and is the bridge to rules as data. | `engine/engine.js` | Wait for the other session |
| A8 | Turn each textbook debate into the graph of 3.8 with `stance`, as a build product next to `data/debates.jsonl`. Tests keep using the gold files. | new `scripts/graphs.py`, new `data/graphs/*.jsonl` | Not prototyped |

### Stage B and later: need NT's approval

| # | Change | Rough size | Unlocks |
|---|---|---|---|
| B1 | New core: fact store, view builder, closure with derivations, behind the present `KB` API. Run in shadow next to the old core on all gold sets and log every difference. **Built, 0 differences in shadow, and the courtyard runs on it** (appendix C). | About 450 lines of JS (`engine/core.js`), 85 of rules (`engine/onto/rules.py`), 125 of checks (`eval/shadow.js`) | Everything below. Full contradiction chains. Per-fact traces. |
| B2 | Switch off the closed-world accept. **Done on 11 December 2026 (NT's decision): no pervasion is assumed; when the reason is not refuted and the thesis is known to be true, the answer is འདོད (`A-thesis`).** 393 correct, 95 unknown, 5 wrong on the four books, against 382, 102 and 5 before (appendix C). Switching it off alone would have turned 114 correct answers into unknown ones | Small in code: one switch, `{rules: {'CW-accept': false}}`; about 110 facts to add and review | The brief's UNKNOWN rule holds. |
| B3 | Move section 1.4 from code to rules and facts, one item at a time, each reviewed. Express the seven `books` notes as layer facts. | Medium; mostly geshe time | Textbook disagreements become real overrides. |
| B4 | Constructors and role relations (3.2, 3.3); language module out of the engine. | Medium | Lorig. Parse coverage of the great tier. |
| B5 | Argument schema and the Tagrig judge (three modes, sign types, pseudo-reasons). | Medium | Tagrig, then Pramāṇa. |
| B6 | Tenet frames live: contexts in `judge`, imports, disputes; a tenets module. | Medium in code; large in content | "According to X". Madhyamaka. |
| B7 | LLM layer (section 4) and the review workflow. | Medium | Free-text input; faster capture. |

Order: B1, then B2 and B3 together, then B4 → B5 (Lorig and Tagrig), then B6 (tenets, then Madhyamaka). B7 can start after A6.

### Sources each subject needs

Three genres do three different jobs. A **presentation** manual (རྣམ་གཞག) gives definitions, divisions and illustrations: it feeds facts. A **debate** manual, whether a Collected Topics text or a decisive analysis (མཐའ་དཔྱོད, mtha' dpyod), gives refutation, own system and dispelling objections: it feeds argument graphs and gold tests. A **root text with its commentary** gives the reasonings: it feeds the argument records.

| Subject | Facts from | Arguments and tests from |
|---|---|---|
| Lorig (བློ་རིག) | The Lorig section of a Collected Topics set. Yongzin Purbuchok's is **already in `data/yz`** (chapter ཡུལ་ཡུལ་ཅན་དང་བློ་རིག). | The same chapter's debates: 28 gold consequences today, 1 parsed. |
| Tagrig (རྟགས་རིགས) | Purbuchok's Tagrig, **already in `data/yz`** (chapter རྟགས་རིགས). | Its debates (11 gold, 0 parsed), and the standard proofs it lists. |
| Tenets | A short tenets text first; Könchok Jigme Wangpo's གྲུབ་མཐའ་རིན་ཆེན་ཕྲེང་བ is the usual starting point, with Jamyang Shepa's or Changkya's longer works for detail. | Tenets texts state positions more than debates; use them to fill frames and `dispute` records. |
| Pramāṇa (ཚད་མ) | The chosen college's general-meaning and decisive-analysis textbooks on the Pramāṇavārttika (རྣམ་འགྲེལ). | Dharmakīrti's reasonings as argument records, read through Gyaltsab's or Khedrup's commentary, whichever the college follows. **[VERIFY]** the college's list. |
| Madhyamaka (དབུ་མ) | The college's textbook on Candrakīrti's དབུ་མ་ལ་འཇུག་པ and Tsongkhapa's དགོངས་པ་རབ་གསལ. | The great reasonings (dependent arising, diamond slivers, one and many, the sevenfold analysis of the chariot), each as an argument record with its source verse; the textbook's refutations as graphs. |
| Prajñāpāramitā | Seventy Topics (དོན་བདུན་ཅུ) and Grounds and Paths (ས་ལམ) manuals for the taxonomy. | The college's textbooks on the Abhisamayālaṃkāra. Mostly taxonomy with heavy use of frames (Yogācāra-Svātantrika is the stated view). |
| Abhidharma, Vinaya | Commentaries on the Abhidharmakośa and the Vinayasūtra. | Largely enumerations. These need the `vaibhashika` frame and little new machinery; they fit after B6. |

### Seeding the first Lorig and Tagrig module

1. Add a `yz` layer and a Lorig constructor table (3.2) with the four or five patterns that cover the chapter: `X་འཛིན་པའི་K`, `X་Y་ར་འཛིན་པའི་K`, `X་Y་ར་རྟོགས་པའི་K`, `X་སྣང་བའི་K`.
2. Enter the sevenfold division of awareness (direct perceiver, inferential cognizer, subsequent cognizer, correctly assuming consciousness, awareness to which an object appears without being ascertained, doubt, wrong consciousness) as a `division` with the textbook's definitions and illustrations. **[VERIFY]** whether the text presents it as exclusive and exhaustive.
3. Enter `object_of` facts for the standard illustrations already in the graph (`t21_se_additions.py:77-81`).
4. Score against the yz20 gold set. The target is the chapter's 28 consequences parsed, with zero wrong.
5. For Tagrig, enter the two standard proofs as argument records, then the definitions of the three modes as rules. Test with yz21's debates.

### Seeding the first Madhyamaka module

Do the tenets module first. Madhyamaka debate is mostly "according to whom", and without frames every answer would be wrong for someone.

1. Fill the frames with the two truths, the modes of establishment (3.6) and the definition of a valid cognizer, per system, from one tenets text. Perhaps 150 facts.
2. Choose one textbook layer and one small topic: the object of negation, or the refutation of production from self.
3. Enter its reasonings as argument records and its debates as graphs.
4. Gold tests carry a context. The same consequence can have different gold answers under `prasangika` and `svatantrika`; that is the test that the frames work.

---

## 6. Points a geshe must confirm

Design decisions rest on these. Until confirmed they stay configurable or UNKNOWN.

1. **[VERIFY]** That the standpoint of the Collected Topics base is the Sautrāntika following reasoning for every base fact, and which facts are exceptions (the t20 material; the EPUB's commentary passages on other systems).
2. **[VERIFY]** Form and matter: equivalent in the EPUB's own system? Yongzin says equivalent (yz01). The engine answers "not equivalent" on closed-world grounds.
3. **[VERIFY]** Non-existent subjects. Is a rabbit's horn selfless? Can it be a similar example, as the Yongzin Tagrig passage says? Which predicates does each textbook grant it? This decides whether `engine.js:147` is replaced by facts or by a per-layer rule.
4. **[VERIFY]** Pervasions with an impossible antecedent: མེད་པ་ཡིན་ན… and རི་བོང་རྭ་ཡིན་ན…. The engine treats the two differently (`engine.js:350`).
5. **[VERIFY]** That every "X་མ་ཡིན་པ" taken as a subject is permanent and a negative phenomenon (`engine.js:133-139`), for example རྟག་པ་མ་ཡིན་པ; and whether each is a non-affirming or an affirming negative.
6. **[VERIFY]** That a class defined by a relation ("what is one with pot") is always permanent (`engine.js:127-130`).
7. **[VERIFY]** ཕན་ཚུན་སྤང་འགལ: the EPUB's definition (p0951) against the Ra-tö position it mentions. Which do Se and Yongzin follow?
8. **[VERIFY]** བདེན་གྲུབ in the Collected Topics frame. I expect "truly established" to be equivalent with functioning thing for the Sautrāntika following reasoning as Geluk tenets texts present it, which would make the base flag wrong in its own frame.
9. **[VERIFY]** Manifest and hidden phenomena as a disjoint pair (`t09_t13_middle.py:46`). In the Collected Topics presentation I know, hidden phenomenon is equivalent with existent and a pot is both; the disjoint reading belongs to another context.
10. **[VERIFY]** Whether "whatever is X is P" always licenses "X itself is P" (249 implicit qualities in the export; the brief's R8).
11. **[VERIFY]** The reading of ཡིན་པ་སྲིད་པ as "something is it" (`engine.js:296`).
12. **[VERIFY]** The tenet subdivisions that matter for debate, and the list of modes of establishment that Prāsaṅgika treats as equivalent and that Svātantrika separates (3.6).
13. **[VERIFY]** Per system: the definition of a valid cognizer (is newness required; is a subsequent cognizer valid), and whether self-cognition is accepted. These decide what a Lorig module may import into higher frames.
14. **[VERIFY]** Qualifiers: when "ultimately" must be supplied, and whether unqualified "exists" means "exists conventionally" in each frame.
15. **[VERIFY]** The three modes relative to the opponent: how the college's Tagrig text defines the flawless subject sought to be known (ཤེས་འདོད་ཆོས་ཅན་སྐྱོན་མེད), and so what the `for` field must record.
16. **[VERIFY]** Consequences: when a consequence implies a reverse proof; how the chosen Madhyamaka textbook treats reasons renowned to the other; the exact wording of each root reasoning and its sign type.
17. **[VERIFY]** The standard illustrations for the comparison facts in `f01_sample.py`, which I chose from the graph.
18. The open answer-convention items already listed in `docs/brief-gaps.md` (order of answers, "the pervasion is opposite", whether རྟགས་མ་གྲུབ is a denial, counterexample after མ་ཁྱབ).

---

## Appendix A: Stage A on main, and its verification

Files changed on main: `engine/build.py`, `eval/simulate.js` (1 line), `.gitignore`; new `engine/export_facts.py`, `engine/onto/frames.py`, `engine/onto/facts/f01_sample.py`, `eval/check_facts.js`. `engine/ontology.json` changes only by the new `prov.passages` on 31 terms. `engine/engine.js` and `site/index.html` are untouched.

| Check | Baseline | After Stage A |
|---|---|---|
| `build.py` output | 366 terms, 128 relations, 47 divisions, 19 pair abbreviations | same; `ontology.json` differs only by `prov.passages` on 31 terms |
| `engine/test.js` | all passed | all passed |
| `eval/validate.js` | V4 skipped, 0 V7 warnings, 362 draft, 0 errors | same |
| `score.js` EPUB | 449 / 208 / 162 / 41 / 1 / 4 | same |
| `score.js` Se | 847 / 213 / 158 / 39 / 4 / 12 | same |
| `score.js` Yongzin | 435 / 82 / 58 / 21 / 0 / 3 | same |
| `score_perv.js` | 325 / 88 / 29 / 56 / 1 / 2; counterexamples 7 parsed, 1 confirmed | same |
| `simulate.js 3000 1` | 3000 clean, 0 failed | 3000 clean, 0 failed; bot won 982, person won 474 on every run |
| `eval/check_facts.js` (new) | — | 1,065 facts, lossless for 4 stacks, 3 comparison facts and 1 non-pervasion checked, 0 errors |

Before A4 the simulator's win counts could not be reproduced: on unmodified main, three consecutive runs gave 1028 / 551, 1024 / 550 and 1031 / 547, because `pickCounter` uses `Math.random` when `D.rnd` is unset (`engine.js:698`). With A4 every run gives 982 / 474. The engine file is unchanged, so this is a change to the test harness only.

`check_facts.js` was itself tested: deleting one pervasion from `facts.json` and swapping one illustration produced five errors, as it should.

The checker also prints the review backlog: 249 implicit qualities, 28 facts whose frame is marked VERIFY, 82 of 113 definitions with no cited passage, and 1,061 facts whose source is a module name instead of a text.

To run the checks after a build: `python3 engine/build.py engine/ontology.json data/paragraphs.jsonl` (also writes `engine/facts.json`), then `node eval/check_facts.js engine/engine.js engine/ontology.json engine/facts.json`.

---

## Appendix B: cross-check of this review

These claims were re-checked against the code and the books before anything landed:

- **Closed-world accept:** re-measured with the review's script. 113 of the 378 correct gold answers rest on `engine.js:371` (EPUB 50 of 162, Se 44 of 158, Yongzin 19 of 58). One more Se answer rests on it and is wrong.
- **Definition citations:** before the fix, no term in `ontology.json` carried one. With the fix and the stricter match, 31 do.
- **Form and matter:** the EPUB's commentary (p0514) attributes the denial that form and matter are equivalent to the Vaibhāṣikas, and Yongzin's own system says གཟུགས་དང་བེམ་པོ་གཉིས་དོན་གཅིག (yz01). The engine's "not equivalent" comes from `compare()` (`engine.js:229-230`), not from any fact. Still **[VERIFY]**.
- **ཕན་ཚུན་སྤང་འགལ:** p0951 does say the Ra-tö Collected Topics and others give fire and water as the illustration, so `engine.js:184` is one textbook's position.
- **The pair key བ་ལང་ནག་སྒུར** (`t03_t08_relations.py:50`): it is a workaround for an extraction split in t07-R༦, where "བ་ལང་དཀར་ཟལ་དང་། བ་ལང་ནག་སྒུར་གཉིས" was cut at the shad. Those gold items have no label, so no score depends on it. The side effect is real: typed alone, the black ox is read as the pair. It belongs to the parser and was left for the courtyard work.
- **Yongzin Lorig and Tagrig:** yz20 (ཡུལ་ཡུལ་ཅན་དང་བློ་རིག) and yz21 (རྟགས་རིགས) are in `data/yz`, with 28 and 11 gold consequences; 1 and 0 parse today.

---

## Appendix C: B1, the fact-based core, and its shadow run

Built on 10 December 2026, after NT's go-ahead, and the courtyard runs on it since the same day (the end of this appendix). Nothing in `engine.js` or `ontology.json` changed.

**What it is.** `engine/core.js` has the `KB` API of `engine.js` but reads `engine/facts.json` (schema `facts/0.2`) instead of `ontology.json`:

- **Fact store and views.** A context is a tenet frame and a stack of textbook layers. The view is the facts that context sees, with each layer's assert and retract records applied in stack order. `frame: null`, the default, sees every frame, as `engine.js` does. A named frame sees itself, the schools it extends, and `logic`.
- **Rules as data, one closure.** `engine/onto/rules.py` holds 16 rules, exported into `facts.json`: 12 logic and reading rules, 4 closed-world defaults, and one answer policy, `A-thesis`, which is off unless a run switches it on. The closure chains them forward to a fixed point (semi-naive, with stratified negation). Each derived tuple keeps its rule and premises, so every answer traces back to fact ids: `kb.why(s, T)`, and `kb.trace()` inside `judge`. A rule with `mode: 'query'` runs on demand: L-excl, the exclusion rule, would otherwise store tens of thousands of tuples.
- **Three values, with the closed world named.** TRUE is derived, FALSE is derived negation, and anything else is UNKNOWN. The closed-world assumptions of `engine.js` are named defaults: `CW-exist`, `CW-accept`, `CW-distinct` and `CW-four`. Each is on for parity and can be switched off, for example `new KB(facts, {rules: {'CW-accept': false}})`. `kb.used` counts how often each one decided something. `rules.py` also lists, as `DOCTRINE`, the doctrinal positions still written as code (section 1.4), each with the method that holds it. B3 moves them into rules.
- **What it replaces and what it takes over.** It replaces how the knowledge is built and read: the term table, `anc`, `closure`, `members`, `exists`, `isTerm`, `causes`, `compare`, `pervades`, `evaluate`, `trace` and `addTerm`. A stated comparison now outranks the graph's guess, and a disagreement is noted. The parser, the wording, `relation`, `ofRel`, `meta`, `holds`, `judge` and the `Debate` class come from `engine.js` unchanged. They read the knowledge only through the replaced methods. **A change to one of the replaced methods in `engine.js` must be mirrored in `core.js`.** `eval/shadow.js` reports any change that is not.

**Shadow run** (`node eval/shadow.js`, written to `eval/results_shadow.txt`):

| Check | Result |
|---|---|
| Term table, indexes, and every node's tree and qualities with their chains, for 4 stacks | identical |
| "s is T" for every subject and term (241,454 pairs per stack, 4 stacks): value, chain, excluding pair, reason | identical |
| 1,500 random comparisons, and every cause query, per stack | identical |
| Gold consequences: EPUB, Se, Yongzin, rgd. Answer, reason, pervasion, thesis, counterexample, closed-world flag, and `judge` | identical: 162 / 158 / 58 / 4 correct |
| Commentary pervasions (base+epub, base+rgd): answer and counterexample | 88 of 88 identical |
| `engine/test.js` on the new core | all passed |
| `simulate.js`, 3,000 seeded rounds, every line printed | 15,262 lines identical; bot won 982, person won 474 |
| Derivations | 4,732 derived tuples; every leaf is a fact of the view |
| Build time | `engine.js` about 4 ms; `core.js` about 30 ms, because the closure runs up front; self-play runs slightly faster |

Any existing script runs on the new core with a preload: `node -r ./eval/use_core.js engine/test.js`, or `cd eval && LAYERS=base,se node -r ./use_core.js score.js ../engine/engine.js ../engine/ontology.json ./gold_se.json`.

**B2 preview** (measured on 10 December, before B2, against the old defaults). These are the gold scores (correct answers) with one default switched off, or with the closed-world accept replaced by the `A-thesis` policy.

| Off | EPUB | Se | Yongzin | rgd |
|---|---|---|---|---|
| (none) | 162 | 158 | 58 | 4 |
| `CW-accept` | 112 (+50 unknown) | 114 (+45 unknown; wrong 4 → 3) | 39 (+19 unknown) | 3 |
| `CW-distinct` | 161 | 157 | 58 | 4 |
| `CW-four` | 162 | 158 | 58 | 4 |
| all three | 111 | 113 (wrong 4 → 3) | 39 | 3 |
| `CW-accept`, with `A-thesis` on | 167 (unknown 41 → 36) | 164 (unknown 39 → 37) | 58 | 4 |

So the closed-world accept carries 114 correct answers, as measured in appendix B. The distinct-individuals default carries 2, and four-possibilities-from-one-witness carries none of the gold answers. Answering from the thesis does better than the closed world: when the reason is not refuted and the thesis is known to be true, the answer is འདོད, and the pervasion stays unknown unless a text states it. Over all four books that gives 393 correct, 95 unknown, 5 wrong and 15 noted, against 382, 102, 5 and 19 with the closed-world accept. Four of the noted cases now get the textbook's answer. In self-play it changes nothing a person would see: 3,000 seeded rounds (seeds 1 and 7) print the same lines, although the policy decides 73 times where `CW-accept` decided 22. To try it on any script: `RULES=CW-accept=off,A-thesis=on node -r ./eval/use_core.js ...`. The convention needs a geshe's confirmation ([VERIFY], Perdue 2014, ch. 23). A strict `sautrantika.reasoning` view drops the 12 facts tagged with the Madhyamaka frame and changes no EPUB answer.

**The courtyard on the new core.** At the courtyard thread's request, the page now loads `core.js` after `engine.js`, and `facts.json` instead of `ontology.json`. `facts.json` is committed, so the page can load it. Before the switch was published, the old and the new page were driven in headless Chromium with the same seeded randomness: three runs of 300 random moves (about 670 messages each), and the path where a person names an unknown example and picks its kind. The transcripts were identical, with no console errors. `simulate.js` gave identical output on both cores for seeds 1 and 7 (3,000 rounds each). The artifact publishes `index.html`, `engine.js`, `core.js`, `facts.json` and `debates.json`; `ontology.json` stays there only for pages opened before the switch.

**B2, done.** On 11 December 2026 NT chose to answer from the thesis. `CW-accept` is off and `A-thesis` is on in `rules.py`, and `engine.js` makes the same change in `evaluate`, so the shadow run still shows 0 differences. The gold scores are 167 / 164 / 58 / 4 correct (EPUB, Se, Yongzin, rgd) and 393 / 95 / 5 / 15 over all four books (correct, unknown, wrong, noted). Self-play prints the same lines as before (seeds 1 and 7, 3,000 rounds each). The shadow run now reports each default and policy switched away from its new value: `{rules: {'CW-accept': true, 'A-thesis': false}}` gives the old closed world back. One unit test changed with it: "a pillar and a pot are contradictory, because they are different" now gets འདོད, since the thesis is true, and `judge` still counts མ་ཁྱབ as correct. Four Se answers the book gives as འདོད in such cases now match. When the bot accepts a consequence whose pervasion is not known to hold, it says that it accepts because the thesis is true.

**Next.** B3, measured with `eval/shadow.js`.


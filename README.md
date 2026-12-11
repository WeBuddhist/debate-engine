# debate-engine

Knowledge base, reasoning engine and practice UI for Tibetan monastic debate on the Collected Topics (བསྡུས་གྲྭ), built from the textbook བསྡུས་པ་ཆེ་འབྲིང་ཆུང་གསུམ། (EPUB edition).

## Layout
- `data/`: faithful extraction of the book.
  - `paragraphs.jsonl`: every paragraph, with its topic id, section (refutation / own_system / dispelling_objections), style class and underlined spans.
  - `debates.jsonl`: the 191 numbered debates, each with the opponent's claim and typed moves (subject, consequence, reason, "if not established", and so on).
  - `definitions.jsonl`: the underlined definitions, with their definienda where detected.
  - `topics.json`: the 20 topics in small, middle and great tiers.
  - `text.md`: a readable full text.
- `scripts/`: rebuild `data/` from the EPUB (`toc.py`, then `extract.py`, then `build.py`).
- `engine/`: the reasoning engine and the knowledge graph.
  - `onto/t*.py` hold the curated ontology for all 20 topics. Every Tibetan label is its own term, and equivalents (དོན་གཅིག) share one extension. The files also hold is-a links, mutually exclusive divisions, explicit relations (cause and effect, harm, definition and definiendum) and pair abbreviations such as ཀ་བུམ or མེ་དུ.
  - `build.py` writes `ontology.json` and cites the paragraph where each definition is stated: `python3 engine/build.py engine/ontology.json data/paragraphs.jsonl`.
  - `engine.js` parses the book's phrasing into a small predicate language: plain terms, negation and double negation (ལས་ལོག་པ), pairs, ཁྱོད constructions, "X དང་ REL" (one, different, contradictory, related, equivalent and more), "X ཡི་ REL" (cause, effect, particular, generality, definition, definiendum, isolate), "possible to be" (ཡིན་པ་སྲིད་པ), common locus (གཞི་མཐུན), "any of the N" (གང་རུང) and relational classes as subjects. It evaluates "S ཆོས་ཅན། P ཡིན་པར་ཐལ། R ཡིན་པའི་ཕྱིར།" with three-valued logic and answers འདོད / རྟགས་མ་གྲུབ / མ་ཁྱབ, or "unknown". When the reason and thesis are true and no counterexample is known, it accepts and says so. It also runs a debate round: it presses counterexamples, proves reasons step by step, and tracks commitments (ཁས་བླངས་འགལ, ཁྱབ་པ་ཁས).
  - Tests: `node engine/test.js`.
- `data/se/`: a second textbook, Se Ngawang Tashi's Collected Topics (བསེ་བསྡུས་གྲྭ, OCR text). `scripts/se/extract_se.py` cleans the OCR, splits it into its 26 chapters, and splits each chapter into refutation, own-system and dispelling sections and their 381 debates. The output is `debates.jsonl`, `paragraphs.jsonl` and `chapters.json`, with root verses.
- `data/yz/`: a third textbook, Phurchok Jampa Gyatso's Yongzin Collected Topics (ཡོངས་འཛིན་བསྡུས་གྲྭ, Sera Jey Rigzod edition ZKA192002, PDF with a text layer). To rebuild it, run `pdftotext zka.pdf raw.txt && python3 scripts/yz_extract.py raw.txt data/yz`. That gives 21 chapters across the small, middle and great tiers, with 234 debates. `eval/gold.py` now resolves this book's abbreviated "དེ་ཆོས་ཅན། དེར་ཐལ། དེའི་ཕྱིར།" form.
- `data/msg/` and `data/msg2/`: definitions, illustrations and divisions from two OCR manuals by Mugé Samten (དམུ་དགེ་བསམ་གཏན), ཤེས་བྱའི་རྣམ་གྲངས་བློ་གསལ་རིགས་སྒོ and its longer ཤེས་བྱའི་རྣམ་གྲངས་བློ་གསལ་རིགས་མཛོད. They are explanations, not debate manuals, so they feed the ontology rather than the test set. `scripts/msg/extract_defs.py` pulls out "DEFINITION། X་ཀྱི་མཚན་ཉིད། མཚན་གཞི་ནི། …". `scripts/msg/to_onto.py` then generates `engine/onto/t22_msg_generated.py`:
  - a known term gets the definition as an alias;
  - a new term is placed under the genus that ends its definition (e.g. …སེམས་བྱུང → mental factor);
  - new illustrations become instances.
  Regenerate after editing the extractor, never by hand. The extractor keeps a reviewed skip list for entries that clash with the other books.
- `engine/onto/t21_se_additions.py`: terms, aliases and definitions taken from Se. Its `EXTRA` table adds aliases and parents to earlier terms, or removes them.
- `eval/`: scoring against both books (`gold.json` for the EPUB, `gold_se.json` for Se).
  - `gold.py` derives expected answers from the debates' own markers. A reason proved after མ་གྲུབ་ན is expected to be accepted, and so is a refutation after འདོད་ན. The opening consequence against an opponent's false pervasion expects མ་ཁྱབ, and an author's reply to an objection gives its answer directly.
  - `simulate.js` plays random agents on both sides (random pervasions and book consequences; answer styles random, deny-reason, deny-pervasion, stubborn; random counterexamples) and fails any round that throws, loops, repeats a line 3 times, proves a thing by itself or gets stuck: `node eval/simulate.js $PWD/engine/engine.js $PWD/engine/ontology.json 30000 1`.
  - `score.js` runs the engine on all of them: `cd eval && node score.js ../engine/engine.js ../engine/ontology.json ./gold.json` (add `wrong`, `unk` or `miss` to list cases). The latest run is in `results.txt`.
- `site/`: a one-column chat UI (serve the folder with any static server). It runs on the fact-based core: it loads `engine.js` (parser, wording, debate logic) and `core.js` with `facts.json`. Publish `index.html`, `engine.js`, `core.js`, `facts.json` and `debates.json` from `engine/` and `site/` (the `site/` copies of the engine files are links).

## Status
- `data/rgd/`: a fourth book, Thubten Gelek Gyatso's བསྡུས་གྲྭའི་སྤྱི་དོན་རིན་ཆེན་སྒྲོན་མེ (BDRC W17162, OCR txt). It is a commentary, not a debate manual, so `scripts/rgd/extract.py` takes its stated proofs (`eval/gold_rgd.json`) and the pervasions it affirms or denies with a counterexample (`eval/perv_rgd.json`, scored by `eval/score_perv.js`). Its denied pervasions are also positions the courtyard opponent can hold.

Textbook layers: `engine/onto/overlays/` holds one overlay per textbook (epub, se, rgd). An overlay changes the base only through override records with a source. Pick a stack with `new KB(onto, {layers: ['base','se']})`, or `LAYERS=base,se` for the scorers. Each book is scored with its own stack. `node eval/validate.js engine/engine.js engine/ontology.json` runs the brief's graph checks (V1–V8). `docs/brief-gaps.md` compares the build brief with what is built and lists the [VERIFY] items.

Toward other subjects (Lorig, Tagrig, Pramāṇa, Madhyamaka): `docs/architecture-review.md` reviews the data model and gives the plan. Its first step is in place. `build.py` also writes `engine/facts.json` (generated, and committed because the courtyard loads it; rebuild it whenever `onto/` changes): the same knowledge as one typed fact per record, each with its own tenet frame, textbook layer, source and review status. `engine/onto/frames.py` lists the tenet frames (the base is assumed to be Sautrāntika following reasoning, to be confirmed), and `engine/onto/facts/` holds typed facts the term modules cannot express, such as comparisons. `node eval/check_facts.js engine/engine.js engine/ontology.json engine/facts.json` checks that the export matches what the engine loads and runs the brief's V4 on the comparison facts. `eval/simulate.js` is seeded, so a run is reproducible.

The fact-based core (Stage B1 of the review): `engine/core.js` has the same `KB` API but reads only `engine/facts.json`. It builds a view for a tenet frame and a stack of textbook layers, runs the rules in `engine/onto/rules.py` to a fixed point, and keeps the derivation of each answer down to fact ids (`kb.why(s, T)`). The old engine's closed-world assumptions are named defaults (`CW-accept`, `CW-distinct`, `CW-four`, `CW-exist`), each switchable with `new KB(facts, {rules: {'CW-distinct': false}})`. Since B2 (NT's decision, 2026-12-11) a pervasion no text states is no longer assumed: `CW-accept` is off, and the `A-thesis` policy answers instead. When the reason is not refuted and the thesis is known to be true, the answer is འདོད, and the pervasion stays unknown ([VERIFY] the convention). `engine.js` does the same, so both cores still agree. `{rules: {'CW-accept': true, 'A-thesis': false}}` gives the closed world before B2. `node eval/shadow.js` compares it with `engine.js` on every term, every gold set, the unit tests and seeded self-play, and writes `eval/results_shadow.txt` (0 differences). Any script runs on it with a preload, for example `node -r ./eval/use_core.js engine/test.js`; add `RULES=CW-accept=off,A-thesis=on` in front to switch rules for that run. The courtyard runs on it since 2026-12-10. A change to a method that `core.js` replaces (listed at the top of appendix C of the review) has to be made in both files, then `node eval/shadow.js` has to show 0 differences.

Latest run (the three debate books, after B2):

| Book | Gold | Parsed | Right | Wrong | Noted | Unknown |
|---|---|---|---|---|---|---|
| EPUB (`gold.json`) | 449 | 208 | 167 | 1 | 4 | 36 |
| Se (`gold_se.json`) | 847 | 213 | 164 | 4 | 8 | 37 |
| Yongzin (`gold_yz.json`) | 435 | 82 | 58 | 0 | 3 | 21 |

"Noted" are cases listed in `eval/gold_notes.json`, which `score.js` counts apart from real errors. Each one has a reason. Some are gold-label artifacts, such as a consequence drawn from the opponent's own wrong acceptance, a ཁས་ལེན་སོང་ཚུལ item or a misparse. The others are places where the books disagree, and there the engine follows the EPUB:
- Se's own system on substance and isolate phenomena (se12), and Cha-pa's system (se11).
- Whether wind is "light" (Se says it is, se01-D1; the EPUB says it is not, t01-R9).

Coverage is strongest in the small and middle tiers. It is weakest in the great tier, where the subjects are themselves consequences and statements. To raise coverage, run `score.js ... miss` and add the missing terms and phrases to `onto/`.

One question was settled in Se's favour. Se treats དངོས་མེད and མ་བྱས་པ as "not a functioning thing", so a rabbit horn counts as one. The engine now reads those terms that way, and the EPUB score is unaffected.

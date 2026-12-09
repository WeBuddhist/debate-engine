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
- `engine/`: the reasoning engine and the seed ontology.
  - `ontology_src.py` holds the hand-curated terms, is-a links and mutually exclusive divisions. `build_ontology.py` writes `ontology.json` and cites each definition's paragraph.
  - `engine.js` evaluates "S ཆོས་ཅན། P ཡིན་པར་ཐལ། R ཡིན་པའི་ཕྱིར།" with three-valued logic and returns འདོད / རྟགས་མ་གྲུབ / མ་ཁྱབ, or "unknown". It never guesses. It also runs a debate: it finds counterexamples, presses wrong answers, and tracks each side's commitments (ཁས་བླངས་འགལ, ཁྱབ་པ་ཁས).
  - Tests: `node engine/test.js`. Book check: `node engine/bookcheck.js data/debates.jsonl`.
- `site/`: a static debate UI (open `site/index.html` from a local server).

## Status
The seed ontology has 89 terms, mostly from colours and established bases (t01, t02). Extending it topic by topic is the next step. Natural-language input through an LLM, mapped onto the engine's formal consequences, is planned. The engine will keep the final say on validity.

# Build brief v0.1 versus the engine (10 Dec 2026)

What the brief asks for, what is built (commit on main), and what is still open.

## Done in this pass

| Brief | Now |
|---|---|
| §1.10, §3.1, V6: base layer plus one overlay per textbook, overrides only explicit | `engine/onto/overlays/{epub,se,rgd}.py`. `new KB(onto, {layers: ['base','epub']})` picks a stack. Each override names its source. The first disputed point moved out of the base: whether lightness is an evolute and whether wind is light (EPUB t01-R9 vs Se se01-D1 and rgd). Each book's gold set is now scored with its own stack. |
| §3.1 V5: provenance on every fact | Every base term carries `prov {layer, source, status}`. All 358 are `draft`: none is geshe-reviewed. |
| §3.4 V1–V8 | `eval/validate.js` runs V1/V3 (no common locus for an exclusion), V2 (no counterexample to an is-a pervasion), V5, V6, V7 (label uniqueness), V8 (no instance under a computed category property) for each stack. 0 errors. V4 is skipped: comparison facts are not modelled yet. Fixing V7/V8 removed a duplicate "མངོན་སུམ" and 3 illustrations of "related/one" from the Mugé Samten import. |
| §4.3 textbook axis, all correct answers, answer policy | `kb.judge(q, answer)` returns every correct answer, a preferred one by a configurable `ANSWER_POLICY`, and the verdict. Adds "the pervasion is opposite" and, for two-part consequences, "why?". |
| §4.4 consistency axis | Each of your answers is logged with both verdicts. A contradiction is direct, or through a pervasion you hold (one step of R1). |
| §4.5 proof traces | `judge` returns the is-a chain behind the reason and thesis, the exclusion used, the counterexample, and the source of each step (an override shows as `se:se01-D1`). |
| §1.4 answers | ཅིའི་ཕྱིར and ཆོས་ཅན་སྐྱོན་ཅན are parsed and answered. ཁྱབ་པ་མ་བྱུང is accepted for མ་ཁྱབ. |
| §6 post-debate review | After each round the courtyard shows "Review this round": each answer, the textbook verdict and the consistency verdict. |
| §7.1 fixture colors-001 | In `engine/test.js`, plus tests for layers and for UNKNOWN passing through. |

## Already in place before

Three-valued logic. Gold debates from four books as the test suite (EPUB 162 right / 1 wrong, Se 158 / 4, Yongzin 58 / 0, rgd pervasions 30 / 0). Commitment store with ཁས་བླངས་འགལ། ཚར། Challenger moves S1 (counterexample to a false pervasion), S2 (contradict a false quality), S3 (chain), S4 (establish a denied reason). Bot as defender (opponent starts) that concedes when cornered. Self-play: `eval/simulate.js`, 0 failures in 200,000+ rounds.

## Still open (largest first)

1. **Closed-world acceptance.** The engine still says འདོད when the reason and thesis are true and no counterexample is known. The brief says this must be UNKNOWN. `judge` marks it in the trace (`closedWorld: true`), but the verdict still counts. The new core (`engine/core.js`) names it `CW-accept` and can switch it off per run: then 114 correct gold answers become unknown (EPUB 50, Se 44, Yongzin 19, rgd 1), and one wrong Se answer goes away (`eval/results_shadow.txt`). A third option keeps the UNKNOWN rule and loses no answers: answer from the thesis (`A-thesis` in `engine/onto/rules.py`, the policy `judge` already prefers). When the reason is not refuted and the thesis is known to be true, the answer is འདོད, and the pervasion stays unknown unless a text states it. With `CW-accept` off and `A-thesis` on, all four books give 393 correct, 95 unknown and 5 wrong, against 382, 102 and 5 today. The convention needs a geshe's confirmation ([VERIFY], Perdue 2014, ch. 23). **Decision for NT:** answer from the thesis, switch the closed world off alone (more "not covered yet" answers), or keep it as a flagged default.
2. **Typed facts.** The engine still reasons over is-a plus disjoint divisions. Since the architecture review (`docs/architecture-review.md`), `build.py` also exports every fact as a typed record with its own frame, layer and source (`engine/facts.json`), and `eval/check_facts.js` runs V4 on the first comparison facts (`engine/onto/facts/`). Stage B1, the fact-based core `engine/core.js`, now reads only these facts and the rules in `engine/onto/rules.py`. It runs in shadow with identical answers (`node eval/shadow.js`), and the courtyard still uses `engine.js`. S6 comparison drills are still missing.
3. **LLM layer (§5).** There is none. Parsing is rule-based Tibetan, and rendering uses templates. The no-sycophancy rule holds trivially, because no LLM decides anything.
4. **Commitment sidebar** (§6). There is a per-round review, but no live sidebar, and no root-thesis pin or claps. NT asked to keep the UI very simple, so this is left out on purpose.
5. **Shortest contradiction chain.** Only direct contradictions and one-step R1 contradictions are found, not the full closure (R2/R3 chains).
6. **Remaining Se disagreements** (substance/isolate phenomena, se11–12) are still notes in `eval/gold_notes.json`, not overrides. They need a geshe to say what each book holds.
7. **Geshe review workflow.** Every fact is `draft`.

## [VERIFY] items, left configurable or UNKNOWN

- The order of answers when more than one is correct (`ANSWER_POLICY`). The current default prefers འདོད when the thesis is true, then རྟགས་མ་གྲུབ, then "pervasion opposite", then མ་ཁྱབ.
- When "the pervasion is opposite" is used, and its Tibetan form. The code currently uses ཁྱབ་པ་ཕྱིན་ཅི་ལོག, and marks it correct when whatever is R is not P.
- Whether རྟགས་མ་གྲུབ commits the defender to "X is not R" or only withholds. The code treats it as a denial.
- Whether a counterexample must be given after མ་ཁྱབ. The courtyard asks མུ་ཅི་ཡོད after the second denial.
- How non-existent subjects (a rabbit's horn) behave, and when a "neither" example is needed.
- Whether division members are always instances of the whole (R8).
- Whether wind is light, and whether lightness is an evolute: now per overlay.
- The shapes list (round/square vs spherical), and the standard illustration for each colour.
- Which textbook is the v1 baseline. NT chose the EPUB, so the default stack is `base + epub`.

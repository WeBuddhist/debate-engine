"""Typed export of the knowledge graph (Stage A of the architecture review).

build.py calls write() after it has written ontology.json. Nothing here changes ontology.json or any answer of the engine.
The export states each piece of knowledge as one typed fact with its own provenance (frame, layer, source, status), in the
vocabulary of the build brief (section 3.1): pervasion, quality, mutually_inclusive, definition, exclusion, existence,
causal, harm, category_property, non_pervasion, comparison. Overlay overrides become assert / retract records on facts.

What the term modules say, and how it is read here:
  class  X with parent P     -> pervasion(X -> P), and quality(X, P) marked implicit (the engine reads the edge both ways)
  instance x with parent P   -> quality(x, P)
  alias / `same`             -> mutually_inclusive(X, label), basis 'alias' (the engine gives both one extension)
  definition                 -> definition(X_def, X)
  self_is                    -> quality(X, P), level 'category' (never inherited)
  nonexistent=True           -> existence(X, False)        (existence TRUE is a default in engine code, so it is not a fact)
  meta=...                   -> category_property(X, computed by engine code)
  DISJOINT group             -> exclusion(members)
  RELATIONS cause / harm     -> causal(cause, effect, mode) / harm(harmer, harmed)
"""
import json, os, glob, importlib.util


def _load(path):
    spec = importlib.util.spec_from_file_location(os.path.basename(path)[:-3], path)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


def write(out_path, here, terms, disjoint, relations, pairs, overlays, origin, cites=None):
    fr = _load(os.path.join(here, 'onto', 'frames.py'))
    ids = {t['id']: t for t in terms}
    facts = []

    def frame_of(*nodes):
        for n in nodes:
            if n in fr.TERM_FRAME_HINTS: return fr.TERM_FRAME_HINTS[n], 'VERIFY'
        if nodes and all(n in fr.LOGIC_MODULE_TERMS for n in nodes): return 'logic', 'VERIFY'
        return fr.DEFAULT_FRAME, 'assumed'

    def add(kind, body, source, nodes, **extra):
        frame, fstat = frame_of(*nodes)
        f = {'id': 'f%04d' % (len(facts) + 1), 'kind': kind}
        f.update(body)
        f['prov'] = {'frame': frame, 'frame_status': fstat, 'layer': 'base', 'source': source, 'status': 'draft'}
        f.update(extra); facts.append(f); return f

    # which module added each parent / alias through EXTRA (build.py has already merged them into the terms)
    extra_parent, extra_alias = {}, {}
    for k, v, src in origin['extra']:
        for p in v.get('parents', []): extra_parent.setdefault((k, p), src)
        for a in v.get('aliases', []): extra_alias.setdefault((k, a), src)

    nodes = []
    for t in terms:
        src = t['prov']['source']
        labels = [t['bo']] + [a for a in t.get('aliases', [])]
        node = {'id': t['id'], 'labels': {'bo': labels, 'en': [t['en']]}, 'hint': t.get('kind', 'class')}
        for k in ('fun',):
            if t.get(k): node[k] = True
        nodes.append(node)
        if t.get('same'):
            add('mutually_inclusive', {'a': t['same'], 'b': t['id'], 'basis': 'same'}, src, [t['id'], t['same']])
        for p in t.get('parents', []):
            psrc = extra_parent.get((t['id'], p), src)
            if t.get('kind') == 'instance':
                add('quality', {'subject': t['id'], 'pred': {'node': p, 'neg': False}}, psrc, [t['id'], p])
            else:
                add('pervasion', {'from': {'node': t['id'], 'neg': False}, 'to': {'node': p, 'neg': False}}, psrc, [t['id'], p])
                add('quality', {'subject': t['id'], 'pred': {'node': p, 'neg': False}, 'implicit': 'class-edge'}, psrc, [t['id'], p])
        for p in t.get('self_is', []):
            add('quality', {'subject': t['id'], 'pred': {'node': p, 'neg': False}, 'level': 'category'}, src, [t['id'], p])
        for a in t.get('aliases', []):
            add('mutually_inclusive', {'a': t['id'], 'b': {'label': a}, 'basis': 'alias'}, extra_alias.get((t['id'], a), src), [t['id']])
        if t.get('definition'):
            add('definition', {'definition': t['id'] + '_def', 'definiendum': t['id'], 'text': t['definition']}, src, [t['id']])
            nodes.append({'id': t['id'] + '_def', 'labels': {'bo': [t['definition']], 'en': ['definition of ' + t['en']]}, 'hint': 'definition'})
        if t.get('nonexistent'):
            add('existence', {'subject': t['id'], 'exists': False}, src, [t['id']])
        if t.get('meta'):
            add('category_property', {'node': t['id'], 'prop': t['meta'], 'computed_by': 'engine.js KB.prototype.meta'}, src, [t['id']])
    for g, src in zip(disjoint, origin['disjoint']):
        add('exclusion', {'members': list(g)}, src, list(g))
    for r, src in zip(relations, origin['relations']):       # generated definition relations come after these and are covered above
        if r[0] == 'cause': add('causal', {'cause': r[1], 'effect': r[2], 'mode': r[3] if len(r) > 3 else None}, src, r[1:3])
        elif r[0] == 'harm': add('harm', {'harmer': r[1], 'harmed': r[2]}, src, r[1:3])
    # definitions: the passage where each is stated, as build.py found it (same citations as ontology.json's prov.passages)
    for f in facts:
        if f['kind'] == 'definition' and (cites or {}).get(f['definiendum']):
            f['prov']['passages'] = cites[f['definiendum']]
    # typed facts the term modules cannot express (onto/facts/*.py)
    for path in sorted(glob.glob(os.path.join(here, 'onto', 'facts', '*.py'))):
        m = _load(path)
        for x in m.FACTS:
            x = dict(x); kind = x.pop('kind'); source = x.pop('source'); note = x.pop('note', None)
            refs = [v for v in (x.get('a'), x.get('b'), x.get('from'), x.get('to'), x.get('counterexample')) if isinstance(v, str)]
            refs += [v for v in (x.get('illustrations') or {}).values()]
            for n in refs: assert n in ids, ('typed fact names an unknown node', path, n)
            f = add(kind, x, source, refs, typed=True)
            if note: f['prov']['note'] = note
    # overlays: each override becomes assert / retract records on typed facts
    ov = []
    for layer, o in sorted(overlays.items()):
        for r in o['overrides']:
            base = {'layer': layer, 'source': o['source'] + ': ' + r['source'], 'loc': r['source'], 'status': 'draft'}
            if r.get('note'): base['note'] = r['note']
            kind_of = lambda p: ({'kind': 'quality', 'subject': r['term'], 'pred': {'node': p, 'neg': False}} if ids[r['term']].get('kind') == 'instance'
                                 else {'kind': 'pervasion', 'from': {'node': r['term'], 'neg': False}, 'to': {'node': p, 'neg': False}})
            for p in r.get('add_parents', []): ov.append({'op': 'assert', 'fact': kind_of(p), 'prov': base})
            for p in r.get('remove_parents', []): ov.append({'op': 'retract', 'fact': kind_of(p), 'prov': base})
            for a in r.get('add_aliases', []): ov.append({'op': 'assert', 'fact': {'kind': 'mutually_inclusive', 'a': r['term'], 'b': {'label': a}, 'basis': 'alias'}, 'prov': base})
            for a in r.get('remove_aliases', []): ov.append({'op': 'retract', 'fact': {'kind': 'mutually_inclusive', 'a': r['term'], 'b': {'label': a}, 'basis': 'alias'}, 'prov': base})
    lex = [{'label': k, 'members': v, 'source': origin['pairs'].get(k)} for k, v in pairs.items()]
    # rules as data (onto/rules.py): the closure engine/core.js runs, the closed-world defaults it can switch off,
    # and the doctrine still written as code (B3 moves it into the rules)
    ru = _load(os.path.join(here, 'onto', 'rules.py'))
    rules = [dict({'frame': 'logic', 'status': 'draft'}, **r) for r in ru.RULES]
    out = {'schema': 'facts/0.2', 'frames': fr.FRAMES, 'default_frame': fr.DEFAULT_FRAME, 'layers': fr.LAYERS,
           'nodes': nodes, 'facts': facts, 'overrides': ov, 'abbreviations': lex, 'rules': rules, 'doctrine': ru.DOCTRINE}
    with open(out_path, 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, indent=0)
    by = {}
    for f in facts: by[f['kind']] = by.get(f['kind'], 0) + 1
    return '%d nodes, %d facts (%s), %d override records, %d rules' % (len(nodes), len(facts), ', '.join('%s %d' % kv for kv in sorted(by.items())), len(ov), len(rules))

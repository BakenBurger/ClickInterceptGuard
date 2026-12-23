"""Stratified 7:3 pilot:test split of the 240 self-built pages (seed 2026).
Every template keeps 4 pilot variants; 8 templates (4 deceptive, 4 benign, spread over H/E/V)
get a 5th pilot variant, so pilot = 168 (80 deceptive, 88 benign) and test = 72 (34 deceptive, 38 benign).
Which variants go to pilot is drawn at random per template. Writes data/split73.json."""
import json, os, random, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = os.path.join(ROOT, 'results', '2-generated-pages')
pages = json.load(open(f'{R}/bench-cig-log-pilot.json'))['results'] + json.load(open(f'{R}/bench-cig-log-test.json'))['results']
tmpl = {}
for p in pages: tmpl[p['template']] = (p['type'], p['label'])
SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
OUT = sys.argv[2] if len(sys.argv) > 2 else "data/split73.json"
rng = random.Random(SEED)
extra = []
for lab in (1, 0):
    # round-robin over types so the extra pilot pages are spread over H, E, V
    by = {m: sorted(t for t, (ty, l) in tmpl.items() if l == lab and ty == m) for m in 'HEV'}
    for m in by: rng.shuffle(by[m])
    order = ['H', 'E', 'V', 'H'] if lab == 1 else ['E', 'V', 'H', 'E']
    for m in order: extra.append(by[m].pop())
split = {}
for t in sorted(tmpl):
    k = 5 if t in extra else 4
    vs = list(range(6)); rng.shuffle(vs)
    for v in range(6): split[f'{t}-v{v}'] = 'pilot' if v in vs[:k] else 'test'
json.dump({"seed": SEED, 'extra_pilot_templates': extra, 'split': split}, open(os.path.join(ROOT, OUT), "w"), indent=1)
from collections import Counter
print(Counter((split[p['id']], p['label']) for p in pages), Counter((split[p['id']], p['type'], p['label']) for p in pages))
print('extra', extra)

"""Merge extra run files (e.g. results/new-<mode>-*.json) into results/bench-<mode>-<split>.json, replacing by page id."""
import json, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RES = os.path.join(ROOT, 'results')
mode, extras = sys.argv[1], sys.argv[2:]
for split in ('pilot', 'test'):
    p = os.path.join(RES, f'bench-{mode}-{split}.json')
    base = json.load(open(p)) if os.path.exists(p) else {'mode': mode, 'split': split, 'results': []}
    by = {r['id']: r for r in base['results']}
    for e in extras:
        for r in json.load(open(e))['results']:
            if r['split'] == split: by[r['id']] = r
    if not by: continue
    base['results'] = sorted(by.values(), key=lambda r: r['id'])
    json.dump(base, open(p, 'w'), indent=1)
    print(mode, split, len(base['results']))

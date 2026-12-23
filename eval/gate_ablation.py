# IN SIMPLE WORDS: this script answers "what do the GATES do, and what do the WEIGHTS do?"
#   gate   = a condition that must be true before a click is scored at all
#            E: the pop-up / redirect must leave the website (and not be a blank pop-up)
#            V: the top layer must be one the user cannot see
#   weight = how much each indicator counts in the score, once a click is scored
# It switches the E and V gates off and on, and counts the hijacks caught and the false alarms.
# It does NOT open a browser. It reads the indicators TruthClick already logged on the 240 generated pages.
#
# HOW TO RUN (in the prototype folder, takes about 1 minute):
#   python eval/gate_ablation.py
# Needs Python 3 and numpy (pip install numpy). It never changes config.json or the extension.
#
# Tables it prints:
#   1. With and without the gates (the main result)
#   2. Why E and V keep only one weight
#   3. Is 0-3 a good range for the weights?
# The same tables are saved in results/1-weights-and-gates/GATE-ABLATION.md and gate-ablation.json.
#
# Two things it cannot switch off:
#   - H needs a changed link. If the link did not change, there is nothing to score.
#   - V's second gate (the layer must cover something clickable) is only in extension/hook.js, not in the grid search.
"""Gate ablation on the 7:3 split, using the logged indicators and the unchanged grid search of calibrate.py."""
import itertools, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import calibrate as C

OUT = os.path.join(C.ROOT, 'results', '1-weights-and-gates')
MODULES = list(C.FEATS)


def read(*path):
    with open(os.path.join(C.ROOT, *path), encoding='utf-8') as f:
        return json.load(f)


# Load the 240 logged pages and divide them 168 : 72 in the same way as the report.
split = read('data', 'split73.json')['split']
pages = C.load('pilot') + C.load('test')
train = [p for p in pages if split[p['id']] == 'pilot']
valid = [p for p in pages if split[p['id']] == 'test']


# Version "gates only": a page is flagged as soon as one click passes a gate. No score is used.
def gates_only(data):
    flagged = np.zeros(len(data), bool)
    for m in MODULES:
        flagged |= np.array([len(rows) > 0 for rows in C.event_matrix(data, m)])
    return C.metrics(flagged, [p['label'] for p in data])


# Run the grid search for H, E and V on the training pages.
def tune(grid=(0, 1, 2, 3)):
    spec = {}
    for m in MODULES:
        best = C.grid_search(train, m, weight_grid=grid)
        spec[m] = {'w': best[1], 'act': best[2], 'warn': 0.3}
    return C.to_cfg(spec)


def score(data, cfg):
    return C.overall(data, cfg)[0]['all']


# Which weight sets reach the best training F1 for one module? Returns how many tie, how many were tried,
# and the smallest number of indicators that is enough to reach it.
def ties(m):
    idx, y = C.module_target(train, m)
    all_rows = C.event_matrix(train, m)
    rows = [all_rows[i] for i in idx]
    found = []
    for w in itertools.product((0, 1, 2, 3), repeat=len(C.FEATS[m])):
        if sum(w) == 0:
            continue
        s = C.page_scores(rows, w)
        tried = [C.metrics(s >= t - 1e-9, y) for t in C.TAUS]
        f1 = max([r['f1'] for r in tried if r['fpr'] <= C.FPR_CAP], default=0.0)
        found.append((f1, sum(1 for v in w if v)))
    top = max(f for f, _ in found)
    winners = [n for f, n in found if f == top]
    return {'best_training_f1': top, 'tied': len(winners), 'tried': len(found), 'fewest_indicators': min(winners)}


def weights_text(cfg, m):
    return ', '.join(f'{k} {v}' for k, v in cfg[m]['w'].items() if v)


def row(name, r):
    return f"| {name} | {r['tp']}/{r['tp'] + r['fn']} | {r['fp']}/{r['fp'] + r['tn']} | {r['f1']:.3f} | {100 * r['fpr']:.1f}% |"


def main():
    print('Working... this takes about 1 minute.', flush=True)
    current = read('results', '1-weights-and-gates', 'config.json')
    res = {'training_pages': len(train), 'validation_pages': len(valid), 'versions': {}, 'single_weight': {}, 'weight_range': {}}

    def add(name, train_r, valid_r):
        res['versions'][name] = {'training': train_r, 'validation': valid_r}

    C.E_GATE = True   # this one switch in calibrate.py controls both the E gate and the V gate
    add('Gates and weights (current TruthClick)', score(train, current), score(valid, current))
    add('Gates only, no weights', gates_only(train), gates_only(valid))
    tuned_on = tune()
    ties_on = {m: ties(m) for m in ('E', 'V')}

    C.E_GATE = False
    add('Weights only, same weights', score(train, current), score(valid, current))
    tuned_off = tune()
    add('Weights only, tuned again without gates', score(train, tuned_off), score(valid, tuned_off))
    ties_off = {m: ties(m) for m in ('E', 'V')}
    C.E_GATE = True

    for m in ('E', 'V'):
        res['single_weight'][m] = {
            'with_gate': {'weights': tuned_on[m], **ties_on[m]},
            'without_gate': {'weights': tuned_off[m], **ties_off[m]},
        }
    for top in (1, 2, 3, 4):
        cfg = tuned_on if top == 3 else tune(tuple(range(top + 1)))
        res['weight_range'][f'0 to {top}'] = {'weights': cfg, 'training': score(train, cfg), 'validation': score(valid, cfg)}

    out = ['# With and without the gates', '',
           f'Made by `python eval/gate_ablation.py` from the logged indicators ({len(train)} training pages, {len(valid)} validation pages).', '']
    for part in ('validation', 'training'):
        out += [f'## 1. Detection on the {part} pages', '', '| Version | Hijacks caught | False alarms | F1 | FPR |', '|---|---|---|---|---|']
        out += [row(name, r[part]) for name, r in res['versions'].items()] + ['']
    out += ['## 2. Why E and V keep only one weight (training pages)', '',
            '| Module | Gate | Weights chosen | Weight sets tied for best F1 | Fewest indicators needed |', '|---|---|---|---|---|']
    for m in ('E', 'V'):
        for key, label in (('with_gate', 'on'), ('without_gate', 'off')):
            t = res['single_weight'][m][key]
            chosen = weights_text({m: t['weights']}, m)
            out.append(f"| {m} | {label} | {chosen} | {t['tied']} of {t['tried']} | {t['fewest_indicators']} |")
    out += ['', '## 3. Range of the weights (gates on)', '',
            '| Range | Training F1 | Validation F1 | Validation false alarms | H weights chosen |', '|---|---|---|---|---|']
    for name, r in res['weight_range'].items():
        v = r['validation']
        out.append(f"| {name} | {r['training']['f1']:.3f} | {v['f1']:.3f} | {v['fp']}/{v['fp'] + v['tn']} | {list(r['weights']['H']['w'].values())} |")
    text = '\n'.join(out) + '\n'

    with open(os.path.join(OUT, 'gate-ablation.json'), 'w', encoding='utf-8') as f:
        json.dump(res, f, indent=1)
    with open(os.path.join(OUT, 'GATE-ABLATION.md'), 'w', encoding='utf-8') as f:
        f.write(text)
    print('\n' + text)
    print('Saved: results/1-weights-and-gates/GATE-ABLATION.md and results/1-weights-and-gates/gate-ablation.json')


if __name__ == '__main__':
    main()

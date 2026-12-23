# IN SIMPLE WORDS (grid search):
# TruthClick gives each indicator a weight (0, 1, 2 or 3). Which weights are best? This script simply TRIES
# EVERY COMBINATION. For the H module that is 4^7 = 16,384 combinations, and for each one it also tries every
# threshold from 0.30 to 0.95 in steps of 0.05. For each try it checks, on the TRAINING pages ("pilot"),
# which pages would be blocked, and computes F1. It keeps the combination with the best F1 that has at most
# 5 % false alarms (FPR <= 5 %). The winners are saved to config.json; extension/config.js uses the same numbers.
# It then measures the chosen settings on the VALIDATION pages ("test") and also runs:
#   - ablation: equal weights / only the single strongest indicator, to show weighting helps;
#   - leave-one-out: drop one indicator at a time, to show each one matters;
#   - sensitivity: how F1 changes if the 'act' threshold is moved.
# (The 7:3 split run uses eval/calibrate_split.py, which runs this same file on the 168/72 split.)
"""Calibrate per-module weights and thresholds on the PILOT split, then evaluate variants on the TEST split.

Input : feature logs from the extension in log-only mode (results/2-generated-pages/bench-cig-log-pilot.json, ...-test.json)
Output: results/1-weights-and-gates/config.json (when run through calibrate_split.py; frozen weights + tau_warn / tau_act, loaded by the extension)
        results/1-weights-and-gates/calibration.json (grid-search details, ablation and sensitivity on the test split)

Score of one event for module m:  S = sum_i w_i x_i / sum_i w_i  (x_i in {0,1}, w_i in {0,1,2,3}).
Score of a page for module m   :  max over that module's events on the page.
A page is flagged when S_m >= tau_act(m) for any module m.
Grid search: maximise F1 on the pilot pages subject to FPR <= 5 %; ties broken by larger score margin,
then more indicators in use, then tau closest to the middle of the margin.
"""
import itertools, json, sys, os
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'results', '2-generated-pages')
FEATS = {
    'H': ['href_changed', 'cross_site', 'third_party_writer', 'post_load', 'click_time', 'wraps_original', 'element_swap'],
    'E': ['third_party', 'cross_site_target', 'broad_scope', 'suppresses_default', 'new_window', 'deferred'],
    'V': ['low_opacity', 'no_visible_content', 'covers_interactive', 'cross_site_action', 'positioned_on_top', 'third_party_inserted'],
}
TAUS = np.round(np.arange(0.30, 0.951, 0.05), 2)
FPR_CAP = 0.05


# Read TruthClick's logged indicators for every page of one split (made by run-bench.mjs --mode cig-log).
def load(split):
    d = json.load(open(os.path.join(RES, f'bench-cig-log-{split}.json')))
    return d['results']


E_GATE = '--no-egate' not in sys.argv


# site: website of a URL (last two parts of the host name), used by the gate below.
def site(u):
    from urllib.parse import urlparse
    h = (urlparse(u).hostname or '') if u else ''
    return '.'.join(h.split('.')[-2:])


def e_gated(e):
    """v2 gate (mirrors hook.js): skip blank pop-ups and same-site navigations."""
    t = e.get('target') or ''
    return (not t) or t.startswith('about:blank') or t.startswith('javascript:') or site(t) == site(e.get('page', ''))


# For each page: a table with one row per event of module m and one column per indicator (0 or 1).
def event_matrix(results, m):
    """Per page: matrix of feature vectors of module m events (H events with no href change are dropped)."""
    out = []
    for r in results:
        ev = [e for e in r['cig'] if e['module'] == m and not (m == 'E' and E_GATE and e_gated(e))
              and not (m == 'V' and E_GATE and not e['features']['low_opacity'] and not e['features']['no_visible_content'])]
        X = [[e['features'][f] for f in FEATS[m]] for e in ev]
        if m == 'H':
            X = [x for x in X if x[0] == 1]
        out.append(np.array(X, dtype=float).reshape(-1, len(FEATS[m])))
    return out


# page_scores: score of each page with weights w = the HIGHEST event score on that page (same formula as hook.js).
def page_scores(mats, w):
    w = np.asarray(w, dtype=float)
    den = w.sum()
    if den == 0:
        return np.zeros(len(mats))
    return np.array([(M @ w / den).max() if len(M) else 0.0 for M in mats])


# metrics: compare predictions with the true labels -> TP, FP, FN, TN, precision, recall, F1, FPR, FNR, accuracy.
def metrics(pred, y):
    pred = np.asarray(pred, bool); y = np.asarray(y, bool)
    tp = int((pred & y).sum()); fp = int((pred & ~y).sum()); fn = int((~pred & y).sum()); tn = int((~pred & ~y).sum())
    p = tp / (tp + fp) if tp + fp else 0.0
    r = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * p * r / (p + r) if p + r else 0.0
    fpr = fp / (fp + tn) if fp + tn else 0.0
    acc = (tp + tn) / max(1, len(y))
    return dict(tp=tp, fp=fp, fn=fn, tn=tn, precision=round(p, 4), recall=round(r, 4), f1=round(f1, 4), fpr=round(fpr, 4), fnr=round(1 - r, 4) if tp + fn else 0.0, accuracy=round(acc, 4))


def module_target(results, m):
    """Pages relevant to module m: its own deceptive pages (positives) and every benign page (negatives)."""
    idx = [i for i, r in enumerate(results) if (r['label'] == 1 and r['type'] == m) or r['label'] == 0]
    y = np.array([results[i]['label'] for i in idx])
    return idx, y


# grid_search: the loop over every weight combination and every threshold described at the top of this file.
def grid_search(results, m, weight_grid=(0, 1, 2, 3), fixed=None):
    mats_all = event_matrix(results, m)
    idx, y = module_target(results, m)
    mats = [mats_all[i] for i in idx]
    best = None
    combos = [fixed] if fixed is not None else itertools.product(weight_grid, repeat=len(FEATS[m]))
    for w in combos:
        if sum(w) == 0:
            continue
        s = page_scores(mats, w)
        for t in TAUS:
            pred = s >= t - 1e-9
            mt = metrics(pred, y)
            if mt['fpr'] > FPR_CAP:
                continue
            pos = s[y == 1]; neg = s[y == 0]
            lo = neg.max() if len(neg) else 0.0
            hi = pos[pos >= t].min() if (pos >= t).any() else lo
            margin = hi - lo
            # prefer: best F1, then widest score gap (to 0.1) between deceptive and benign pages, then more indicators
            # in use (no single indicator decides alone, so one evasion cannot drop the score below tau),
            # then tau nearest the middle of the gap
            nnz = sum(1 for v in w if v > 0)
            key = (mt['f1'], round(margin, 1), nnz, round(margin, 3), -abs(t - (lo + hi) / 2))
            if best is None or key > best[0]:
                best = (key, list(w), float(t), mt)
    return best


# warn_threshold: pick the lower 'warn' level: the highest threshold below 'act' that still catches every deceptive page, with FPR <= 20 %.
def warn_threshold(results, m, w, act):
    mats_all = event_matrix(results, m)
    idx, y = module_target(results, m)
    s = page_scores([mats_all[i] for i in idx], w)
    cands = [t for t in TAUS if t < act - 1e-9]
    for t in sorted(cands, reverse=True):
        mt = metrics(s >= t - 1e-9, y)
        if mt['recall'] >= 0.999 and mt['fpr'] <= 0.20:
            return float(t)
    return float(round(max(0.3, act - 0.15), 2))


# overall: apply all three modules with given settings; a page is flagged if ANY module reaches its 'act' level.
def overall(results, cfg):
    cfg = {k: v for k, v in cfg.items() if k in FEATS}
    y = np.array([r['label'] for r in results])
    flagged = np.zeros(len(results), bool)
    per_mod = {}
    for m in FEATS:
        w = [cfg[m]['w'][f] for f in FEATS[m]]
        s = page_scores(event_matrix(results, m), w)
        per_mod[m] = s
        flagged |= s >= cfg[m]['act'] - 1e-9
    res = {'all': metrics(flagged, y)}
    for m in FEATS:
        sel = np.array([r['type'] == m for r in results])
        res[m] = metrics(flagged[sel], y[sel])
    # AUC on the overall score = max over modules of S_m / tau_act(m) (rank-based)
    sc = np.max(np.vstack([per_mod[m] / cfg[m]['act'] for m in FEATS]), axis=0)
    pos, neg = sc[y == 1], sc[y == 0]
    auc = float(np.mean([(p > n) + 0.5 * (p == n) for p in pos for n in neg])) if len(pos) and len(neg) else None
    res['all']['auc'] = round(auc, 4) if auc is not None else None
    return res, flagged


# to_cfg: put weights and thresholds into the format of config.json / extension/config.js.
def to_cfg(spec):
    return {m: {'w': dict(zip(FEATS[m], spec[m]['w'])), 'warn': spec[m]['warn'], 'act': spec[m]['act']} for m in FEATS}


# main: run the grid search for H, E and V on the pilot pages, save config.json, then evaluate on the test pages.
def main():
    pilot = load('pilot')
    out = {'fpr_cap': FPR_CAP, 'tau_grid': TAUS.tolist(), 'pilot_pages': len(pilot), 'modules': {}}
    spec_w, spec_eq = {}, {}
    for m in FEATS:
        b = grid_search(pilot, m)
        act = b[2]
        spec_w[m] = {'w': b[1], 'act': act, 'warn': warn_threshold(pilot, m, b[1], act)}
        be = grid_search(pilot, m, fixed=tuple([1] * len(FEATS[m])))
        spec_eq[m] = {'w': [1] * len(FEATS[m]), 'act': be[2] if be else 0.5, 'warn': 0.3}
        out['modules'][m] = {'features': FEATS[m], 'weights': b[1], 'tau_act': act, 'tau_warn': spec_w[m]['warn'], 'pilot_metrics': b[3],
                             'equal_weights_tau_act': spec_eq[m]['act'], 'equal_weights_pilot_metrics': be[3] if be else None}
        print(m, 'weights', dict(zip(FEATS[m], b[1])), 'tau_act', act, 'tau_warn', spec_w[m]['warn'], 'pilot', b[3])
    cfg = to_cfg(spec_w)
    cfg['eGate'] = E_GATE
    cfg['vGate'] = E_GATE
    json.dump(cfg, open(os.path.join(RES, 'config.json'), 'w'), indent=1)
    json.dump(to_cfg(spec_eq), open(os.path.join(RES, 'config-equal.json'), 'w'), indent=1)
    out['pilot_overall'] = overall(pilot, cfg)[0]

    test_path = os.path.join(RES, 'bench-cig-log-test.json')
    if os.path.exists(test_path):
        test = load('test')
        abl = {}
        abl['weighted (calibrated)'] = overall(test, cfg)[0]
        abl['equal weights'] = overall(test, to_cfg(spec_eq))[0]
        # strongest single indicator per module (chosen on pilot)
        single = {}
        for m in FEATS:
            bestf = None
            for i, f in enumerate(FEATS[m]):
                w = [0] * len(FEATS[m]); w[i] = 1
                b = grid_search(pilot, m, fixed=tuple(w))
                if b and (bestf is None or b[0] > bestf[0]):
                    bestf = (b[0], f, w, b[2])
            single[m] = {'w': bestf[2], 'act': bestf[3], 'warn': 0.3, 'feature': bestf[1]}
        abl['single strongest indicator (' + ', '.join(f"{m}:{single[m]['feature']}" for m in FEATS) + ')'] = overall(test, to_cfg(single))[0]
        # leave-one-feature-out (re-tuned on pilot)
        loo = {}
        for m in FEATS:
            for i, f in enumerate(FEATS[m]):
                best = None
                for w in itertools.product((0, 1, 2, 3), repeat=len(FEATS[m]) - 1):
                    pass
                wl = list(spec_w[m]['w']); wl[i] = 0
                b = grid_search(pilot, m, fixed=tuple(wl))
                spec = dict(spec_w); spec[m] = {'w': wl, 'act': b[2] if b else spec_w[m]['act'], 'warn': spec_w[m]['warn']}
                loo[f'{m} without {f}'] = overall(test, to_cfg(spec))[0]['all']
        out['test_ablation'] = abl
        out['test_leave_one_out'] = loo
        # sensitivity of F1/FPR to tau_act (same tau for all modules, calibrated weights)
        sens = []
        for t in np.round(np.arange(0.5, 0.951, 0.05), 2):
            spec = {m: {'w': spec_w[m]['w'], 'act': float(t), 'warn': 0.3} for m in FEATS}
            mt = overall(test, to_cfg(spec))[0]['all']
            sens.append({'tau_act': float(t), 'f1': mt['f1'], 'fpr': mt['fpr'], 'precision': mt['precision'], 'recall': mt['recall']})
        out['test_sensitivity'] = sens
        for k, v in abl.items():
            print('TEST', k, v['all'])
    json.dump(out, open(os.path.join(RES, 'calibration.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()

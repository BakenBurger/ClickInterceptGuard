"""Builds the Results tables and figures from the measured JSON files in results/."""
import json, os, glob, statistics as st
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'results')
TOOLS = [('none', 'No extension'), ('cig', 'Click Intent Guard (proposed, v2)'), ('cig-v1', 'Click Intent Guard v1'), ('ubol', 'uBlock Origin Lite'),
         ('popupguard', 'PopupGuard'), ('popupstrict', 'Popup Blocker (strict)'), ('redirectblocker-on', 'Redirect Blocker (switched on)'),
         ('redirectshield-on', 'Redirect Shield (switched on)')]
TYPES = {'H': 'Hyperlink', 'E': 'Event-handler', 'V': 'Transparent overlay'}
BLUE, ORANGE, AQUA, GREY = '#257de0', '#f47230', '#00b894', '#9c9c9c'


def load(mode):
    p = os.path.join(RES, f'bench-{mode}-test.json')
    return json.load(open(p))['results'] if os.path.exists(p) else None


def pct(a, b):
    return 100.0 * a / b if b else float('nan')


def conf(pred, y):
    pred = np.array(pred, bool); y = np.array(y, bool)
    tp = int((pred & y).sum()); fp = int((pred & ~y).sum()); fn = int((~pred & y).sum()); tn = int((~pred & ~y).sum())
    p = tp / (tp + fp) if tp + fp else 0; r = tp / (tp + fn) if tp + fn else 0
    f1 = 2 * p * r / (p + r) if p + r else 0
    return dict(TP=tp, FP=fp, FN=fn, TN=tn, Precision=p, Recall=r, F1=f1, FPR=fp / (fp + tn) if fp + tn else 0,
                FNR=fn / (fn + tp) if fn + tp else 0, Accuracy=(tp + tn) / max(1, len(y)))


def outcome(rs):
    rs = [r for r in rs if not (r.get('error') or '').startswith('timeout')]
    d = [r for r in rs if r['label'] == 1]; b = [r for r in rs if r['label'] == 0]
    return dict(n_dec=len(d), n_ben=len(b),
                block=pct(sum(not r['adReached'] for r in d), len(d)),
                restore=pct(sum((not r['adReached']) and r['intended'] for r in d), len(d)),
                breakage=pct(sum(not r['intended'] for r in b), len(b)),
                errors=sum(1 for r in rs if r['error']))


def main():
    md = []
    data = {k: load(k) for k, _ in TOOLS}
    base = data['none']
    md.append('# Results (measured)\n')
    md.append('All numbers below were produced by the scripts in `eval/` on the self-built benchmark (test split only) '
              'and on Tranco top sites. Nothing is estimated. The benchmark is small and self-built, so the results show '
              'that the prototype works on known technique families; they are not a measurement of real-world prevalence.\n')

    # dataset table
    from collections import Counter
    allp = os.path.join(RES, 'bench-cig-log-pilot.json')
    pilot = json.load(open(allp))['results'] if os.path.exists(allp) else []
    md.append('## Dataset\n')
    md.append('| Part | Hyperlink (H) | Event-handler (E) | Overlay (V) | Total |\n|---|---|---|---|---|')
    for name, rs in [('Pilot split, deceptive', [r for r in pilot if r['label'] == 1]), ('Pilot split, benign twins', [r for r in pilot if r['label'] == 0]),
                     ('Test split, deceptive', [r for r in base if r['label'] == 1]), ('Test split, benign twins', [r for r in base if r['label'] == 0])]:
        c = Counter(r['type'] for r in rs)
        md.append(f"| {name} | {c['H']} | {c['E']} | {c['V']} | {len(rs)} |")
    for lab, pat in [('Tranco top sites, v1 run (legitimate)', os.path.join(RES, 'v1', 'realsites-*.json')), ('Tranco top sites, v2 fresh held-out (legitimate)', os.path.join(RES, 'realsites-v2-heldout*.json'))]:
        ok = [x for f in glob.glob(pat) for x in json.load(open(f))['sites'] if x.get('ok')]
        if ok:
            md.append(f"| {lab} | - | - | - | {len(ok)} sites, {sum(len(x['clicks']) for x in ok)} link clicks |")
    md.append('')

    # comparison table
    md.append('## Comparison on the test split (same pages, same browser, same scripted clicks)\n')
    md.append('Block success = deceptive pages where the unwanted (ad) page was never reached. Restoration success = deceptive pages where '
              'the user also reached what they clicked on (intended page or action). Breakage = benign pages where the intended result was not reached.\n')
    md.append('| Tool | Block success | Restoration success | Breakage (benign) | H block / restore | E block / restore | V block / restore |\n|---|---|---|---|---|---|---|')
    rows = []
    for k, name in TOOLS:
        rs = data[k]
        if not rs:
            continue
        o = outcome(rs)
        per = {t: outcome([r for r in rs if r['type'] == t]) for t in TYPES}
        rows.append((name, o, per))
        md.append(f"| {name} | {o['block']:.1f}% | {o['restore']:.1f}% | {o['breakage']:.1f}% | " +
                  ' | '.join(f"{per[t]['block']:.0f}% / {per[t]['restore']:.0f}%" for t in TYPES) + ' |')
    md.append(f"\nPages: {rows[0][1]['n_dec']} deceptive, {rows[0][1]['n_ben']} benign (test split).\n")

    # detection metrics for CIG
    cig = data['cig']
    cal = json.load(open(os.path.join(RES, 'calibration.json')))
    if cig:
        md.append('## Detection accuracy of Click Intent Guard v2 (test split, live run, calibrated weights)\n')
        md.append('A page counts as detected when any module reached the neutralise threshold (tau_act).\n')
        md.append('| Type | TP | FP | FN | TN | Precision | Recall | F1 | FPR | FNR | Accuracy |\n|---|---|---|---|---|---|---|---|---|---|---|')
        for t in list(TYPES) + ['all']:
            rs = cig if t == 'all' else [r for r in cig if r['type'] == t]
            m = conf([r['cigNeutralise'] for r in rs], [r['label'] == 1 for r in rs])
            md.append(f"| {TYPES.get(t, 'All types')} | {m['TP']} | {m['FP']} | {m['FN']} | {m['TN']} | {m['Precision']:.3f} | {m['Recall']:.3f} | {m['F1']:.3f} | {m['FPR']:.3f} | {m['FNR']:.3f} | {m['Accuracy']:.3f} |")
        warn = sum(1 for r in cig if r['label'] == 0 and r['cigWarn'] and not r['cigNeutralise'])
        md.append(f"\nBenign test pages that only got a warning (no blocking): {warn}.")
        if cal.get('test_ablation'):
            auc = cal['test_ablation']['weighted (calibrated)']['all'].get('auc')
            md.append(f"ROC AUC of the page score (offline, from the log-only run on the same test pages): {auc}.\n")
        fails = [r for r in cig if (r['label'] == 1 and not r['cigNeutralise']) or (r['label'] == 0 and r['cigNeutralise'])]
        if fails:
            md.append('Errors (for the discussion):\n')
            for r in fails:
                md.append(f"- {r['id']} ({'missed deceptive page' if r['label'] else 'false positive on benign page'})")
            md.append('')

    # calibration
    md.append('## Calibrated weights and thresholds (fitted on the pilot split only)\n')
    md.append(f"Grid search over w_i in {{0,1,2,3}} and tau_act in {cal['tau_grid'][0]}..{cal['tau_grid'][-1]}, maximising F1 with FPR <= {int(cal['fpr_cap'] * 100)}% on {cal['pilot_pages']} pilot pages.\n")
    md.append('| Module | Weights (indicator = w) | tau_warn | tau_act | Pilot F1 | Pilot FPR |\n|---|---|---|---|---|---|')
    for m, v in cal['modules'].items():
        wtxt = ', '.join(f"{f}={w}" for f, w in zip(v['features'], v['weights']))
        md.append(f"| {TYPES[m]} | {wtxt} | {v['tau_warn']} | {v['tau_act']} | {v['pilot_metrics']['f1']:.3f} | {v['pilot_metrics']['fpr']:.3f} |")
    md.append('')
    if cal.get('test_ablation'):
        md.append('## Ablation on the test split (RQ3: weighted vs unweighted vs single indicator)\n')
        md.append('Computed offline from the indicator logs of the log-only run on the test pages, with weights and thresholds re-fitted on the pilot split for each variant.\n')
        md.append('| Variant | Precision | Recall | F1 | FPR | AUC |\n|---|---|---|---|---|---|')
        for k, v in cal['test_ablation'].items():
            a = v['all']
            md.append(f"| {k} | {a['precision']:.3f} | {a['recall']:.3f} | {a['f1']:.3f} | {a['fpr']:.3f} | {a.get('auc')} |")
        md.append('\nLeave-one-indicator-out (F1 / FPR on test):\n')
        md.append('| Removed indicator | F1 | FPR |\n|---|---|---|')
        for k, v in cal['test_leave_one_out'].items():
            md.append(f"| {k} | {v['f1']:.3f} | {v['fpr']:.3f} |")
        md.append('')

    # real sites: v1 (first run), v2 on the same sites, v2 on fresh held-out sites
    def merge(files):
        sites = []
        for f in files:
            if os.path.exists(f):
                sites += [x for x in json.load(open(f))['sites'] if x.get('ok')]
        return sites
    groups = [('v1, first run', merge(glob.glob(os.path.join(RES, 'v1', 'realsites-*.json')))),
              ('v2, same sites', merge(glob.glob(os.path.join(RES, 'realsites-v2-dev*.json')))),
              ('v2, fresh held-out sites', merge(glob.glob(os.path.join(RES, 'realsites-v2-heldout*.json'))))]
    groups = [g for g in groups if g[1]]
    def summ(ok):
        clicks = [c for x in ok for c in x['clicks']]
        valid = [c for c in clicks if c['none']['clickedOk'] and c['cig']['clickedOk']]
        evs = lambda x: x['homeCig'] + [e for c in x['clicks'] for e in c['cig']['cig']]
        neut = [e for x in ok for e in evs(x) if e['decision'] == 'neutralise']
        warn = [e for x in ok for e in evs(x) if e['decision'] == 'warn']
        sites_n = sum(1 for x in ok if any(e['decision'] == 'neutralise' for e in evs(x)))
        sites_w = sum(1 for x in ok if any(e['decision'] != 'allow' for e in evs(x)))
        ov, hn, hc = [], [], []
        for x in ok:
            a = [m['load'] for m in x['mNone'] if m and m.get('load')]; b = [m['load'] for m in x['mCig'] if m and m.get('load')]
            if a and b and st.median(a) > 0: ov.append(100 * (st.median(b) - st.median(a)) / st.median(a))
            hn.append(st.median([m['heapMB'] for m in x['mNone']])); hc.append(st.median([m['heapMB'] for m in x['mCig']]))
        costs = [v for c in clicks for v in c['cig']['costs']]
        return dict(sites=len(ok), ranks=f"{min(x['rank'] for x in ok)}-{max(x['rank'] for x in ok)}", clicks=len(valid), same=sum(c['same'] for c in valid),
                    neut=len(neut), sites_n=sites_n, warn=len(warn), sites_w=sites_w, ov_med=st.median(ov) if ov else float('nan'),
                    ov_p95=float(np.percentile(ov, 95)) if ov else float('nan'), heap_n=st.median(hn), heap_c=st.median(hc),
                    cost_med=st.median(costs) if costs else float('nan'), cost_p95=float(np.percentile(costs, 95)) if costs else float('nan'))
    if groups:
        S = [(n, summ(g)) for n, g in groups]
        md.append('## Legitimate websites (Tranco top sites, list 382KL; RQ2)\n')
        md.append('Each site: home page loaded 3 times with and 3 times without the extension (alternating), then up to 3 visible same-site links clicked in both browsers. '
                  'v1 = first calibrated version. Its false positives on real sites led to two rule changes (v2: E-module only judges navigations that leave the site and ignores blank pop-ups; V-module only judges layers that are invisible), plus two bug fixes (SVG icons counted as visible; Google `_gl` link decoration ignored). '
                  'v2 was then checked on the same sites and on fresh sites that played no part in the changes.\n')
        md.append('| Measure | ' + ' | '.join(n for n, _ in S) + ' |\n|---|' + '---|' * len(S))
        rowsr = [('Sites (Tranco ranks)', lambda m: f"{m['sites']} ({m['ranks']})"), ('Link clicks compared', lambda m: str(m['clicks'])),
                 ('Clicks ending on the same page with and without extension', lambda m: f"{m['same']}/{m['clicks']} ({pct(m['same'], m['clicks']):.1f}%)"),
                 ('Neutralise decisions (false positives)', lambda m: f"{m['neut']} on {m['sites_n']} site(s) ({pct(m['sites_n'], m['sites']):.1f}% of sites)"),
                 ('Warnings', lambda m: str(m['warn'])),
                 ('Page-load time change, median / p95', lambda m: f"{m['ov_med']:+.1f}% / {m['ov_p95']:+.1f}%"),
                 ('JS heap per page, median (without / with)', lambda m: f"{m['heap_n']:.1f} / {m['heap_c']:.1f} MB"),
                 ('Extension time per click, median / p95', lambda m: f"{m['cost_med']:.2f} / {m['cost_p95']:.2f} ms")]
        for label, fn in rowsr:
            md.append(f'| {label} | ' + ' | '.join(fn(m) for _, m in S) + ' |')
        md.append('\nEvery click that ended differently and every decision on a real site is listed in `realsites-diff.md`. Real sites change between loads (A/B tests, rotating content), so a different end page is not automatically breakage.\n')
        with open(os.path.join(RES, 'realsites-diff.md'), 'w') as f:
            for n, g in groups:
                f.write(f'# {n}\n\n## Clicks with a different end page\n\n')
                for x in g:
                    for c in x['clicks']:
                        if not c['same']:
                            f.write(f"- {x['domain']}: {c['link']['href']}\n  - without: {c['none']['finals']}\n  - with: {c['cig']['finals']}\n  - decisions: {[(e['module'], e['decision'], e['score']) for e in c['cig']['cig'] if e['decision'] != 'allow']}\n")
                f.write('\n## Warn / neutralise decisions\n\n')
                for x in g:
                    for e in x['homeCig'] + [e for c in x['clicks'] for e in c['cig']['cig']]:
                        if e['decision'] != 'allow':
                            f.write(f"- {x['domain']}: {e['module']} {e['decision']} score={e['score']} indicators={[k for k, v in e['features'].items() if v]} detail={(e.get('element') or e.get('target') or e.get('current') or '')[:100]} script={(e.get('initiator') or e.get('writer') or '')[:80]}\n")
                f.write('\n')

    # controlled overhead on the local benchmark
    op = os.path.join(RES, 'overhead-bench.json')
    if os.path.exists(op):
        o = json.load(open(op))
        from collections import defaultdict
        per = defaultdict(lambda: defaultdict(list))
        for r in o['rows']:
            per[r['id']][r['mode']].append(r)
        md.append('## Overhead in a controlled setting (local benchmark server, no internet noise)\n')
        md.append(f"{o['pages']} benign test pages, each loaded {o['reps']} times without and {o['reps']} times with the extension, alternating order. Values are medians over pages of the per-page median.\n")
        md.append('| Measure | Without | With | Change |\n|---|---|---|---|')
        for k, lab, unit in [('load', 'Load-event time', 'ms'), ('dcl', 'DOMContentLoaded time', 'ms'), ('heapMB', 'JS heap used', 'MB')]:
            a = [st.median([r[k] for r in v['none']]) for v in per.values()]; c = [st.median([r[k] for r in v['cig']]) for v in per.values()]
            ma, mc = st.median(a), st.median(c)
            md.append(f"| {lab} | {ma:.2f} {unit} | {mc:.2f} {unit} | {mc - ma:+.2f} {unit} ({pct(mc - ma, ma):+.1f}%) |")
        md.append('')

    # bench overhead
    if cig:
        costs = [x for r in cig for x in r['clickCostMs']]
        md.append(f"Extension processing time per click on the benchmark: median {st.median(costs):.2f} ms, p95 {np.percentile(costs, 95):.2f} ms (n={len(costs)} clicks).\n")

    open(os.path.join(RES, 'RESULTS.md'), 'w').write('\n'.join(md))
    print('\n'.join(md))

    # Figure 1: comparison (three small multiples, horizontal bars)
    if rows:
        rows = [r for r in rows if not r[0].endswith('v1')]  # v1 = v2 on the benchmark; keep the figure simple
        names = [r[0] for r in rows]
        fig, axes = plt.subplots(1, 3, figsize=(12, 3.6), sharey=True)
        for ax, (key, title) in zip(axes, [('block', 'Hijack blocked (deceptive pages)'), ('restore', 'Intended click restored (deceptive pages)'), ('breakage', 'Breakage (benign pages)')]):
            vals = [r[1][key] for r in rows]
            cols = [BLUE if 'Click Intent Guard' in n else GREY for n in names]
            y = np.arange(len(names))[::-1]
            ax.barh(y, vals, color=cols, height=0.6)
            for yi, v in zip(y, vals):
                ax.text(v + 1.5, yi, f'{v:.0f}%', va='center', fontsize=9, color='#333')
            ax.set_xlim(0, 115); ax.set_title(title, fontsize=10, loc='left')
            ax.set_yticks(y); ax.set_yticklabels(names, fontsize=9)
            ax.spines[['top', 'right']].set_visible(False); ax.tick_params(axis='x', labelsize=8)
            ax.xaxis.grid(True, color='#e6e6e6'); ax.set_axisbelow(True)
        n_d, n_b = rows[0][1]['n_dec'], rows[0][1]['n_ben']
        fig.suptitle(f'Test split of self-built benchmark: {n_d} deceptive and {n_b} benign pages, headless Chrome 158', fontsize=10, x=0.01, ha='left')
        fig.tight_layout()
        fig.savefig(os.path.join(RES, 'fig-comparison.png'), dpi=200)

    # Figure 2: sensitivity
    if cal.get('test_sensitivity'):
        s = cal['test_sensitivity']
        t = [x['tau_act'] for x in s]
        fig, ax = plt.subplots(figsize=(5, 3.2))
        ax.plot(t, [x['f1'] for x in s], color=BLUE, lw=2, marker='o', ms=5, label='F1')
        ax.plot(t, [x['fpr'] for x in s], color=ORANGE, lw=2, marker='s', ms=5, label='False-positive rate')
        ax.set_xlabel('tau_act (same for all modules)', fontsize=9); ax.set_ylim(-0.02, 1.05)
        ax.spines[['top', 'right']].set_visible(False); ax.yaxis.grid(True, color='#e6e6e6'); ax.set_axisbelow(True)
        ax.legend(frameon=False, fontsize=9)
        ax.set_title('Threshold sensitivity on the test split (calibrated weights)', fontsize=9, loc='left')
        fig.tight_layout(); fig.savefig(os.path.join(RES, 'fig-sensitivity.png'), dpi=200)

    # Figure 3: ablation
    if cal.get('test_ablation'):
        ab = cal['test_ablation']
        labels = [k if len(k) < 40 else 'single strongest indicator' for k in ab]
        f1 = [v['all']['f1'] for v in ab.values()]; fpr = [v['all']['fpr'] for v in ab.values()]
        fig, ax = plt.subplots(figsize=(6, 2.8))
        y = np.arange(len(labels))[::-1]
        ax.barh(y + 0.17, f1, height=0.32, color=BLUE, label='F1')
        ax.barh(y - 0.17, fpr, height=0.32, color=ORANGE, label='FPR')
        for yi, a, b in zip(y, f1, fpr):
            ax.text(a + 0.01, yi + 0.17, f'{a:.2f}', va='center', fontsize=8); ax.text(b + 0.01, yi - 0.17, f'{b:.2f}', va='center', fontsize=8)
        ax.set_yticks(y); ax.set_yticklabels(labels, fontsize=9); ax.set_xlim(0, 1.15)
        ax.spines[['top', 'right']].set_visible(False); ax.legend(frameon=False, fontsize=8, loc='lower right')
        ax.set_title('Ablation on the test split (weights fitted on pilot)', fontsize=9, loc='left')
        fig.tight_layout(); fig.savefig(os.path.join(RES, 'fig-ablation.png'), dpi=200)


if __name__ == '__main__':
    main()

"""Real-world results for v3 (hover tooltip, same-organisation groups, Proceed button).

Reads   results/adsites-v3.json          (eval/adsites.mjs, ad-heavy sites: real hijacks)
        results/realsites-v3-normal.json (eval/realsites.mjs --inject, normal Tranco sites: false positives, overhead)
Writes  results/REALWORLD-V3.md
The normal-site measures use the same definitions as eval/report.py, so they compare with the v1/v2 columns there.
"""
import json, os, statistics as st
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'results')
pct = lambda a, b: 100.0 * a / b if b else float('nan')
p95 = lambda v: float(np.percentile(v, 95)) if v else float('nan')
med = lambda v: st.median(v) if v else float('nan')
md = ['# Real-world results, v3 (measured)\n',
      'Produced by `eval/adsites.mjs`, `eval/realsites.mjs --inject` and this script. Nothing is estimated. '
      'v3 = the v2 detector plus the same-organisation domain groups (Microsoft, Google, Meta, ...), with the hover tooltip off. '
      'The extension code was injected into every frame at document start (the same MAIN-world `hook.js` the extension runs), '
      'because branded Chrome 137+ ignores `--load-extension`.\n']

# ---------------- ad-heavy sites ----------------
p = os.path.join(RES, 'adsites-v3.json')
if os.path.exists(p):
    A = json.load(open(p, encoding='utf-8'))
    ok = [s for s in A['sites'] if s.get('ok')]
    clicks = [(s, c) for s in ok for c in s['clicks'] if c['none'].get('clicked') and c['cig'].get('clicked')]
    hij = [(s, c) for s, c in clicks if c['none']['unwanted'] > 0]
    blocked = [(s, c) for s, c in hij if c['cig']['unwanted'] == 0]
    restored = [(s, c) for s, c in blocked if c['cig']['reached']]
    fewer = [(s, c) for s, c in hij if 0 < c['cig']['unwanted'] < c['none']['unwanted']]
    missed = [(s, c) for s, c in hij if c['cig']['unwanted'] >= c['none']['unwanted']]
    cig_only = [(s, c) for s, c in clicks if c['none']['unwanted'] == 0 and c['cig']['unwanted'] > 0]
    reach_n = sum(c['none']['reached'] for _, c in clicks); reach_c = sum(c['cig']['reached'] for _, c in clicks)
    broke = [(s, c) for s, c in clicks if c['none']['reached'] and not c['cig']['reached'] and c['none']['unwanted'] == 0]
    dec = [e for _, c in clicks for e in c['cig'].get('cig', [])]
    neut = [e for e in dec if e['decision'] == 'neutralise']
    warn = [e for e in dec if e['decision'] == 'warn']
    by_mod = {m: sum(1 for e in neut if e['module'] == m) for m in 'HEV'}
    quiet = [(s, c) for s, c in clicks if c['none']['unwanted'] == 0 and any(e['decision'] == 'neutralise' for e in c['cig'].get('cig', []))]
    sites_h = {s['domain'] for s, _ in hij}
    tabs_n = sum(c['none']['unwanted'] for _, c in clicks); tabs_c = sum(c['cig']['unwanted'] for _, c in clicks)
    costs = [v for _, c in clicks for v in c['cig'].get('costs', [])]
    ranks = [s['rank'] for s in ok]

    md.append('## 1. Ad-heavy real sites (real click hijacking; RQ1 on real sites)\n')
    md.append(f"Selection: Tranco list 382KL in rank order; a site was kept when its home page HTML (fetched without running JavaScript) "
              f"references a pop-up / pop-under ad network, i.e. a domain with an unconditional `$popup` rule in EasyList's pop-up ad-server sections "
              f"(`{A['selection'].lstrip('# ')}`). Adult sites were included. "
              f"Each site: up to {A['k']} visible same-site links (largest first, e.g. video thumbnails) clicked once without and once with the extension, "
              f"each time in a fresh browser profile (pop-under networks usually fire once per visitor). Chrome {A['chrome']}, headless, downloads refused. "
              "A tab counts as **unwanted** when it ends on another site/organisation than the one clicked (ad pop-up, pop-under or redirect), "
              "and the click **reached** its target when a tab ends on the clicked link's page.\n")
    md.append('| Measure | Value |\n|---|---|')
    rows = [
        ('Sites (Tranco ranks)', f"{len(ok)} ({min(ranks)}-{max(ranks)})" if ok else '0'),
        ('Link clicks compared (clicked in both runs)', str(len(clicks))),
        ('Clicks hijacked **without** the extension (>= 1 unwanted tab/redirect)', f"{len(hij)}/{len(clicks)} ({pct(len(hij), len(clicks)):.1f}%) on {len(sites_h)} site(s)"),
        ('Of those, hijack fully blocked with the extension', f"{len(blocked)}/{len(hij)} ({pct(len(blocked), len(hij)):.1f}%)"),
        ('Of those, blocked **and** the clicked page reached (restoration)', f"{len(restored)}/{len(hij)} ({pct(len(restored), len(hij)):.1f}%)"),
        ('Of those, fewer unwanted tabs but not all blocked', str(len(fewer))),
        ('Of those, not reduced (missed)', f"{len(missed)}/{len(hij)} ({pct(len(missed), len(hij)):.1f}%)"),
        ('Unwanted tabs/redirects in total (without / with)', f"{tabs_n} / {tabs_c}"),
        ('Clicks reaching the clicked page (without / with)', f"{reach_n}/{len(clicks)} / {reach_c}/{len(clicks)}"),
        ('Unwanted tab **only** with the extension (ad rotation or miss)', str(len(cig_only))),
        ('Possible breakage: reached without, not reached with, no hijack seen', str(len(broke))),
        ('Neutralise decisions (H / E / V)', f"{len(neut)} ({by_mod['H']} / {by_mod['E']} / {by_mod['V']})"),
        ('Neutralise decisions on clicks where no hijack was seen without the extension', str(len(quiet))),
        ('Warnings', str(len(warn))),
        ('Extension time per click, median / p95', f"{med(costs):.2f} / {p95(costs):.2f} ms"),
    ]
    for a, b in rows: md.append(f'| {a} | {b} |')
    md.append('\nAds rotate between visits, so one run may show an ad and the next not; the "only with the extension" and '
              '"no hijack seen" rows are partly this noise, not only errors. Every click is listed below and in `adsites-v3-clicks.md`.\n')
    md.append('### Per site\n\n| Rank | Site | Pop-up network(s) in HTML | Unwanted tabs without -> with | Reached without -> with | Decisions (module:score) |\n|---|---|---|---|---|---|')
    for s in ok:
        cs = [c for c in s['clicks'] if c['none'].get('clicked') and c['cig'].get('clicked')]
        if not cs: continue
        d = ', '.join(f"{e['module']}:{e['score']}" for c in cs for e in c['cig'].get('cig', []) if e['decision'] != 'allow') or '-'
        md.append(f"| {s['rank']} | {s['domain']} | {' '.join(s['popNetworks'][:3])} | {sum(c['none']['unwanted'] for c in cs)} -> {sum(c['cig']['unwanted'] for c in cs)} "
                  f"| {sum(c['none']['reached'] for c in cs)}/{len(cs)} -> {sum(c['cig']['reached'] for c in cs)}/{len(cs)} | {d} |")
    with open(os.path.join(RES, 'adsites-v3-clicks.md'), 'w', encoding='utf-8') as f:
        f.write('# Ad-heavy sites, every click (v3)\n\n')
        for s in ok:
            for c in s['clicks']:
                f.write(f"## {s['rank']} {s['domain']} -> {c['link']['href']}{' (link covered by another element)' if c['link'].get('covered') else ''}\n")
                for m in ('none', 'cig'):
                    r = c[m]
                    f.write(f"- {'without' if m == 'none' else 'with'}: clicked={r.get('clicked')} unwanted={r.get('unwanted')} reached={r.get('reached')} error={r.get('error', '')}\n")
                    for t in r.get('tabs', []): f.write(f"  - {t['kind']}: {t['url'][:160]}\n")
                    if m == 'cig':
                        for e in r.get('cig', []): f.write(f"  - decision {e['module']} {e['decision']} {e['score']} {e.get('src')} target={str(e.get('target'))[:100]} initiator={str(e.get('initiator'))[:100]}\n")
                        if r.get('toast'): f.write(f"  - toast: {r['toast']}\n")
                f.write('\n')

# ---------------- normal sites ----------------
p = os.path.join(RES, 'realsites-v3-normal.json')
if os.path.exists(p):
    R = json.load(open(p, encoding='utf-8'))
    ok = [s for s in R['sites'] if s.get('ok')]
    clicks = [c for x in ok for c in x['clicks']]
    valid = [c for c in clicks if c['none']['clickedOk'] and c['cig']['clickedOk']]
    evs = lambda x: x['homeCig'] + [e for c in x['clicks'] for e in c['cig']['cig']]
    neut = [(x['domain'], e) for x in ok for e in evs(x) if e['decision'] == 'neutralise']
    warn = [(x['domain'], e) for x in ok for e in evs(x) if e['decision'] == 'warn']
    sites_n = sum(1 for x in ok if any(e['decision'] == 'neutralise' for e in evs(x)))
    ov, hn, hc = [], [], []
    for x in ok:
        a = [m['load'] for m in x['mNone'] if m and m.get('load')]; b = [m['load'] for m in x['mCig'] if m and m.get('load')]
        if a and b and st.median(a) > 0: ov.append(100 * (st.median(b) - st.median(a)) / st.median(a))
        hn.append(st.median([m['heapMB'] for m in x['mNone']])); hc.append(st.median([m['heapMB'] for m in x['mCig']]))
    costs = [v for c in clicks for v in c['cig']['costs']]
    same = sum(c['same'] for c in valid)
    md.append('\n## 2. Normal real sites (false positives, breakage, overhead; RQ2)\n')
    md.append(f"Fresh Tranco 382KL sites in rank order from rank 2041 (after the v2 held-out sites), leaving out the ad-heavy sample. "
              "Same protocol and measures as the v1/v2 runs in `RESULTS.md`: home page loaded 3 times with and 3 times without the extension (alternating), "
              "then up to 3 visible same-site links clicked in both browsers.\n")
    md.append('| Measure | v3, fresh sites |\n|---|---|')
    rows = [('Sites (Tranco ranks)', f"{len(ok)} ({min(x['rank'] for x in ok)}-{max(x['rank'] for x in ok)})"),
            ('Link clicks compared', str(len(valid))),
            ('Clicks ending on the same page with and without extension', f"{same}/{len(valid)} ({pct(same, len(valid)):.1f}%)"),
            ('Neutralise decisions (false positives)', f"{len(neut)} on {sites_n} site(s) ({pct(sites_n, len(ok)):.1f}% of sites)"),
            ('Warnings', str(len(warn))),
            ('Page-load time change, median / p95', f"{med(ov):+.1f}% / {p95(ov):+.1f}%"),
            ('JS heap per page, median (without / with)', f"{med(hn):.1f} / {med(hc):.1f} MB"),
            ('Extension time per click, median / p95', f"{med(costs):.2f} / {p95(costs):.2f} ms")]
    for a, b in rows: md.append(f'| {a} | {b} |')
    if neut or warn:
        md.append('\nDecisions on normal sites:\n')
        for d, e in neut + warn:
            md.append(f"- {d}: {e['module']} {e['decision']} score={e['score']} indicators={[k for k, v in e.get('features', {}).items() if v]} "
                      f"target={str(e.get('target') or e.get('current') or e.get('element'))[:90]} script={str(e.get('initiator') or e.get('writer'))[:90]}")
    diff = [(x['domain'], c) for x in ok for c in x['clicks'] if c['none']['clickedOk'] and c['cig']['clickedOk'] and not c['same']]
    if diff:
        md.append('\nClicks that ended on a different page (real sites change between loads, so not automatically breakage):\n')
        for d, c in diff:
            md.append(f"- {d}: {c['link']['href'][:90]} - without: {[u[:70] for u in c['none']['finals']]} - with: {[u[:70] for u in c['cig']['finals']]}")

# 3. Fix made after the run (kept apart so the numbers above stay a before-fix measurement)
p = os.path.join(RES, 'adsites-v3-tabunder-hdtube.json')
if os.path.exists(p):
    T = json.load(open(p, encoding='utf-8'))
    cl = [c for x in T['sites'] for c in x['clicks'] if c['none']['clicked'] and c['cig']['clicked']]
    hij = [c for c in cl if c['none']['unwanted'] > 0]
    md += ['\n## 3. Fix after the run: tab-under rule\n',
           'The two missed hijacks (hdtube.porn) were a **tab-under**: about 90 ms after the click the site\'s own script '
           '(`/tdh/hdt.js`, served from hdtube.porn itself) opens the clicked video in a new tab and sends the original tab to '
           '`hdtube.porn/paps/...`, a same-site address the server redirects to stripchat.com. v3 only scores script navigations '
           'that leave the site, so it saw nothing. Rule added to `hook.js`: after a trusted click, if a script opens the clicked '
           'link in a new tab and then moves the current tab anywhere else, that move is cancelled. It is a fixed rule (config '
           '`"tabUnder": false` turns it off), not a scored feature, so the calibrated weights are unchanged; the 160 benchmark '
           'test cases give identical outcomes with it. It was developed on this sample, so the re-run below is a check of the '
           'fix, not an independent result.\n',
           '| Measure | Value |', '|---|---|',
           f"| hdtube.porn clicks hijacked without the extension | {len(hij)}/{len(cl)} |",
           f"| Of those, blocked with the fix | {sum(1 for c in hij if c['cig']['unwanted'] == 0)}/{len(hij)} |",
           f"| Of those, clicked page reached with the fix | {sum(1 for c in hij if c['cig']['unwanted'] == 0 and c['cig']['reached'])}/{len(hij)} |",
           f"| Date | {T['date'][:10]} |"]

open(os.path.join(RES, 'REALWORLD-V3.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
print('wrote results/REALWORLD-V3.md')

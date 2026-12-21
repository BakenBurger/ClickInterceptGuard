"""False-alarm stress test report (eval/fpsites.mjs).

Reads   results/fpsites-v32-{a,b,c,d}.json, data/easylist.txt
Writes  results/FALSEALARM-V32.md

Every click here is a legitimate user action (a link to another site, a share button), so:
  false alarm  = the extension neutralised something on the click, unless what it blocked is a known ad domain
                 (EasyList) that is not the clicked destination (then it stopped an ad, not the user's action)
  breakage     = the clicked destination was reached without the extension but not with it
95% upper bounds are exact (Clopper-Pearson) binomial bounds.
"""
import json, os, re
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'results')

AD = set()
for line in open(os.path.join(ROOT, 'data', 'easylist.txt'), encoding='utf-8'):
    m = re.match(r'^\|\|([a-z0-9.-]+)\^(?:\$(.*))?$', line.strip(), re.I)
    if m and 'domain=' not in (m.group(2) or ''):
        AD.add(m.group(1).lower())
def host(u):
    try: return (urlparse(u).hostname or '').lower()
    except Exception: return ''
def is_ad(u):
    p = host(u).split('.')
    return any('.'.join(p[i:]) in AD for i in range(len(p) - 1))

def binom_cdf(k, n, p):
    from math import comb
    return sum(comb(n, i) * p ** i * (1 - p) ** (n - i) for i in range(k + 1))
def upper95(k, n):
    """exact one-sided... two-sided 95% Clopper-Pearson upper limit"""
    if n == 0: return float('nan')
    if k >= n: return 1.0
    lo, hi = k / n, 1.0
    for _ in range(60):
        mid = (lo + hi) / 2
        if binom_cdf(k, n, mid) > 0.025: lo = mid
        else: hi = mid
    return hi

parts = []
for x in 'abcd':
    p = os.path.join(RES, f'fpsites-v32-{x}.json')
    if os.path.exists(p): parts.append(json.load(open(p, encoding='utf-8')))
sites, _seen = [], set()
for P in parts:  # c and d are two halves of one fresh list run in parallel; keep each site once
    for s in P['sites']:
        if s['domain'] not in _seen: _seen.add(s['domain']); sites.append(s)
unusable = [u for P in parts for u in P.get('unusable', [])]
clicks = [(s, c) for s in sites for c in s['clicks'] if c['none'].get('clicked') and c['cig'].get('clicked')]

def judge(c):
    neut = [e for e in c['cig'].get('cig', []) if e['decision'] == 'neutralise']
    dest = c['target'].get('href', '')
    fa = [e for e in neut if not (is_ad(str(e.get('target') or '')) and host(str(e.get('target') or '')) != host(dest))]
    return neut, fa
fa_clicks = [(s, c) for s, c in clicks if judge(c)[1]]
ad_clicks = [(s, c) for s, c in clicks if judge(c)[0] and not judge(c)[1]]
warn_clicks = [(s, c) for s, c in clicks if any(e['decision'] == 'warn' for e in c['cig'].get('cig', []))]
fa_sites = {s['domain'] for s, _ in fa_clicks}
broke = [(s, c) for s, c in clicks if c['none'].get('reached') and not c['cig'].get('reached')]
reach_n = sum(1 for _, c in clicks if c['none'].get('reached')); reach_c = sum(1 for _, c in clicks if c['cig'].get('reached'))
kinds = {}
for _, c in clicks: kinds[c['target']['kind']] = kinds.get(c['target']['kind'], 0) + 1
reached_both = [(s, c) for s, c in clicks if c['none'].get('reached')]
fa_on_reached = [(s, c) for s, c in reached_both if judge(c)[1]]
costs = [v for _, c in clicks for v in c['cig'].get('costs', [])]
med = lambda v: sorted(v)[len(v) // 2] if v else float('nan')
ranks = [s['rank'] for s in sites]

md = ['# False-alarm stress test, v3.2 (measured)\n',
      'v3.2 = v3.1 plus the overlay check at action time and the close button. Produced by `eval/fpsites.mjs` and `eval/report_fp.py`.\n',
      'The earlier real-site runs clicked only same-site links, which the redirect/pop-up module (it only judges navigations that '
      'leave the site) barely sees, so their 0 false alarms say little. This test clicks the legitimate actions most likely to be '
      'mistaken for a hijack: **share buttons/links**, **links to another site that open a new tab**, and **other links to another site**. '
      'Each is clicked once without and once with the extension, each time in a fresh browser profile. A click is only counted when the '
      'target was the element under the mouse in both runs (not covered by a consent banner or menu). Links/buttons about login, sign-up, '
      'account, checkout, payment, subscription, donation, download, mail or phone were never clicked, links to known ad domains were '
      'skipped, nothing was typed. Headless Chrome, extension injected into every frame at document start.\n',
      '## Result\n',
      '| Measure | Value |', '|---|---|',
      f"| Sites (Tranco 382KL ranks) | {len(sites)} ({min(ranks)}-{max(ranks)}): the 50 normal sites of the v3 run where a target could be clicked, plus fresh sites from rank 2126 |",
      f"| Legitimate clicks compared | {len(clicks)} ({', '.join(f'{k} {v}' for k, v in sorted(kinds.items()))}) |",
      f"| **False alarms** (legitimate click blocked) | **{len(fa_clicks)}/{len(clicks)} clicks ({100 * len(fa_clicks) / max(1, len(clicks)):.1f}%), 95% upper bound {100 * upper95(len(fa_clicks), len(clicks)):.1f}%** |",
      f"| Sites with a false alarm | {len(fa_sites)}/{len(sites)} ({100 * len(fa_sites) / max(1, len(sites)):.1f}%), 95% upper bound {100 * upper95(len(fa_sites), len(sites)):.1f}% |",
      f"| False alarms on clicks whose destination opened without the extension | {len(fa_on_reached)}/{len(reached_both)} |",
      f"| Warnings (no block) | {len(warn_clicks)} clicks |",
      f"| Blocks of known ad domains during these clicks (not false alarms) | {len(ad_clicks)} |",
      f"| Breakage: destination reached without, not with the extension | {len(broke)}/{len(clicks)} |",
      f"| Destination reached without / with the extension | {reach_n} / {reach_c} of {len(clicks)} |",
      f"| Extension time per click, median | {med(costs):.2f} ms |",
      '\nA destination may not open in either run (the link is handled by the site, opens only after consent, or the click did nothing); '
      'the "reached" rows show how often that happens without the extension.\n']

md.append('## Every decision the extension made\n')
dec = [(s, c, e) for s, c in clicks for e in c['cig'].get('cig', [])]
if not dec:
    md.append('None: the extension did not block or warn on any of these clicks.\n')
else:
    md.append('| Site | Clicked | Decision | Module:score | Blocked target | Script | Verdict |\n|---|---|---|---|---|---|---|')
    for s, c, e in dec:
        t = str(e.get('target') or '')
        verdict = 'ad blocked' if (e['decision'] == 'neutralise' and is_ad(t) and host(t) != host(c['target'].get('href', ''))) else ('false alarm' if e['decision'] == 'neutralise' else 'warning')
        md.append(f"| {s['domain']} | {c['target']['kind']}: {(c['target'].get('href') or c['target'].get('text') or '')[:60]} | {e['decision']} | "
                  f"{e['module']}{'/' + e['src'] if e.get('src') in ('tabunder', 'action') else ''}:{e['score']} | {t[:70]} | {str(e.get('initiator'))[:60]} | {verdict} |")

if broke:
    md.append('\n## Clicks reached without but not with the extension\n')
    for s, c in broke:
        md.append(f"- {s['domain']}: {c['target']['kind']} {(c['target'].get('href') or c['target'].get('text'))[:80]} - without: "
                  f"{[t['kind'] + ' ' + t['url'][:60] for t in c['none']['tabs']]} - with: {[t['kind'] + ' ' + t['url'][:60] for t in c['cig']['tabs']]}")

md.append('\n## Sites\n')
md.append('| Rank | Site | Clicks (kind: reached without -> with) | Decisions |\n|---|---|---|---|')
for s in sites:
    cs = [c for c in s['clicks'] if c['none'].get('clicked') and c['cig'].get('clicked')]
    d = ', '.join(f"{e['module']}:{e['decision']}" for c in cs for e in c['cig'].get('cig', [])) or '-'
    md.append(f"| {s['rank']} | {s['domain']} | {'; '.join(c['target']['kind'] + ': ' + ('Y' if c['none'].get('reached') else 'n') + '->' + ('Y' if c['cig'].get('reached') else 'n') for c in cs)} | {d} |")
md.append(f"\nNot usable (no cross-site link/share button, or none clickable in both runs): {len(unusable)} sites - "
          + ', '.join(u['domain'] for u in unusable) + '.\n')
md.append('**Not covered:** logged-in use (web mail, office suites, banking), sign-in with Google/Microsoft/Apple, payment and 3-D Secure '
          'pop-ups, forms. The one known real-use false alarm (Microsoft 365 -> SharePoint, fixed in v3) was of that kind.\n')
# ---------------- after the v3.3 fix ----------------
def load_sites(names):
    out, seen = [], set()
    for n in names:
        q = os.path.join(RES, n)
        if not os.path.exists(q): continue
        for s2 in json.load(open(q, encoding='utf-8'))['sites']:
            if s2['domain'] not in seen: seen.add(s2['domain']); out.append(s2)
    return out
def summary(ss):
    cl = [(x, c) for x in ss for c in x['clicks'] if c['none'].get('clicked') and c['cig'].get('clicked')]
    fa = [(x, c) for x, c in cl if judge(c)[1]]
    br = [(x, c) for x, c in cl if c['none'].get('reached') and not c['cig'].get('reached')]
    wn = [(x, c) for x, c in cl if any(e['decision'] == 'warn' for e in c['cig'].get('cig', []))]
    return cl, fa, br, wn
H = load_sites(['fpsites-v33-h1.json', 'fpsites-v33-h2.json'])
R6 = load_sites(['fpsites-v33-retest6.json'])
if H or R6:
    md.append('\n## After the fix (v3.3): overlay must cover another clickable element\n')
    md.append('9 of the 10 false alarms above came from the overlay (V) module, on icons or text **inside** the link that was clicked '
              '(icon fonts such as Font Awesome are drawn by CSS, so the element has no "visible content" by our test). All 9 had '
              '`covers_interactive = 0`; every real overlay hijack seen so far (30 deceptive benchmark cases, kir2kos.net, manwa.me) had '
              '`covers_interactive = 1`. v3.3 adds a gate: V only judges a layer that covers another clickable element (config '
              '`"vCovers": false` turns it off). No weight changed; the 160 benchmark test cases give identical outcomes.\n')
    md.append('| Set | Sites | Clicks | False alarms | 95% upper bound | Sites with a false alarm | Breakage | Warnings |\n|---|---|---|---|---|---|---|---|')
    for name, ss in (('v3.2 before the fix (above)', sites), ('v3.3, the 6 sites that had false alarms (re-test)', R6), ('**v3.3, fresh held-out sites (never used before)**', H)):
        if not ss: continue
        cl, fa, br, wn = summary(ss)
        md.append(f"| {name} | {len(ss)} | {len(cl)} | {len(fa)} ({100 * len(fa) / max(1, len(cl)):.1f}%) | {100 * upper95(len(fa), len(cl)):.1f}% | "
                  f"{len({x['domain'] for x, _ in fa})} | {len(br)} | {len(wn)} |")
    for name, ss in (('re-test', R6), ('held-out', H)):
        cl, fa, br, wn = summary(ss)
        d2 = [(x, c, e) for x, c in cl for e in c['cig'].get('cig', [])]
        if d2:
            md.append(f'\nDecisions in the {name} run:\n')
            for x, c, e in d2:
                md.append(f"- {x['domain']}: {c['target']['kind']} {(c['target'].get('href') or c['target'].get('text') or '')[:60]} -> {e['module']} {e['decision']} "
                          f"{e['score']} target={str(e.get('target'))[:70]} features={[k for k, v in (e.get('features') or {}).items() if v]}")
        if br:
            md.append(f'\nBreakage in the {name} run: ' + '; '.join(f"{x['domain']} {c['target']['kind']} {(c['target'].get('href') or '')[:50]}" for x, c in br))
    hr = [x['rank'] for x in H]
    if hr: md.append(f"\nHeld-out sites: Tranco ranks {min(hr)}-{max(hr)}: " + ', '.join(x['domain'] for x in H) + '.\n')

open(os.path.join(RES, 'FALSEALARM-V32.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
print('wrote results/FALSEALARM-V32.md')

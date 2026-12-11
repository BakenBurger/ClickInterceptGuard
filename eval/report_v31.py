"""Real-world results, v3.1 (v3 + tab-under rule), with click-level precision / recall / F1.

Reads   results/adsites-v31-adult.json     (eval/adsites.mjs --group adult, 25 adult ad-heavy sites)
        results/adsites-v31-nonadult.json  (eval/adsites.mjs --group nonadult, 25 non-adult ad-heavy sites)
        results/realsites-v3-normal.json   (eval/realsites.mjs --inject, 50 normal Tranco sites)
        data/easylist.txt                  (to check whether a blocked destination is a known ad domain)
Writes  results/REALWORLD-V31.md, results/adsites-v31-clicks.md

Ground truth per link click (a click compared in both runs, without and with the extension):
  hijack (positive)  = an unwanted tab/redirect appeared without the extension, OR one appeared with it (got through),
                       OR the extension blocked a pop-up / redirect / link whose destination is a known ad domain
                       (any ||domain^ rule in EasyList; this check does not use the extension's own score)
  clean (negative)   = none of these. Every click on the normal sites is also a negative.
  predicted positive = the extension neutralised something on that click.
Ads rotate between visits, so a pop-under may fire in only one of the two runs; the EasyList check is what lets a
block in the "with" run count as a true positive when the "without" run happened to show no ad. A strict variant
(positive only when the "without" run showed a hijack) is reported as well.
"""
import json, os, re, statistics as st
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'results')
pct = lambda a, b: 100.0 * a / b if b else float('nan')
med = lambda v: st.median(v) if v else float('nan')
p95 = lambda v: sorted(v)[min(len(v) - 1, int(round(0.95 * (len(v) - 1))))] if v else float('nan')

# known ad domains: every ||domain^ rule in EasyList without a domain= restriction
AD = set()
for line in open(os.path.join(ROOT, 'data', 'easylist.txt'), encoding='utf-8'):
    m = re.match(r'^\|\|([a-z0-9.-]+)\^(?:\$(.*))?$', line.strip(), re.I)
    if m and 'domain=' not in (m.group(2) or ''):
        AD.add(m.group(1).lower())
def is_ad(url):
    try: h = urlparse(url if '://' in url else 'https://' + url).hostname or ''
    except Exception: return False
    p = h.lower().split('.')
    return any('.'.join(p[i:]) in AD for i in range(len(p) - 1))

def load(name):
    p = os.path.join(RES, name)
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else None

def label(c):
    """returns (positive, predicted, prevented, verified_by_easylist)"""
    neut = [e for e in c['cig'].get('cig', []) if e['decision'] == 'neutralise']
    ad_block = any(is_ad(str(e.get('target') or '')) for e in neut)
    seen = c['none']['unwanted'] > 0 or c['cig']['unwanted'] > 0
    pos = seen or ad_block
    return pos, bool(neut), pos and c['cig']['unwanted'] == 0, ad_block and not seen

def confusion(items):
    tp = fp = fn = tn = 0
    for pos, pred in items:
        if pos and pred: tp += 1
        elif pos: fn += 1
        elif pred: fp += 1
        else: tn += 1
    P = tp / (tp + fp) if tp + fp else float('nan')
    R = tp / (tp + fn) if tp + fn else float('nan')
    F = 2 * P * R / (P + R) if P + R else float('nan')
    fpr = fp / (fp + tn) if fp + tn else float('nan')
    acc = (tp + tn) / max(1, tp + fp + fn + tn)
    return dict(tp=tp, fp=fp, fn=fn, tn=tn, P=P, R=R, F=F, fpr=fpr, acc=acc)

groups = [('Adult', load('adsites-v31-adult.json')), ('Non-adult', load('adsites-v31-nonadult.json'))]
groups = [(g, A) for g, A in groups if A]
N = load('realsites-v3-normal.json')

md = ['# Real-world results, v3.1 (measured)\n',
      'v3.1 = v3 (same-organisation domain groups) plus the tab-under rule. Produced by `eval/adsites.mjs`, '
      '`eval/realsites.mjs --inject` and `eval/report_v31.py`; nothing is estimated. The extension code was injected into every '
      'frame at document start (the same MAIN-world `hook.js` the extension runs), because branded Chrome 137+ ignores `--load-extension`. '
      'The tab-under rule was written after the v3 run, from hdtube.porn, which is in the adult sample below.\n']

# ---------------- sample ----------------
md.append('## 1. Sample\n')
md.append('| Group | Sites | Tranco ranks | Link clicks compared | Selection |\n|---|---|---|---|---|')
for g, A in groups:
    ok = A['sites']; cl = sum(1 for s in ok for c in s['clicks'] if c['none'].get('clicked') and c['cig'].get('clicked'))
    md.append(f"| {g} ad-heavy | {len(ok)} | {min(s['rank'] for s in ok)}-{max(s['rank'] for s in ok)} | {cl} | `{A['selection'].lstrip('# ')}` |")
if N:
    ok = [s for s in N['sites'] if s.get('ok')]
    cl = sum(1 for s in ok for c in s['clicks'] if c['none']['clickedOk'] and c['cig']['clickedOk'])
    md.append(f"| Normal (no ad-network filter) | {len(ok)} | {min(s['rank'] for s in ok)}-{max(s['rank'] for s in ok)} | {cl} | Tranco 382KL from rank 2041, ad-heavy sample left out |")
md.append('\nAd-heavy sites: the home page HTML (fetched without JavaScript) references a pop-up / pop-under ad network from '
          "EasyList's pop-up ad-server sections. Non-adult sites additionally: no RTA adult label or adult meta rating in the page, "
          'no adult word in the domain (checked by hand as well), and display / native / affiliate networks (adform, mgid, creativecdn, ...) '
          'do not count, because none of them opened a pop-up on any click in the v3 run. Each site: up to 3 visible same-site links '
          '(largest first) clicked once without and once with the extension, each in a fresh browser profile. A site counts only when '
          'at least one link was clicked in both runs; sites where no link could be clicked (age gate, consent layer) were replaced '
          'by the next candidate and are listed at the end.\n')

# ---------------- headline metrics ----------------
md.append('## 2. Detection: precision, recall, F1 (click level)\n')
md.append('A click is a **hijack** (positive) when an unwanted tab or redirect to another site appeared in either run, or the '
          'extension blocked a destination that is a known ad domain (EasyList). A click is **flagged** when the extension '
          'neutralised something. Clicks on the 50 normal sites are all negatives.\n')
md.append('| Set | Clicks | Hijacks | TP | FN | FP | TN | Precision | Recall | F1 | FPR |\n|---|---|---|---|---|---|---|---|---|---|---|')
allitems, strict = [], []
rows_out = []
def add_row(name, items):
    c = confusion(items)
    md.append(f"| {name} | {len(items)} | {c['tp'] + c['fn']} | {c['tp']} | {c['fn']} | {c['fp']} | {c['tn']} | "
              f"{c['P']:.3f} | {c['R']:.3f} | {c['F']:.3f} | {c['fpr']:.3f} |")
    return c
per_group = {}
for g, A in groups:
    items = []
    for s in A['sites']:
        for c in s['clicks']:
            if not (c['none'].get('clicked') and c['cig'].get('clicked')): continue
            pos, pred, prev, ver = label(c)
            items.append((pos, pred)); strict.append((c['none']['unwanted'] > 0, pred))
            rows_out.append((g, s, c, pos, pred, prev, ver))
    per_group[g] = items
    add_row(f'{g} ad-heavy', items)
    allitems += items
if len(groups) > 1: add_row('All ad-heavy', allitems)
normal_items = []
if N:
    for s in N['sites']:
        if not s.get('ok'): continue
        for c in s['clicks']:
            if c['none']['clickedOk'] and c['cig']['clickedOk']:
                normal_items.append((False, any(e['decision'] == 'neutralise' for e in c['cig'].get('cig', []))))
    add_row('Normal sites', normal_items)
tot = add_row('**All real sites**', allitems + normal_items)
st_c = add_row('All, strict (hijack only if seen without the extension)', strict + normal_items)
nver = sum(1 for r in rows_out if r[6])
md.append(f'\nOf the {tot["tp"] + tot["fn"]} hijacks, {nver} were counted only because the blocked destination is a known ad domain '
          '(the ad did not fire in the run without the extension). The strict row leaves those out: they then count as false positives, '
          'so the strict precision is a lower bound.\n')

# ---------------- protection ----------------
md.append('## 3. Protection and restoration\n')
md.append('Counted on the clicks hijacked **without** the extension (the hijack was seen, so these are certain positives):\n\n'
          '- **Block rate** = hijacked clicks with no unwanted tab when the extension is on / hijacked clicks\n'
          '- **Restoration rate** = hijacked clicks where, with the extension on, no unwanted tab appeared **and** a tab ended on the '
          'page the user clicked / hijacked clicks. This is the share of hijacked clicks where the user ends up exactly where they wanted.\n'
          '- **Restoration rate of blocked clicks** = the same, divided by the blocked clicks only: when the extension stops a hijack, '
          'how often it also delivers the original click.\n\n'
          'A click can miss its page for reasons unrelated to the extension (the site\'s own link handler, an age gate); the column '
          '"clicked page reached without -> with" shows how often that happens with no extension at all.\n')
md.append('| Group | Hijacked without | Block rate | Restoration rate | Restoration rate of blocked clicks | Missed | Unwanted tabs without -> with | Clicked page reached without -> with | Broken (reached without, not with, no hijack) |\n|---|---|---|---|---|---|---|---|---|')
allh = allb = allr = 0
for g, A in groups:
    cl = [c for s in A['sites'] for c in s['clicks'] if c['none'].get('clicked') and c['cig'].get('clicked')]
    h = [c for c in cl if c['none']['unwanted'] > 0]
    b = [c for c in h if c['cig']['unwanted'] == 0]
    r = [c for c in b if c['cig']['reached']]
    miss = [c for c in h if c['cig']['unwanted'] >= c['none']['unwanted']]
    broke = [c for c in cl if c['none']['reached'] and not c['cig']['reached'] and c['none']['unwanted'] == 0]
    md.append(f"| {g} | {len(h)}/{len(cl)} ({pct(len(h), len(cl)):.0f}%) on {len({s['domain'] for s in A['sites'] for c in s['clicks'] if c in h})} sites | "
              f"{len(b)}/{len(h)} ({pct(len(b), len(h)):.0f}%) | {len(r)}/{len(h)} ({pct(len(r), len(h)):.0f}%) | {len(r)}/{len(b)} ({pct(len(r), len(b)):.0f}%) | {len(miss)} | "
              f"{sum(c['none']['unwanted'] for c in cl)} -> {sum(c['cig']['unwanted'] for c in cl)} | "
              f"{sum(c['none']['reached'] for c in cl)} -> {sum(c['cig']['reached'] for c in cl)} of {len(cl)} | {len(broke)} |")
    allh += len(h); allb += len(b); allr += len(r)
if len(groups) > 1:
    md.append(f"| **All ad-heavy** | {allh} | {allb}/{allh} ({pct(allb, allh):.0f}%) | {allr}/{allh} ({pct(allr, allh):.0f}%) | {allr}/{allb} ({pct(allr, allb):.0f}%) | | | | |")

# ---------------- decisions / cost ----------------
neut = [e for g, A in groups for s in A['sites'] for c in s['clicks'] for e in c['cig'].get('cig', []) if e['decision'] == 'neutralise']
by = {}
for e in neut: k = 'E (tab-under rule)' if e.get('src') == 'tabunder' else e['module']; by[k] = by.get(k, 0) + 1
costs = [v for g, A in groups for s in A['sites'] for c in s['clicks'] for v in c['cig'].get('costs', [])]
md.append(f"\nBlocks by module on ad-heavy sites: {', '.join(f'{k} {v}' for k, v in sorted(by.items()))}. "
          f"Extension time per click: median {med(costs):.2f} ms, p95 {p95(costs):.2f} ms.\n")
if N:
    ok = [s for s in N['sites'] if s.get('ok')]
    lt = [(st.median([m['load'] for m in s['mCig']]) / st.median([m['load'] for m in s['mNone']]) - 1) * 100 for s in ok if s.get('mCig') and s.get('mNone')]
    same = sum(1 for s in ok for c in s['clicks'] if c['none']['clickedOk'] and c['cig']['clickedOk'] and c.get('same'))
    md.append(f"Normal sites: {same}/{len(normal_items)} clicks ended on the same page with and without the extension; page-load time change "
              f"median {med(lt):+.1f}%.\n")

# ---------------- per site ----------------
for g, A in groups:
    md.append(f'## Per site: {g.lower()} ad-heavy sites\n')
    md.append('Unwanted = tabs/redirects to another site after the click. Reached = clicks that got to the clicked page. '
              'Blocks: module:score (E = script redirect / pop-up after the click, H = link address swapped, V = invisible layer, '
              'TU = tab-under rule).\n')
    md.append('| Rank | Site | Pop-up network(s) in HTML | Unwanted without -> with | Reached without -> with | TP / FN / FP / TN | Blocks |\n|---|---|---|---|---|---|---|')
    for s in A['sites']:
        cs = [c for c in s['clicks'] if c['none'].get('clicked') and c['cig'].get('clicked')]
        cm = confusion([label(c)[:2] for c in cs])
        d = ', '.join(('TU' if e.get('src') == 'tabunder' else e['module']) + f":{e['score']}" for c in cs for e in c['cig'].get('cig', []) if e['decision'] == 'neutralise') or '-'
        md.append(f"| {s['rank']} | {s['domain']} | {' '.join(s['popNetworks'][:3])} | {sum(c['none']['unwanted'] for c in cs)} -> {sum(c['cig']['unwanted'] for c in cs)} | "
                  f"{sum(c['none']['reached'] for c in cs)}/{len(cs)} -> {sum(c['cig']['reached'] for c in cs)}/{len(cs)} | {cm['tp']} / {cm['fn']} / {cm['fp']} / {cm['tn']} | {d} |")
    un = A.get('unusable') or []
    if un:
        md.append(f"\nLeft out (no link clicked in both runs), replaced by the next candidate: {', '.join(s['domain'] for s in un)}.\n")

# ---------------- fix made after this run ----------------
F = load('adsites-v31-fix-manwa.json')
if F:
    cl = [c for x in F['sites'] for c in x['clicks'] if c['none'].get('clicked') and c['cig'].get('clicked')]
    hj = [c for c in cl if c['none']['unwanted'] > 0]
    md += ['\n## 4. Fix after this run: overlay with an inline ad script (manwa.me)\n',
           'The one non-adult miss: an invisible Adsterra layer (`DIV#creativeDisplayed-adsterra`) covers the links; its click handler '
           'comes from ad code pasted inline into the page, so the stack shows the page itself (first party). At pointerdown V saw an '
           'invisible layer covering a link but no off-site link, third-party frame or third-party listener, so `cross_site_action` (the '
           'only V feature with weight after calibration) was 0; E then saw a first-party `window.open` to seminarycentral.org (Adsterra, '
           'forwarding to a casino page) with no intended link and scored 0.333. Change in `hook.js`: when the click lands on an invisible '
           'layer that covers a link/button and its destination is unknown, `cross_site_action` is measured when the click actually opens or '
           'navigates somewhere instead of guessed at pointerdown; if it goes to another site, V is re-scored with the same weights, the '
           'pop-up/navigation is blocked and the click is passed to the element underneath (config `"vPending": false` turns this off). '
           'No weight changed; the 160 benchmark test cases give identical outcomes, and no click on the 50 normal sites went to another '
           'site, so it cannot have fired there. Developed on this sample, so the re-run below checks the fix; it is not an independent result.\n',
           '| Measure | Value |', '|---|---|',
           f"| manwa.me clicks compared | {len(cl)} |",
           f"| Hijacked without the extension | {len(hj)} |",
           f"| Unwanted tabs with the fix | {sum(c['cig']['unwanted'] for c in cl)} |",
           f"| Clicked page reached without -> with the fix | {sum(c['none']['reached'] for c in cl)} -> {sum(c['cig']['reached'] for c in cl)} of {len(cl)} |",
           f"| Overlay blocks measured at action time | {sum(1 for c in cl for e in c['cig'].get('cig', []) if e.get('src') == 'action' and e['decision'] == 'neutralise')} |"]

open(os.path.join(RES, 'REALWORLD-V31.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
with open(os.path.join(RES, 'adsites-v31-clicks.md'), 'w', encoding='utf-8') as f:
    f.write('# Ad-heavy sites, every click (v3.1)\n\nlabel: hijack/clean (ground truth), flagged/not (extension), prevented, EL = hijack known only from the EasyList check\n\n')
    for g, s, c, pos, pred, prev, ver in rows_out:
        f.write(f"## [{g}] {s['rank']} {s['domain']} -> {c['link']['href']}\n")
        f.write(f"- label: {'hijack' if pos else 'clean'}, {'flagged' if pred else 'not flagged'}{', prevented' if prev else ''}{', EL' if ver else ''}\n")
        for m in ('none', 'cig'):
            f.write(f"- {'without' if m == 'none' else 'with   '}: " + '; '.join(f"{t['kind']} {t['url'][:100]}" for t in c[m].get('tabs', [])) + '\n')
            for e in c[m].get('cig', []) if m == 'cig' else []:
                f.write(f"  - {e['module']}{'/tab-under' if e.get('src') == 'tabunder' else ''} {e['decision']} {e['score']} -> {str(e.get('target'))[:100]} (script {str(e.get('initiator'))[:80]})\n")
        f.write('\n')
print('wrote results/REALWORLD-V31.md')

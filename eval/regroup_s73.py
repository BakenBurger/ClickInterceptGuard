"""Regroups the 7:3-split real-world run by what the site IS, not by which ad script it loads.

Why: the old "ad-heavy" group (64 sites) was chosen by one rule: the home page loads a script from a pop-up ad
network in EasyList. That rule also caught 34 mainstream sites (news, shops, an airline, a VPN, cinemas, forums),
mostly because of one ad-recovery script (content-loader.com) or affiliate scripts, and 2 gambling sites.
This script puts every site into one of two groups by hand-checked category and recomputes the results
from the SAME per-click data. No site is visited again; each click keeps its own truth label.

  high-risk   free streaming / anime / manga / novel / APK-mod / torrent / file-hosting sites (28)
  mainstream  the 34 mainstream sites from the old ad-heavy list + the 50 normal Tranco sites (84)
  dropped     2 gambling sites (babu88q.com: casino + sportsbook; 77w19.com: online slots), user's rule

Click truth (unchanged, same as before):
  lenient positive = an unwanted tab/redirect to another site appeared without OR with TruthClick,
                     or TruthClick blocked a destination that is a known ad domain (EasyList ||domain^ rule)
  strict positive  = an unwanted tab/redirect appeared without TruthClick
  predicted        = TruthClick neutralised something on that click. Normal-site clicks are negatives.

Usage: python eval/regroup_s73.py <easylist.txt>   (download: https://easylist.to/easylist/easylist.txt)
Writes results/split73/REGROUPED-S73.md and results/split73/sites-112-regrouped.csv
"""
import csv, json, os, re, sys
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = os.path.join(ROOT, 'results', 'split73')

HIGH_RISK = set('''liteapks.com naijaprey.tv animevost.org manwa.me katfile.com animesdigital.org animeallstar30.com
mtl-novel.com klmanga.chat streamruby.com apksum.com mangayi.com smartpelis.tv todaytvseries.one episodebd.com
devilnovels.com torrentkitty.tv filmyhit.com ridomovies.org watchlakorn.in worldofmods.ru comichubfree.com
farsi4hd.com shademanga.com filmezek.com torfiles.ru fsharetv.com moviebaztv.com'''.split())
GAMBLING = {'babu88q.com', '77w19.com'}

# known ad domains: every ||domain^ rule in EasyList without a domain= restriction
AD = set()
for line in open(sys.argv[1], encoding='utf-8'):
    m = re.match(r'^\|\|([a-z0-9.-]+)\^(?:\$(.*))?$', line.strip(), re.I)
    if m and 'domain=' not in (m.group(2) or ''):
        AD.add(m.group(1).lower())

def is_ad(url):
    try: h = urlparse(url if '://' in url else 'https://' + url).hostname or ''
    except Exception: return False
    p = h.lower().split('.')
    return any('.'.join(p[i:]) in AD for i in range(len(p) - 1))

def confusion(items):
    tp = sum(1 for p, q in items if p and q); fn = sum(1 for p, q in items if p and not q)
    fp = sum(1 for p, q in items if not p and q); tn = len(items) - tp - fn - fp
    P = tp / (tp + fp) if tp + fp else None; Rc = tp / (tp + fn) if tp + fn else None
    F = 2 * P * Rc / (P + Rc) if P and Rc else None
    return dict(n=len(items), tp=tp, fn=fn, fp=fp, tn=tn, P=P, R=Rc, F=F,
                fpr=fp / (fp + tn) if fp + tn else None, fnr=fn / (tp + fn) if tp + fn else None)

f3 = lambda v: '-' if v is None else f'{v:.3f}'

# ---- per-click records ----
clicks, ranks = [], {}
for name in ['adsites-s73-adheavy.json', 'adsites-s73-adheavy-extra.json']:
    for s in json.load(open(os.path.join(R, name), encoding='utf-8'))['sites']:
        ranks[s['domain']] = s['rank']
        for c in s['clicks']:
            if not (c['none'].get('clicked') and c['cig'].get('clicked')): continue
            neut = [e for e in c['cig'].get('cig', []) if e['decision'] == 'neutralise']
            seen = c['none']['unwanted'] > 0 or c['cig']['unwanted'] > 0
            clicks.append(dict(site=s['domain'], src='old ad-heavy list', lenient=seen or any(is_ad(str(e.get('target') or '')) for e in neut),
                               strict=c['none']['unwanted'] > 0, pred=bool(neut), c=c))
for s in json.load(open(os.path.join(R, 'realsites-s73-normal.json'), encoding='utf-8'))['sites']:
    ranks[s['domain']] = s['rank']
    if not s.get('ok'): continue
    for c in s['clicks']:
        if c['none']['clickedOk'] and c['cig']['clickedOk']:
            clicks.append(dict(site=s['domain'], src='old normal list', lenient=False, strict=False,
                               pred=any(e['decision'] == 'neutralise' for e in c['cig'].get('cig', [])), c=None))

def group(site):
    return 'dropped (gambling)' if site in GAMBLING else 'high-risk' if site in HIGH_RISK else 'mainstream'

old = list(csv.DictReader(open(os.path.join(R, 'sites-114.csv'), encoding='utf-8')))
for row in old:
    row['new_group'] = group(row['site'])
kept = [x for x in clicks if group(x['site']) != 'dropped (gambling)']
hr = [x for x in kept if group(x['site']) == 'high-risk']
ms = [x for x in kept if group(x['site']) == 'mainstream']

def nsites(rows, g): return sum(1 for r in old if r['new_group'] == g)

md = ['# Real-world results, regrouped by site type (7:3-split weights)\n',
      'Same per-click data as `REALWORLD-S73.md` (no site was visited again). Produced by `eval/regroup_s73.py`. '
      'Sites are grouped by what they are (checked by hand from the home page and the clicked links), not by which ad script they load.\n',
      f"- **High-risk sites** ({nsites(old, 'high-risk')}): free streaming, anime, manga, novel, APK/mod, torrent and file-hosting sites that load a pop-up / pop-under ad network.",
      f"- **Mainstream sites** ({nsites(old, 'mainstream')}): the 50 normal Tranco sites plus 34 mainstream sites (news, shops, airline, VPN, cinemas, forums) that were in the old ad-heavy list only because their page loads a script listed in EasyList's pop-up section (mostly content-loader.com, an ad-recovery script).",
      f"- **Dropped** ({nsites(old, 'dropped (gambling)')}): babu88q.com and 77w19.com are gambling sites (no hijack and no block on either).\n",
      '## Detection (click level)\n',
      '| Set | Sites | Clicks | Def | TP | FN | FP | TN | Precision | Recall | F1 | FPR | FNR |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|']
for name, xs, ns in [('High-risk', hr, nsites(old, 'high-risk')), ('Mainstream', ms, nsites(old, 'mainstream')), ('**All (high-risk + mainstream)**', kept, nsites(old, 'high-risk') + nsites(old, 'mainstream'))]:
    for d in ['lenient', 'strict']:
        c = confusion([(x[d], x['pred']) for x in xs])
        md.append(f"| {name} | {ns} | {c['n']} | {d} | {c['tp']} | {c['fn']} | {c['fp']} | {c['tn']} | {f3(c['P'])} | {f3(c['R'])} | {f3(c['F'])} | {f3(c['fpr'])} | {f3(c['fnr'])} |")

cl = [x['c'] for x in hr]
h = [c for c in cl if c['none']['unwanted'] > 0]
b = [c for c in h if c['cig']['unwanted'] == 0 and any(e['decision'] == 'neutralise' for e in c['cig'].get('cig', []))]
r = [c for c in b if c['cig']['reached']]
clean = [c for c in cl if c['none']['unwanted'] == 0]
brk = [c for c in clean if c['none']['reached'] and not c['cig']['reached']]
hsites = {x['site'] for x in hr if x['c']['none']['unwanted'] > 0}
ms_old = [x['c'] for x in ms if x['c']]
md += ['\n## Protection\n',
       f"- High-risk sites: {len(h)} hijacked clicks on {len(hsites)} sites. Blocked {len(b)}/{len(h)}, restored {len(r)}/{len(h)}, breakage {len(brk)}/{len(clean)} clean clicks.",
       f"- Mainstream sites: {sum(1 for c in ms_old if c['none']['unwanted'] > 0)} hijacked clicks; TruthClick blocked on {sum(1 for x in ms if x['pred'])}/{len(ms)} clicks (false alarms); "
       f"breakage {sum(1 for c in ms_old if c['none']['reached'] and not c['cig']['reached'])}/{len(ms_old)} on the 34 former ad-heavy mainstream sites.",
       '- Every hijack destination was an advert (casino sign-up, game and shop affiliate links, notification-spam and adult-ad pages); none was a news site opening another news page.\n',
       '## Per site\n', 'Full list: `sites-112-regrouped.csv` (column `new_group`; the 2 gambling sites are marked dropped).\n']
open(os.path.join(R, 'REGROUPED-S73.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')

cols = ['site', 'new_group', 'type', 'tranco_rank', 'clicks_compared', 'hijacked_without_extension', 'hijacked_clicks', 'blocked_by_TruthClick', 'missed', 'blocks_on_no_ad_clicks', 'TruthClick_outcome']
with open(os.path.join(R, 'sites-112-regrouped.csv'), 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow([c if c != 'type' else 'old_type' for c in cols])
    for row in sorted(old, key=lambda r: ({'high-risk': 0, 'mainstream': 1}.get(r['new_group'], 2), int(r['tranco_rank']))):
        w.writerow([row[c] for c in cols])
print('\n'.join(md))

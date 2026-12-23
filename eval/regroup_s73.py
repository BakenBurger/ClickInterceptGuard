"""Regroups the 7:3-split real-world run by what the site IS, not by which ad script it loads.

Why: the old "ad-heavy" group (64 sites) was chosen by one rule: the home page loads a script from a pop-up ad
network in EasyList. That rule also caught 34 mainstream sites (news, shops, an airline, a VPN, cinemas, forums),
mostly because of one ad-recovery script (content-loader.com) or affiliate scripts, and 2 gambling sites.
This script puts every site into one of two groups by hand-checked category and recomputes the results
from the SAME per-click data. No site is visited again; each click keeps its own truth label.

  high-risk   free streaming / anime / manga / novel / APK-mod / torrent / file-hosting sites + 2 gambling sites (30)
  mainstream  the 34 mainstream sites from the old ad-heavy list + the 50 normal Tranco sites (84)
  The 2 gambling sites (babu88q.com: casino + sportsbook; 77w19.com: online slots) are kept in high-risk (user's choice, 21 Dec).

Click truth (unchanged, same as before):
  lenient positive = an unwanted tab/redirect to another site appeared without OR with TruthClick,
                     or TruthClick blocked a destination that is a known ad domain (EasyList ||domain^ rule)
  strict positive  = an unwanted tab/redirect appeared without TruthClick
  predicted        = TruthClick neutralised something on that click. Normal-site clicks are negatives.

Added 21 Dec 2026 (user asked to grow the test to 200 sites; high-risk first, then mainstream):
  - new high-risk sites: adsites-s73-highrisk-batch*.json (found by eval/screen-adheavy-extra.mjs --catdomain,
    titles checked by hand; no adult, no gambling)
  - new mainstream sites: realsites-s73-mainstream-extra-p*.json (Tranco 382KL from rank 2,126 on, in rank order,
    same script and rule as the 50 normal sites at ranks 2,041-2,125). Only the first usable ones in rank order are
    used, so that the total is exactly --total sites (default 200).

Usage: python eval/regroup_s73.py <easylist.txt> [--total 200]   (download: https://easylist.to/easylist/easylist.txt)
Writes results/3-real-websites/REGROUPED-S73.md and results/3-real-websites/sites-200.csv
(sites-200.csv = the old sites-114.csv plus the new sites, with the group of every site; column in_poster_run = Y for
the 114 sites behind the poster)
"""
import csv, glob, json, os, re, sys
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = os.path.join(ROOT, 'results', '3-real-websites')
RAW = os.path.join(R, 'raw')

HIGH_RISK = set('''liteapks.com naijaprey.tv animevost.org manwa.me katfile.com animesdigital.org animeallstar30.com
mtl-novel.com klmanga.chat babu88q.com 77w19.com streamruby.com apksum.com mangayi.com smartpelis.tv todaytvseries.one episodebd.com
devilnovels.com torrentkitty.tv filmyhit.com ridomovies.org watchlakorn.in worldofmods.ru comichubfree.com
farsi4hd.com shademanga.com filmezek.com torfiles.ru fsharetv.com moviebaztv.com'''.split())
GAMBLING = set()  # none dropped
TOTAL = int(sys.argv[sys.argv.index('--total') + 1]) if '--total' in sys.argv else 200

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
# every site gets one row (same columns as the old sites-114.csv); clicks keep their truth label
clicks, rows = [], []

def ad_site(s, old_type, batch):
    hij = blk = miss = fa = n = 0
    for c in s['clicks']:
        if not (c['none'].get('clicked') and c['cig'].get('clicked')): continue
        n += 1
        neut = [e for e in c['cig'].get('cig', []) if e['decision'] == 'neutralise']
        seen = c['none']['unwanted'] > 0 or c['cig']['unwanted'] > 0
        clicks.append(dict(site=s['domain'], lenient=seen or any(is_ad(str(e.get('target') or '')) for e in neut),
                           strict=c['none']['unwanted'] > 0, pred=bool(neut), c=c))
        if c['none']['unwanted'] > 0:
            hij += 1
            if c['cig']['unwanted'] == 0 and neut: blk += 1
            else: miss += 1
        elif neut: fa += 1
    out = []
    if hij: out.append(f'blocked {blk}/{hij} hijacks')
    if fa: out.append(f'{fa} block(s) on clicks with no ad seen without extension')
    rows.append(dict(site=s['domain'], old_type=old_type, tranco_rank=s['rank'], batch=batch, clicks_compared=n,
                     hijacked_without_extension='Y' if hij else 'N', hijacked_clicks=hij, blocked_by_TruthClick=blk, missed=miss,
                     blocks_on_no_ad_clicks=fa, TruthClick_outcome='; '.join(out) or 'no hijack, no action'))

def real_site(s, old_type, batch):
    n = fa = 0
    for c in s['clicks']:
        if c['none']['clickedOk'] and c['cig']['clickedOk']:
            n += 1
            pred = any(e['decision'] == 'neutralise' for e in c['cig'].get('cig', []))
            fa += pred
            clicks.append(dict(site=s['domain'], lenient=False, strict=False, pred=pred, c=None))
    rows.append(dict(site=s['domain'], old_type=old_type, tranco_rank=s['rank'], batch=batch, clicks_compared=n,
                     hijacked_without_extension='N', hijacked_clicks=0, blocked_by_TruthClick=0, missed=0,
                     blocks_on_no_ad_clicks=fa, TruthClick_outcome=f'{fa} false alarm(s)' if fa else 'no false alarm'))

def usable_real(s):
    # same rule as the 50 normal sites of the poster run: the home page loaded and had a same-site link
    # (4 of those 50 had no click that worked in both browsers; they still count as sites, with 0 clicks)
    return bool(s.get('ok'))

# the 114 sites behind the poster (11 Dec 2026 runs)
for name in ['adsites-s73-adheavy.json', 'adsites-s73-adheavy-extra.json']:
    for s in json.load(open(os.path.join(RAW, name), encoding='utf-8'))['sites']: ad_site(s, 'ad-heavy', 'poster (11 Dec)')
for s in json.load(open(os.path.join(RAW, 'realsites-s73-normal.json'), encoding='utf-8'))['sites']:
    if usable_real(s): real_site(s, 'normal', 'poster (11 Dec)')
n_poster = len(rows)

# new high-risk sites (21 Dec 2026)
for name in sorted(glob.glob(os.path.join(RAW, 'adsites-s73-highrisk-batch*.json'))):
    for s in json.load(open(name, encoding='utf-8'))['sites']:
        HIGH_RISK.add(s['domain']); ad_site(s, 'new high-risk', 'added 21 Dec')
# new mainstream sites (21 Dec 2026): first usable ones in Tranco rank order, until the total is TOTAL
extra = {}
for name in sorted(glob.glob(os.path.join(RAW, 'realsites-s73-mainstream-extra-p*.json'))):
    for s in json.load(open(name, encoding='utf-8'))['sites']:
        if usable_real(s) and s['domain'] not in {r['site'] for r in rows}: extra[s['domain']] = s
extra = sorted(extra.values(), key=lambda s: s['rank'])
need = max(0, TOTAL - len(rows))
for s in extra[:need]: real_site(s, 'new mainstream', 'added 21 Dec')
last_rank = extra[need - 1]['rank'] if need and len(extra) >= need else None

def group(site):
    return 'dropped (gambling)' if site in GAMBLING else 'high-risk' if site in HIGH_RISK else 'mainstream'

for i, row in enumerate(rows):
    row['group'] = group(row['site']); row['in_poster_run'] = 'Y' if i < n_poster else 'N'
hr = [x for x in clicks if group(x['site']) == 'high-risk']
ms = [x for x in clicks if group(x['site']) == 'mainstream']
ns = lambda g, pred=lambda r: True: sum(1 for r in rows if r['group'] == g and pred(r))

def table(title, xs_hr, xs_ms, n_hr, n_ms):
    out = [f'## {title}\n', '| Set | Sites | Clicks | Def | TP | FN | FP | TN | Precision | Recall | F1 | FPR | FNR |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|']
    for name, xs, n in [('High-risk', xs_hr, n_hr), ('Mainstream', xs_ms, n_ms), ('**All**', xs_hr + xs_ms, n_hr + n_ms)]:
        for d in ['lenient', 'strict']:
            c = confusion([(x[d], x['pred']) for x in xs])
            out.append(f"| {name} | {n} | {c['n']} | {d} | {c['tp']} | {c['fn']} | {c['fp']} | {c['tn']} | {f3(c['P'])} | {f3(c['R'])} | {f3(c['F'])} | {f3(c['fpr'])} | {f3(c['fnr'])} |")
    return out

def protection(xs_hr, xs_ms):
    cl = [x['c'] for x in xs_hr]
    h = [c for c in cl if c['none']['unwanted'] > 0]
    b = [c for c in h if c['cig']['unwanted'] == 0 and any(e['decision'] == 'neutralise' for e in c['cig'].get('cig', []))]
    r = [c for c in b if c['cig']['reached']]
    clean = [c for c in cl if c['none']['unwanted'] == 0]
    brk = [c for c in clean if c['none']['reached'] and not c['cig']['reached']]
    hs = {x['site'] for x in xs_hr if x['c']['none']['unwanted'] > 0}
    msa = [x['c'] for x in xs_ms if x['c']]
    return [f"- High-risk sites: {len(h)} hijacked clicks on {len(hs)} sites. Blocked {len(b)}/{len(h)}, restored {len(r)}/{len(h)}, breakage {len(brk)}/{len(clean)} clean clicks.",
            f"- Mainstream sites: {sum(1 for c in msa if c['none']['unwanted'] > 0)} hijacked clicks; TruthClick blocked on {sum(1 for x in xs_ms if x['pred'])}/{len(xs_ms)} clicks (false alarms); "
            f"breakage {sum(1 for c in msa if c['none']['reached'] and not c['cig']['reached'])}/{len(msa)} on the 34 former ad-heavy mainstream sites."]

poster = {r['site'] for r in rows if r['in_poster_run'] == 'Y'}
P = lambda xs: [x for x in xs if x['site'] in poster]
md = ['# Real-world results, grouped by site type (7:3-split weights)\n',
      'Produced by `eval/regroup_s73.py`. Sites are grouped by what they are (checked by hand from the home page and the clicked links), not by which ad script they load.\n',
      f"- **High-risk sites** ({ns('high-risk')}): free streaming, anime, manga, novel, APK/mod, torrent, sports-stream and file-hosting sites, plus 2 gambling sites (babu88q.com, 77w19.com), that load a pop-up / pop-under ad network. {ns('high-risk', lambda r: r['in_poster_run'] == 'N')} of them were added on 21 Dec 2026.",
      f"- **Mainstream sites** ({ns('mainstream')}): the 50 normal Tranco sites (ranks 2,041-2,125), 34 mainstream sites (news, shops, airline, VPN, cinemas, forums) that were in the old ad-heavy list only because their page loads a script listed in EasyList's pop-up section (mostly content-loader.com, an ad-recovery script), and {ns('mainstream', lambda r: r['in_poster_run'] == 'N')} Tranco sites added on 21 Dec 2026 in rank order from rank 2,126" + (f" to {last_rank:,}" if last_rank else '') + ' (same rule as the 50 normal sites).',
      f"- Total: {len(rows)} sites, {len(hr) + len(ms)} clicks. Per-site list: `sites-200.csv`.\n"]
md += table(f'Detection, all {len(rows)} sites (click level)', hr, ms, ns('high-risk'), ns('mainstream'))
md += ['\n## Protection, all sites\n'] + protection(hr, ms)
md += ['- Every hijack destination was an advert (casino sign-up, game and shop affiliate links, notification-spam and adult-ad pages); none was a news site opening another news page.\n']
md += table('Detection, the 114 poster sites only (same as REALWORLD-S73.md)', P(hr), P(ms), ns('high-risk', lambda r: r['in_poster_run'] == 'Y'), ns('mainstream', lambda r: r['in_poster_run'] == 'Y'))
md += ['\n## Protection, the 114 poster sites only\n'] + protection(P(hr), P(ms))
open(os.path.join(R, 'REGROUPED-S73.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')

cols = ['site', 'group', 'old_type', 'tranco_rank', 'in_poster_run', 'clicks_compared', 'hijacked_without_extension', 'hijacked_clicks', 'blocked_by_TruthClick', 'missed', 'blocks_on_no_ad_clicks', 'TruthClick_outcome']
with open(os.path.join(R, 'sites-200.csv'), 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(cols)
    for row in sorted(rows, key=lambda r: ({'high-risk': 0, 'mainstream': 1}.get(r['group'], 2), int(r['tranco_rank']))):
        w.writerow([row[c] for c in cols])
print('\n'.join(md))

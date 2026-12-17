"""Summary of the 7:3-split (split73) real-world rerun, AD-HEAVY sites only.

Reads   results/split73/adsites-s73-adheavy.json        (same 25 ad-heavy sites as v3.1)
        results/split73/adsites-s73-adheavy-extra.json  (extra ad-heavy sites from eval/screen-adheavy-extra.mjs)
        results/split73/realsites-s73-normal.json        (50 normal Tranco sites, false-alarm check)
Writes  results/split73/SUMMARY-S73-ADHEAVY.md
Per ad-site click: hijacked without = an unwanted (other-site) tab or redirect appeared without the extension;
got through = one appeared with the extension; blocked = the extension neutralised something on that click.
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'results', 'split73')
load = lambda n: json.load(open(os.path.join(D, n), encoding='utf-8'))
out = ['# Split73 real-world rerun: ad-heavy sites only', '']

def ad_summary(name, title):
    d = load(name)
    rows, tot = [], dict(sites=0, clicks=0, hij=0, hij_sites=0, through=0, blocked=0, saved=0, saved_blk=0, blocked_clean=0, reached_none=0, reached_cig=0)
    for s in d['sites']:
        cl = [c for c in s['clicks'] if c['none'].get('clicked') and c['cig'].get('clicked')]
        if not cl: continue
        h = sum(1 for c in cl if c['none'].get('unwanted', 0) > 0)
        t = sum(1 for c in cl if c['cig'].get('unwanted', 0) > 0)
        b = sum(1 for c in cl if c['cig'].get('cig'))
        sv = sum(1 for c in cl if c['none'].get('unwanted', 0) > 0 and c['cig'].get('unwanted', 0) == 0)
        sb = sum(1 for c in cl if c['none'].get('unwanted', 0) > 0 and c['cig'].get('unwanted', 0) == 0 and c['cig'].get('cig'))
        bc = sum(1 for c in cl if c['cig'].get('cig') and c['none'].get('unwanted', 0) == 0)
        tot['sites'] += 1; tot['clicks'] += len(cl); tot['hij'] += h; tot['hij_sites'] += h > 0; tot['through'] += t
        tot['blocked'] += b; tot['saved'] += sv; tot['saved_blk'] += sb; tot['blocked_clean'] += bc
        tot['reached_none'] += sum(1 for c in cl if c['none'].get('reached')); tot['reached_cig'] += sum(1 for c in cl if c['cig'].get('reached'))
        rows.append(f"| {s['rank']} | {s['domain']} | {' '.join(s.get('popNetworks', []))} | {len(cl)} | {h} | {t} | {b} |")
    out.extend([f'## {title}', f'`{name}`: {tot["sites"]} usable sites ({len(d.get("unusable", []))} unusable), {tot["clicks"]} clicks compared', '',
        f'- clicks hijacked without the extension: **{tot["hij"]}** on **{tot["hij_sites"]}** sites',
        f'- unwanted tab/redirect with the extension (got through): **{tot["through"]}**',
        f'- hijacked clicks the extension stopped (hijack without, none with): **{tot["saved"]} / {tot["hij"]}**; with an extension block on that same click: **{tot["saved_blk"]}** (the rest: no ad fired in the run with the extension, ads rotate)',
        f'- clicks where the extension neutralised something: {tot["blocked"]} (of which {tot["blocked_clean"]} had no hijack in the run without it; ads rotate, so some are still real ad overlays)',
        f'- intended page reached: {tot["reached_none"]} without, {tot["reached_cig"]} with', '',
        '| rank | site | pop networks in HTML | clicks | hijacked without | got through with | blocked by CIG |', '|---|---|---|---|---|---|---|', *rows, ''])
    return tot

a = ad_summary('adsites-s73-adheavy.json', 'Same 25 ad-heavy sites (v3.1 list), split73 weights')
b = ad_summary('adsites-s73-adheavy-extra.json', 'Extra ad-heavy sites (manga/anime, streaming, torrents, file hosts, APK), split73 weights')
r = load('realsites-s73-normal.json')
ok = [s for s in r['sites'] if s.get('ok')]
flag_sites, flags, clicks, same = 0, 0, 0, 0
for s in ok:
    f = [e for e in s['homeCig'] + [e for c in s['clicks'] for e in (c['cig'].get('cig') or [])] if e.get('decision') != 'allow']
    flags += len(f); flag_sites += bool(f); clicks += len(s['clicks']); same += sum(1 for c in s['clicks'] if c.get('same'))
out.extend(['## 50 normal sites (false alarms), split73 weights', f'`realsites-s73-normal.json`: {len(ok)} sites, {clicks} link clicks',
    f'- non-allow decisions (home-page load + clicks): **{flags}** on **{flag_sites}** sites',
    f'- clicks ending on the same page with and without the extension: {same} / {clicks}', ''])
out.extend(['## Notes', '- Only normal and ad-heavy sites are used. Extra sites were screened by eval/screen-adheavy-extra.mjs (domain / title / description / RTA + rating meta / adult-term count in the HTML / adult-only ad networks / gambling / infrastructure hosts) before any browser visit, then reviewed by hand; dropped candidates and reasons: data/split73/sites-adheavy-extra-dropped.csv.', '- babu88q.com in the original 25-site list looks like a betting site; it was kept so Step 1 uses the same sites as v3.1 (0 hijacks on it).', ''])
open(os.path.join(D, 'SUMMARY-S73-ADHEAVY.md'), 'w', encoding='utf-8').write('\n'.join(out))
print('\n'.join(out))

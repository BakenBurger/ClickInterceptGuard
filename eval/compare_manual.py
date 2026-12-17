"""Compare the manual check with the automated click-truth check on the SAME links, row by row.

Usage:  python eval/compare_manual.py <filled manual sheet .xlsx> results/clicktruth/manual30/clicks.csv
        (the automated run: node eval/clicktruth.mjs --list data/manual30-links.csv --name manual30)

Both sides use the same definitions (the strict ones of manual-test/score.py):
  truth (hijack)  = an ad / other-site tab or redirect appeared WITHOUT the extension
  flagged         = the extension blocked something / showed its notice WITH the extension on
Prints the agreement of the two truth labels (count and Cohen's kappa), the agreement of the flagged
column, both confusion matrices with precision / recall / F1 / FPR / FNR, and every row where they
disagree with the path of the automated evidence (screenshots, URL chain, extension log) for that row.
Writes results/clicktruth/manual30/MANUAL-VS-AUTO.md next to the CSV.
"""
import csv, os, sys
import openpyxl

def yn(v):
    v = str(v if v is not None else '').strip().lower()
    return 1 if v in ('y', 'yes', '1', 'true') else 0 if v in ('n', 'no', '0', 'false') else None

def kappa(a, b):
    n = len(a)
    if not n: return float('nan')
    po = sum(1 for x, y in zip(a, b) if x == y) / n
    pa, pb = sum(a) / n, sum(b) / n
    pe = pa * pb + (1 - pa) * (1 - pb)
    return (po - pe) / (1 - pe) if pe < 1 else 1.0

def conf(truth, pred):
    tp = sum(1 for t, p in zip(truth, pred) if t and p); fn = sum(1 for t, p in zip(truth, pred) if t and not p)
    fp = sum(1 for t, p in zip(truth, pred) if not t and p); tn = len(truth) - tp - fn - fp
    P = tp / (tp + fp) if tp + fp else float('nan'); R = tp / (tp + fn) if tp + fn else float('nan')
    F = 2 * P * R / (P + R) if tp else 0.0
    return dict(TP=tp, FN=fn, FP=fp, TN=tn, Precision=P, Recall=R, F1=F, FPR=fp / (fp + tn) if fp + tn else float('nan'), FNR=fn / (tp + fn) if tp + fn else float('nan'))

xlsx, auto_csv = sys.argv[1], sys.argv[2]
ws = openpyxl.load_workbook(xlsx, data_only=True)['Fill in']
man = {}
for r in ws.iter_rows(min_row=2, values_only=True):
    if not r[0] or not r[1]: continue
    m = dict(adtab_without=yn(r[5]), reached_without=yn(r[6]), flagged_with=yn(r[7]), adtab_with=yn(r[8]), reached_with=yn(r[9]))
    if None not in m.values(): man[str(r[0])] = dict(site=r[1], link=r[4], **m)
auto = {}
for r in csv.DictReader(open(auto_csv, encoding='utf-8')):
    auto[r['click_id'].split(':')[0]] = r

# rows where the original link was gone from the home page and another link was clicked are not the same click
subst = [i for i in man if i in auto and auto[i].get('substituted_for')]
ids = [i for i in man if i in auto and i not in subst]
mt = [man[i]['adtab_without'] for i in ids]; at = [int(auto[i]['truth_hijack_strict']) for i in ids]
mf = [man[i]['flagged_with'] for i in ids]; af = [int(auto[i]['tc_decision'] in ('warn', 'neutralise')) for i in ids]
f = lambda v: f'{v:.3f}' if isinstance(v, float) else str(v)
L = ['# Manual check vs automated check (same links)', '',
     f'Rows compared: {len(ids)} (manual rows filled: {len(man)}, automated rows: {len(auto)}; '
     f'left out because the original link was gone and another link was clicked: {len(subst)}'
     + (f" ({', '.join(subst)})" if subst else '') + ').', '',
     '## Agreement', '', '| Column | Agree | Cohen\'s kappa |', '|---|---|---|',
     f'| Truth: ad / other-site tab without the extension | {sum(x == y for x, y in zip(mt, at))}/{len(ids)} | {f(kappa(mt, at))} |',
     f'| Extension flagged the click (blocked or notice) | {sum(x == y for x, y in zip(mf, af))}/{len(ids)} | {f(kappa(mf, af))} |', '',
     '## Metrics on each side', '', '| Metric | Manual | Automated |', '|---|---|---|']
M, A = conf(mt, mf), conf(at, af)
for k in M: L.append(f'| {k} | {f(M[k])} | {f(A[k])} |')
L += ['', '## Rows that disagree', '', 'Pop-up ad networks rotate and often fire once per visitor, so some disagreement between two separate visits is expected; '
      'the evidence file shows exactly what the automated visit saw.', '', '| # | Site | Truth man/auto | Flagged man/auto | Automated: where the click went | Evidence |', '|---|---|---|---|---|---|']
for i, a, b, c, d in zip(ids, mt, at, mf, af):
    if a != b or c != d:
        r = auto[i]
        L.append(f"| {i} | {man[i]['site']} | {a}/{b} | {c}/{d} | {r['without_final_urls'].replace('|', '/')} | {r['evidence_file']} |")
out = os.path.join(os.path.dirname(os.path.abspath(auto_csv)), 'MANUAL-VS-AUTO.md')
open(out, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('\n'.join(L)); print('\nwrote', out)

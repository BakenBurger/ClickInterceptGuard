"""Score the filled manual test sheet and the automated run on the SAME rows, side by side.
Usage:  python score.py manual-test-sheet.csv
Only rows where all five man_* columns are filled (Y/N or 1/0) are scored.

Definitions (identical for manual and automated, the 'strict' definition of the repo report):
  positive (hijack)   = an ad / unwanted tab or redirect to another site appeared WITHOUT the extension
  predicted positive  = the extension flagged the click (blocked something / showed its notice) WITH the extension on
  TP = positive & flagged   FN = positive & not flagged   FP = not positive & flagged   TN = neither
  Precision = TP/(TP+FP)  Recall = TP/(TP+FN)  F1 = 2PR/(P+R)  FPR = FP/(FP+TN)  FNR = FN/(TP+FN)
  Block rate   = positives with no ad tab with the extension / positives
  Restoration  = positives with no ad tab AND the clicked page reached, with the extension / positives
  Breakage     = negatives reached without the extension but not with it / negatives reached without
"""
import csv, sys

def yn(v):
    v = (v or '').strip().lower()
    if v in ('y', 'yes', '1', 'true'): return 1
    if v in ('n', 'no', '0', 'false'): return 0
    return None

def metrics(rows, p):
    pos = lambda r: r[p + 'adtab_without']
    tp = sum(1 for r in rows if pos(r) and r[p + 'flagged_with'])
    fn = sum(1 for r in rows if pos(r) and not r[p + 'flagged_with'])
    fp = sum(1 for r in rows if not pos(r) and r[p + 'flagged_with'])
    tn = sum(1 for r in rows if not pos(r) and not r[p + 'flagged_with'])
    P = tp / (tp + fp) if tp + fp else float('nan'); R = tp / (tp + fn) if tp + fn else float('nan')
    F1 = 2 * P * R / (P + R) if tp else (0.0 if tp + fp + fn else float('nan'))
    npos = tp + fn
    blk = sum(1 for r in rows if pos(r) and not r[p + 'adtab_with'])
    rst = sum(1 for r in rows if pos(r) and not r[p + 'adtab_with'] and r[p + 'reached_with'])
    negs = [r for r in rows if not pos(r)]
    out = {'TP': tp, 'FN': fn, 'FP': fp, 'TN': tn, 'Precision': P, 'Recall': R, 'F1': F1,
           'FPR': fp / (fp + tn) if fp + tn else float('nan'), 'FNR': fn / npos if npos else float('nan'),
           'Accuracy': (tp + tn) / len(rows) if rows else float('nan'),
           'Block rate': f'{blk}/{npos}', 'Restoration': f'{rst}/{npos}'}
    if p == 'man_':
        base = [r for r in negs if r['man_reached_without']]
        out['Breakage'] = f"{sum(1 for r in base if not r['man_reached_with'])}/{len(base)}"
    else:
        out['Breakage'] = '0 (report)'
    return out

rows = []
for r in csv.DictReader(open(sys.argv[1] if len(sys.argv) > 1 else 'manual-test-sheet.csv', encoding='utf-8-sig')):
    m = {k: yn(r[k]) for k in ('man_adtab_without', 'man_reached_without', 'man_flagged_with', 'man_adtab_with', 'man_reached_with')}
    if None in m.values(): continue
    a = {k: int(r[k]) for k in ('auto_adtab_without', 'auto_flagged_with', 'auto_adtab_with', 'auto_reached_with')}
    rows.append({**r, **m, **a})

print(f'Rows scored: {len(rows)} clicks on {len({r["site"] for r in rows})} sites\n')
if not rows: sys.exit('Fill the man_* columns with Y or N first.')
M, A = metrics(rows, 'man_'), metrics(rows, 'auto_')
fmt = lambda v: f'{v:.3f}' if isinstance(v, float) else str(v)
print(f'{"Metric":<13}{"Manual":>12}{"Automated":>12}')
for k in M: print(f'{k:<13}{fmt(M[k]):>12}  {fmt(A[k]):>12}')
agree = sum(1 for r in rows if r['man_adtab_without'] == r['auto_adtab_without'])
print(f'\nGround truth agreement (ad tab without the extension, manual vs automated): {agree}/{len(rows)}')
print('Rows where they disagree (ads rotate, so some disagreement is expected):')
for r in rows:
    if r['man_adtab_without'] != r['auto_adtab_without'] or r['man_flagged_with'] != r['auto_flagged_with']:
        print(f"  {r['id']}: ad tab without man/auto {r['man_adtab_without']}/{r['auto_adtab_without']}, flagged man/auto {r['man_flagged_with']}/{r['auto_flagged_with']}")

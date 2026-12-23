# 7:3 pilot:test split: what changes (measured 11 Dec 2026)

Old results are untouched. Everything here is new: `data/split73.json`, `eval/make_split73.py`,
`eval/calibrate_split.py`, `results/split73/` and `results/split42/`.

## The split
- 240 self-built pages (40 templates x 6 variants). 7:3 = **168 pilot / 72 test**.
- 6 variants do not divide 7:3, so the split is made by page, stratified by template and label, seed 2026:
  every template keeps 4 pilot variants, and 8 templates (4 deceptive, 4 benign, spread over H/E/V) get a 5th.
  Which variants go to pilot is drawn at random per template.
- Pilot: 80 deceptive + 88 benign. Test: **34 deceptive + 38 benign** (H 10+13, E 13+14, V 11+11).
- Calibration code is unchanged (`calibrate.py`: weights in {0,1,2,3}, max F1 with FPR <= 5 % on the pilot pages).
  The wrapper reproduces the old config and F1 0.923 exactly when given the old split.

## Weights and thresholds (new vs old)
| Module | Old (80 pilot) | New (168 pilot) |
|---|---|---|
| H | href_changed 3, cross_site 3, third_party_writer 3, post_load 3, click_time 1, wraps_original 1, element_swap 3; warn 0.5, act 0.7 | href_changed 1, cross_site 1, third_party_writer 2, post_load 1, click_time 1, wraps_original 1, element_swap 3; warn 0.3, act 0.55 |
| E | all six = 1; warn 0.45, act 0.5 | broad_scope 1, other five 0; warn 0.35, act 0.5 |
| V | cross_site_action 1, others 0; act 0.5 | unchanged |

Why: two benign templates (Eb6 share widget, Hb7 regional-store link rewriter) are false positives under the old
weights. Both happened to be among the templates drawn to give 5 pilot pages, so the old weights now give
5/88 = 5.7 % FPR on the pilot set, just over the 5 % cap. The search therefore picked stricter weights with 0 false
positives, which lowers recall on H (and drops one E template).

## Table 1 (test split, 72 pages; old = 160 pages)
| Tool | Blocked | Restored | Breakage | Old blocked / restored / breakage |
|---|---|---|---|---|
| No extension | 0% | 0% | 0% | 0 / 0 / 0 |
| **TruthClick** | **82.4%** (28/34) | **82.4%** | **0%** (0/38) | 94.7 / 94.7 / 9.5 |
| uBlock Origin Lite | 0% | 0% | 0% | 0 / 0 / 0 |
| PopupGuard | 32.4% | 5.9% | 13.2% | 31.6 / 5.3 / 14.3 |
| Popup Blocker (strict) | 38.2% | 20.6% | 13.2% | 36.8 / 21.1 / 14.3 |
| Redirect Blocker (on) | 55.9% | 0% | 18.4% | 76.3 / 13.2 / 18.1 |
| Redirect Shield (on) | 79.4% | 20.6% | 21.1% | 80.3 / 22.4 / 23.8 |

Missed by TruthClick: Hd1-v5, Hd5-v1, Hd5-v5, Hd6-v3, Hd6-v4 (hyperlink) and Ed7-v3 (event handler).
Baselines: fresh CRX downloads today (uBOL 2026.1210.1510, PopupGuard 1.4.0, Popup Blocker strict 0.9.4,
Redirect Blocker 3.4.2, Redirect Shield 1.0.0). On the 56 pages shared with the old test set every baseline gave
the same outcome as the 10 Dec run, except Redirect Blocker, which is timing-dependent: a second run today
changed 3 more pages (run 2: 50.0 / 0 / 15.8). Treat its numbers as +-10 points.

## Detection (TruthClick, test split)
Precision **1.000** | Recall **0.824** | **F1 0.903** | FPR **0.000** | FNR 0.176 | Accuracy 0.917 | ROC AUC 0.969
(old: P 0.900, R 0.947, F1 0.923, FPR 0.095, Acc 0.925, AUC 0.983). The live run and the offline log-based
calculation agree exactly.
Per type F1: H **0.667** (old 0.833), E **0.960** (old 0.933), V 1.000 (same).

## RQ3 ablation (test split)
| Variant | F1 new | F1 old |
|---|---|---|
| Weighted (calibrated) | **0.903** | 0.923 |
| Equal weights | **0.839** | 0.833 |
| Strongest single indicator | **0.848** (H element_swap, E broad_scope, V cross_site_action) | 0.824 |

Weighted is still best, but single now beats equal, and the E module now relies on one indicator.
Leave-one-out: most important are E broad_scope (F1 0.64 without it) and V cross_site_action (0.667);
H indicators each cost 0.02-0.04. Sensitivity: F1 0.903 for tau_act 0.55-0.60, 0.807 above 0.65, and FPR
jumps to 13 % at 0.50.

## How stable is this? (10 other seeds, same procedure)
Test F1 ranged 0.903-0.914 (FPR 5-11 %). When neither Eb6 nor Hb7 is drawn for a 5th pilot page, the old
weights survive and F1 is 0.914. So the split's effect on F1 is about -0.01 to -0.02; the larger shifts in
block/restore/breakage come from the cap being hit on seed 2026.

## Nearest variant-level alternative: 4:2 (v0-v3 pilot, v4-v5 test, 160/80 = 67:33)
Same weights and thresholds as the current poster and the same F1 0.923, P 0.900, R 0.947, FPR 0.095;
ablation 0.923 / 0.833 / 0.824 (`results/split42/`). Variants of a template behave identically, so all
percentages stay the same; only page counts change (80 pilot -> 160, 160 test -> 80).

## Real-world Table 2
Not rerun. It depends on the config: with the new weights, E only fires on listeners attached to
window/document/body, and H needs a higher share of indicators. If the poster adopts the 7:3 config,
`eval/adsites.mjs` should be rerun locally with `results/split73/config.json` before Table 2 is quoted with it.

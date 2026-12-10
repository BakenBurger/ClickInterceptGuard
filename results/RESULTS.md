# Results (measured)

All numbers below were produced by the scripts in `eval/` on the self-built benchmark (test split only) and on Tranco top sites. Nothing is estimated. The benchmark is small and self-built, so the results show that the prototype works on known technique families; they are not a measurement of real-world prevalence.

## Dataset

| Part | Hyperlink (H) | Event-handler (E) | Overlay (V) | Total |
|---|---|---|---|---|
| Pilot split, deceptive | 12 | 14 | 12 | 38 |
| Pilot split, benign twins | 14 | 16 | 12 | 42 |
| Test split, deceptive | 24 | 28 | 24 | 76 |
| Test split, benign twins | 28 | 32 | 24 | 84 |
| Tranco top sites, v1 run (legitimate) | - | - | - | 42 sites, 117 link clicks |
| Tranco top sites, v2 fresh held-out (legitimate) | - | - | - | 50 sites, 139 link clicks |

## Comparison on the test split (same pages, same browser, same scripted clicks)

Block success = deceptive pages where the unwanted (ad) page was never reached. Restoration success = deceptive pages where the user also reached what they clicked on (intended page or action). Breakage = benign pages where the intended result was not reached.

| Tool | Block success | Restoration success | Breakage (benign) | H block / restore | E block / restore | V block / restore |
|---|---|---|---|---|---|---|
| No extension | 0.0% | 0.0% | 0.0% | 0% / 0% | 0% / 0% | 0% / 0% |
| Click Intent Guard (proposed, v2) | 94.7% | 94.7% | 9.5% | 83% / 83% | 100% / 100% | 100% / 100% |
| Click Intent Guard v1 | 94.7% | 94.7% | 9.5% | 83% / 83% | 100% / 100% | 100% / 100% |
| uBlock Origin Lite | 0.0% | 0.0% | 0.0% | 0% / 0% | 0% / 0% | 0% / 0% |
| PopupGuard | 31.6% | 5.3% | 14.3% | 0% / 0% | 71% / 14% | 17% / 0% |
| Popup Blocker (strict) | 36.8% | 21.1% | 14.3% | 17% / 0% | 71% / 57% | 17% / 0% |
| Redirect Blocker (switched on) | 76.3% | 13.2% | 18.1% | 100% / 0% | 64% / 36% | 67% / 0% |
| Redirect Shield (switched on) | 80.3% | 22.4% | 23.8% | 100% / 0% | 71% / 57% | 71% / 4% |

Pages: 76 deceptive, 84 benign (test split).

## Detection accuracy of Click Intent Guard v2 (test split, live run, calibrated weights)

A page counts as detected when any module reached the neutralise threshold (tau_act).

| Type | TP | FP | FN | TN | Precision | Recall | F1 | FPR | FNR | Accuracy |
|---|---|---|---|---|---|---|---|---|---|---|
| Hyperlink | 20 | 4 | 4 | 24 | 0.833 | 0.833 | 0.833 | 0.143 | 0.167 | 0.846 |
| Event-handler | 28 | 4 | 0 | 28 | 0.875 | 1.000 | 0.933 | 0.125 | 0.000 | 0.933 |
| Transparent overlay | 24 | 0 | 0 | 24 | 1.000 | 1.000 | 1.000 | 0.000 | 0.000 | 1.000 |
| All types | 72 | 8 | 4 | 76 | 0.900 | 0.947 | 0.923 | 0.095 | 0.053 | 0.925 |

Benign test pages that only got a warning (no blocking): 8.
ROC AUC of the page score (offline, from the log-only run on the same test pages): 0.9825.

Errors (for the discussion):

- Eb6-v2 (false positive on benign page)
- Eb6-v3 (false positive on benign page)
- Eb6-v4 (false positive on benign page)
- Eb6-v5 (false positive on benign page)
- Hd6-v2 (missed deceptive page)
- Hd6-v3 (missed deceptive page)
- Hd6-v4 (missed deceptive page)
- Hd6-v5 (missed deceptive page)
- Hb7-v2 (false positive on benign page)
- Hb7-v3 (false positive on benign page)
- Hb7-v4 (false positive on benign page)
- Hb7-v5 (false positive on benign page)

## Calibrated weights and thresholds (fitted on the pilot split only)

Grid search over w_i in {0,1,2,3} and tau_act in 0.3..0.95, maximising F1 with FPR <= 5% on 80 pilot pages.

| Module | Weights (indicator = w) | tau_warn | tau_act | Pilot F1 | Pilot FPR |
|---|---|---|---|---|---|
| Hyperlink | href_changed=3, cross_site=3, third_party_writer=3, post_load=3, click_time=1, wraps_original=1, element_swap=3 | 0.5 | 0.7 | 0.833 | 0.048 |
| Event-handler | third_party=1, cross_site_target=1, broad_scope=1, suppresses_default=1, new_window=1, deferred=1 | 0.45 | 0.5 | 0.933 | 0.048 |
| Transparent overlay | low_opacity=0, no_visible_content=0, covers_interactive=0, cross_site_action=1, positioned_on_top=0, third_party_inserted=0 | 0.45 | 0.5 | 1.000 | 0.000 |

## Ablation on the test split (RQ3: weighted vs unweighted vs single indicator)

Computed offline from the indicator logs of the log-only run on the test pages, with weights and thresholds re-fitted on the pilot split for each variant.

| Variant | Precision | Recall | F1 | FPR | AUC |
|---|---|---|---|---|---|
| weighted (calibrated) | 0.900 | 0.947 | 0.923 | 0.095 | 0.9825 |
| equal weights | 0.882 | 0.789 | 0.833 | 0.095 | 0.9555 |
| single strongest indicator (H:element_swap, E:third_party, V:cross_site_action) | 0.933 | 0.737 | 0.824 | 0.048 | 0.8534 |

Leave-one-indicator-out (F1 / FPR on test):

| Removed indicator | F1 | FPR |
|---|---|---|
| H without href_changed | 0.923 | 0.095 |
| H without cross_site | 0.833 | 0.095 |
| H without third_party_writer | 0.865 | 0.095 |
| H without post_load | 0.923 | 0.095 |
| H without click_time | 0.923 | 0.095 |
| H without wraps_original | 0.923 | 0.095 |
| H without element_swap | 0.895 | 0.095 |
| E without third_party | 0.919 | 0.048 |
| E without cross_site_target | 0.923 | 0.095 |
| E without broad_scope | 0.923 | 0.095 |
| E without suppresses_default | 0.923 | 0.095 |
| E without new_window | 0.923 | 0.095 |
| E without deferred | 0.923 | 0.095 |
| V without low_opacity | 0.923 | 0.095 |
| V without no_visible_content | 0.923 | 0.095 |
| V without covers_interactive | 0.923 | 0.095 |
| V without cross_site_action | 0.765 | 0.095 |
| V without positioned_on_top | 0.923 | 0.095 |
| V without third_party_inserted | 0.923 | 0.095 |

## Legitimate websites (Tranco top sites, list 382KL; RQ2)

Each site: home page loaded 3 times with and 3 times without the extension (alternating), then up to 3 visible same-site links clicked in both browsers. v1 = first calibrated version. Its false positives on real sites led to two rule changes (v2: E-module only judges navigations that leave the site and ignores blank pop-ups; V-module only judges layers that are invisible), plus two bug fixes (SVG icons counted as visible; Google `_gl` link decoration ignored). v2 was then checked on the same sites and on fresh sites that played no part in the changes.

| Measure | v1, first run | v2, same sites | v2, fresh held-out sites |
|---|---|---|---|
| Sites (Tranco ranks) | 42 (1-473) | 40 (1-473) | 50 (1005-2040) |
| Link clicks compared | 102 | 100 | 115 |
| Clicks ending on the same page with and without extension | 96/102 (94.1%) | 99/100 (99.0%) | 114/115 (99.1%) |
| Neutralise decisions (false positives) | 15 on 6 site(s) (14.3% of sites) | 0 on 0 site(s) (0.0% of sites) | 6 on 1 site(s) (2.0% of sites) |
| Warnings | 8 | 0 | 2 |
| Page-load time change, median / p95 | +6.2% / +84.1% | -3.8% / +40.7% | +1.8% / +34.2% |
| JS heap per page, median (without / with) | 20.2 / 21.6 MB | 19.0 / 20.0 MB | 11.8 / 13.6 MB |
| Extension time per click, median / p95 | 2.50 / 10.69 ms | 2.75 / 11.61 ms | 3.00 / 13.19 ms |

Every click that ended differently and every decision on a real site is listed in `realsites-diff.md`. Real sites change between loads (A/B tests, rotating content), so a different end page is not automatically breakage.

## Overhead in a controlled setting (local benchmark server, no internet noise)

84 benign test pages, each loaded 5 times without and 5 times with the extension, alternating order. Values are medians over pages of the per-page median.

| Measure | Without | With | Change |
|---|---|---|---|
| Load-event time | 17.80 ms | 22.90 ms | +5.10 ms (+28.7%) |
| DOMContentLoaded time | 17.45 ms | 22.40 ms | +4.95 ms (+28.4%) |
| JS heap used | 1.10 MB | 1.49 MB | +0.39 MB (+35.7%) |

Extension processing time per click on the benchmark: median 3.35 ms, p95 9.93 ms (n=160 clicks).

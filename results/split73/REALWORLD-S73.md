# Real-world results with the 7:3-split weights (ad-heavy only)

Computed from `results/split73/adsites-s73-adheavy.json` (same 25 ad-heavy sites as v3.1), `adsites-s73-adheavy-extra.json` (39 new ad-heavy sites screened for hijacking categories, adult sites excluded before any visit) and `realsites-s73-normal.json` (same 50 normal sites). Weights: `results/split73/config.json`. Headless Chrome, extension injected, each click without and with the extension in a fresh profile.

**Definitions.** Strict: positive = unwanted tab/redirect seen without the extension; flagged = the extension logged a neutralise. Lenient (repo report main row): positive also when an unwanted tab got through with the extension, or the extension blocked a known EasyList ad domain. Normal-site clicks are all negatives. Block = hijacked click with a neutralise and no unwanted tab; restore = blocked and clicked page reached.

## Detection

| Set | Clicks | Def | TP | FN | FP | TN | Precision | Recall | F1 | FPR | FNR |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Same 25 ad-heavy | 71 | strict | 2 | 0 | 1 | 68 | 0.667 | 1.000 | 0.800 | 0.014 | 0.000 |
| Same 25 ad-heavy | 71 | lenient | 2 | 0 | 1 | 68 | 0.667 | 1.000 | 0.800 | 0.014 | 0.000 |
| 39 new ad-heavy | 96 | strict | 4 | 7 | 8 | 77 | 0.333 | 0.364 | 0.348 | 0.094 | 0.636 |
| 39 new ad-heavy | 96 | lenient | 10 | 7 | 2 | 77 | 0.833 | 0.588 | 0.690 | 0.025 | 0.412 |
| All 64 ad-heavy | 167 | strict | 6 | 7 | 9 | 145 | 0.400 | 0.462 | 0.429 | 0.058 | 0.538 |
| All 64 ad-heavy | 167 | lenient | 12 | 7 | 3 | 145 | 0.800 | 0.632 | 0.706 | 0.020 | 0.368 |
| All + 50 normal | 276 | strict | 6 | 7 | 9 | 254 | 0.400 | 0.462 | 0.429 | 0.034 | 0.538 |
| All + 50 normal | 276 | lenient | 12 | 7 | 3 | 254 | 0.800 | 0.632 | 0.706 | 0.012 | 0.368 |

## Protection

| Set | Clicks | Hijacked without (sites) | Blocked (neutralise + no ad tab) | No ad tab with ext (any reason) | Restored | Breakage (clean clicks) |
|---|---|---|---|---|---|---|
| Same 25 ad-heavy | 71 | 2 (1) | 2/2 | 2/2 | 2/2 | 0/69 |
| 39 new ad-heavy | 96 | 11 (8) | 4/11 | 9/11 | 4/11 | 1/85 |
| All 64 ad-heavy | 167 | 13 (9) | 6/13 | 11/13 | 6/13 | 1/154 |

Normal sites: 50 sites, 109 clicks, neutralise decisions on 0 clicks (false alarms), 108/109 clicks ended on the same page with and without the extension.
Extension time per click: median 1.60 ms.

Hijacked clicks not counted as blocked (site, unwanted tabs without, with, neutralise decisions): apksum.com 1->0 n=0; todaytvseries.one 1->0 n=0; comichubfree.com 1->0 n=0; farsi4hd.com 1->1 n=0; fsharetv.com 1->0 n=0; moviebaztv.com 1->1 n=0; moviebaztv.com 1->0 n=0
Breakage cases: comichubfree.com https://comichubfree.com/comic/venom-2026

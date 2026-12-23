# Manual check vs automated check (same links)

Rows compared: 26 (manual rows filled: 30, automated rows: 29; left out because the original link was gone and another link was clicked: 3 (9, 10, 12)).

## Agreement

| Column | Agree | Cohen's kappa |
|---|---|---|
| Truth: ad / other-site tab without the extension | 21/26 | 0.496 |
| Extension flagged the click (blocked or notice) | 20/26 | 0.431 |

## Metrics on each side

| Metric | Manual | Automated |
|---|---|---|
| TP | 7 | 4 |
| FN | 1 | 1 |
| FP | 2 | 1 |
| TN | 16 | 20 |
| Precision | 0.778 | 0.800 |
| Recall | 0.875 | 0.800 |
| F1 | 0.824 | 0.800 |
| FPR | 0.111 | 0.048 |
| FNR | 0.125 | 0.200 |

## Rows that disagree

Pop-up ad networks rotate and often fire once per visitor, so some disagreement between two separate visits is expected; the evidence file shows exactly what the automated visit saw.

| # | Site | Truth man/auto | Flagged man/auto | Automated: where the click went | Evidence |
|---|---|---|---|---|---|
| 2 | animeallstar30.com | 0/1 | 1/1 | same tab: https://www.suncabo.com/rentals [unwanted] / new tab: https://animeallstar30.com/one-piece-1202-espanol/ [same-site-other] | evidence/2-animeallstar30.com/c1.json |
| 3 | apksum.com | 1/0 | 1/0 | same tab: https://apksum.com/app/lenovo-launcher/com.lenovo.launcher [intended] | evidence/3-apksum.com/c1.json |
| 5 | todaytvseries.one | 1/0 | 1/0 | same tab: https://todaytvseries.one/tvshows/georgie-mandys-first-marriage/ [intended] | evidence/5-todaytvseries.one/c1.json |
| 8 | comichubfree.com | 1/0 | 1/0 | same tab: https://comichubfree.com/comic/thor-2026 [intended] | evidence/8-comichubfree.com/c1.json |
| 13 | slate.com | 0/0 | 1/0 | same tab: https://slate.com/life/2026/12/nicky-hilton-rothschild-lobster-salad-nanny.html [intended] | evidence/13-slate.com/c1.json |
| 20 | liteapks.com | 1/0 | 1/0 | same tab: https://liteapks.com/app.html [intended] | evidence/20-liteapks.com/c1.json |
| 27 | flyfrontier.com | 0/0 | 0/1 | same tab: https://www.flyfrontier.com/ [stayed] | evidence/27-flyfrontier.com/c1.json |

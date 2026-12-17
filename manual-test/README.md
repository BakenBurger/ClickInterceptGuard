# Manual test of Table 2 (ad-heavy sites only)

Files: `manual-test-sheet.csv` (69 link clicks on the 25 ad-heavy sites from the automated run) and `score.py` (computes the metrics for your filled sheet and for the automated run on the same rows, side by side).

## Automated run: detection metrics

The definitions are the same as the repo report's strict row, and `score.py` uses them too:
- **Positive (hijack)**: an ad or unwanted tab/redirect to another site appeared when the link was clicked **without** the extension.
- **Predicted positive**: the extension flagged the click (it blocked something) **with** the extension on.
- TP = hijack and flagged, FN = hijack not flagged, FP = flagged but no hijack, TN = neither.
- Precision = TP/(TP+FP), Recall = TP/(TP+FN), F1 = 2PR/(P+R), FPR = FP/(FP+TN), FNR = FN/(TP+FN).

| Set | TP | FN | FP | TN | Precision | Recall | F1 | FPR | FNR |
|---|---|---|---|---|---|---|---|---|---|
| **ad-heavy (what you will test)** | 2 | 1 | 0 | 66 | 1.000 | 0.667 | 0.800 | 0.000 | 0.333 |
| All 100 real sites, strict | 38 | 4 | 5 | 203 | 0.884 | 0.905 | 0.894 | 0.024 | 0.095 |
| All 100 real sites, report main row (a block of a known EasyList ad domain counts as a hijack) | 43 | 4 | 0 | 203 | 1.000 | 0.915 | 0.956 | 0.000 | 0.085 |

Source: the v3.1 real-world run (old weights, superseded by results/split73/), checked against the raw JSON.

**Be honest about this on the poster:** only 1 of the 25 ad-heavy sites (manwa.me) hijacked clicks, so the ad-heavy recall/F1 rests on 3 clicks. FPR (on 66 clean clicks) is the strong number here. The manwa.me miss was later fixed in `hook.js` (the overlay rule), using manwa.me itself, so if your manual test catches it, mention that the fix was developed on this site.

## How to test by hand

**Safety.** Use a separate, throwaway Chrome profile (Chrome > profile icon > Add > "Continue without an account"), or a VM. Don't sign in to anything, don't allow notifications, don't download or run anything, and close any tab that asks for permissions. Two of the sites (77w19.com, babu88q.com) look like betting sites. Skip them if you prefer and leave their rows blank.

**Setup.**
- Profile A, **without the extension**.
- Profile B, **with the extension**: open `chrome://extensions`, turn on Developer mode, choose Load unpacked, and pick the `extension` folder. Loading it by hand works even though the command-line flag doesn't.
- Before every click, clear that site's data (lock icon > Cookies and site data > delete) or use a fresh incognito window of that profile with the extension allowed in incognito. Many pop-unders fire only once per visitor.

**Per row** (start with manwa.me, the priority 1 rows): open `home`, find the link (`link_text` / `link_url`), click it once, wait about 5 seconds, then fill in:

| Column | Fill with Y or N |
|---|---|
| `man_adtab_without` | Without the extension: did an ad or another site open (new tab, pop-up, or this tab redirected)? |
| `man_reached_without` | Without the extension: did you end up on the page you clicked? |
| `man_flagged_with` | With the extension: did it show its notice / block something? |
| `man_adtab_with` | With the extension: did an ad or another site still open? |
| `man_reached_with` | With the extension: did you end up on the page you clicked? |

Rows you don't fill are skipped, so you can test a subset. Even 10 to 15 sites is fine.

**Score it.** Open a terminal in this folder and run:

```
python score.py manual-test-sheet.csv
```

It prints Manual vs Automated for TP/FN/FP/TN, precision, recall, F1, FPR, FNR, accuracy, block rate, restoration and breakage on the rows you filled, and lists the rows where you and the automated run disagree. Ads rotate, so some disagreement is normal; write it in `notes`.

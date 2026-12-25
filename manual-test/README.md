# Manual test (30 ad-heavy sites, one link each)

This is the Excel sheet used to test TruthClick by hand. It has three tabs:
"Fill in" (one row per link, Y/N answers), "Metrics" (works out TP/FN/FP/TN, precision, recall, F1, FPR, FNR
from your answers and puts the automated result next to it) and "How to test" (the steps).

| File | What it is |
|---|---|
| `manual-test-30-v2-FINAL-result.xlsx` | The filled sheet of the manual test (30 links, also listed in `data/site-lists/manual30-links.csv`), done with the 7:3 weights. |

## How to test by hand (short version)

- Use a separate, throwaway Chrome profile. Don't sign in, don't allow notifications, don't download anything.
- Profile A: **without** the extension. Profile B: **with** the extension (`chrome://extensions` > Developer mode >
  Load unpacked > pick the `extension` folder).
- Before every click, clear that site's data or use a fresh incognito window (many pop-unders fire only once per visitor).
- For each row: open the home page, click the link once, wait about 5 seconds, fill the Y/N columns.

## Compare with the automated check

`eval/clicktruth.mjs` does the same 30 clicks automatically, and `eval/compare_manual.py` compares the two row by row:

```
node eval/clicktruth.mjs --list data/site-lists/manual30-links.csv --name manual30
python eval/compare_manual.py <your filled sheet>.xlsx results/4-click-check/manual30/clicks.csv
```

A cloud run of the same 30 links is already in `results/4-click-check/manual30-cloud/` (`MANUAL-VS-AUTO.md` = the comparison).

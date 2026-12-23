# Start here: which file do I open?

| I want to see... | Open |
|---|---|
| The 200 websites, in two tabs (42 high-risk, 158 mainstream) | `results/3-real-websites/sites-200-by-group.xlsx` |
| The real-website totals (F1, FPR, blocked, restored) | `results/3-real-websites/REGROUPED-S73.md` |
| The final weights and thresholds | `results/1-weights-and-gates/config.json` |
| The training and validation results, equal weights, single indicator | `results/1-weights-and-gates/SPLIT73-RESULTS.md` |
| The test with and without the gates | `results/1-weights-and-gates/GATE-ABLATION.md` |
| The comparison with the five other extensions | run `node eval/compare73.mjs` (it reads `results/2-generated-pages/`) |
| The filled manual test sheet (30 websites) | `manual-test/manual-test-30-v2-FINAL-result.xlsx` |
| Manual test against automated test | `results/4-click-check/manual30-cloud/MANUAL-VS-AUTO.md` |
| The speed and memory measurements | `results/5-overhead/overhead-bench.json` |
| The early test where 6 of 42 websites were wrongly blocked | `results/6-early-test-42-sites/` |
| How to run every script on Windows | `docs/RUN-ON-WINDOWS.md` |
| How the code works, in simple English | `docs/HOW-THE-CODE-WORKS.md` |
| Viva questions and presentation guide | `docs/PROJECT-GUIDE.md` |

## Folders

```
extension/      the TruthClick extension (load this one in Chrome)
bench/          the 240 generated test pages
eval/           all the scripts
data/           the 168 : 72 split (split73.json)
  site-lists/   the website lists the scripts read
manual-test/    the filled manual test sheet
docs/           guides
results/
  1-weights-and-gates/      weights, grid search, gate test
  2-generated-pages/        runs on the generated pages, and the other extensions
  3-real-websites/          the 200 websites (raw/ = the run files behind them)
  4-click-check/            automated version of the manual check
  5-overhead/               speed and memory
  6-early-test-42-sites/    logs of the first version
```

## Scripts in `eval/`

| Job | Scripts |
|---|---|
| Generated pages | `run-bench.mjs`, `compare73.mjs`, `overhead.mjs` |
| Weights and gates | `make_split73.py`, `calibrate.py`, `calibrate_split.py`, `gate_ablation.py` |
| Finding high-risk websites | `pick-adsites.mjs`, `screen-adheavy-extra.mjs` |
| Testing real websites | `adsites.mjs` (high-risk), `realsites.mjs` (mainstream), `regroup_s73.py` (totals) |
| Manual check | `clicktruth.mjs`, `compare_manual.py` |

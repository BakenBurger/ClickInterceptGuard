# TruthClick: submitted code and results

A clean copy of the project repository (github.com/BakenBurger/ClickInterceptGuard), keeping only the files
behind the final report. Older runs, logs and notes are left out (they stay in the repository's history).

| Folder | What it holds |
|---|---|
| `extension/` | The TruthClick Chrome extension (Manifest V3). Load it with chrome://extensions → Load unpacked. |
| `bench/` | The 240 generated test pages (`cases.mjs`) and the local server that serves them (`server.mjs`). |
| `eval/` | Scripts: `run-bench.mjs` (generated pages), `make_split73.py` (7:3 split), `calibrate.py` + `calibrate_split.py` (grid search), `pick-adsites.mjs` + `screen-adheavy-extra.mjs` (finding high-risk sites), `adsites.mjs` (high-risk sites), `realsites.mjs` (mainstream sites), `regroup_s73.py` (200-site tables), `clicktruth.mjs` + `compare_manual.py` (automated vs manual check), `overhead.mjs` (runtime overhead). |
| `data/` | The 7:3 split and the site lists used in the real-website test. |
| `results/1-weights-and-gates/` | Final weights (`config.json`), grid-search output and the test with and without the gates. |
| `results/2-generated-pages/` | Runs on the generated pages: TruthClick, no extension and five other extensions, plus the logs the grid search reads. |
| `results/3-real-websites/` | 200-site results (`REGROUPED-S73.md`, `sites-200.csv`, `sites-200-by-group.xlsx`); raw JSON in `raw/`. |
| `results/5-overhead/` | Overhead measurements (`overhead-bench.json`); `config.json` here is the earlier configuration that `overhead.mjs` reads. |
| `results/6-early-test-42-sites/` | Logs of the early test of the first version on 42 Tranco websites. |
| `results/4-click-check/` | Automated click-truth check: self-check on the 240 pages and comparison with the manual test. |
| `manual-test/` | The filled manual test sheet (30 sites). |
| `docs/` | How the code works, and how the click-truth check works. |

Setup: `npm install` (Node.js 20+, Python 3). See `README.md`.

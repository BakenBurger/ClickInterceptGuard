# Project state (read this first)

Shared notes so every Claude working on this folder (VS Code, claude.ai project) stays in sync. Last updated 2026-12-18 by the claude.ai project. Update this file when you change something below.

## Folder move (2026-12-23, user asked; read before using any path below)
- Files were moved into clearer folders. `START-HERE.md` lists what is where. Contents were not changed, only the paths inside scripts and guides. Older notes below may still use the old paths:
  - `results/split73/` -> `results/1-weights-and-gates/` (config.json, calibration, gate test), `results/2-generated-pages/` (bench-*.json), `results/3-real-websites/` (sites-200, REGROUPED-S73; raw run files in `raw/`)
  - `results/bench-cig-log-*.json` -> `results/2-generated-pages/`; `results/clicktruth/` -> `results/4-click-check/`
  - `results/config.json` (OLD weights, only for overhead.mjs) and `overhead-bench.json` -> `results/5-overhead/`
  - `results/v1/realsites-a/b/c.json` were put back as `results/6-early-test-42-sites/` (first version: 6 of 42 sites wrongly blocked)
  - `data/split73/` and `data/manual30-links.csv` -> `data/site-lists/`; `SUBMISSION-README.md` -> `docs/`
- `eval/` was not split up, because the report names scripts by path (for example `eval/calibrate.py`).

## Private notes (2026-12-26, user asked)
- `docs/PROJECT-GUIDE.md` is the user's private file and was removed from GitHub. It is in `.gitignore`: do not add it back. Don't commit personal notes to this public repo; the README and guides here are for other readers.

## Current settings (do not change without the user)
- **Weights in use: 7:3 pilot/test split**, from `results/split73/config.json`. `extension/config.js` must hold the same H/E/V weights.
- `extension/config.js` must also keep `"mode": "enforce"`, `"eGate": true`, `"vGate": true` and **`"hover": true`** (this setting turns on the Alt-key info tooltip). Don't regenerate config.js from config.json without adding these back.
- Old weights are backed up in `results/split73/config-old-weights.js`. The old pre-7:3 `results/config.json` was removed; every script now uses `results/split73/config.json` by default.
- **No adult sites in any run**, automated or manual (user's rule). Gambling/betting sites are avoided too.

## Current real-world results (the only ones the poster uses)
- **2026-12-21 regroup (use this in the final report):** `results/split73/REGROUPED-S73.md` + `sites-114-regrouped.csv` (`eval/regroup_s73.py <easylist.txt>`). Same clicks, grouped by site type: 30 high-risk (free streaming/manga/APK/torrent/file sites + 2 gambling) + 84 mainstream (50 normal + 34 news/shop/etc. that were wrongly in the ad-heavy list) = 114 sites, 276 clicks; the 2 gambling sites (babu88q.com, 77w19.com) stay in high-risk (user, 21 Dec), so high-risk = 30. F1 0.706 (strict 0.429), FPR 0.012 (strict 0.034), 13 hijacks on 9 high-risk sites, blocked/restored 6/13, 0 hijacks and 0 blocks on mainstream sites. The poster (already submitted) keeps the old 114-site wording.
- **2026-12-21 grown to 200 sites (use this in the final report; user chose "high-risk first, fill with mainstream"):** `results/split73/sites-200.csv` (all sites, column `group`; `in_poster_run` = Y for the 114 poster sites) + `REGROUPED-S73.md`, made by `eval/regroup_s73.py <easylist.txt>`. 42 high-risk (30 + 12 new from `adsites-s73-highrisk-batch1/2.json`, screened with `eval/screen-adheavy-extra.mjs --catdomain --out ...` up to Tranco rank 1M, titles checked by hand) + 158 mainstream (84 + 74 Tranco sites, ranks 2,126-2,250 in rank order, `realsites-s73-mainstream-extra-p0..p4.json`; skip list `data/split73/skip-mainstream-extra.csv` = gambling/dating/adult-CDN domains) = 200 sites, 474 clicks. 21 hijacks on 14 high-risk sites, blocked/restored 11/21, breakage 1/82, 0 false alarms in 371 mainstream clicks. F1 0.750 (strict 0.571), FPR 0.007 (strict 0.020). The 114-site subset still gives exactly the poster numbers.
- Source: `results/split73/` (adsites-s73-adheavy.json, adsites-s73-adheavy-extra.json, realsites-s73-normal.json). Site list: `results/split73/sites-200.csv` (rows with in_poster_run = Y; the old sites-114.csv is in git history).
- 114 sites (64 ad-heavy + 50 normal), 276 clicks, 13 hijacked on 9 sites. Blocked 6/13, restored 6/13, breakage 1/154, false alarms 0/109 on normal sites.
- Precision 0.800, recall 0.632, F1 0.706, FPR 0.012, FNR 0.368 (a block of a known EasyList ad domain counts as a hijack). Strict: F1 0.429, FPR 0.034, FNR 0.538.
- The older v3.1 numbers (v3.1: 41/42, F1 0.956; removed from the repo) are **superseded**. Don't use them.

## Gate test (added 2026-12-23, for Chapter 3 and 4)
- `python eval/gate_ablation.py` = detection with and without the E/V gates, ties in the grid search, weight range 0-1 to 0-4. Reads the saved logs only (no browser), about 1 minute. Output: `results/split73/GATE-ABLATION.md` + `gate-ablation.json`. It does not change `config.json`.

## Manual test
- Sheet: `..\..\manual-test-30-v2.xlsx` (30 ad-heavy sites, one link each; "Metrics" tab computes manual vs automated).
- First pass was done with the OLD weights by mistake. The user is redoing the "WITH ext" columns with the 7:3 weights (2026-12-11 evening). Previous answers are saved in the claude.ai project.

## Poster
- SPARK poster is due 2026-12-11, 11:59 PM MYT. The extension is called TruthClick on the poster. Table 1 was removed. Table 2 = the real-world results above; a manual vs automated table is being added.

## Automated click-truth check (added 2026-12-11 evening, for the final report)
- `eval/clicktruth.mjs` = automated version of the manual check (supervisor's request). Per click: original href (recorded at DOMContentLoaded), every URL reached without / with TruthClick (same tab, redirect hops, new tabs), truth label (hijack = a tab ends on another party than the clicked link), TruthClick indicators + score + decision. Output `results/clicktruth/<name>/clicks.csv`, `SUMMARY.md`, `evidence/` (JSON + screenshots per click). Uses `results/split73/config.json` by default and refuses adult domains.
- Modes: `--list results/split73/sites-200.csv`, `--list data/manual30-links.csv --name manual30` (same 30 links as the manual test), `--bench all|pilot|test` (generated pages), `--merge a,b --out c` (join parallel runs). `eval/compare_manual.py <filled xlsx> <clicks.csv>` = manual vs automated, row by row.
- Self-check on all 240 generated pages (`results/clicktruth/bench-all/`, evidence zipped as evidence-H/E/V.zip in that folder): automatic truth label agrees with the designed label 222/240; 114/114 hijacks found; the 18 disagreements are benign cross-domain pages (Eb6 share widget, Eb7 partner button, Hb7 regional store). The same run reproduces validation F1 0.903 (TP28 FP0 FN6 TN38) and training F1 0.873 exactly.
- Write-up for the final report: `docs/CLICK-TRUTH-METHOD.md` (+ `docs/fig-clicktruth-pipeline.png`).
- 2026-12-11 ~10 PM MYT: the user's first `manual30` run on the PC clicked only 2 of 30 links (old script gave no reason). Fixed: looser link matching, `not-clicked.csv` + screenshot with the reason, and a stand-in link (column `substituted_for`) when the sheet's link has rolled off the home page. A cloud run of the fixed script is in `results/clicktruth/manual30-cloud/` (29 clicks; vs the filled manual sheet: truth agreement 21/26, kappa 0.50, manual F1 0.824 vs automated 0.800). The PC run (`--name manual30`) should be redone with the fixed script.

## Beginner comments (added 2026-12-17)
- Plain-English comments were added to `extension/*.js`, `eval/clicktruth.mjs`, `eval/run-bench.mjs`, `eval/calibrate.py`, `eval/calibrate_split.py` (comments only; code checked token-for-token identical). `docs/HOW-THE-CODE-WORKS.md` is the beginner walkthrough (incl. `manifest.json` explained). Line numbers in `docs/CLICK-TRUTH-METHOD.md` were updated to the commented files. The user did not write most of the code: keep comments in simple English.

## Clean-up (2026-12-18)
- **2026-12-21 (later, user asked): repo trimmed to the submission set (PR 9).** 111 files not needed for the report were removed again (old pre-7:3 results, results/v1, results/screenshots, fpsites test, old report scripts, run1/run2/log/screening leftovers, old manual sheets, REALWORLD-S73.md, SUMMARY-S73-ADHEAVY.md, config-old-weights.js). Kept `results/config.json` because `eval/overhead.mjs` reads it. `SUBMISSION-README.md` explains the folders. Everything removed is in git history (restore with `git checkout 8edee45 -- <path>`).
- **2026-12-21: the user asked to undo this clean-up. All 91 removed files were put back (PR 8), exactly as they were before. Nothing else changed.** Note: `results/config.json` is the OLD pre-7:3 config; the restored `eval/fpsites.mjs`, `eval/demo-shots.mjs` and `eval/overhead.mjs` still read it by default (the current scripts use `results/split73/config.json`).
- 2026-12-21: `eval/pick-adsites.mjs` was put back (site-selection proof for the first 25 ad-heavy sites; run only with `--nonadult`).
- Removed unused and superseded files: old pre-7:3 results (top of `results/`, `results/v1/`, `results/screenshots/`), the false-alarm stress test (`eval/fpsites.mjs`, `eval/report_fp.py`, `data/fpsites-*.csv`), old report/figure scripts (`eval/report.py`, `panel.py`, `demo-shots.mjs`, `overhead.mjs`, `merge.py`), the old 25-site manual kit (`manual-test-sheet.csv`, `score.py`), `data/v1-sites*.csv`, `data/adsites-adheavy.csv`, and the first extra ad-heavy run (`*-run1*` in `results/split73/`). All still in git history.
- Kept: `results/bench-cig-log-pilot.json` / `-test.json` (input of the grid search; re-running `calibrate_split.py` on them reproduces `results/split73/config.json` exactly), every Excel sheet in `manual-test/`, and the filled final manual sheet copied in as `manual-test/manual-test-30-v2-FINAL-result.xlsx`.
- `adsites.mjs`, `realsites.mjs` and `run-bench.mjs` now default to `results/split73/config.json`.

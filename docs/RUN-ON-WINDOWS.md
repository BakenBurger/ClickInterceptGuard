# Running every script on your own Windows PC

Open the `prototype` folder in VS Code, open a terminal there (Terminal > New Terminal) and type the commands below.
Every script here can be run by you on your own PC. Nothing needs Claude or a cloud computer.

## One-time setup

1. Install **Node.js 20 or newer** (https://nodejs.org) and **Python 3** (https://python.org, tick "Add to PATH").
2. Install **Google Chrome** (normal install path `C:\Program Files\Google\Chrome\Application\chrome.exe`).
3. In the terminal:
   ```
   npm install
   pip install numpy openpyxl
   ```
4. Download two public lists into `data\` (they are too big for the repo):
   - EasyList: https://easylist.to/easylist/easylist.txt  -> save as `data\easylist.txt`
   - Tranco list 382KL: https://tranco-list.eu/list/382KL/1000000 (Download -> zip) -> unzip `top-1m.csv` into `data\`
5. Only for `run-bench.mjs` and `overhead.mjs` (they install the real extension into Chrome):
   normal Google Chrome 137+ refuses to load an extension from the command line, so download
   **Chrome for Testing** (Google's test build of Chrome) once:
   ```
   npx @puppeteer/browsers install chrome@stable
   ```
   It prints a path ending in `chrome.exe`. Before running those two scripts, tell them to use it (PowerShell):
   ```
   $env:CHROME="C:\...\chrome-win64\chrome.exe"
   ```
6. Only for comparing with the other five extensions: download them into `baselines\` (see README.md, "Reproduce").

Tip: use a new `--out` file name when you re-run something, so the files the report uses are not overwritten.

## What each script needs

| Script | What it does | Needs | Command |
|---|---|---|---|
| `bench/server.mjs` | serves the 240 generated test pages | Node | `node bench/server.mjs 8080` |
| `eval/run-bench.mjs` | tests TruthClick / no extension / the 5 other tools on the generated pages | Chrome for Testing (`$env:CHROME`), `baselines\` for the other tools | `node eval/run-bench.mjs --mode cig --split val73 --out results/my-cig.json` (72 validation pages; modes: cig, none, ubol, popupguard, popupstrict, redirectblocker-on, redirectshield-on, cig-log) |
| `eval/compare73.mjs` | prints blocked / restored / breakage for run-bench result files (the comparison table) | Node | `node eval/compare73.mjs results/my-cig.json results/my-popupguard.json` (no files = the saved results) |
| `eval/make_split73.py` | makes the 168 : 72 split (seed 2026) | Python | `python eval/make_split73.py 2026 data/my-split.json` |
| `eval/calibrate.py` + `calibrate_split.py` | grid search for the weights | Python + numpy | `python eval/calibrate_split.py data/split73.json results/my-calib` (gives the same config.json) |
| `eval/gate_ablation.py` | detection with and without the gates, why E and V keep one weight, and the 0-3 weight range | Python + numpy | `python eval/gate_ablation.py` (about 1 minute, no browser) |
| `eval/pick-adsites.mjs` | finds pop-up-ad sites in the Tranco list (HTML only) | Node, internet, `easylist.txt`, `top-1m.csv` | `node eval/pick-adsites.mjs --nonadult --want 10 --out data/my-candidates.csv` |
| `eval/screen-adheavy-extra.mjs` | stricter screening of more high-risk sites | same as above | `node eval/screen-adheavy-extra.mjs --want 10 --minutes 10 --out data/my-extra.csv` |
| `eval/adsites.mjs` | real high-risk sites, each click with and without TruthClick | Node, normal Chrome, internet | `node eval/adsites.mjs --list data/site-lists/sites-adheavy.csv --out results/3-real-websites/my-adsites.json` |
| `eval/realsites.mjs` | mainstream sites: false alarms, breakage | Node, normal Chrome, internet | `node eval/realsites.mjs --domains data/site-lists/sites-normal.csv --n 50 --k 3 --inject --version s73 --out results/3-real-websites/my-realsites.json` |
| `eval/regroup_s73.py` | groups the 200 sites and computes F1, FPR, ... | Python, `easylist.txt` | `python eval/regroup_s73.py data/easylist.txt` |
| `eval/clicktruth.mjs` | automated version of the manual check, with evidence | Node, normal Chrome | `node eval/clicktruth.mjs --list data/site-lists/manual30-links.csv --name my-manual30` or `--bench test` |
| `eval/compare_manual.py` | manual sheet vs automated result | Python + openpyxl | `python eval/compare_manual.py manual-test/manual-test-30-v2-FINAL-result.xlsx results/4-click-check/my-manual30/clicks.csv` |
| `eval/overhead.mjs` | speed and memory with and without the extension | Chrome for Testing (`$env:CHROME`) | `node eval/overhead.mjs 5` (overwrites results/5-overhead/overhead-bench.json: copy that file somewhere first) |
| `extension/` | the extension itself | Chrome | chrome://extensions > Developer mode > Load unpacked > pick the `extension` folder |

## What to expect

- Generated pages (`run-bench`, `clicktruth --bench`, `calibrate`, `make_split73`): the same results as the report,
  because the pages never change. Checked on 21 Dec 2026: the grid search gives exactly `results/1-weights-and-gates/config.json`
  and the split gives exactly `data/split73.json`.
- Real websites (`adsites`, `realsites`, `clicktruth --list`, `pick`/`screen`): the method is the same but the numbers
  will differ a little, because websites and their ads change every day.
- The first run may show a Windows Firewall prompt for node.exe: click Allow.

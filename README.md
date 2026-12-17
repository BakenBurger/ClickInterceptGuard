# TruthClick — FYP prototype

A Manifest V3 Chromium extension that detects three kinds of click interception
(Zhang et al., USENIX Security 2019) — **H** hyperlink, **E** event-handler and
**V** transparent-overlay — scores each with a weighted confidence score, and
**restores the click the user meant to make** instead of only blocking.

## Folder layout

| Path | What it is |
|---|---|
| `extension/` | The extension. Load it unpacked in Chrome/Edge (`chrome://extensions` → Developer mode → Load unpacked). |
| `extension/hook.js` | Page-world hook: Observe → Extract → Score → Decide & restore (all logic, commented). |
| `extension/config.js` | Weights and thresholds in use: the **7:3 split** weights from `results/split73/config.json`, plus `mode`, `eGate`, `vGate` and `hover` (Alt tooltip). The old pre-7:3 weights are in `results/split73/config-old-weights.js`. |
| `bench/cases.mjs` | The self-built benchmark: 40 page templates (19 deceptive, 21 benign twins) × 6 variants. |
| `bench/server.mjs` | Local web server for the benchmark (fake `*.test` domains for sites, ad scripts and ad pages). |
| `eval/run-bench.mjs` | Automated evaluation in headless Chrome with an extension loaded (Playwright). |
| `eval/calibrate.py` | Grid search of weights/thresholds on the training split; ablation and sensitivity on the validation split. |
| `eval/make_split73.py`, `eval/calibrate_split.py`, `data/split73.json` | The 7:3 split of the 240 generated pages (168 training : 72 validation) and the grid search on it. |
| `eval/adsites.mjs`, `eval/screen-adheavy-extra.mjs`, `eval/summary_s73_adheavy.py` | Real-world run on ad-heavy sites (lists in `data/split73/`) and its summary. |
| `eval/clicktruth.mjs`, `eval/compare_manual.py` | Automated click-truth check (the automated version of the manual test) and the manual-vs-automated comparison. Method: `docs/CLICK-TRUTH-METHOD.md`. |
| `eval/fpsites.mjs`, `eval/report_fp.py` | False-alarm stress test on normal sites (`results/FALSEALARM-V32.md`). |
| `manual-test/` | Manual test kit (sheet, `score.py`). |
| `docs/` | `HOW-THE-CODE-WORKS.md` (plain-English walkthrough of one click, and `manifest.json` explained line by line, since JSON cannot hold comments), `CLICK-TRUTH-METHOD.md` (final-report write-up), `PROJECT-GUIDE.md` (presentation/viva guide). |
| `eval/realsites.mjs` | Tranco top-site run: false positives, breakage (with vs without), page-load and memory overhead. |
| `eval/demo-shots.mjs`, `eval/panel.py` | Screenshots of the extension acting on pages, and the poster figure. |
| `eval/report.py` | Builds `results/RESULTS.md` and the figures from the measured JSON files. |
| `baselines/` | Not included (third-party code): download the CRX files from the Chrome Web Store, see below. |
| `results/` | All measured outputs (JSON), tables and figures. **Current results:** `results/split73/` (7:3 weights: `SPLIT73-RESULTS.md` for generated pages, `REALWORLD-S73.md` for 64 ad-heavy + 50 normal real sites) and `results/clicktruth/` (automated click-truth check). Older files in `results/` (top level, `v1/`) used the pre-7:3 weights. |

## How it works (maps to the poster pipeline)

New to the code? Start with `docs/HOW-THE-CODE-WORKS.md`, then read the "In simple words" comments at the top of
`extension/hook.js`. The technical summary:

1. **Observe** (`hook.js`, `world: "MAIN"`, `run_at: document_start`)
   - records every link's original `href` when it enters the page (MutationObserver), and every later rewrite through `href`/`setAttribute`, with the script that did it (from `new Error().stack`);
   - wraps `addEventListener`/`onclick` to record which script listens for clicks and on what element;
   - wraps `window.open`, and listens to the Navigation API `navigate` event to see script-initiated navigations;
   - at each trusted click, reads the element stack under the pointer with `document.elementsFromPoint`.
2. **Extract features** — 7 H, 6 E and 6 V binary indicators (names in `config.js`):
   - H: `href_changed`, `cross_site`, `third_party_writer`, `post_load`, `click_time`, `wraps_original`, `element_swap` (changes that only add tracking parameters such as `utm_*` are ignored, following PURL, USENIX Sec 2024);
   - E: `third_party`, `cross_site_target`, `broad_scope` (listener on window/document/body), `suppresses_default`, `new_window`, `deferred`;
   - V: `low_opacity` (effective opacity < 0.1), `no_visible_content`, `covers_interactive`, `cross_site_action`, `positioned_on_top`, `third_party_inserted`.
3. **Weighted scoring** — `S_m = Σ w_i x_i / Σ w_i` per module. Weights `w_i ∈ {0,1,2,3}` and `τ_act` are chosen by grid search on the training split only (7:3 split of the 240 generated pages; max F1 with FPR ≤ 5 %), then frozen.
4. **Decide & restore** — `S < τ_warn` allow; `τ_warn ≤ S < τ_act` warn (toast); `S ≥ τ_act` neutralise and restore:
   - H: put the original `href` back before the browser follows the link;
   - E: cancel the hijacking `window.open`/navigation, detach that script's click listeners, then re-deliver the click or follow the original link;
   - V: make the invisible layer click-through (`pointer-events:none`) and pass the click to the element underneath; transparent cross-site iframes are disabled proactively;
   - unknown target: block and warn.
   - v2 gate (added after the first Tranco run): E-module events are only scored when the navigation leaves the site and is not a blank pop-up.

## Reproduce

```bash
npm install                    # playwright-core
pip install numpy matplotlib pillow
# comparison extensions (unpacked into baselines/<name>/):
#   ubol            ddkjiahejlhfcafbddmgiahcphecmpfh  (uBlock Origin Lite)
#   popupguard      ebpnmjkhlljiilkobejkdbhjjmjmjiaf
#   popupstrict     aefkmifgmaafnojlojpnekbpbmjiiogg  (Popup Blocker (strict))
#   redirectblocker egmgebeelgaakhaoodlmnimbfemfgdah
#   redirectshield  ofmgejkdiebeophbcfjpjcoccbglknim
# CRX URL: https://clients2.google.com/service/update2/crx?response=redirect&prodversion=158.0&acceptformat=crx2,crx3&x=id%3D<ID>%26uc
# then unzip the .crx into baselines/<name>/

node eval/run-bench.mjs --mode cig-log --split pilot      # indicator logs for calibration
node eval/run-bench.mjs --mode cig-log --split test
python3 eval/calibrate.py                                 # writes results/config.json
node eval/run-bench.mjs --mode cig  --split test          # live run with the frozen config
node eval/run-bench.mjs --mode none --split test          # and: ubol, popupguard, popupstrict, redirectblocker-on, redirectshield-on
node eval/realsites.mjs --n 30 --k 3                      # needs data/top-1m.csv from https://tranco-list.eu
python3 eval/report.py

# current (7:3 split) weights and results
python3 eval/make_split73.py                              # writes data/split73.json (168 training : 72 validation)
python3 eval/calibrate_split.py data/split73.json results/split73   # grid search -> results/split73/config.json
node eval/adsites.mjs --list data/split73/sites-adheavy.csv --config results/split73/config.json
python3 eval/summary_s73_adheavy.py
# automated click-truth check (see docs/CLICK-TRUTH-METHOD.md)
node eval/clicktruth.mjs --bench all
node eval/clicktruth.mjs --list data/manual30-links.csv --name manual30
```

Set `CHROME=/path/to/chrome` if Chrome is not at `/usr/bin/google-chrome`. Branded Chrome 137+ ignores
`--load-extension`; use Chrome for Testing or Chromium for the automated runs.

## Known limitations (state these in the report)

- The hook runs in the page's own JavaScript world, so a hostile page that runs before it, or that detects it, could evade it.
- Script attribution uses the call stack; wrapper libraries (e.g. analytics that patch functions) can appear on the stack and be blamed.
- "Third party" is decided by registrable domain (a short built-in suffix list, no full Public Suffix List) plus a small hand-made list of same-organisation domains (`ENTITIES` in `hook.js`, added in v3 after Microsoft 365 -> SharePoint was blocked when creating a Word file). Sites run by an organisation that is not on the list, and first-party CDNs on other domains, still count as third party. The benchmark uses only `*.test` domains, so the list does not change benchmark results; it does change real-site results, which were measured before it was added (v1/v2); the later real-world runs (`results/split73/`) include it. Turn it off with `"entities": false` in the config.
- Tab-under through a same-site redirector (the site's own script opens the clicked link in a new tab and sends the current tab to a same-site address that the server forwards to an ad) is caught by a fixed rule added after the v3 real-world run, not by the scored E module, which only judges script navigations that leave the site. Turn it off with `"tabUnder": false`. Other first-party (self-hosted) ad scripts that redirect through same-site addresses without opening the clicked link are still not caught.
- An invisible layer whose click handler comes from ad code pasted inline into the page looks first-party when it is clicked. Added after the v3.1 real-world run (manwa.me): for an invisible layer covering a link/button, V's `cross_site_action` is measured when the click actually opens or navigates to another site, and the click is then passed to the element underneath. Turn it off with `"vPending": false`. A visible ad layer (V gate) is still never judged by V.
- v3.3 gate (after the false-alarm stress test): an invisible layer that covers no other clickable element is treated as part of what was clicked, not as an overlay. Turn it off with `"vCovers": false`.
- The benchmark is small and self-built; test pages share technique families with the pilot pages (different parameters and sites).

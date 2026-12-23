# TruthClick: a guide to your own project

This guide explains what is in the `prototype` folder, how the extension works from start to end,
which functions do the work, and how to present it. Line numbers match the files in the repository
after the beginner comments were added (17 Dec 2026). In VS Code, press **Ctrl+G** and type the line number to jump there.

> Name note: the extension is called **TruthClick** (manifest name and toast title). Internal code
> identifiers still use the old working name's initials, **CIG** (`__CIG_CFG`, `cig-toast`, `[CIG]` log
> lines), so the evaluation scripts keep working. Results recorded before the rename show the old name
> "Click Intent Guard" in their toast text.

---

## 0. The project in five sentences

1. **Problem:** some web pages hijack your click. You click a link, but you end up on an ad page or a pop-up opens.
2. **Three kinds of hijack** (from Zhang et al., USENIX Security 2019):
   **H** = the link's address is secretly changed, **E** = a script listens for your click and opens or redirects somewhere else,
   **V** = an invisible layer sits on top of the real button and catches your click.
3. **What TruthClick does:** it watches the page, gives each suspicious click a score from 0 to 1, and then
   **allows** it, **warns** you, or **neutralises** it.
4. **What is new:** after blocking, it **restores** what you meant to do (opens the real link or passes the click to the real button). Other tools only block.
5. **How we know it works:** 240 generated test pages (training 168, validation 72, F1 0.903) and a manual test on 30 real websites (F1 0.818, 8 of 10 hijacks blocked and restored).

---

## 1. Folder structure

Path: `C:\Sunway\PythonVS\Sunway\Capstone 2\AdblockerV1\click-intent-guard-prototype2\prototype`

```
prototype/
├── extension/   ← THE PRODUCT. The Chrome extension itself.
├── bench/       ← The 240 generated test pages (our own dataset).
├── eval/        ← Scripts that TEST the extension and compute the numbers.
├── data/        ← Input lists: website lists, the 7:3 split, EasyList.
├── results/     ← Output of the tests: JSON logs, tables, figures.
├── docs/        ← Write-ups for the final report (this file, CLICK-TRUTH-METHOD.md).
├── CLAUDE.md    ← Shared notes on the current settings (read first).
├── README.md    ← Short technical overview and how to run everything.
└── package.json ← Node dependency: playwright-core (controls Chrome for tests).
```

### 1.1 `extension/` (what the user installs)

| File | Size | What it is for |
|---|---|---|
| `manifest.json` | tiny | Tells Chrome what the extension is. Loads `config.js` + `hook.js` into **every page and every frame**, at `document_start` (before the page's own scripts), in the **MAIN world** (the page's own JavaScript space, so we can see what page scripts do). Also loads `bridge.js`. |
| `config.js` | 1 line | The **weights and thresholds** (the 7:3 grid-search result) plus switches: `mode: "enforce"` (really block), `eGate`, `vGate`, and `hover: true` (Alt-key score tooltip). |
| `hook.js` | ~830 lines | **All the logic**: observe → extract indicators → score → decide → restore. This is the file to understand. |
| `bridge.js` | tiny | Passes "I blocked something" messages from `hook.js` (page world) to the background script. Needed because page-world code cannot call Chrome APIs. |
| `background.js` | tiny | Counts blocked clicks per tab and shows the number as a red **badge** on the toolbar icon. |

### 1.2 `bench/` (the generated dataset)

| File | What it is for |
|---|---|
| `cases.mjs` | Defines **40 page templates**: 19 deceptive (Hd1–Hd6, Ed1–Ed7, Vd1–Vd6) and 21 benign "twins" (Hb, Eb, Vb) that use the same web features for honest reasons (e.g. a real share button that opens another site). Each template is made in **6 variants** (different fake site, ad host, delay, opacity, z-index) → **240 pages**. `buildCases()` at `bench/cases.mjs:243`. |
| `server.mjs` | A small local web server. Chrome is told that every `*.test` domain (`shop.test`, `ads-cdn.test`, `ad-redirect.test`, …) points to this server, so we can fake first-party sites, ad scripts and ad pages offline. |

Benign twins are important: they prove the extension does **not** block honest behaviour (that is how we measure false positives).

### 1.3 `eval/` (testing and numbers)

| Script | Used for | Output |
|---|---|---|
| `run-bench.mjs` | Opens each generated page in Chrome (Playwright), clicks the `#goal` link with a real mouse click, records where every tab ends up and TruthClick's log. Modes: `cig-log` (log only, for calibration), `cig` (enforce), `none`, and the 5 comparison extensions. | `results/bench-*.json` |
| `calibrate.py` | **Grid search**: tries every weight combination (0–3 per indicator) and every threshold, keeps the best F1 with ≤ 5 % false positives on the training pages. Also does ablation and sensitivity on the validation pages. | `config.json`, `calibration.json` |
| `make_split73.py`, `calibrate_split.py` | Make the 7:3 split (168/72, seed 2026) and run `calibrate.py` on it. | `data/split73.json`, `results/1-weights-and-gates/config.json` |
| `adsites.mjs` | Real **ad-heavy** websites: clicks up to 3 links per site, once without and once with TruthClick, each in a fresh browser. | `results/3-real-websites/raw/adsites-*.json` |
| `realsites.mjs` | Real **normal** websites (`data/site-lists/sites-normal.csv`): false alarms, page breakage, load time, memory. | `results/3-real-websites/raw/realsites-*.json` |
| `clicktruth.mjs` | The **automated version of the manual check** (asked by Dr Xu). Records the original link, every URL reached, decides the truth label, and saves screenshots as evidence. Fully explained in `docs/CLICK-TRUTH-METHOD.md`. | `results/4-click-check/<name>/` |
| `compare_manual.py` | Compares your filled manual sheet (xlsx) with `clicktruth.mjs`, row by row (agreement, kappa, both confusion matrices). | `MANUAL-VS-AUTO.md` |
| `screen-adheavy-extra.mjs` | Find and screen candidate ad-heavy sites (excluded categories and gambling sites removed). | `data/…csv` |
| `summary_s73_adheavy.py` | Turns the real-website JSON results into the summary table. | `results/split73/SUMMARY-S73-ADHEAVY.md` |

### 1.4 `data/` and `results/`

- `data/split73.json` = which of the 240 pages are training (168) and which are validation (72).
- `data/site-lists/manual30-links.csv` = the 30 links of the manual test.
- `data/easylist.txt` = public ad-domain list, only used by the evaluation to recognise known ad domains (the extension does **not** use it).
- `results/1-weights-and-gates/`, `results/2-generated-pages/` and `results/3-real-websites/` = **the current results** (7:3 weights). `results/1-weights-and-gates/config.json` is the weight file in use.
- `results/2-generated-pages/bench-cig-log-pilot.json` + `bench-cig-log-test.json` = TruthClick's indicator logs on all 240 generated pages; the grid search reads them.
- `results/4-click-check/` = the automated click-truth check.
- Old versions (pre-7:3 weights, v1/v2 runs, old figures) were removed from the folder on 2026-12-18; they are still in the git history if ever needed.

---

## 2. End-to-end flow

### 2.1 What happens inside the browser (one click)

```
 Page starts loading
        │
 (1) OBSERVE  hook.js is injected first (document_start), before any page script
        │   • remembers each link's ORIGINAL address          (MutationObserver)
        │   • catches every later change of a link's address  (href / setAttribute hooks)
        │   • records which script adds click listeners       (addEventListener / onclick hooks)
        │   • records which script inserts new elements       (appendChild ... hooks)
        ▼
 User clicks (a real, trusted click)
        │
 (2) EXTRACT  turn what was seen into yes/no indicators (x = 1 or 0)
        │   • V at pointerdown: what layers are under the mouse? invisible? covering a link?
        │   • H at click: is the link's address different from the original? who changed it?
        │   • E within 1.5 s: did a script call window.open or redirect the page?
        ▼
 (3) SCORE    S = Σ wᵢxᵢ / Σ wᵢ   (one score per module, between 0 and 1)
        ▼
 (4) DECIDE   S < warn → allow     warn ≤ S < act → warn (orange toast)     S ≥ act → neutralise (red toast)
        ▼
 (5) RESTORE  (only when neutralised)
            H → put the original link back, go there
            E → cancel the pop-up/redirect, switch off that script's click listeners, deliver the click again
            V → make the invisible layer click-through (pointer-events:none), click the real element under it
            unknown target → just block and warn; the user can press "Proceed anyway"
```

Every scored event is also printed to the console as `[CIG] {json}`. The test scripts read these lines; that is how the evaluation knows the indicators, score and decision for each click.

### 2.2 The indicators (what x₁, x₂, … mean)

**H – hyperlink (7 indicators)**: `href_changed` (address changed since it appeared), `cross_site` (now points to another site), `third_party_writer` (changed by another site's script), `post_load` (changed after the page loaded), `click_time` (changed at the moment of the click), `wraps_original` (old address hidden inside the new one, typical ad redirector), `element_swap` (the whole link was replaced by a look-alike).
Changes that only add tracking parameters such as `utm_*` are ignored (idea from PURL, USENIX Sec 2024).

**E – event handler (6)**: `third_party`, `cross_site_target`, `broad_scope` (listener on the whole window/document/body, not on one button), `suppresses_default`, `new_window`, `deferred`.
Gate: E is only judged when the navigation **leaves the site** and is not a blank pop-up.

**V – transparent overlay (6)**: `low_opacity` (< 0.1), `no_visible_content`, `covers_interactive` (covers a link/button), `cross_site_action` (the click would go to another site), `positioned_on_top`, `third_party_inserted`.
Gates: V only judges layers the user **cannot see**, that **cover** something clickable.

### 2.3 The weights now in use (`extension/config.js` = `results/1-weights-and-gates/config.json`)

| Module | Weights | warn | act |
|---|---|---|---|
| H | href_changed 1, cross_site 1, third_party_writer 2, post_load 1, click_time 1, wraps_original 1, **element_swap 3** | 0.30 | 0.55 |
| E | **broad_scope 1**, the other five 0 | 0.35 | 0.50 |
| V | **cross_site_action 1**, the other five 0 | 0.45 | 0.50 |

Be ready for this: in E and V, grid search gave weight 0 to most indicators. That means on the training pages
those indicators did not help to separate hijacks from honest pages without causing false alarms. They are still
**measured and logged**, and the **gates** (leave-the-site for E; invisible + covering for V) still use them as
preconditions. So V in practice means: "an invisible layer, covering a clickable element, whose click goes to another site".

Example: an H link was swapped (element_swap) and changed after load by a third-party script to another site:
x = href_changed 1, cross_site 1, third_party_writer 1, post_load 1, element_swap 1 →
S = (1+1+2+1+3) / (1+1+2+1+1+1+3) = 8/10 = 0.80 ≥ 0.55 → **neutralise**.

### 2.4 How the evaluation fits around the extension

```
 bench/cases.mjs + server.mjs ──► run-bench.mjs --mode cig-log ──► bench-cig-log-*.json (indicator logs)
   (240 generated pages)                                                │
                                       make_split73.py → split73.json   │
                                                                        ▼
                                  calibrate.py (grid search on 168 training pages)
                                                                        │
                                         results/1-weights-and-gates/config.json ◄──┘  → copied into extension/config.js
                                                                        │
              run-bench.mjs --mode cig on 72 validation pages ──► F1 0.903 (and comparison extensions)
                                                                        │
       Real websites: adsites.mjs (ad-heavy) + realsites.mjs (normal) + clicktruth.mjs (with evidence)
       Manual test: you click 30 links by hand → xlsx → compare_manual.py vs clicktruth.mjs
```

Rule: weights are chosen **only** on the 168 training pages, then **frozen**. The 72 validation pages and all
real websites never influence the weights.

---

## 3. Key functions (file:line)

### 3.1 `extension/hook.js`

**Setup and helpers**

| Function / code | Line | What it does |
|---|---|---|
| `N = {…}` | `hook.js:81` | Saves the browser's real functions (addEventListener, window.open, …) before the page can replace them, so the page cannot trick our own calls. |
| `siteOfHost()`, `siteOf()` | `hook.js:108`, `:118` | Turns a URL into its registrable domain (`news.bbc.co.uk` → `bbc.co.uk`). |
| `ENTITIES`, `partyOf()`, `isThirdParty()` | `hook.js:130`, `:153`, `:155` | Groups domains of the same organisation (e.g. Microsoft + SharePoint) and decides if a URL is "third party". |
| `normalise()` | `hook.js:161` | Removes tracking parameters (utm_*, gclid, …) so adding them does not count as a change. |
| `callerScript()` | `hook.js:175` | Finds **which script** is doing something, by reading the call stack (`new Error().stack`). |

**(1) Observe**

| Function / code | Line | What it does |
|---|---|---|
| `BASE`, `WRITES`, `INSERT`, `LISTENERS` | `hook.js:202–205` | The memory: original link address, who changed each link, who inserted each element, who listens for clicks. |
| `recordAnchor()`, `scanAnchors()` | `hook.js:215`, `:222` | Store a link's original address the first time we see it. |
| `MutationObserver` | `hook.js:228` | Watches the page for new links; detects **element swap** (same text, new address). |
| `noteHrefWrite()` + `href` / `setAttribute` hooks | `hook.js:279`, `:300`, `:305` | Every time a script changes a link's address, record when and which script. |
| `tagInsert()` | `hook.js:316` | Records which script inserted an element (used for overlays and swapped links). |
| `wrapListener()` + `addEventListener` / `onclick` hooks | `hook.js:348`, `:356`, `:371` | Records every click listener, its target element and its script; lets us switch a listener off later. |
| `noteSuppress()` | `hook.js:390` | Records when a script calls `preventDefault` / `stopPropagation` during a click. |

**(2)+(3) Extract and score**

| Function | Line | What it does |
|---|---|---|
| **`score(module, x)`** | **`hook.js:404`** | **The formula** S = Σwᵢxᵢ / Σwᵢ, then compares S with `warn` and `act` → `allow` / `warn` / `neutralise`. |
| `emit()` | `hook.js:416` | Prints `[CIG] {json}` to the console (read by the test scripts) and tells `bridge.js` about blocks. |
| `hFeatures()`, `evalH()` | `hook.js:435`, `:452` | The 7 H indicators for one link, then its score. |
| `eGated()`, `evalE()` | `hook.js:468`, `:482` | E gate (ignore same-site / blank pop-ups), then the 6 E indicators and score. |
| `effOpacity()`, `hasVisibleContent()`, `isInteractive()` | `hook.js:506`, `:519`, `:530` | Helpers for V: real opacity (multiplied up the parents), "can the user see anything?", "is this clickable?". |
| `vScore()`, `vFeatures()` | `hook.js:546`, `:559` | V gates (invisible + covering), then the 6 V indicators. |

**(4)+(5) Decide and restore**

| Function / code | Line | What it does |
|---|---|---|
| `toast()` | `hook.js:600` | The orange/red notice box (in a shadow DOM, so the page cannot style or press it). |
| `proceed()`, `selfNavigate()` | `hook.js:637`, `:643` | "Proceed anyway" button, and going to the original link ourselves. |
| `window.open` wrapper | `hook.js:659` | E check for pop-ups within 1.5 s of a click; blocks if neutralise. Also step 1 of the tab-under rule. |
| `navigation.addEventListener('navigate')` | `hook.js:683` | E check for redirects of the current tab; cancels them. Also the H check when the browser follows a changed link, and the **tab-under rule** (a fixed rule, not scored). |
| `blockedBy()` | `hook.js:722` | After an E block: switches off that script's click listeners and shows the toast. |
| `restoreE()` | `hook.js:740` | E restore: go to the original link, or click the original target again. |
| `neutraliseOverlay()` | `hook.js:759` | V restore: set `pointer-events:none` on the invisible layer(s) and click the real element underneath. |
| `vOnAction()` | `hook.js:791` | V check delayed to the moment the click actually goes to another site (for inline ad code). |
| **`onPointerDown()`** | **`hook.js:809`** | **Start of every click**: saves the click context, runs V on the element stack (`elementsFromPoint`). |
| `swallowIfOverlay()` | `hook.js:841` | Stops the rest of the mouse events from reaching a blocked overlay. |
| click listener | `hook.js:856` | H check at click; restores the original address; then runs `restoreE` after the page's own handlers. |
| hover tooltip (`assess()`) | `hook.js:891`, `:940` | Hold **Alt** over a link to see its H/V score "so far" (needs `hover: true`). Good for a live demo. |
| `scanFrames()` | `hook.js:1009` | Looks for invisible cross-site iframes on top of the page and disables them before any click. |

### 3.2 `eval/calibrate.py` (grid search)

| Function | Line | What it does |
|---|---|---|
| `FEATS`, `TAUS`, `FPR_CAP` | `calibrate.py:28`, `:33`, `:34` | The indicator names; thresholds tried 0.30–0.95 in steps of 0.05; max 5 % false positives. |
| `event_matrix()` | `calibrate.py:59` | Reads the logged indicators of each page into a 0/1 matrix (applies the same gates as `hook.js`). |
| `page_scores()` | `calibrate.py:75` | Score of a page = highest S of its events (same formula as `score()`). |
| `metrics()` | `calibrate.py:84` | TP, FP, FN, TN, precision, recall, F1, FPR, FNR, accuracy. |
| **`grid_search()`** | **`calibrate.py:103`** | Tries **every** weight combination in {0,1,2,3} × every threshold; keeps best F1 with FPR ≤ 5 %; ties → wider score gap, then more indicators in use. |
| `warn_threshold()` | `calibrate.py:134` | Picks the lower "warn" threshold. |
| `overall()` | `calibrate.py:147` | Metrics for all modules together, plus AUC. |
| `main()` | `calibrate.py:174` | Runs the search per module, writes `config.json`; on validation: ablation (equal weights, single best indicator, leave-one-out) and sensitivity. |

### 3.3 `eval/run-bench.mjs`

| Function | Line | What it does |
|---|---|---|
| `runCase()` | `run-bench.mjs:95` | Opens one generated page, real mouse click on `#goal`, records every navigation and pop-up, checks if the ad page was reached and if the intended page was reached. |
| `main()` | `run-bench.mjs:151` | Runs all pages of a split in one mode and writes the JSON. |

### 3.4 `eval/adsites.mjs` (real ad-heavy sites)

| Function | Line | What it does |
|---|---|---|
| `classify()` | `adsites.mjs:33` | Where did a tab end? `intended` (the link's page), `same-site-other`, `unwanted` (another site), `blank`. |
| `pickTargets()` | `adsites.mjs:58` | Chooses up to K large visible same-site links (e.g. video thumbnails). |
| `trial()` | `adsites.mjs:80` | One visit in a fresh profile: click, wait 6 s, classify every tab, read TruthClick's log and toast. |
| `main()` | `adsites.mjs:113` | For each site and link: trial without, trial with, compare. |

### 3.5 `eval/clicktruth.mjs` and `compare_manual.py`

Full table with every line is in **`docs/CLICK-TRUTH-METHOD.md`, section 10**. The most important:
`classify()` `:91`, `trial()` `:194` (the real mouse click at `:237`), **`judge()` `:276`** (truth label:
"hijack" = a tab ended on another party **without** the extension; it never uses TruthClick's score), `metrics()` `:340`, `main()` `:417`.
`compare_manual.py` reads your xlsx and the `clicks.csv` and prints agreement and Cohen's kappa.

---

## 4. Presentation

### 4.1 Script (about 4 minutes; ~520 words)

> **[Problem – 30 s]**
> "Have you ever clicked a link and a different page opened, or a pop-up appeared? That is called
> **click interception**. A page or an ad script takes your click and sends you somewhere you never chose.
> Zhang et al. (2019) describe three forms: the link address is changed, a script listener takes over the click,
> or an invisible layer sits on top of the real button."
>
> **[Gap – 30 s]**
> "Existing tools do not solve this well. Ad blockers like uBlock only know lists of ad domains. Pop-up and redirect
> blockers stop new pages, but they do not know *which* click was hijacked, so they also break honest pop-ups.
> Research detectors such as TRIDENT need a modified browser, and they only block. Nobody gives the user back the
> click they meant to make."
>
> **[Solution – 1 min]**
> "My project is **TruthClick**, a Chrome extension that runs fully in the user's browser.
> It works in four steps. **One, observe:** it loads before the page and remembers every link's original address,
> which script adds click listeners, and which layers lie under the mouse. **Two, extract:** at each real click it
> turns this into yes/no indicators, for example 'the link was changed after loading by a third-party script'.
> **Three, score:** each module computes a weighted score between 0 and 1. **Four, decide:** below a warn
> threshold it allows the click, in the middle it warns, and above the act threshold it neutralises it.
> And then it **restores**: for a changed link it opens the original link; for a hijacking script it removes only
> that script's listener; for an invisible layer it makes the layer click-through and passes the click to the real button."
>
> **[Weights – 40 s]**
> "The weights are not guessed. I built 240 test pages: 19 hijack templates and 21 honest twins, 6 variants each.
> I split them 7 to 3: 168 for training and 72 for validation. On the training pages, a grid search tried every
> weight from 0 to 3 and every threshold, and kept the best F1 with at most 5 % false positives. Then the weights
> were frozen. On the 72 validation pages: precision 1.0, recall 0.82, **F1 0.903**, no false positives.
> Weighted scoring beat equal weights (0.839) and the single best indicator (0.848)."
>
> **[Real websites – 40 s]**
> "Then I tested it by hand on 30 real websites, one link each, with and without the extension.
> 10 clicks were really hijacked. TruthClick blocked 8 of them and sent me to the intended page, with no broken
> pages. F1 was 0.818, with 3 false alarms out of 20 clean clicks. I also wrote a script that repeats the manual
> check automatically and saves screenshots as evidence."
>
> **[Limitations and future – 30 s]**
> "The limits: it runs in the page's own JavaScript world, so a very hostile page could detect it; the
> training pages are self-built; and real hijacks are rare and change every visit, so real-world numbers have
> few positives. Future work: a larger real-world labelled set, and moving part of the hook into a protected
> context."
>
> **[Close – 10 s]**
> "In short: TruthClick detects the three kinds of click interception, explains its decision with a score,
> and gives the user back the click they meant. Thank you."

**Live demo idea (1 min, optional):** run `node bench/server.mjs`, open a generated page such as `Hd2-v2` with the
extension loaded, hold **Alt** over the link to show the score, then click: the red toast appears and the intended
page opens. Or show the screenshots that `clicktruth.mjs --bench` saves in its `evidence/` folder (before / without / with).

### 4.2 Likely examiner questions and short answers

**Q1. Is this machine learning?**
No. It is a **rule-based, weighted scoring** method. The indicators are hand-designed from the literature. Only the
weights and thresholds are tuned from data, by an exhaustive grid search. I chose this because there is no large
labelled dataset of click hijacks, and a weighted score is easy to explain to the user (the toast shows the score).

**Q2. Why grid search and not logistic regression?**
The search space is small (weights 0–3, at most 7 indicators → at most 4⁷ = 16 384 combinations × 14 thresholds), so
we can try **every** option and be sure we have the best one under our rule "best F1 with ≤ 5 % false positives".
Logistic regression optimises a different thing (log-loss), cannot directly respect a false-positive cap, and with only 168
pages it can overfit. Grid search also gives small whole-number weights that are easy to explain.

**Q3. Why are most E and V weights zero?**
On the training pages those indicators did not separate hijacks from honest pages without adding false alarms; for
example honest share buttons also open a new window to another site. They are still measured, and the gates use
them (E is only judged if the click leaves the site; V only if the layer is invisible and covers something). The
ablation shows the remaining ones matter most: without E `broad_scope` F1 drops to 0.64, without V
`cross_site_action` to 0.67.

**Q4. How is the ground truth decided?**
On generated pages: by design (each template is a hijack or an honest twin). On real sites: I click the link
**without** the extension. If a tab ends on **another site** than the link I clicked (a pop-up, pop-under or redirect),
the click is a hijack. This never uses TruthClick's own score, so it is independent. In the manual test I judged it
by eye; the automated `clicktruth.mjs` uses the same rule and saves screenshots and the URL chain as proof.

**Q5. Why are the real-website results weaker than the generated pages?**
Three reasons. (1) Real hijacks are **rare and random**: ad networks fire once per visitor or rotate ads, so the
same click may be hijacked in one visit and clean in the next. (2) Real sites use tricks that our 19 templates did not
include. (3) Honest sites do things that look like hijacks (share buttons, partner links), which cause false
alarms. Also the generated set is cleaner by design. That is why the validation F1 is 0.903 and the manual F1 is 0.818.

**Q6. What were the false alarms?**
3 of 20 clean clicks in the manual test, for example share buttons on a streaming site that open another site.
I kept them in the result to be honest. Fixing them needs better knowledge of which sites belong together.

**Q7. How is this different from existing tools / TRIDENT?**
Ad blockers use filter lists and miss unknown domains. Pop-up/redirect blockers block every new page and break honest
ones. TRIDENT (USENIX Sec 2023) needs a modified browser and only blocks. TruthClick is a normal extension, links each
block to the **click that caused it**, and **restores** the intended action. On the 72 validation pages, the best
comparison extension (Redirect Shield) blocked 79 % but restored only 21 % and broke 21 % of honest pages;
TruthClick blocked 82 %, restored 82 % and broke 0 %. *(This comparison is in `results/2-generated-pages/` and the report, not on the poster.)*

**Q8. How does it know the original link?**
It loads at `document_start`, before any page script, and records each link's address when the link first appears
(MutationObserver). It also wraps the `href` setter and `setAttribute`, so any later change is recorded with the
script that made it (`callerScript()` reads the call stack).

**Q9. How does it know which script did something?**
JavaScript's call stack (`new Error().stack`) lists the script files in the current call. The first http(s) file that is
not the extension is the "caller". Limitation: wrapper libraries can appear on the stack and be blamed.

**Q10. Does it slow down the browser?**
Measured on the generated pages: about +3.4 ms per click (median), +5 ms page load, +0.4 MB memory. On real sites
the load-time change was inside normal noise.

**Q11. What if the page detects or attacks the extension?**
It runs in the page's world, so a page that runs before it, or checks for it, could evade it. We reduce this by
saving the real browser functions first (`N` object) and putting the toast in a closed-off shadow DOM where only a
real (trusted) user click counts. A stronger version would move parts into an isolated world.

**Q12. Why 7:3? Why not k-fold?**
My supervisor asked for a 7:3 split. The split is stratified by template so every template is in both sets.
I also checked 10 other random seeds: validation F1 stayed between 0.903 and 0.914, so the result is stable.

**Q13. Why only 30 sites in the manual test?**
Manual checking is slow (each link is clicked twice, with and without the extension, in a fresh browser). The
automated `clicktruth.mjs` is how the test scales up; I ran it on 114 sites too. Real hijacks are rare, so even 114 sites
gave only 13 hijacked clicks.

**Q14. What is "restoration rate"?**
Out of the hijacked clicks, how many ended on the page the user meant. Manual test: 8/10 = 80 %.

### 4.3 Numbers to remember

| What | Number |
|---|---|
| Generated pages | 240 = 40 templates × 6 variants (19 hijack, 21 honest) |
| Split | 168 training : 72 validation (7:3), seed 2026 |
| Validation | P 1.000, R 0.824, **F1 0.903**, FPR 0 (TP 28, FN 6, FP 0, TN 38) |
| Ablation | weighted 0.903 > single indicator 0.848 > equal weights 0.839 |
| Manual test, 30 real sites | 10 hijacked; TP 9, FN 1, FP 3, TN 17; P 0.750, R 0.900, **F1 0.818**, FPR 0.150, FNR 0.100 |
| Blocked & restored (manual) | 8/10 (80 %); breakage 0/20 |
| Overhead | ~3.4 ms per click |

On the poster and in the talk, real sites are only called **"normal"** or **"ad-heavy"**.

### 4.4 Honest weak points (say them before the examiner does)

- Training/validation pages are self-built; validation pages share template families with training pages.
- Few real positives (10 in the manual test), so real-world numbers have wide uncertainty.
- E and V rely mainly on one weighted indicator each after grid search.
- The tab-under rule and the gates were added after looking at real sites; they are fixed rules, not learned.
- "Third party" uses a short built-in domain list, not the full Public Suffix List.

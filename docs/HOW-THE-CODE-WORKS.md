# How the TruthClick code works (plain English)

This is the short, beginner version. It follows **one click** from start to end and names the function
that does each step, so you can open the file and read the comment above it. For line numbers, the
presentation script and examiner questions, see `docs/PROJECT-GUIDE.md`.

Every source file now starts with an "In simple words" comment, and every important function in
`extension/hook.js` has a plain-English comment above it.

---

## 1. The five files of the extension

| File | In one sentence |
|---|---|
| `manifest.json` | The "ID card" Chrome reads first: the name, and which files to put into which pages. |
| `config.js` | The settings: the weights and the warn/act thresholds found by grid search, plus on/off switches. |
| `hook.js` | The brain: watches the page, scores each click, blocks hijacks and restores the click. |
| `bridge.js` | A messenger: passes "I blocked something" from `hook.js` to `background.js`. |
| `background.js` | Counts blocks per tab and shows the number as a red badge on the toolbar icon. |

### `manifest.json`, line by line (JSON cannot hold comments, so it is explained here)

| Line | Meaning |
|---|---|
| `"manifest_version": 3` | Uses Chrome's current extension format (Manifest V3). |
| `"name"`, `"version"`, `"description"` | What you see on `chrome://extensions`. |
| `"background": { "service_worker": "background.js" }` | Runs `background.js` in the background (for the badge counter). |
| `"action"` | The toolbar icon; its tooltip says "TruthClick". |
| 1st content script: `config.js` + `hook.js` | Put these two files into pages. `config.js` comes first so `hook.js` can read the settings. |
| `"matches": ["<all_urls>"]` | On every website. |
| `"run_at": "document_start"` | **Before** the page's own scripts run. This is what lets TruthClick see everything the page does. |
| `"all_frames": true`, `"match_about_blank": true` | Also inside every frame (iframe) of the page, including blank ones. |
| `"world": "MAIN"` | Run inside the page's **own** JavaScript world, so our hooks replace the same functions the page's scripts use. |
| 2nd content script: `bridge.js` | Runs in the extension's separate ("isolated") world, where Chrome extension features are allowed. Main page only. |

---

## 2. One click, from start to end

```
Page starts loading ──► (1) OBSERVE ──► user clicks ──► (2) INDICATORS ──► (3) SCORE ──► (4) DECIDE ──► (5) RESTORE
```

### (1) Observe: before you click

`hook.js` starts before the page's scripts. It replaces some built-in browser functions with versions
that first **take notes** and then do the normal job, so the page still works:

- **Every link's original address** is saved the moment the link appears (`recordAnchor`, and the
  `MutationObserver` that sees every new element). This is the "truth" we compare against later.
- **Who changes a link**: `a.href = ...` and `setAttribute('href', ...)` are hooked (`noteHrefWrite`).
  `callerScript()` reads the call stack to find which script file did it (the site's own script, or an ad script).
- **Who adds elements**: `appendChild`, `innerHTML`, ... are hooked (`tagInsert`), so we know if an
  invisible layer was added by an ad script.
- **Who listens for clicks**: `addEventListener` and `onclick` are hooked (`wrapListener`). Each listener
  is remembered with its script and element, and can be switched off later.

### (2) Indicators: when you click

`onPointerDown` runs first, as soon as the mouse button goes down. It saves the click (`CLICK`): the time,
the element, the link under it and that link's **original** address (= where you meant to go).

Then each of the three checks fills in yes/no indicators (1 or 0):

| Module | When it is checked | Function | Example indicators |
|---|---|---|---|
| **V** invisible overlay | mouse button down | `vFeatures` | nearly invisible? covers a link? leads to another site? |
| **H** changed link | the click | `hFeatures` | address changed? now another site? changed by an ad script? element swapped? |
| **E** script hijack | within 1.5 s after the click, when a script calls `window.open` or moves the page | `evalE` | listens on the whole page? opens a new window? goes to another site? |

### (3) Score

One formula for all three (`score()`):

```
score = (w1·x1 + w2·x2 + ...) / (w1 + w2 + ...)        always between 0 and 1
```

`x` = the indicators (0 or 1), `w` = the weights from `config.js` (0 to 3). Current weights:

- **H**: href_changed 1, cross_site 1, third_party_writer 2, post_load 1, click_time 1, wraps_original 1, element_swap 3 (total 10). warn 0.30, act 0.55.
- **E**: only broad_scope counts (weight 1). warn 0.35, act 0.50.
- **V**: only cross_site_action counts (weight 1). warn 0.45, act 0.50.

The other E and V indicators are still measured and logged, and the **gates** use them: E only judges
navigations that leave the site; V only judges layers you cannot see that cover something clickable.

### (4) Decide

| Score | Decision | What you see |
|---|---|---|
| below `warn` | **allow** | nothing |
| between `warn` and `act` | **warn** | orange message, click goes through |
| `act` or more | **neutralise** | red message, hijack blocked, then restore |

### (5) Restore: give the click back

This is the part other blockers do not do.

| Module | How it restores | Function |
|---|---|---|
| H | Puts the link's original address back before the browser follows it. | click listener / `navigate` handler |
| E | Cancels the pop-up or redirect, switches off that script's click listeners, then opens your link (or clicks your button again). | `blockedBy`, `restoreE` |
| V | Makes the invisible layer click-through and clicks the real element underneath. | `neutraliseOverlay` |

If TruthClick cannot tell where you meant to go, it only blocks and shows **"Proceed anyway"**. Its buttons
only react to a real mouse click, so a page script cannot press them.

---

## 3. Three worked examples

**H (link changed).** A manga site's ad script swaps the "Chapter 5" link after load for one that goes to an
ad site. Indicators: href_changed 1, cross_site 1, third_party_writer 1, post_load 1, element_swap 1.
Score = (1 + 1 + 2 + 1 + 3) / 10 = **0.80** ≥ 0.55 → neutralise. TruthClick puts the original chapter
address back and you land on chapter 5.

**E (pop-up / redirect).** A script listening on the whole page opens an ad tab when you click anywhere.
broad_scope = 1 → score = 1 / 1 = **1.0** ≥ 0.50 → neutralise. The pop-up returns nothing, that script's
click listeners are switched off, and the link you clicked is opened.

**V (invisible layer).** A fully transparent box covers a "Play" button and its click goes to an ad site.
It passes both gates (invisible, covers a clickable element), cross_site_action = 1 → score **1.0** →
neutralise. The box becomes click-through and "Play" is clicked for you.

---

## 4. How the pieces outside the extension fit

| Step | Script | What it does |
|---|---|---|
| Make test pages | `bench/cases.mjs`, `bench/server.mjs` | 240 generated pages (hijacks and honest look-alikes) on fake `*.test` websites. |
| Collect indicators | `eval/run-bench.mjs --mode cig-log` | Clicks each page with TruthClick in log-only mode and saves every `[CIG]` line. |
| Choose weights | `eval/calibrate.py` via `eval/calibrate_split.py` | Grid search on the 168 training pages: tries every weight 0–3 and every threshold, keeps best F1 with ≤ 5 % false alarms. |
| Freeze them | `results/1-weights-and-gates/config.json` → `extension/config.js` | The chosen numbers go into the extension and are not changed again. |
| Test | `eval/run-bench.mjs --mode cig`, `eval/clicktruth.mjs` | Validation pages, then real normal and ad-heavy websites: click each link without and with TruthClick and compare. |

How the test scripts "see" TruthClick's decisions: every scored event is printed in the browser console as
`[CIG] {json}` by `emit()`, and the scripts read those lines.

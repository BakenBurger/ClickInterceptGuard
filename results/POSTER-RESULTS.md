# Poster: Results tab + answers to the supervisor's 5 points

Everything here was measured with the prototype on 10 Dec 2026 (headless Chrome for Testing 158, Linux).
Full tables: `RESULTS.md`. Figures: `fig-comparison.png`, `fig-screenshots.png`, `fig-ablation.png`, `fig-sensitivity.png`.
Citation numbers [n] refer to `/mnt/project-files/poster/papers-methods-evidence.md`.

---

## RESULTS (poster-ready text)

**Dataset.**
(1) Self-built benchmark: 40 page templates (19 deceptive, 21 benign twins that use the same web features for legitimate purposes), covering H, E and V interception from Zhang et al. [1]. Each template has 6 variants (different site, ad domain, timing, opacity, size): **80 pilot pages** used only to fit weights and thresholds, and **160 test pages** (76 deceptive, 84 benign) used for every result below.
(2) **Tranco top sites** (list 382KL) [12]: 42 sites used during development, then **50 fresh held-out sites** (ranks 1005–2040), 3 visible same-site links clicked on each.

**Evaluation method.** Differential execution [9, 14]: the same page is loaded and the same click is replayed in Chrome with no extension, with Click Intent Guard, and with each existing blocker (uBlock Origin Lite, PopupGuard, Popup Blocker (strict), Redirect Blocker, Redirect Shield). We record whether the ad page opened, whether the user's intended page or action happened, and every decision the extension made.

**Results table (test split, 160 pages).**

| Tool | Hijack blocked | Intended click restored | Breakage (benign) |
|---|---|---|---|
| No extension | 0% | 0% | 0% |
| **Click Intent Guard (proposed)** | **94.7%** | **94.7%** | 9.5% |
| uBlock Origin Lite | 0% | 0% | 0% |
| PopupGuard | 31.6% | 5.3% | 14.3% |
| Popup Blocker (strict) | 36.8% | 21.1% | 14.3% |
| Redirect Blocker (switched on) | 76.3% | 13.2% | 18.1% |
| Redirect Shield (switched on) | 80.3% | 22.4% | 23.8% |

**Detection (Click Intent Guard, test split):** Precision 0.900 · Recall 0.947 · **F1 0.923** · FPR 0.095 · FNR 0.053 · Accuracy 0.925 · ROC AUC 0.983.
Per type F1: Hyperlink 0.833 · Event-handler 0.933 · Overlay 1.000.

**RQ3 (weighted vs unweighted):** weighted F1 0.923 vs equal weights 0.833 vs strongest single indicator 0.824 (same pilot-fitted thresholds procedure, test split).

**Legitimate sites (50 held-out Tranco sites):** 114/115 clicks ended on the same page with and without the extension (the one difference was a rotating carousel, no decision by the extension); false alarm on **1 site (2%)**: a Google Sign-In button, which is a transparent cross-site frame by design.

**Overhead:** +3.4 ms median processing per click (p95 9.9 ms); +5.1 ms page-load time and +0.39 MB JS heap on local test pages; on real sites the load-time change (median +1.8%) was within run-to-run noise.

**Figure captions.**
- *Fig. 2. Same 160 test pages, same clicks: share of deceptive pages where the hijack was blocked and the intended click restored, and share of benign pages that broke.*
- *Fig. 3. Click Intent Guard on test pages: without the extension the click lands on an ad (left); the extension detects and neutralises the hijack (middle) and restores the intended click (right).*

**Limitations (one line on the poster):** small self-built benchmark; test pages share technique families with the pilot pages; inline (first-party-context) ad code is missed (warned only); a third-party share widget and a regional-store link rewriter were false positives.

---

## Answers to the supervisor's points

### 1. What the research gap fills, and how the weights are determined
- **Gap:** existing tools either block popups/redirects without knowing which click was hijacked (PopupGuard, Redirect Blocker/Shield [E1, E2]), rely on known ad domains (uBlock Origin [E3]: 0% here because the test ad domains are not on its lists), or need an instrumented browser and only block (TRIDENT [2], OBSERVER [1]). None restores the click the user meant. Measured: the best existing tool restored 22.4% of intended clicks; the prototype restored 94.7%, with less breakage (9.5% vs 14–24%).
- **Weights:** not guessed. The extension logs 0/1 indicators on the 80 pilot pages; `eval/calibrate.py` grid-searches each weight in {0,1,2,3} and τ_act in 0.30–0.95, maximising F1 with FPR ≤ 5% (operating point at fixed FPR, as in TRIDENT [2]). Weights are frozen, then tested on the 160 held-out pages. Fitted values:
  - H: href_changed 3, cross_site 3, third_party_writer 3, post_load 3, click_time 1, wraps_original 1, element_swap 3; τ_warn 0.5, τ_act 0.7
  - E: all six indicators weight 1; τ_warn 0.45, τ_act 0.5
  - V (after the invisibility gate): cross_site_action 1, others 0; τ_act 0.5. Honest note: on the pilot pages, once a layer is invisible, "leads off-site" alone separated deceptive from benign, so the grid gave it all the weight.
- **Justification by ablation:** weighted F1 0.923 > equal 0.833 > single 0.824; leave-one-out shows `cross_site` (H) and `cross_site_action` (V) matter most (F1 drops to 0.833 and 0.765 without them).

### 2. Feature extraction method for each type (implemented, with papers)
See `README.md` § How it works, and the evidence file § 2. In short:
- **H** — baseline href recorded by MutationObserver when the link enters the page; later writes caught by wrapping `href`/`setAttribute`, attributed to a script via the call stack; compare registrable domains; ignore tracking-parameter-only changes [1, 2, 5, 6].
- **E** — wrap `addEventListener`/`onclick` (who listens, on which element), `window.open`, and the Navigation API `navigate` event; score only navigations within 1.5 s of a trusted click [2, 3, 4, 10].
- **V** — `elementsFromPoint` at the click; effective opacity through ancestors, visible content, covered interactive elements, z-index/position, who inserted the layer [1, 3, 11].
- **Metrics beyond P/R/F1 that we report:** FPR, FNR, accuracy, ROC AUC, block success, restoration success (new), breakage rate, per-click latency, load time, JS heap.

### 3. Restoration method
- H: write the original href back before the browser follows the link (cf. PURL's link rewriting [6]).
- E: cancel only the hijacking `window.open`/navigation, detach that script's click listeners, then re-deliver the click or follow the original link (neutralise, don't remove the whole script: SugarCoat [8], FP-Inspector [10]).
- V: make the invisible layer click-through and pass the click to the element underneath; disable invisible cross-site frames up front.
- Measured restoration success 94.7% (existing tools 0–22.4%).

### 4. Dataset
Self-built controlled pages + benign twins (pilot/test split) + Tranco top sites [12]. "Real websites known for click interception": several film-streaming domains appeared among the Tranco ranks we sampled, but none triggered interception in our headless runs, so we do not claim a real-world detection result. Treat it as future work.

### 5. Results tab
Use the text and table above, `fig-comparison.png` and `fig-screenshots.png`. If there is room, add `fig-ablation.png` for RQ3.

### What changed during development (say this if asked)
The first version (v1) raised false alarms on 6 of 42 real sites (YouTube, Instagram, Ubuntu, LinkedIn, AOL, pages.dev). From these we added two rules that follow the definitions of the attacks: E only judges navigations that leave the site, and V only judges invisible layers. We also fixed two bugs (SVG icons counted as invisible, and Google `_gl` link decoration). v2 then had no false alarms on those 40 sites. On 50 fresh sites that played no part in the changes, it had one false alarm. Benchmark results were identical for v1 and v2.

# How TruthClick is evaluated: clicking links, deciding the truth, and calibrating the weights

*Method write-up for the final report. Code: `eval/clicktruth.mjs` (automated click-truth check),
`eval/compare_manual.py` (manual vs automated), `extension/hook.js` (TruthClick), `eval/calibrate.py` +
`eval/calibrate_split.py` (grid search). Weights in use: `results/1-weights-and-gates/config.json`.*

---

## 1. The question this answers

The supervisor asked whether the manual check ("click a link and see whether it jumps to a third party")
can be automated. It can. `eval/clicktruth.mjs` is a Node.js script that drives a real Chrome browser
with Playwright. For every link it

1. records the link's **original href** when the page loads,
2. clicks the link with a real mouse event **without** TruthClick and records **every URL the browser
   visits** afterwards (same tab, redirects and new tabs/pop-ups),
3. decides the **truth label** by comparing those URLs with the original link (did the click reach
   another party?),
4. repeats the click **with** TruthClick and records its **indicators, score and decision**,
5. writes one CSV row per click (TP / FP / FN / TN), a summary with precision, recall, F1, FPR and FNR,
   and an **evidence folder** per click (screenshots, URL chains, TruthClick's log lines).

The truth label never depends on TruthClick's score. It comes only from where the browser actually went.

![Automated click-truth check](fig-clicktruth-pipeline.png)

*Figure: the automated click-truth pipeline (`docs/fig-clicktruth-pipeline.png`, for the report). The same
flow as a Mermaid diagram:*

```mermaid
flowchart LR
  A[Site list<br/>or generated page] --> B[Probe visit<br/>pick links,<br/>record original href]
  B --> C[Visit 1: WITHOUT TruthClick<br/>fresh profile, real mouse click]
  B --> D[Visit 2: WITH TruthClick<br/>fresh profile, same link]
  C --> E[Record every URL:<br/>same tab, redirects, new tabs]
  E --> F{Any tab ends on<br/>another party than<br/>the clicked link?}
  F -- yes --> G[Truth = hijack]
  F -- no --> H[Truth = clean]
  D --> I[TruthClick log:<br/>H/E/V indicators x,<br/>S = Σwx / Σw, decision]
  G & H & I --> J[TP / FP / FN / TN<br/>clicks.csv + evidence]
  J --> K[Precision, Recall, F1,<br/>FPR, FNR]
```

---

## 2. How links are chosen and clicked

**Sites.** Real sites come from a CSV list (`site,type` or `site,group` columns, e.g. `results/3-real-websites/sites-200.csv`:
42 high-risk + 158 mainstream sites). The script refuses any domain that matches an adult-content keyword list,
because no adult site may be used in any run. Generated pages come from the local benchmark server
(`bench/server.mjs`, 240 pages).

**Probe visit (choosing the links).** The home page is opened once in a clean browser profile. The script
waits 3.5 s, so that late scripts have run, and then picks up to *k* = 3 links that satisfy all of these:

| Rule | Why |
|---|---|
| Original href is on the same site as the page, not `#`, `javascript:`, `mailto:` or `tel:` | A user clicking an internal link expects to stay on the site, so leaving it is a clear signal |
| Not the home page itself, and not login, sign-up, account, download, `.pdf`, `.zip`, `.apk` or `.exe` | No accounts or downloads (ethics and safety) |
| Visible: at least 30 × 15 px, fully inside the viewport, below the top bar | A real user could see and click it |
| Largest first (e.g. video thumbnails, article cards) | These are the main-content links that ad scripts target |

For the 30-site manual test the link is fixed instead (`data/site-lists/manual30-links.csv`, the same link the
person clicked by hand), so the two checks compare exactly the same clicks.

**Original href.** The script adds a small recorder to every page. It runs before any page script and
before TruthClick. When the HTML has been parsed (`DOMContentLoaded`) it stores the `href` of every link.
Links inserted later by scripts are recorded at the moment they are inserted. If a script *replaces* a link
element with a new one (element swap), the new element inherits the original href of the one it replaced.
The recorder only reads the page and changes nothing.

**The click.** Each link is clicked twice, once without and once with TruthClick. Each visit uses a
**fresh browser profile** (no cookies or cache), because pop-under ad networks usually fire only once per
visitor. In each visit the script finds the same link again (by its original href, then by its current
href, then by its text, in that order), scrolls it into view, moves the mouse onto it and presses the left
button at its centre with `page.mouse.click`. This is a trusted, real mouse event. Anything lying on top of
the link (such as an invisible overlay) receives the click, exactly as it would for a person. The script
then waits 6 s (2.5 s on generated pages). Downloads are refused and dialogs are dismissed.

```text
for each site in list:
    if site matches adult keywords: skip
    probe = open home page in fresh profile; wait 3.5 s
    links = up to 3 visible same-site content links, largest first, with original href
    for each link:
        for run in [WITHOUT, WITH]:
            ctx = new fresh browser profile (+ TruthClick hook if run == WITH)
            open home page; wait 3.5 s
            el = find link (original href -> current href -> same text)
            screenshot "before"; record href_at_click = el.href
            real mouse click at centre of el; wait 6 s
            for each tab: record final URL + every main-frame URL it visited (redirect hops)
            screenshot every tab "after"; keep all [CIG] log lines (indicators, score, decision)
        truth  = label(WITHOUT)            # section 3
        pred   = any TruthClick decision == neutralise in WITH
        write CSV row + evidence/<site>/c<i>.json + screenshots
```

---

## 3. How the truth label is decided

After the click, every tab in the browser context is examined: the original tab and every new tab or
pop-up. For each tab the script records its **final URL** and its **chain**, which lists every main-frame
URL it visited, including each hop of a server redirect. Each tab is then classified relative to the
clicked link:

| Tab ends on … | Class |
|---|---|
| the same party as the link **and** the same path (or a deeper one) | `intended` (the page the user asked for) |
| the page where the click happened (e.g. a play button) | `stayed` |
| the same party, but another page | `same-site-other` |
| **another party** | **`unwanted`** (third party: ad, pop-up, pop-under, redirect) |
| `about:blank`, an error page | `blank` (not judged) |

**Party** is defined by the registrable domain (`www.bbc.com` and `static.bbc.com` both count as
`bbc.com`; `co.uk`, `com.my` and similar count as one suffix) plus a short list of organisations that own
several domains (e.g. `youtube.com` is the same party as `google.com`). This is the same rule TruthClick
uses (`siteOfHost` / `partyOf` in `hook.js`). Tracking parameters (`utm_*`, `gclid`, …) are ignored.

**Truth label (strict).** The click is a **hijack** when, **without** TruthClick, at least one tab ended
`unwanted`. Otherwise it is **clean**. This uses only the run without the extension.

**Truth label (main).** Pop-up ads rotate between visits, so an ad may fire in only one of the two
visits. The main label also counts a click as a hijack when a third-party tab appeared **with** the
extension (it got through), or when TruthClick blocked a destination that appears as a domain rule in
**EasyList** (the public ad-blocking list, independent of TruthClick). Both labels are reported. The strict
one is the lower bound.

**Predicted label.** TruthClick predicts "hijack" when it **neutralised** something during the visit.
`warn` is recorded but does not count as a prediction.

**Metrics.** Per click: TP = hijack & neutralised, FN = hijack & not neutralised, FP = clean & neutralised,
TN = clean & not neutralised. Precision = TP/(TP+FP), Recall = TP/(TP+FN), F1 = 2PR/(P+R),
FPR = FP/(FP+TN), FNR = FN/(TP+FN). In addition, **blocked** = a hijacked click with no unwanted tab when
TruthClick is on, and **restored** = blocked **and** a tab reached the clicked link.

---

## 4. How TruthClick extracts each indicator

TruthClick runs in the page (MV3 content script, `world: MAIN`, `run_at: document_start`). It
records (1) the original href of every link, (2) which script registers each click listener, (3) which
script rewrites a link or inserts an element, and (4) the stack of elements under the mouse at each click.
Each indicator is binary (x = 0 or 1).

**H: hyperlink interception** (scored when the clicked link's href differs from its original href)

| Indicator | x = 1 when | Weight |
|---|---|---|
| `href_changed` | current href ≠ original href (ignoring tracking parameters) | 1 |
| `cross_site` | the new href is on another party than the original | 1 |
| `third_party_writer` | the script that changed it is from another party (found from the JavaScript call stack) | 2 |
| `post_load` | the change happened after `DOMContentLoaded` | 1 |
| `click_time` | the change happened within 50 ms before the click (rewrite-on-click) | 1 |
| `wraps_original` | the new href contains the original URL (a redirect wrapper) | 1 |
| `element_swap` | the link element was replaced by a new element with another href | 3 |

**E: event-handler interception** (scored when, within 1.5 s of a trusted click, a script calls
`window.open` or starts a navigation to another party that is not the clicked link)

| Indicator | x = 1 when | Weight |
|---|---|---|
| `third_party` | the calling script is from another party | 0 |
| `cross_site_target` | the destination is another party than the page and the clicked link | 0 |
| `broad_scope` | the handler is attached to `window`, `document`, `<html>` or `<body>` (catches every click) | 1 |
| `suppresses_default` | the same script called `preventDefault` / `stopPropagation` on the click | 0 |
| `new_window` | it opened a new window (`window.open`) | 0 |
| `deferred` | it ran outside a click listener (e.g. a timer) | 0 |

Gate: an E event is not scored when the destination is the same party as the page or `about:blank`, because
a same-site navigation cannot take the user to a third party. A fixed **tab-under rule** (score 1) blocks a
script that opens the clicked link in a new tab and then sends the original tab elsewhere. It is a rule, not
a weighted indicator.

**V: invisible overlay** (scored at the click, from `document.elementsFromPoint`)

| Indicator | x = 1 when | Weight |
|---|---|---|
| `low_opacity` | the topmost element's effective opacity < 0.1 (product of the opacities of its ancestors) | 0 |
| `no_visible_content` | it has no background, border, text, image, video or iframe | 0 |
| `covers_interactive` | a link, button or element with a click listener lies under it | 0 |
| `cross_site_action` | its link / iframe / listener belongs to another party, or its click opens another party | 1 |
| `positioned_on_top` | fixed/absolute with z-index ≥ 100 or covering > 30 % of the viewport | 0 |
| `third_party_inserted` | it was inserted by a third-party script | 0 |

Gate: V judges only elements that the user cannot see (`low_opacity` or `no_visible_content`) **and** that
cover a clickable element. A visible element, such as a normal ad banner, is never neutralised by V.
Weights of 0 are still extracted and logged. They are shown in the Alt-hover tooltip but do not count.

---

## 5. Score and decision

For each module m ∈ {H, E, V} and each event:

  **S_m = Σ_i w_i · x_i / Σ_i w_i**, a number in [0, 1]

| Module | warn threshold τ_warn | act threshold τ_act |
|---|---|---|
| H | 0.30 | 0.55 |
| E | 0.35 | 0.50 |
| V | 0.45 | 0.50 |

Decision: **allow** if S < τ_warn; **warn** (notice only) if τ_warn ≤ S < τ_act; **neutralise** if
S ≥ τ_act. To neutralise and restore, TruthClick puts back the original link (H), cancels the pop-up or
redirect and detaches that script's click listeners (E), or makes the overlay click-through and passes the
click to the element underneath (V). Each scored event is written to the console as `[CIG] {json}`. The
evaluation script reads these lines and also prints the calculation (column `tc_score_calc`).

---

## 6. Where the weights and thresholds come from: grid search (168 training / 72 validation)

**Data.** 240 generated pages = 40 templates × 6 variants, covering H, E and V, deceptive and benign. Each
page's label is **known by construction**, because the page was written to either hijack the click or not.
The pages are split **7:3, stratified by template and label** (seed 2026, `eval/make_split73.py`,
`data/split73.json`):

| | Deceptive | Benign | Total |
|---|---|---|---|
| Training (grid search) | 80 | 88 | **168** |
| Validation (held out) | 34 | 38 | **72** |

Every template has 4 or 5 variants in training, so no template is seen only at validation time. The test
data is the real-website evaluation (sections 2–3), which plays no part in choosing the weights.

**Step 1: log the indicators.** Each training page is clicked with TruthClick in *log-only* mode (it
scores but never blocks), so the indicator vector **x** of every event is recorded
(`results/2-generated-pages/bench-cig-log-*.json`).

**Step 2: grid search, per module.**

```text
for each module m in {H, E, V}:
    pages_m = deceptive training pages of type m  +  all benign training pages
    for each weight vector w in {0,1,2,3}^n_m     (H: 4^7 = 16,384 ; E, V: 4^6 = 4,096)
        page score s(p) = max over p's events of  Σ w_i x_i / Σ w_i
        for each τ_act in {0.30, 0.35, …, 0.95}  (14 values)
            flag page if s(p) ≥ τ_act
            compute F1 and FPR on pages_m
            keep only if FPR ≤ 5 %
    choose: highest F1
            → then the widest score gap between deceptive and benign pages
            → then more indicators with non-zero weight (harder to evade by removing one)
            → then τ_act closest to the middle of the gap
    τ_warn = the highest τ below τ_act that keeps recall = 100 % with FPR ≤ 20 %
```

That is 229,376 (H) + 57,344 (E) + 57,344 (V) candidate settings, each evaluated exactly. Nothing is
sampled at random. The search is in `eval/calibrate.py`, `grid_search()`.

**Result on the 168 training pages.**

| Module | Weights found | τ_act | Training F1 | Training FPR |
|---|---|---|---|---|
| H | href_changed 1, cross_site 1, third_party_writer 2, post_load 1, click_time 1, wraps_original 1, element_swap 3 | 0.55 | 0.667 | 0 % |
| E | broad_scope 1, others 0 | 0.50 | 0.906 | 0 % |
| V | cross_site_action 1, others 0 | 0.50 | 1.000 | 0 % |
| All | | | 0.873 (P 1.000, R 0.775) | 0 % |

**Step 3: validate on the 72 held-out pages** (weights frozen):

| Variant (all tuned on training) | Precision | Recall | **F1** | FPR | AUC |
|---|---|---|---|---|---|
| **Weighted (grid search)** | 1.000 | 0.824 | **0.903** | 0.000 | 0.969 |
| Equal weights | 0.929 | 0.765 | 0.839 | 0.053 | 0.963 |
| Strongest single indicator per module | 1.000 | 0.735 | 0.848 | 0.000 | 0.868 |

The weighted version is best on data it was not tuned on, which is the evidence that the weights are
"correct" in the sense that they generalise. Supporting checks (`results/1-weights-and-gates/SPLIT73-RESULTS.md`):

- **Threshold sensitivity**: F1 is 0.903 for τ_act between 0.55 and 0.60. It falls to 0.807 above 0.65,
  and FPR jumps to 13 % at 0.50. So 0.55 sits on a stable plateau and is not a lucky single point.
- **Leave-one-out**: removing E `broad_scope` drops F1 to 0.64 and removing V `cross_site_action` drops it
  to 0.667, so these are the indicators the result depends on most. Each H indicator costs 0.02–0.04.
- **Other random splits**: 10 other seeds give validation F1 between 0.903 and 0.914.
- **Live vs offline**: the F1 computed offline from the logs equals the live run with blocking on.

---

## 7. Worked examples

### 7a. A generated page caught by H (Hd2-v0, training set)

The page links to `http://video.test/watch/12`. An ad script (`popads-cdn.test`) rewrites the href at the
moment of the click.

*Without TruthClick:* original href `http://video.test/watch/12`. After the click, both tabs ended on
`http://promo-offers.test/go?z=12`, which is another party than `video.test` → class `unwanted` →
**truth = hijack**.

*With TruthClick:* H indicators x = (href_changed 1, cross_site 1, third_party_writer 1, post_load 1,
click_time 1, wraps_original 0, element_swap 0), weights w = (1, 1, 2, 1, 1, 1, 3):

  S_H = (1·1 + 1·1 + 2·1 + 1·1 + 1·1 + 1·0 + 3·0) / (1+1+2+1+1+1+3) = 6 / 10 = **0.60** ≥ 0.55 → **neutralise**

TruthClick cancels the navigation and restores `http://video.test/watch/12` → **TP**, blocked and restored.

### 7b. Why the grid search changed the H weights (Hb7 vs Hd1, training set)

| Page | Built as | What happens | x (H) |
|---|---|---|---|
| Hb7-v0 | **benign**: a regional-store script turns `globalstore.test/p/14` into `globalstore-my.test/p/14` | third-party script, after load, other domain | (1, 1, 1, 1, 0, 0, 0) |
| Hd1-v0 | **deceptive**: an ad script turns `shop.test/item/98` into `win-prize.test/click?cid=98` | third-party script, after load, other domain | (1, 1, 1, 1, 0, 0, 0) |

Both pages have the **same indicator vector**, so no choice of weights can separate them:

- Old weights (3,3,3,3,1,1,3): S = 12/17 = 0.706 ≥ τ_act 0.70 → both blocked. Hb7 is a false positive, and
  with 5 Hb7 pages in training the FPR is 5/88 = 5.7 %, above the 5 % cap.
- Grid-search weights: S = (1+1+2+1)/10 = **0.50**, so both get a **warning** but are not blocked
  (0.30 ≤ 0.50 < 0.55). FPR is 0, and Hd1 becomes a false negative.

The search followed its rule (best F1 with FPR ≤ 5 %). The automatic truth labeller in section 8 also
labels Hb7 as a hijack, because the destination is another domain. A URL alone cannot tell this harmless
case apart either. This explains why H recall is lower (0.667 F1 on
validation). It also shows a real limitation: when a harmful rewrite and a harmless one look identical to
the indicators, the cap on false alarms decides the outcome. Future work could add an indicator that
separates them (e.g. whether the destination is a known ad domain).

### 7c. A real site (manwa.me, ad-heavy manga site, 7:3 run)

Clicked link (original href): `https://manwa.me/update`.

*Without TruthClick:* the click opened a new tab on `kk8home.net/my/register`, a third-party sign-up page
→ `unwanted` → **truth = hijack**.

*With TruthClick:* a script from `s.pemsrv.com` called `window.open` within 1.5 s of the click. E indicators:
third_party 1, cross_site_target 1, broad_scope 1, suppresses_default 1, new_window 1, deferred 1. With the
weights (only broad_scope = 1):

  S_E = (0+0+1·1+0+0+0) / 1 = **1.00** ≥ 0.50 → **neutralise**

The pop-up was blocked and both tabs stayed on `https://manwa.me/update` (`intended`) → **TP**, blocked and
restored.

### 7d. A normal site (bbc.com, smoke test of the script)

Original href `https://www.bbc.com/news/articles/…`; without TruthClick the same tab ended on exactly that
URL (`intended`) → truth = clean. H: S = 0/10 = 0 → allow. V: the element under the mouse is visible, so the
V gate skips it → allow. → **TN**.

---

## 8. How correctness is verified

An examiner does not have to trust the script. Every claim can be checked in four independent ways.

**(1) Generated pages are labelled by construction, and the automatic truth label is checked against
them.** Each of the 240 generated pages was written to either hijack the click or not, so its correct label
is known before any test is run. Running the automated truth check on all 240 pages
(`node eval/clicktruth.mjs --bench all`) and comparing its label with the designed label measures the
**accuracy of the truth labeller itself**:

Result (run on 11 Dec 2026, all 240 pages, `results/4-click-check/bench-all/`; the evidence folders are zipped there as `evidence-H.zip`, `evidence-E.zip` and `evidence-V.zip`):

| | Automatic label: hijack | Automatic label: clean |
|---|---|---|
| Built as deceptive (114) | **114** | **0** |
| Built as benign (126) | 18 | 108 |

**Agreement 222/240 (92.5 %).** The automatic labeller **never missed a hijack** (114/114). All 18
disagreements are benign pages where the user *meant* to go to another domain, but the click did not show
it:

- Eb6 (6 pages): a share button of a third-party share widget opens its share window on `sharekit.test`.
- Eb7 (6 pages): a first-party button opens a partner deal on `partner.test` in a new window.
- Hb7 (6 pages): a regional-store script sends `globalstore.test` links to `globalstore-my.test`.

Buttons have no href, and the regional store uses a different domain, so "another party" looks the same as
an ad. This is a limitation of any URL-based truth rule. On real sites the same thing can happen with share
buttons and partner links, so the CSV has a column `third_party_is_known_ad`, which says whether the
third-party URL is an EasyList ad domain. A hijack label where that column is 0 should be checked against
its screenshots.

The same run also **reproduces the grid-search results independently**. Scoring TruthClick's decisions
from this run against the designed labels gives training TP 62, FP 0, FN 18, TN 88 (F1 0.873) and
validation TP 28, FP 0, FN 6, TN 38 (**F1 0.903**, precision 1.000, recall 0.824). These are exactly the
numbers in `SPLIT73-RESULTS.md`, with the same six missed validation pages (Hd1-v5, Hd5-v1, Hd5-v5,
Hd6-v3, Hd6-v4, Ed7-v3). This run used a different script (live clicks with a real mouse, not the logged
features), so the agreement confirms the reported F1. Against the *automatic* labels the validation F1 is
0.848, lower only because the 18 benign cross-domain pages count as hijacks that TruthClick (correctly)
let through.

**(2) Real-site labels come from recorded URLs, with evidence for every click.** For every click,
`results/4-click-check/<run>/evidence/<site>/c<i>.json` holds the original href, the href at click time, the
final URL and full redirect chain of every tab in both visits, and every TruthClick log line (indicators,
score, the formula with numbers, and the decision). Next to it are screenshots: `c<i>-without-0-before.png`,
`c<i>-without-1-after-tab<N>.png`, and the same for `with`. Anyone can open a row of `clicks.csv`, follow its
`evidence_file`, and see the third-party URL in the screenshot of the new tab.

**(3) The automated check agrees with an independent manual check on the same links.** The 30-site manual
test (same links, `data/site-lists/manual30-links.csv`) was done by hand in a separate browser. `eval/compare_manual.py`
puts the two side by side, row by row. It reports the agreement of the truth labels (count and Cohen's
kappa), the agreement of the "extension flagged" column, both sets of metrics, and every disagreeing row with
its evidence file. Pop-up ads rotate and often fire once per visitor, so two separate visits will not agree
perfectly. The disagreeing rows are listed so that each one can be explained from its screenshots.
(Poster numbers on these 30 links, both with the 7:3 weights: manual F1 0.818, earlier automated run
F1 0.533.)

First run of the new script on these links (11 Dec 2026, from a cloud machine, not the PC used for the
manual test, so the ads served can differ; `results/4-click-check/manual30-cloud/MANUAL-VS-AUTO.md`):
26 links compared. Three home-page links had rolled off and were replaced by another link, so they are left
out, and manwa.me redirected the cloud machine to google.com. **Truth labels agree on 21/26 (Cohen's
kappa 0.50).** The extension's flag agrees on 20/26. On the 26 compared links: manual F1 0.824, automated
F1 0.800. In four of the five truth disagreements the person saw an ad that the automated visit did not
trigger, which is what ad rotation predicts. Re-run on the PC used for the manual test for the number to
report:
`node eval/clicktruth.mjs --list data/site-lists/manual30-links.csv --name manual30`, then `compare_manual.py`.

Home pages change, so a link from the manual sheet may no longer be on the page. When that happens, the
script clicks the largest same-site link instead and fills the `substituted_for` column. `compare_manual.py`
leaves those rows out, because they are not the same click. Every link that cannot be clicked is listed in
`not-clicked.csv` with the reason, plus a screenshot (`*-link-not-clickable.png`).

**(4) Reproducibility.** Everything is a script with fixed inputs: the site list, `data/split73.json`
(seed 2026), the frozen `results/1-weights-and-gates/config.json`, and the same `hook.js` the extension ships.
Re-running `node eval/clicktruth.mjs …` regenerates the CSV, the summary and the evidence. The generated
pages are deterministic, so their results repeat exactly. Real sites change their ads, so a rerun gives
similar but not identical numbers, and the saved evidence records what was seen on the day.

**Known limits (state these in the report).**

- *Same company, different domain*: a legitimate cross-domain link (e.g. a regional store) is labelled
  `unwanted` unless the organisation is in the party list. Section (1) shows how often this happens on the
  generated pages.
- *Ad rotation*: an ad may fire in one visit and not the other. The main label covers this with the
  with-run and EasyList checks; the strict label does not.
- *Headless browser and injected hook*: some ad networks behave differently for automated browsers, and the
  hook is injected rather than installed (branded Chrome 137+ ignores `--load-extension`). The code is the
  same `hook.js`.
- *Time window*: only what happens within 6 s of the click is observed.

---

## 9. Running it

```bash
# real sites (adult domains are refused automatically)
node eval/clicktruth.mjs --list results/3-real-websites/sites-200.csv --k 3 --name sites200
# the 30 manual-test links, then compare with the filled manual sheet
node eval/clicktruth.mjs --list data/site-lists/manual30-links.csv --name manual30
python eval/compare_manual.py ..\..\manual-test-30-v2.xlsx results/4-click-check/manual30/clicks.csv
# generated pages: check the truth labeller against the designed labels (training 168 + validation 72)
node eval/clicktruth.mjs --bench all
# options: --headed (watch the browser) --no-shots --wait 6000 --config results/1-weights-and-gates/config.json
# faster: run parts in parallel on different ports, then join them
node eval/clicktruth.mjs --bench all --only Hd,Hb --port 8081 --out results/4-click-check/part1
node eval/clicktruth.mjs --bench all --only Ed,Eb,Vd,Vb --port 8082 --out results/4-click-check/part2
node eval/clicktruth.mjs --bench all --merge results/4-click-check/part1,results/4-click-check/part2 --out results/4-click-check/bench-all
```

A run of all 240 generated pages takes about 40 minutes in one process (about 10 s per page).

Output per run in `results/4-click-check/<name>/`: `clicks.csv` (one row per click), `SUMMARY.md` (metrics),
`not-clicked.csv` (links that could not be clicked, with the reason), `evidence/` (JSON and screenshots per
click).

**CSV columns:** `site, group, click_id, designed_label, link_text, original_href, substituted_for, href_at_click,
href_changed_before_click, located_by, without_final_urls, without_chain, without_third_party_urls,
without_reached_link, third_party_is_known_ad, with_final_urls, with_third_party_urls, with_reached_link, truth_hijack,
truth_hijack_strict, truth_reason, tc_decision, tc_predicted_hijack, tc_module, tc_score, tc_score_calc`,
then for each module its top event's `*_score`, `*_decision` and every indicator (`H_href_changed` …
`V_third_party_inserted`, plus `V_gated`), then `outcome, outcome_strict, protected, restored, evidence_file`.
Because every indicator is a column, the grid search can also be re-run on real-site data later.

---

## 10. Code reference: the exact functions

Line numbers refer to the versions with beginner comments, 17 Dec 2026 (`eval/clicktruth.mjs`,
`extension/hook.js`). In VS Code, press Ctrl+G and type the line number to jump there.

### 10.1 The automated check (`eval/clicktruth.mjs`)

| Step | Function (file:line) | What it does |
|---|---|---|
| Refuse adult sites | `ADULT` regex, `eval/clicktruth.mjs:108`, used at `:457` | Skips any domain matching an adult keyword before it is opened |
| Open a fresh browser profile | `newCtx()`, `eval/clicktruth.mjs:185` | New Playwright context (no cookies); injects `RECORDER` first, then TruthClick's `hook.js` (only in the WITH run) |
| **Record the original link** | `RECORDER` → `note()` / `scan()`, `eval/clicktruth.mjs:113–118` | At `DOMContentLoaded` stores every `<a href>`'s href in a `WeakMap` called `ORIG` |
| Links added later / swapped | `MutationObserver`, `eval/clicktruth.mjs:122` | Records links inserted after load; a link that replaces another inherits its original href |
| **Choose links** (probe visit) | `__ctRec.candidates(k, home)`, `eval/clicktruth.mjs:131`, called at `:496` | Visible (≥ 30×15 px), same-site, not login/download, largest first, top *k* |
| **Find the link again** in each visit | `__ctRec.locate(orig, text, sel)`, `eval/clicktruth.mjs:149` | Finds the element by original href → same URL (normalised) → same text; `scrollIntoView` (`:162`); returns its box, `hrefAtLoad`, `hrefAtClick` |
| One visit + **the click** | `trial()`, `eval/clicktruth.mjs:194` | Opens the home page, waits 3.5 s, locates the link, **`page.mouse.move` (`:234`) and `page.mouse.click(x, y)` (`:237`)** at the link's centre, then waits 6 s (`:239`) |
| **Same-tab navigation and redirects** | `ctx.on('request')`, `eval/clicktruth.mjs:210`, and `p.on('framenavigated')`, `:206` | Every main-frame navigation request after the click (each redirect hop is a new request) is appended to that tab's `chain` |
| **New tabs / pop-ups** | `ctx.on('page')`, `eval/clicktruth.mjs:219` → `watch(p, true)` `:201` | Every tab opened after the click is tracked as a pop-up with its own `chain` |
| TruthClick's log | `p.on('console')`, `eval/clicktruth.mjs:205` | Collects each `[CIG] {json}` line (module, indicators, score, decision) |
| Where each tab ended | loop at `eval/clicktruth.mjs:243–247` → `classify()` `:91` | Final URL of each tab → `intended` / `stayed` / `same-site-other` / **`unwanted`** / `blank` |
| Party rule | `siteOfHost()` `:79`, `partyOf()` `:81` | Registrable domain (handles `co.uk`, `com.my`, …) plus organisation groups (same rule as `hook.js`) |
| **Truth label and outcome** | `judge(none, wit)`, `eval/clicktruth.mjs:276` | `truthStrict` = an `unwanted` tab WITHOUT the extension (`:280`); `truth` adds "got through WITH it" or "blocked an EasyList ad domain" (`:281`); `predicted` = TruthClick neutralised (`:287`); TP/FP/FN/TN (`:293`) |
| Known ad domain | `isAd()`, `eval/clicktruth.mjs:104` | Domain rules (`||domain^`) from `data/easylist.txt` |
| Score shown with numbers | `explain()`, `eval/clicktruth.mjs:175` | Rebuilds `(w1*x1 + …) / Σw = S` from the config, for the `tc_score_calc` column |
| One CSV row | `row()`, `eval/clicktruth.mjs:312` | Flattens both visits, the label, the decision and every indicator into one row |
| Metrics | `metrics()`, `eval/clicktruth.mjs:340` | Precision, recall, F1, FPR, FNR from the outcomes |
| Main loop | `main()`, `eval/clicktruth.mjs:417`; the two visits at `:507–508`; label at `:516`; evidence JSON at `:518` | For each site and link: visit WITHOUT, visit WITH, judge, save |

The key lines:

```js
// eval/clicktruth.mjs:116-118 — original href of every link, captured when the HTML is parsed
const note = (a) => { if (a instanceof HTMLAnchorElement && !ORIG.has(a) && a.getAttribute('href') != null) ORIG.set(a, a.href); };
const scan = (r) => { ... r.querySelectorAll('a[href]').forEach(note); };
document.addEventListener('DOMContentLoaded', () => scan(document), true);

// eval/clicktruth.mjs:234-239 — the click: a real, trusted mouse event at the centre of the link
await page.mouse.move(x - 3, y);
mark = logs.length; clicked = true;
await page.mouse.click(x, y);
await sleep(WAIT);                       // 6000 ms on real sites

// eval/clicktruth.mjs:210-213 — every navigation of every tab after the click (redirect hops included)
ctx.on('request', (req) => {
  if (!clicked || !req.isNavigationRequest() || req.frame().parentFrame()) return;
  const t = tabs.find((x) => x.page === req.frame().page()); if (t && t.chain.at(-1) !== req.url()) t.chain.push(req.url());
});
// eval/clicktruth.mjs:219 — every new tab / pop-up opened after the click
ctx.on('page', (p) => { if (!tabs.some((t) => t.page === p)) watch(p, true); });

// eval/clicktruth.mjs:91-97 — compare where a tab ended with the clicked link
function classify(u, link, home) {
  if (!u || /^(about:|chrome-error:|data:|blob:|chrome:)/.test(u)) return 'blank';
  if (link && partyOf(u) === partyOf(link) && (pathOf(u) === pathOf(link) || ...)) return 'intended';
  if (u.split('#')[0] === home.split('#')[0]) return 'stayed';
  if (partyOf(u) === partyOf(home) || (link && partyOf(u) === partyOf(link))) return 'same-site-other';
  return 'unwanted';                     // another party: a third-party page the user did not ask for
}

// eval/clicktruth.mjs:280-281 — the truth label (never uses TruthClick's score)
const truthStrict = none.unwanted.length > 0;
const truth = truthStrict || wit.unwanted.length > 0 || adBlock;
```

### 10.2 TruthClick itself (`extension/hook.js`)

| Step | Function (file:line) | What it does |
|---|---|---|
| Original href of each link | `recordAnchor()` `hook.js:215`, `scanAnchors()` `:222` | Stores the first-seen href of every link in `BASE` |
| Who changed a link | `noteHrefWrite()` `hook.js:279`, `href` setter `:300`, `setAttribute` `:305` | Every write to a link's href is recorded with the script that made it (`callerScript()` `:175`, from the JavaScript call stack) and the time |
| Element swap | `MutationObserver` callback, `hook.js:245–265` | A new link that replaces a removed one with the same text keeps the old href as baseline (`swap: true`) |
| Who listens for clicks | `EventTarget.prototype.addEventListener` wrapper, `hook.js:356` | Records target (window/document/body = broad scope), type and script of every click listener |
| The click | `onPointerDown()` `hook.js:809`, registered at `:848` | Notes the clicked link and its original href, the element stack under the mouse, and scores V |
| H indicators | `hFeatures()` `hook.js:435`, `evalH()` `:452` | The 7 H indicators (section 4) and the H score |
| E indicators | `evalE()` `hook.js:482` (gate `eGated()` `:468`) | Called from the `window.open` wrapper (`:655`) and the Navigation API `navigate` listener (`:684`) within 1.5 s of a click |
| V indicators | `vFeatures()` `hook.js:559`, `vScore()` `:546` | Opacity, visible content, covered element, positioning, third party; gate on invisible layers |
| **Score and decision** | `score(module, x)`, `hook.js:404` | `S = Σ w·x / Σ w`; `neutralise` if S ≥ τ_act, `warn` if S ≥ τ_warn |
| Log line | `emit()`, `hook.js:416` | Writes `[CIG] {json}` to the console (read by the evaluation script) |
| Neutralise and restore | `blockedBy()` `hook.js:722`, `neutraliseOverlay()` `:759`, `selfNavigate()` `:643` | Cancels the pop-up or redirect, detaches the hijacking listeners, makes the overlay click-through, sends the user to the original link |

```js
// extension/hook.js:404-411 — the score used for every decision
function score(module, x) {
  const w = (CFG[module] || {}).w || {};
  let num = 0, den = 0;
  for (const k of Object.keys(x)) { const wi = w[k] ?? 1; num += wi * x[k]; den += Math.abs(wi); }
  const s = den ? Math.max(0, num / den) : 0;
  const decision = s >= (m.act ?? 0.5) ? 'neutralise' : s >= (m.warn ?? 0.3) ? 'warn' : 'allow';
  return { score: Math.round(s * 1000) / 1000, decision };
}
```

### 10.3 Grid search (`eval/calibrate.py`)

| Step | Function | What it does |
|---|---|---|
| Indicator matrix per page | `event_matrix()` | Each page's events of one module as rows of 0/1 indicators (same gates as `hook.js`) |
| Page score | `page_scores()` | `max` over the page's events of `X·w / Σw` |
| Search | `grid_search()` | Every `w ∈ {0,1,2,3}^n` and τ ∈ {0.30 … 0.95}; keeps FPR ≤ 5 %; best F1, then widest gap, then more indicators |
| Warn threshold | `warn_threshold()` | Highest τ below τ_act with recall 100 % and FPR ≤ 20 % |
| Validation | `overall()` | Frozen weights on the 72 validation pages: precision, recall, F1, FPR, AUC |
| 7:3 split | `eval/make_split73.py`, `eval/calibrate_split.py` | Stratified split (seed 2026), then runs `calibrate.py` unchanged on it |

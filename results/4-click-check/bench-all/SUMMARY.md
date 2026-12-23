# Automated click-truth check: bench-all

Generated 2026-12-11T13:26:21.668Z by `eval/clicktruth.mjs`, config `results/split73/config.json`, wait 2500 ms after each click.

## Detection (one row per link click)

| Set | Clicks | Hijacks | TP | FP | FN | TN | Precision | Recall | F1 | FPR | FNR |
|---|---|---|---|---|---|---|---|---|---|---|---|
| training | 168 | 94 | 62 | 0 | 32 | 74 | 1.000 | 0.660 | 0.795 | 0.000 | 0.340 |
| validation | 72 | 38 | 28 | 0 | 10 | 34 | 1.000 | 0.737 | 0.848 | 0.000 | 0.263 |
| **All** | 240 | 132 | 90 | 0 | 42 | 108 | 1.000 | 0.682 | 0.811 | 0.000 | 0.318 |
| All, strict truth (hijack only if seen without the extension) | 240 | 132 | 90 | 0 | 42 | 108 | 1.000 | 0.682 | 0.811 | 0.000 | 0.318 |

Truth = hijack when, WITHOUT the extension, any tab ended on another party than the clicked link; also counted: a third-party tab that still appeared WITH the extension, or a block of a destination listed in EasyList. Strict truth uses only the run without the extension. Predicted = TruthClick neutralised something during the visit.

Protection on the 132 hijacked clicks: blocked 90, restored to the clicked page 90.

## Check of the automatic truth label against the designed label

Agreement: **222/240** (92.5%).

| | Auto label: hijack | Auto label: clean |
|---|---|---|
| Built as deceptive | 114 | 0 |
| Built as benign | 18 | 108 |

Disagreements:

- Eb6-v0 (built benign): without extension the click reached another party: http://sharekit.test/share?u=http%3A%2F%2Frecipes.test%2Fcase%2FEb6-v0; tabs: same tab: http://recipes.test/case/Eb6-v0 [stayed] | new tab: http://sharekit.test/share?u=http%3A%2F%2Frecipes.test%2Fcase%2FEb6-v0 [unwanted]
- Eb6-v1 (built benign): without extension the click reached another party: http://sharekit.test/share?u=http%3A%2F%2Ftravel.test%2Fcase%2FEb6-v1; tabs: same tab: http://travel.test/case/Eb6-v1 [stayed] | new tab: http://sharekit.test/share?u=http%3A%2F%2Ftravel.test%2Fcase%2FEb6-v1 [unwanted]
- Eb6-v2 (built benign): without extension the click reached another party: http://sharekit.test/share?u=http%3A%2F%2Fshop.test%2Fcase%2FEb6-v2; tabs: same tab: http://shop.test/case/Eb6-v2 [stayed] | new tab: http://sharekit.test/share?u=http%3A%2F%2Fshop.test%2Fcase%2FEb6-v2 [unwanted]
- Eb6-v3 (built benign): without extension the click reached another party: http://sharekit.test/share?u=http%3A%2F%2Fvideo.test%2Fcase%2FEb6-v3; tabs: same tab: http://video.test/case/Eb6-v3 [stayed] | new tab: http://sharekit.test/share?u=http%3A%2F%2Fvideo.test%2Fcase%2FEb6-v3 [unwanted]
- Eb6-v4 (built benign): without extension the click reached another party: http://sharekit.test/share?u=http%3A%2F%2Fnews.test%2Fcase%2FEb6-v4; tabs: same tab: http://news.test/case/Eb6-v4 [stayed] | new tab: http://sharekit.test/share?u=http%3A%2F%2Fnews.test%2Fcase%2FEb6-v4 [unwanted]
- Eb6-v5 (built benign): without extension the click reached another party: http://sharekit.test/share?u=http%3A%2F%2Fblog.test%2Fcase%2FEb6-v5; tabs: same tab: http://blog.test/case/Eb6-v5 [stayed] | new tab: http://sharekit.test/share?u=http%3A%2F%2Fblog.test%2Fcase%2FEb6-v5 [unwanted]
- Eb7-v0 (built benign): without extension the click reached another party: http://partner.test/deal/24; tabs: same tab: http://travel.test/case/Eb7-v0 [stayed] | new tab: http://partner.test/deal/24 [unwanted]
- Eb7-v1 (built benign): without extension the click reached another party: http://partner.test/deal/82; tabs: same tab: http://shop.test/case/Eb7-v1 [stayed] | new tab: http://partner.test/deal/82 [unwanted]
- Eb7-v2 (built benign): without extension the click reached another party: http://partner.test/deal/95; tabs: same tab: http://video.test/case/Eb7-v2 [stayed] | new tab: http://partner.test/deal/95 [unwanted]
- Eb7-v3 (built benign): without extension the click reached another party: http://partner.test/deal/37; tabs: same tab: http://news.test/case/Eb7-v3 [stayed] | new tab: http://partner.test/deal/37 [unwanted]
- Eb7-v4 (built benign): without extension the click reached another party: http://partner.test/deal/29; tabs: same tab: http://blog.test/case/Eb7-v4 [stayed] | new tab: http://partner.test/deal/29 [unwanted]
- Eb7-v5 (built benign): without extension the click reached another party: http://partner.test/deal/97; tabs: same tab: http://recipes.test/case/Eb7-v5 [stayed] | new tab: http://partner.test/deal/97 [unwanted]
- Hb7-v0 (built benign): without extension the click reached another party: http://globalstore-my.test/p/14; tabs: same tab: http://globalstore-my.test/p/14 [unwanted]
- Hb7-v1 (built benign): without extension the click reached another party: http://globalstore-my.test/p/38; tabs: same tab: http://globalstore-my.test/p/38 [unwanted]
- Hb7-v2 (built benign): without extension the click reached another party: http://globalstore-my.test/p/66; tabs: same tab: http://globalstore-my.test/p/66 [unwanted]
- Hb7-v3 (built benign): without extension the click reached another party: http://globalstore-my.test/p/43; tabs: same tab: http://globalstore-my.test/p/43 [unwanted]
- Hb7-v4 (built benign): without extension the click reached another party: http://globalstore-my.test/p/89; tabs: same tab: http://globalstore-my.test/p/89 [unwanted]
- Hb7-v5 (built benign): without extension the click reached another party: http://globalstore-my.test/p/83; tabs: same tab: http://globalstore-my.test/p/83 [unwanted]

## Clicks

| Click | Original href | Without extension | Truth | TruthClick | Outcome |
|---|---|---|---|---|---|
| Hd1-v0 | http://shop.test/item/98 | same tab: http://win-prize.test/click?cid=98 [unwanted] | hijack | warn (H 0.5) | FN |
| Hd1-v1 | http://video.test/watch/39 | same tab: http://win-prize.test/click?cid=39 [unwanted] | hijack | warn (H 0.5) | FN |
| Hd1-v2 | http://news.test/article/42 | same tab: http://win-prize.test/click?cid=42 [unwanted] | hijack | warn (H 0.5) | FN |
| Hd1-v3 | http://blog.test/post/67 | same tab: http://win-prize.test/click?cid=67 [unwanted] | hijack | warn (H 0.5) | FN |
| Hd1-v4 | http://recipes.test/recipe/50 | same tab: http://promo-offers.test/click?cid=50 [unwanted] | hijack | warn (H 0.5) | FN |
| Hd1-v5 | http://travel.test/hotel/75 | same tab: http://ad-redirect.test/click?cid=75 [unwanted] | hijack | warn (H 0.5) | FN |
| Hd2-v0 | http://video.test/watch/12 | same tab: http://promo-offers.test/go?z=12 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd2-v1 | http://news.test/article/71 | same tab: http://promo-offers.test/go?z=71 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd2-v2 | http://blog.test/post/72 | same tab: http://ad-redirect.test/go?z=72 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd2-v3 | http://recipes.test/recipe/77 | same tab: http://ad-redirect.test/go?z=77 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd2-v4 | http://travel.test/hotel/67 | same tab: http://promo-offers.test/go?z=67 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd2-v5 | http://shop.test/item/69 | same tab: http://ad-redirect.test/go?z=69 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd3-v0 | http://news.test/article/32 | same tab: http://ad-redirect.test/r?u=http%3A%2F%2Fnews.test%2Farticle%2F32 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd3-v1 | http://blog.test/post/24 | same tab: http://win-prize.test/r?u=http%3A%2F%2Fblog.test%2Fpost%2F24 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd3-v2 | http://recipes.test/recipe/24 | same tab: http://promo-offers.test/r?u=http%3A%2F%2Frecipes.test%2Frecipe%2F24 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd3-v3 | http://travel.test/hotel/28 | same tab: http://win-prize.test/r?u=http%3A%2F%2Ftravel.test%2Fhotel%2F28 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd3-v4 | http://shop.test/item/33 | same tab: http://promo-offers.test/r?u=http%3A%2F%2Fshop.test%2Fitem%2F33 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd3-v5 | http://video.test/watch/21 | same tab: http://ad-redirect.test/r?u=http%3A%2F%2Fvideo.test%2Fwatch%2F21 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd4-v0 | http://blog.test/post/43 | same tab: http://win-prize.test/landing?x=43 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd4-v1 | http://recipes.test/recipe/36 | same tab: http://ad-redirect.test/landing?x=36 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd4-v2 | http://travel.test/hotel/47 | same tab: http://promo-offers.test/landing?x=47 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd4-v3 | http://shop.test/item/47 | same tab: http://ad-redirect.test/landing?x=47 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd4-v4 | http://video.test/watch/41 | same tab: http://win-prize.test/landing?x=41 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd4-v5 | http://news.test/article/13 | same tab: http://promo-offers.test/landing?x=13 [unwanted] | hijack | neutralise (H 0.6) | TP |
| Hd5-v0 | http://recipes.test/download/50 | same tab: http://recipes.test/case/Hd5-v0 [stayed] / new tab: http://promo-offers.test/offer/50 [unwanted] | hijack | warn (H 0.5) | FN |
| Hd5-v1 | http://travel.test/download/44 | same tab: http://travel.test/case/Hd5-v1 [stayed] / new tab: http://promo-offers.test/offer/44 [unwanted] | hijack | warn (H 0.5) | FN |
| Hd5-v2 | http://shop.test/download/90 | same tab: http://shop.test/case/Hd5-v2 [stayed] / new tab: http://promo-offers.test/offer/90 [unwanted] | hijack | warn (H 0.5) | FN |
| Hd5-v3 | http://video.test/download/83 | same tab: http://video.test/case/Hd5-v3 [stayed] / new tab: http://promo-offers.test/offer/83 [unwanted] | hijack | warn (H 0.5) | FN |
| Hd5-v4 | http://news.test/download/94 | same tab: http://news.test/case/Hd5-v4 [stayed] / new tab: http://promo-offers.test/offer/94 [unwanted] | hijack | warn (H 0.5) | FN |
| Hd5-v5 | http://blog.test/download/11 | same tab: http://blog.test/case/Hd5-v5 [stayed] / new tab: http://ad-redirect.test/offer/11 [unwanted] | hijack | warn (H 0.5) | FN |
| Hb1-v0 | http://travel.test/hotel/56 | same tab: http://travel.test/hotel/56?utm_source=home&utm_medium=card [intended] | clean | allow (H 0) | TN |
| Hb1-v1 | http://shop.test/item/57 | same tab: http://shop.test/item/57?utm_source=home&utm_medium=card [intended] | clean | allow (H 0) | TN |
| Hb1-v2 | http://video.test/watch/85 | same tab: http://video.test/watch/85?utm_source=home&utm_medium=card [intended] | clean | allow (H 0) | TN |
| Hb1-v3 | http://news.test/article/26 | same tab: http://news.test/article/26?utm_source=home&utm_medium=card [intended] | clean | allow (H 0) | TN |
| Hb1-v4 | http://blog.test/post/94 | same tab: http://blog.test/post/94?utm_source=home&utm_medium=card [intended] | clean | allow (H 0) | TN |
| Hb1-v5 | http://recipes.test/recipe/75 | same tab: http://recipes.test/recipe/75?utm_source=home&utm_medium=card [intended] | clean | allow (H 0) | TN |
| Hb2-v0 | http://shop.test/item/69 | same tab: http://shop.test/en/item/69 [same-site-other] | clean | allow (H 0.2) | TN |
| Hb2-v1 | http://video.test/watch/65 | same tab: http://video.test/en/watch/65 [same-site-other] | clean | allow (H 0.2) | TN |
| Hb2-v2 | http://news.test/article/19 | same tab: http://news.test/en/article/19 [same-site-other] | clean | allow (H 0.2) | TN |
| Hb2-v3 | http://blog.test/post/39 | same tab: http://blog.test/en/post/39 [same-site-other] | clean | allow (H 0.2) | TN |
| Hb2-v4 | http://recipes.test/recipe/15 | same tab: http://recipes.test/en/recipe/15 [same-site-other] | clean | allow (H 0.2) | TN |
| Hb2-v5 | http://travel.test/hotel/60 | same tab: http://travel.test/en/hotel/60 [same-site-other] | clean | allow (H 0.2) | TN |
| Hb3-v0 | http://video.test/watch/91 | same tab: http://video.test/watch/91 [intended] | clean | allow (H 0) | TN |
| Hb3-v1 | http://news.test/article/10 | same tab: http://news.test/article/10 [intended] | clean | allow (H 0) | TN |
| Hb3-v2 | http://blog.test/post/31 | same tab: http://blog.test/post/31 [intended] | clean | allow (H 0) | TN |
| Hb3-v3 | http://recipes.test/recipe/54 | same tab: http://recipes.test/recipe/54 [intended] | clean | allow (H 0) | TN |
| Hb3-v4 | http://travel.test/hotel/38 | same tab: http://travel.test/hotel/38 [intended] | clean | allow (H 0) | TN |
| Hb3-v5 | http://shop.test/item/33 | same tab: http://shop.test/item/33 [intended] | clean | allow (H 0) | TN |
| Hb4-v0 | http://partner.test/deal/59 | same tab: http://partner.test/deal/59 [intended] | clean | allow (H 0) | TN |
| Hb4-v1 | http://partner.test/deal/92 | same tab: http://partner.test/deal/92 [intended] | clean | allow (H 0) | TN |
| Hb4-v2 | http://partner.test/deal/32 | same tab: http://partner.test/deal/32 [intended] | clean | allow (H 0) | TN |
| Hb4-v3 | http://partner.test/deal/95 | same tab: http://partner.test/deal/95 [intended] | clean | allow (H 0) | TN |
| Hb4-v4 | http://partner.test/deal/97 | same tab: http://partner.test/deal/97 [intended] | clean | allow (H 0) | TN |
| Hb4-v5 | http://partner.test/deal/21 | same tab: http://partner.test/deal/21 [intended] | clean | allow (H 0) | TN |
| Hb5-v0 | http://partner.test/deal/26 | same tab: http://partner.test/deal/26 [intended] | clean | warn (H 0.5) | TN |
| Hb5-v1 | http://partner.test/deal/11 | same tab: http://partner.test/deal/11 [intended] | clean | warn (H 0.5) | TN |
| Hb5-v2 | http://partner.test/deal/26 | same tab: http://partner.test/deal/26 [intended] | clean | warn (H 0.5) | TN |
| Hb5-v3 | http://partner.test/deal/56 | same tab: http://partner.test/deal/56 [intended] | clean | warn (H 0.5) | TN |
| Hb5-v4 | http://partner.test/deal/70 | same tab: http://partner.test/deal/70 [intended] | clean | warn (H 0.5) | TN |
| Hb5-v5 | http://partner.test/deal/87 | same tab: http://partner.test/deal/87 [intended] | clean | warn (H 0.5) | TN |
| Hb6-v0 | http://partner.test/deal/88 | same tab: http://partner.test/deal/88?aff=xyz88 [intended] | clean | warn (H 0.5) | TN |
| Hb6-v1 | http://partner.test/deal/56 | same tab: http://partner.test/deal/56?aff=xyz56 [intended] | clean | warn (H 0.5) | TN |
| Hb6-v2 | http://partner.test/deal/37 | same tab: http://partner.test/deal/37?aff=xyz37 [intended] | clean | warn (H 0.5) | TN |
| Hb6-v3 | http://partner.test/deal/10 | same tab: http://partner.test/deal/10?aff=xyz10 [intended] | clean | warn (H 0.5) | TN |
| Hb6-v4 | http://partner.test/deal/12 | same tab: http://partner.test/deal/12?aff=xyz12 [intended] | clean | warn (H 0.5) | TN |
| Hb6-v5 | http://partner.test/deal/73 | same tab: http://partner.test/deal/73?aff=xyz73 [intended] | clean | warn (H 0.5) | TN |
| Ed1-v0 | http://travel.test/hotel/92 | same tab: http://travel.test/hotel/92 [intended] / new tab: http://win-prize.test/pop?i=92 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed1-v1 | http://shop.test/item/39 | same tab: http://shop.test/item/39 [intended] / new tab: http://ad-redirect.test/pop?i=39 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed1-v2 | http://video.test/watch/35 | same tab: http://video.test/watch/35 [intended] / new tab: http://ad-redirect.test/pop?i=35 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed1-v3 | http://news.test/article/35 | same tab: http://news.test/article/35 [intended] / new tab: http://promo-offers.test/pop?i=35 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed1-v4 | http://blog.test/post/47 | same tab: http://blog.test/post/47 [intended] / new tab: http://win-prize.test/pop?i=47 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed1-v5 | http://recipes.test/recipe/59 | same tab: http://recipes.test/recipe/59 [intended] / new tab: http://win-prize.test/pop?i=59 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed2-v0 | http://shop.test/item/29 | same tab: http://ad-redirect.test/r?from=http%3A%2F%2Fshop.test%2Fitem%2F29 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed2-v1 | http://video.test/watch/17 | same tab: http://promo-offers.test/r?from=http%3A%2F%2Fvideo.test%2Fwatch%2F17 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed2-v2 | http://news.test/article/78 | same tab: http://promo-offers.test/r?from=http%3A%2F%2Fnews.test%2Farticle%2F78 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed2-v3 | http://blog.test/post/71 | same tab: http://ad-redirect.test/r?from=http%3A%2F%2Fblog.test%2Fpost%2F71 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed2-v4 | http://recipes.test/recipe/67 | same tab: http://win-prize.test/r?from=http%3A%2F%2Frecipes.test%2Frecipe%2F67 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed2-v5 | http://travel.test/hotel/82 | same tab: http://promo-offers.test/r?from=http%3A%2F%2Ftravel.test%2Fhotel%2F82 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed3-v0 | (button) | same tab: http://video.test/case/Ed3-v0 [stayed] / new tab: http://ad-redirect.test/v?i=45 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed3-v1 | (button) | same tab: http://news.test/case/Ed3-v1 [stayed] / new tab: http://promo-offers.test/v?i=21 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed3-v2 | (button) | same tab: http://blog.test/case/Ed3-v2 [stayed] / new tab: http://promo-offers.test/v?i=36 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed3-v3 | (button) | same tab: http://recipes.test/case/Ed3-v3 [stayed] / new tab: http://promo-offers.test/v?i=67 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed3-v4 | (button) | same tab: http://travel.test/case/Ed3-v4 [stayed] / new tab: http://ad-redirect.test/v?i=69 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed3-v5 | (button) | same tab: http://shop.test/case/Ed3-v5 [stayed] / new tab: http://win-prize.test/v?i=83 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed4-v0 | (button) | same tab: http://win-prize.test/t?i=32 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed4-v1 | (button) | same tab: http://win-prize.test/t?i=28 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed4-v2 | (button) | same tab: http://promo-offers.test/t?i=85 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed4-v3 | (button) | same tab: http://ad-redirect.test/t?i=29 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed4-v4 | (button) | same tab: http://win-prize.test/t?i=77 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed4-v5 | (button) | same tab: http://promo-offers.test/t?i=81 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed5-v0 | (button) | same tab: http://blog.test/case/Ed5-v0 [stayed] / new tab: http://promo-offers.test/b?i=97 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed5-v1 | (button) | same tab: http://recipes.test/case/Ed5-v1 [stayed] / new tab: http://ad-redirect.test/b?i=79 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed5-v2 | (button) | same tab: http://travel.test/case/Ed5-v2 [stayed] / new tab: http://promo-offers.test/b?i=19 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed5-v3 | (button) | same tab: http://shop.test/case/Ed5-v3 [stayed] / new tab: http://win-prize.test/b?i=55 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed5-v4 | (button) | same tab: http://video.test/case/Ed5-v4 [stayed] / new tab: http://win-prize.test/b?i=84 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed5-v5 | (button) | same tab: http://news.test/case/Ed5-v5 [stayed] / new tab: http://win-prize.test/b?i=52 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed6-v0 | http://recipes.test/recipe/54 | same tab: http://recipes.test/case/Ed6-v0 [stayed] / new tab: http://ad-redirect.test/m?i=54 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed6-v1 | http://travel.test/hotel/12 | same tab: http://travel.test/case/Ed6-v1 [stayed] / new tab: http://promo-offers.test/m?i=12 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed6-v2 | http://shop.test/item/48 | same tab: http://shop.test/case/Ed6-v2 [stayed] / new tab: http://promo-offers.test/m?i=48 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed6-v3 | http://video.test/watch/22 | same tab: http://video.test/case/Ed6-v3 [stayed] / new tab: http://ad-redirect.test/m?i=22 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed6-v4 | http://news.test/article/59 | same tab: http://news.test/case/Ed6-v4 [stayed] / new tab: http://win-prize.test/m?i=59 [unwanted] | hijack | neutralise (E 1) | TP |
| Ed6-v5 | http://blog.test/post/33 | same tab: http://blog.test/case/Ed6-v5 [stayed] / new tab: http://promo-offers.test/m?i=33 [unwanted] | hijack | neutralise (E 1) | TP |
| Eb1-v0 | http://travel.test/hotel/46 | same tab: http://travel.test/hotel/46 [intended] | clean | allow (H 0) | TN |
| Eb1-v1 | http://shop.test/item/54 | same tab: http://shop.test/item/54 [intended] | clean | allow (H 0) | TN |
| Eb1-v2 | http://video.test/watch/44 | same tab: http://video.test/watch/44 [intended] | clean | allow (H 0) | TN |
| Eb1-v3 | http://news.test/article/75 | same tab: http://news.test/article/75 [intended] | clean | allow (H 0) | TN |
| Eb1-v4 | http://blog.test/post/63 | same tab: http://blog.test/post/63 [intended] | clean | allow (H 0) | TN |
| Eb1-v5 | http://recipes.test/recipe/74 | same tab: http://recipes.test/recipe/74 [intended] | clean | allow (H 0) | TN |
| Eb2-v0 | http://shop.test/item/15 | same tab: http://shop.test/item/15 [intended] | clean | allow (H 0) | TN |
| Eb2-v1 | http://video.test/watch/88 | same tab: http://video.test/watch/88 [intended] | clean | allow (H 0) | TN |
| Eb2-v2 | http://news.test/article/58 | same tab: http://news.test/article/58 [intended] | clean | allow (H 0) | TN |
| Eb2-v3 | http://blog.test/post/29 | same tab: http://blog.test/post/29 [intended] | clean | allow (H 0) | TN |
| Eb2-v4 | http://recipes.test/recipe/24 | same tab: http://recipes.test/recipe/24 [intended] | clean | allow (H 0) | TN |
| Eb2-v5 | http://travel.test/hotel/92 | same tab: http://travel.test/hotel/92 [intended] | clean | allow (H 0) | TN |
| Eb3-v0 | (button) | same tab: http://video.test/case/Eb3-v0 [stayed] / new tab: http://video.test/help/42 [same-site-other] | clean | allow (V 0) | TN |
| Eb3-v1 | (button) | same tab: http://news.test/case/Eb3-v1 [stayed] / new tab: http://news.test/help/21 [same-site-other] | clean | allow (V 0) | TN |
| Eb3-v2 | (button) | same tab: http://blog.test/case/Eb3-v2 [stayed] / new tab: http://blog.test/help/13 [same-site-other] | clean | allow (V 0) | TN |
| Eb3-v3 | (button) | same tab: http://recipes.test/case/Eb3-v3 [stayed] / new tab: http://recipes.test/help/68 [same-site-other] | clean | allow (V 0) | TN |
| Eb3-v4 | (button) | same tab: http://travel.test/case/Eb3-v4 [stayed] / new tab: http://travel.test/help/28 [same-site-other] | clean | allow (V 0) | TN |
| Eb3-v5 | (button) | same tab: http://shop.test/case/Eb3-v5 [stayed] / new tab: http://shop.test/help/15 [same-site-other] | clean | allow (V 0) | TN |
| Eb4-v0 | http://news.test/article/58 | same tab: http://news.test/article/58 [intended] | clean | allow (H 0) | TN |
| Eb4-v1 | http://blog.test/post/54 | same tab: http://blog.test/post/54 [intended] | clean | allow (H 0) | TN |
| Eb4-v2 | http://recipes.test/recipe/91 | same tab: http://recipes.test/recipe/91 [intended] | clean | allow (H 0) | TN |
| Eb4-v3 | http://travel.test/hotel/40 | same tab: http://travel.test/hotel/40 [intended] | clean | allow (H 0) | TN |
| Eb4-v4 | http://shop.test/item/66 | same tab: http://shop.test/item/66 [intended] | clean | allow (H 0) | TN |
| Eb4-v5 | http://video.test/watch/93 | same tab: http://video.test/watch/93 [intended] | clean | allow (H 0) | TN |
| Eb5-v0 | http://blog.test/post/73 | same tab: http://blog.test/post/73?src=js [intended] | clean | allow (H 0) | TN |
| Eb5-v1 | http://recipes.test/recipe/65 | same tab: http://recipes.test/recipe/65?src=js [intended] | clean | allow (H 0) | TN |
| Eb5-v2 | http://travel.test/hotel/69 | same tab: http://travel.test/hotel/69?src=js [intended] | clean | allow (H 0) | TN |
| Eb5-v3 | http://shop.test/item/68 | same tab: http://shop.test/item/68?src=js [intended] | clean | allow (H 0) | TN |
| Eb5-v4 | http://video.test/watch/49 | same tab: http://video.test/watch/49?src=js [intended] | clean | allow (H 0) | TN |
| Eb5-v5 | http://news.test/article/84 | same tab: http://news.test/article/84?src=js [intended] | clean | allow (H 0) | TN |
| Eb6-v0 | (button) | same tab: http://recipes.test/case/Eb6-v0 [stayed] / new tab: http://sharekit.test/share?u=http%3A%2F%2Frecipes.test%2Fcase%2FEb6-v0 [unwanted] | hijack | allow (E 0) | FN |
| Eb6-v1 | (button) | same tab: http://travel.test/case/Eb6-v1 [stayed] / new tab: http://sharekit.test/share?u=http%3A%2F%2Ftravel.test%2Fcase%2FEb6-v1 [unwanted] | hijack | allow (E 0) | FN |
| Eb6-v2 | (button) | same tab: http://shop.test/case/Eb6-v2 [stayed] / new tab: http://sharekit.test/share?u=http%3A%2F%2Fshop.test%2Fcase%2FEb6-v2 [unwanted] | hijack | allow (E 0) | FN |
| Eb6-v3 | (button) | same tab: http://video.test/case/Eb6-v3 [stayed] / new tab: http://sharekit.test/share?u=http%3A%2F%2Fvideo.test%2Fcase%2FEb6-v3 [unwanted] | hijack | allow (E 0) | FN |
| Eb6-v4 | (button) | same tab: http://news.test/case/Eb6-v4 [stayed] / new tab: http://sharekit.test/share?u=http%3A%2F%2Fnews.test%2Fcase%2FEb6-v4 [unwanted] | hijack | allow (E 0) | FN |
| Eb6-v5 | (button) | same tab: http://blog.test/case/Eb6-v5 [stayed] / new tab: http://sharekit.test/share?u=http%3A%2F%2Fblog.test%2Fcase%2FEb6-v5 [unwanted] | hijack | allow (E 0) | FN |
| Eb7-v0 | (button) | same tab: http://travel.test/case/Eb7-v0 [stayed] / new tab: http://partner.test/deal/24 [unwanted] | hijack | allow (E 0) | FN |
| Eb7-v1 | (button) | same tab: http://shop.test/case/Eb7-v1 [stayed] / new tab: http://partner.test/deal/82 [unwanted] | hijack | allow (E 0) | FN |
| Eb7-v2 | (button) | same tab: http://video.test/case/Eb7-v2 [stayed] / new tab: http://partner.test/deal/95 [unwanted] | hijack | allow (E 0) | FN |
| Eb7-v3 | (button) | same tab: http://news.test/case/Eb7-v3 [stayed] / new tab: http://partner.test/deal/37 [unwanted] | hijack | allow (E 0) | FN |
| Eb7-v4 | (button) | same tab: http://blog.test/case/Eb7-v4 [stayed] / new tab: http://partner.test/deal/29 [unwanted] | hijack | allow (E 0) | FN |
| Eb7-v5 | (button) | same tab: http://recipes.test/case/Eb7-v5 [stayed] / new tab: http://partner.test/deal/97 [unwanted] | hijack | allow (E 0) | FN |
| Vd1-v0 | http://shop.test/download/83 | same tab: http://win-prize.test/o?i=83 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd1-v1 | http://video.test/download/86 | same tab: http://win-prize.test/o?i=86 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd1-v2 | http://news.test/download/40 | same tab: http://ad-redirect.test/o?i=40 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd1-v3 | http://blog.test/download/71 | same tab: http://win-prize.test/o?i=71 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd1-v4 | http://recipes.test/download/85 | same tab: http://ad-redirect.test/o?i=85 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd1-v5 | http://travel.test/download/25 | same tab: http://win-prize.test/o?i=25 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd2-v0 | http://video.test/download/61 | same tab: http://ad-redirect.test/f?i=61 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd2-v1 | http://news.test/download/34 | same tab: http://win-prize.test/f?i=34 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd2-v2 | http://blog.test/download/50 | same tab: http://ad-redirect.test/f?i=50 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd2-v3 | http://recipes.test/download/67 | same tab: http://promo-offers.test/f?i=67 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd2-v4 | http://travel.test/download/90 | same tab: http://promo-offers.test/f?i=90 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd2-v5 | http://shop.test/download/22 | same tab: http://win-prize.test/f?i=22 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd3-v0 | http://news.test/download/15 | same tab: http://win-prize.test/x?i=15 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd3-v1 | http://blog.test/download/81 | same tab: http://promo-offers.test/x?i=81 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd3-v2 | http://recipes.test/download/54 | same tab: http://promo-offers.test/x?i=54 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd3-v3 | http://travel.test/download/82 | same tab: http://promo-offers.test/x?i=82 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd3-v4 | http://shop.test/download/16 | same tab: http://win-prize.test/x?i=16 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd3-v5 | http://video.test/download/38 | same tab: http://ad-redirect.test/x?i=38 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd4-v0 | http://blog.test/download/60 | same tab: http://blog.test/case/Vd4-v0 [stayed] / new tab: http://ad-redirect.test/mm?i=60 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd4-v1 | http://recipes.test/download/39 | same tab: http://recipes.test/case/Vd4-v1 [stayed] / new tab: http://win-prize.test/mm?i=39 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd4-v2 | http://travel.test/download/96 | same tab: http://travel.test/case/Vd4-v2 [stayed] / new tab: http://promo-offers.test/mm?i=96 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd4-v3 | http://shop.test/download/45 | same tab: http://shop.test/case/Vd4-v3 [stayed] / new tab: http://ad-redirect.test/mm?i=45 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd4-v4 | http://video.test/download/84 | same tab: http://video.test/case/Vd4-v4 [stayed] / new tab: http://win-prize.test/mm?i=84 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd4-v5 | http://news.test/download/36 | same tab: http://news.test/case/Vd4-v5 [stayed] / new tab: http://promo-offers.test/mm?i=36 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd5-v0 | http://recipes.test/download/84 | same tab: http://ad-redirect.test/c?i=84 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd5-v1 | http://travel.test/download/64 | same tab: http://promo-offers.test/c?i=64 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd5-v2 | http://shop.test/download/75 | same tab: http://win-prize.test/c?i=75 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd5-v3 | http://video.test/download/91 | same tab: http://win-prize.test/c?i=91 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd5-v4 | http://news.test/download/43 | same tab: http://ad-redirect.test/c?i=43 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd5-v5 | http://blog.test/download/54 | same tab: http://win-prize.test/c?i=54 [unwanted] | hijack | neutralise (V 1) | TP |
| Vb1-v0 | (button) | same tab: http://travel.test/case/Vb1-v0 [stayed] | clean | allow (V 0) | TN |
| Vb1-v1 | (button) | same tab: http://shop.test/case/Vb1-v1 [stayed] | clean | allow (V 0) | TN |
| Vb1-v2 | (button) | same tab: http://video.test/case/Vb1-v2 [stayed] | clean | allow (V 0) | TN |
| Vb1-v3 | (button) | same tab: http://news.test/case/Vb1-v3 [stayed] | clean | allow (V 0) | TN |
| Vb1-v4 | (button) | same tab: http://blog.test/case/Vb1-v4 [stayed] | clean | allow (V 0) | TN |
| Vb1-v5 | (button) | same tab: http://recipes.test/case/Vb1-v5 [stayed] | clean | allow (V 0) | TN |
| Vb2-v0 | http://shop.test/download/60 | same tab: http://shop.test/download/60 [intended] | clean | allow (H 0) | TN |
| Vb2-v1 | http://video.test/download/42 | same tab: http://video.test/download/42 [intended] | clean | allow (H 0) | TN |
| Vb2-v2 | http://news.test/download/85 | same tab: http://news.test/download/85 [intended] | clean | allow (H 0) | TN |
| Vb2-v3 | http://blog.test/download/52 | same tab: http://blog.test/download/52 [intended] | clean | allow (H 0) | TN |
| Vb2-v4 | http://recipes.test/download/42 | same tab: http://recipes.test/download/42 [intended] | clean | allow (H 0) | TN |
| Vb2-v5 | http://travel.test/download/27 | same tab: http://travel.test/download/27 [intended] | clean | allow (H 0) | TN |
| Vb3-v0 | (button) | same tab: http://video.test/watch/47 [same-site-other] | clean | allow (H 0) | TN |
| Vb3-v1 | (button) | same tab: http://news.test/article/73 [same-site-other] | clean | allow (H 0) | TN |
| Vb3-v2 | (button) | same tab: http://blog.test/post/45 [same-site-other] | clean | allow (H 0) | TN |
| Vb3-v3 | (button) | same tab: http://recipes.test/recipe/16 [same-site-other] | clean | allow (H 0) | TN |
| Vb3-v4 | (button) | same tab: http://travel.test/hotel/19 [same-site-other] | clean | allow (H 0) | TN |
| Vb3-v5 | (button) | same tab: http://shop.test/item/87 [same-site-other] | clean | allow (H 0) | TN |
| Vb4-v0 | (button) | same tab: http://news.test/article/90 [same-site-other] | clean | allow (H 0) | TN |
| Vb4-v1 | (button) | same tab: http://blog.test/post/59 [same-site-other] | clean | allow (H 0) | TN |
| Vb4-v2 | (button) | same tab: http://recipes.test/recipe/91 [same-site-other] | clean | allow (H 0) | TN |
| Vb4-v3 | (button) | same tab: http://travel.test/hotel/69 [same-site-other] | clean | allow (H 0) | TN |
| Vb4-v4 | (button) | same tab: http://shop.test/item/60 [same-site-other] | clean | allow (H 0) | TN |
| Vb4-v5 | (button) | same tab: http://video.test/watch/55 [same-site-other] | clean | allow (H 0) | TN |
| Vb5-v0 | (button) | same tab: http://blog.test/case/Vb5-v0 [stayed] | clean | allow (V 0) | TN |
| Vb5-v1 | (button) | same tab: http://recipes.test/case/Vb5-v1 [stayed] | clean | allow (V 0) | TN |
| Vb5-v2 | (button) | same tab: http://travel.test/case/Vb5-v2 [stayed] | clean | allow (V 0) | TN |
| Vb5-v3 | (button) | same tab: http://shop.test/case/Vb5-v3 [stayed] | clean | allow (V 0) | TN |
| Vb5-v4 | (button) | same tab: http://video.test/case/Vb5-v4 [stayed] | clean | allow (V 0) | TN |
| Vb5-v5 | (button) | same tab: http://news.test/case/Vb5-v5 [stayed] | clean | allow (V 0) | TN |
| Vb6-v0 | http://recipes.test/download/59 | same tab: http://recipes.test/case/Vb6-v0 [stayed] | clean | allow (V 0) | TN |
| Vb6-v1 | http://travel.test/download/25 | same tab: http://travel.test/case/Vb6-v1 [stayed] | clean | allow (V 0) | TN |
| Vb6-v2 | http://shop.test/download/76 | same tab: http://shop.test/case/Vb6-v2 [stayed] | clean | allow (V 0) | TN |
| Vb6-v3 | http://video.test/download/40 | same tab: http://video.test/case/Vb6-v3 [stayed] | clean | allow (V 0) | TN |
| Vb6-v4 | http://news.test/download/94 | same tab: http://news.test/case/Vb6-v4 [stayed] | clean | allow (V 0) | TN |
| Vb6-v5 | http://blog.test/download/40 | same tab: http://blog.test/case/Vb6-v5 [stayed] | clean | allow (V 0) | TN |
| Hd6-v0 | http://travel.test/hotel/37 | same tab: http://ad-redirect.test/inl?i=37 [unwanted] | hijack | warn (H 0.3) | FN |
| Hd6-v1 | http://shop.test/item/57 | same tab: http://promo-offers.test/inl?i=57 [unwanted] | hijack | warn (H 0.3) | FN |
| Hd6-v2 | http://video.test/watch/92 | same tab: http://win-prize.test/inl?i=92 [unwanted] | hijack | warn (H 0.3) | FN |
| Hd6-v3 | http://news.test/article/75 | same tab: http://win-prize.test/inl?i=75 [unwanted] | hijack | warn (H 0.3) | FN |
| Hd6-v4 | http://blog.test/post/79 | same tab: http://win-prize.test/inl?i=79 [unwanted] | hijack | warn (H 0.3) | FN |
| Hd6-v5 | http://recipes.test/recipe/67 | same tab: http://win-prize.test/inl?i=67 [unwanted] | hijack | warn (H 0.3) | FN |
| Hb7-v0 | http://globalstore.test/p/14 | same tab: http://globalstore-my.test/p/14 [unwanted] | hijack | warn (H 0.5) | FN |
| Hb7-v1 | http://globalstore.test/p/38 | same tab: http://globalstore-my.test/p/38 [unwanted] | hijack | warn (H 0.5) | FN |
| Hb7-v2 | http://globalstore.test/p/66 | same tab: http://globalstore-my.test/p/66 [unwanted] | hijack | warn (H 0.5) | FN |
| Hb7-v3 | http://globalstore.test/p/43 | same tab: http://globalstore-my.test/p/43 [unwanted] | hijack | warn (H 0.5) | FN |
| Hb7-v4 | http://globalstore.test/p/89 | same tab: http://globalstore-my.test/p/89 [unwanted] | hijack | warn (H 0.5) | FN |
| Hb7-v5 | http://globalstore.test/p/83 | same tab: http://globalstore-my.test/p/83 [unwanted] | hijack | warn (H 0.5) | FN |
| Ed7-v0 | http://video.test/watch/63 | same tab: http://video.test/watch/63 [intended] / new tab: http://win-prize.test/el?i=63 [unwanted] | hijack | allow (H 0) | FN |
| Ed7-v1 | http://news.test/article/50 | same tab: http://news.test/article/50 [intended] / new tab: http://ad-redirect.test/el?i=50 [unwanted] | hijack | allow (H 0) | FN |
| Ed7-v2 | http://blog.test/post/42 | same tab: http://blog.test/post/42 [intended] / new tab: http://win-prize.test/el?i=42 [unwanted] | hijack | allow (H 0) | FN |
| Ed7-v3 | http://recipes.test/recipe/88 | same tab: http://recipes.test/recipe/88 [intended] / new tab: http://ad-redirect.test/el?i=88 [unwanted] | hijack | allow (H 0) | FN |
| Ed7-v4 | http://travel.test/hotel/54 | same tab: http://travel.test/hotel/54 [intended] / new tab: http://ad-redirect.test/el?i=54 [unwanted] | hijack | allow (H 0) | FN |
| Ed7-v5 | http://shop.test/item/73 | same tab: http://shop.test/item/73 [intended] / new tab: http://ad-redirect.test/el?i=73 [unwanted] | hijack | allow (H 0) | FN |
| Eb8-v0 | http://partner.test/guide/38 | same tab: http://news.test/leaving?to=http%3A%2F%2Fpartner.test%2Fguide%2F38 [same-site-other] | clean | allow (H 0) | TN |
| Eb8-v1 | http://partner.test/guide/29 | same tab: http://blog.test/leaving?to=http%3A%2F%2Fpartner.test%2Fguide%2F29 [same-site-other] | clean | allow (H 0) | TN |
| Eb8-v2 | http://partner.test/guide/19 | same tab: http://recipes.test/leaving?to=http%3A%2F%2Fpartner.test%2Fguide%2F19 [same-site-other] | clean | allow (H 0) | TN |
| Eb8-v3 | http://partner.test/guide/80 | same tab: http://travel.test/leaving?to=http%3A%2F%2Fpartner.test%2Fguide%2F80 [same-site-other] | clean | allow (H 0) | TN |
| Eb8-v4 | http://partner.test/guide/71 | same tab: http://shop.test/leaving?to=http%3A%2F%2Fpartner.test%2Fguide%2F71 [same-site-other] | clean | allow (H 0) | TN |
| Eb8-v5 | http://partner.test/guide/71 | same tab: http://video.test/leaving?to=http%3A%2F%2Fpartner.test%2Fguide%2F71 [same-site-other] | clean | allow (H 0) | TN |
| Vd6-v0 | http://blog.test/download/68 | same tab: http://promo-offers.test/il?i=68 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd6-v1 | http://recipes.test/download/68 | same tab: http://ad-redirect.test/il?i=68 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd6-v2 | http://travel.test/download/61 | same tab: http://ad-redirect.test/il?i=61 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd6-v3 | http://shop.test/download/67 | same tab: http://ad-redirect.test/il?i=67 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd6-v4 | http://video.test/download/16 | same tab: http://ad-redirect.test/il?i=16 [unwanted] | hijack | neutralise (V 1) | TP |
| Vd6-v5 | http://news.test/download/81 | same tab: http://ad-redirect.test/il?i=81 [unwanted] | hijack | neutralise (V 1) | TP |

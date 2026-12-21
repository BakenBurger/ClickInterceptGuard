# Real-world results, regrouped by site type (7:3-split weights)

Same per-click data as `REALWORLD-S73.md` (no site was visited again). Produced by `eval/regroup_s73.py`. Sites are grouped by what they are (checked by hand from the home page and the clicked links), not by which ad script they load.

- **High-risk sites** (28): free streaming, anime, manga, novel, APK/mod, torrent and file-hosting sites that load a pop-up / pop-under ad network.
- **Mainstream sites** (84): the 50 normal Tranco sites plus 34 mainstream sites (news, shops, airline, VPN, cinemas, forums) that were in the old ad-heavy list only because their page loads a script listed in EasyList's pop-up section (mostly content-loader.com, an ad-recovery script).
- **Dropped** (2): babu88q.com and 77w19.com are gambling sites (no hijack and no block on either).

## Detection (click level)

| Set | Sites | Clicks | Def | TP | FN | FP | TN | Precision | Recall | F1 | FPR | FNR |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| High-risk | 28 | 69 | lenient | 12 | 7 | 3 | 47 | 0.800 | 0.632 | 0.706 | 0.060 | 0.368 |
| High-risk | 28 | 69 | strict | 6 | 7 | 9 | 47 | 0.400 | 0.462 | 0.429 | 0.161 | 0.538 |
| Mainstream | 84 | 201 | lenient | 0 | 0 | 0 | 201 | - | - | - | 0.000 | - |
| Mainstream | 84 | 201 | strict | 0 | 0 | 0 | 201 | - | - | - | 0.000 | - |
| **All (high-risk + mainstream)** | 112 | 270 | lenient | 12 | 7 | 3 | 248 | 0.800 | 0.632 | 0.706 | 0.012 | 0.368 |
| **All (high-risk + mainstream)** | 112 | 270 | strict | 6 | 7 | 9 | 248 | 0.400 | 0.462 | 0.429 | 0.035 | 0.538 |

## Protection

- High-risk sites: 13 hijacked clicks on 9 sites. Blocked 6/13, restored 6/13, breakage 1/56 clean clicks.
- Mainstream sites: 0 hijacked clicks; TruthClick blocked on 0/201 clicks (false alarms); breakage 0/92 on the 34 former ad-heavy mainstream sites.
- Every hijack destination was an advert (casino sign-up, game and shop affiliate links, notification-spam and adult-ad pages); none was a news site opening another news page.

## Per site

Full list: `sites-112-regrouped.csv` (column `new_group`; the 2 gambling sites are marked dropped).


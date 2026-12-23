# Real-world results, grouped by site type (7:3-split weights)

Produced by `eval/regroup_s73.py`. Sites are grouped by what they are (checked by hand from the home page and the clicked links), not by which ad script they load.

- **High-risk sites** (42): free streaming, anime, manga, novel, APK/mod, torrent, sports-stream and file-hosting sites, plus 2 gambling sites (babu88q.com, 77w19.com), that load a pop-up / pop-under ad network. 12 of them were added on 21 Dec 2026.
- **Mainstream sites** (158): the 50 normal Tranco sites (ranks 2,041-2,125), 34 mainstream sites (news, shops, airline, VPN, cinemas, forums) that were in the old ad-heavy list only because their page loads a script listed in EasyList's pop-up section (mostly content-loader.com, an ad-recovery script), and 74 Tranco sites added on 21 Dec 2026 in rank order from rank 2,126 to 2,250 (same rule as the 50 normal sites).
- Total: 200 sites, 474 clicks. Per-site list: `sites-200.csv`.

## Detection, all 200 sites (click level)

| Set | Sites | Clicks | Def | TP | FN | FP | TN | Precision | Recall | F1 | FPR | FNR |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| High-risk | 42 | 103 | lenient | 18 | 9 | 3 | 73 | 0.857 | 0.667 | 0.750 | 0.039 | 0.333 |
| High-risk | 42 | 103 | strict | 12 | 9 | 9 | 73 | 0.571 | 0.571 | 0.571 | 0.110 | 0.429 |
| Mainstream | 158 | 371 | lenient | 0 | 0 | 0 | 371 | - | - | - | 0.000 | - |
| Mainstream | 158 | 371 | strict | 0 | 0 | 0 | 371 | - | - | - | 0.000 | - |
| **All** | 200 | 474 | lenient | 18 | 9 | 3 | 444 | 0.857 | 0.667 | 0.750 | 0.007 | 0.333 |
| **All** | 200 | 474 | strict | 12 | 9 | 9 | 444 | 0.571 | 0.571 | 0.571 | 0.020 | 0.429 |

## Protection, all sites

- High-risk sites: 21 hijacked clicks on 14 sites. Blocked 11/21, restored 11/21, breakage 1/82 clean clicks.
- Mainstream sites: 0 hijacked clicks; TruthClick blocked on 0/371 clicks (false alarms); breakage 0/92 on the 34 former ad-heavy mainstream sites.
- Every hijack destination was an advert (casino sign-up, game and shop affiliate links, notification-spam and adult-ad pages); none was a news site opening another news page.

## Detection, the 114 poster sites only (same as REALWORLD-S73.md)

| Set | Sites | Clicks | Def | TP | FN | FP | TN | Precision | Recall | F1 | FPR | FNR |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| High-risk | 30 | 75 | lenient | 12 | 7 | 3 | 53 | 0.800 | 0.632 | 0.706 | 0.054 | 0.368 |
| High-risk | 30 | 75 | strict | 6 | 7 | 9 | 53 | 0.400 | 0.462 | 0.429 | 0.145 | 0.538 |
| Mainstream | 84 | 201 | lenient | 0 | 0 | 0 | 201 | - | - | - | 0.000 | - |
| Mainstream | 84 | 201 | strict | 0 | 0 | 0 | 201 | - | - | - | 0.000 | - |
| **All** | 114 | 276 | lenient | 12 | 7 | 3 | 254 | 0.800 | 0.632 | 0.706 | 0.012 | 0.368 |
| **All** | 114 | 276 | strict | 6 | 7 | 9 | 254 | 0.400 | 0.462 | 0.429 | 0.034 | 0.538 |

## Protection, the 114 poster sites only

- High-risk sites: 13 hijacked clicks on 9 sites. Blocked 6/13, restored 6/13, breakage 1/62 clean clicks.
- Mainstream sites: 0 hijacked clicks; TruthClick blocked on 0/201 clicks (false alarms); breakage 0/92 on the 34 former ad-heavy mainstream sites.

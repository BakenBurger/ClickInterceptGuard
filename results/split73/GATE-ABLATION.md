# With and without the gates

Made by `python eval/gate_ablation.py` from the logged indicators (168 training pages, 72 validation pages).

## 1. Detection on the validation pages

| Version | Hijacks caught | False alarms | F1 | FPR |
|---|---|---|---|---|
| Gates and weights (current TruthClick) | 28/34 | 0/38 | 0.903 | 0.0% |
| Gates only, no weights | 34/34 | 13/38 | 0.840 | 34.2% |
| Weights only, same weights | 34/34 | 10/38 | 0.872 | 26.3% |
| Weights only, tuned again without gates | 28/34 | 0/38 | 0.903 | 0.0% |

## 1. Detection on the training pages

| Version | Hijacks caught | False alarms | F1 | FPR |
|---|---|---|---|---|
| Gates and weights (current TruthClick) | 62/80 | 0/88 | 0.873 | 0.0% |
| Gates only, no weights | 80/80 | 35/88 | 0.821 | 39.8% |
| Weights only, same weights | 80/80 | 26/88 | 0.860 | 29.5% |
| Weights only, tuned again without gates | 62/80 | 0/88 | 0.873 | 0.0% |

## 2. Why E and V keep only one weight (training pages)

| Module | Gate | Weights chosen | Weight sets tied for best F1 | Fewest indicators needed |
|---|---|---|---|---|
| E | on | broad_scope 1 | 2090 of 4095 | 1 |
| E | off | third_party 1, cross_site_target 1, broad_scope 2 | 1485 of 4095 | 2 |
| V | on | cross_site_action 1 | 2151 of 4095 | 1 |
| V | off | no_visible_content 1, covers_interactive 1, cross_site_action 2 | 1914 of 4095 | 2 |

## 3. Range of the weights (gates on)

| Range | Training F1 | Validation F1 | Validation false alarms | H weights chosen |
|---|---|---|---|---|
| 0 to 1 | 0.849 | 0.875 | 2/38 | [1, 1, 0, 1, 1, 1, 1] |
| 0 to 2 | 0.849 | 0.875 | 2/38 | [1, 2, 1, 2, 1, 1, 2] |
| 0 to 3 | 0.873 | 0.903 | 0/38 | [1, 1, 2, 1, 1, 1, 3] |
| 0 to 4 | 0.873 | 0.903 | 0/38 | [1, 1, 2, 1, 1, 1, 3] |

// In simple words: this file holds TruthClick's SETTINGS. hook.js reads them when a page starts loading.
// Do not change the numbers without the user (they must match results/1-weights-and-gates/config.json).
//
// For each module (H = changed links, E = scripts that redirect / open pop-ups, V = invisible overlays):
//   "w"    = the weight of each indicator (0 = ignored, 1 = normal, 2 = important, 3 = very important).
//            score = (sum of weight x indicator) / (sum of weights), so the score is always 0..1.
//   "warn" = score at or above this -> show an orange warning, but let the click through.
//   "act"  = score at or above this -> neutralise: block the hijack and restore the intended click.
// The weights and thresholds were chosen by grid search (eval/calibrate.py) on the 168 training pages of the
// 7:3 split. Example: an H weight of 3 on "element_swap" means a swapped link element counts three times as
// much as a plain "href_changed".
// Switches:
//   "eGate": true  -> E only judges navigations that LEAVE the current site (same-site moves are ignored).
//   "vGate": true  -> V only judges layers the user cannot see (a visible ad is not a hidden overlay).
//   "mode": "enforce" -> really block. ("log" would only write scores to the console, for data collection.)
//   "hover": true  -> hold Alt over a link to see its score so far in a tooltip.
// JSON cannot hold comments, so the settings stay on one line below.
// 7:3-split weights (results/1-weights-and-gates/config.json), same as the automated real-world rerun. v2 gates on. "hover": true turns on the hover score tooltip (Alt key).
self.__CIG_CFG = {"H": {"w": {"href_changed": 1, "cross_site": 1, "third_party_writer": 2, "post_load": 1, "click_time": 1, "wraps_original": 1, "element_swap": 3}, "warn": 0.3, "act": 0.55}, "E": {"w": {"third_party": 0, "cross_site_target": 0, "broad_scope": 1, "suppresses_default": 0, "new_window": 0, "deferred": 0}, "warn": 0.35, "act": 0.5}, "V": {"w": {"low_opacity": 0, "no_visible_content": 0, "covers_interactive": 0, "cross_site_action": 1, "positioned_on_top": 0, "third_party_inserted": 0}, "warn": 0.45, "act": 0.5}, "eGate": true, "vGate": true, "mode": "enforce", "hover": true};

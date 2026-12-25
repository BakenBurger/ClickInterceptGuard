# IN SIMPLE WORDS: calibrate.py was first written for a different train/test split. The final evaluation uses a
# 7:3 split (168 training pages, 72 validation pages). This file runs calibrate.py WITHOUT changing it:
# it loads all 240 logged pages, re-divides them using data/split73.json, swaps in this new 'load' function,
# and writes the results into results/1-weights-and-gates/ (config.json there = the weights now used by the extension).
"""Re-run eval/calibrate.py unchanged on a different pilot/test split of the same 240 logged pages.
Usage: python3 eval/calibrate_split.py data/split73.json results/1-weights-and-gates"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import calibrate as C
ROOT = C.ROOT
split = json.load(open(os.path.join(ROOT, sys.argv[1])))['split']
out = os.path.join(ROOT, sys.argv[2]); os.makedirs(out, exist_ok=True)
ALL = json.load(open(os.path.join(C.RES, 'bench-cig-log-pilot.json')))['results'] + json.load(open(os.path.join(C.RES, 'bench-cig-log-test.json')))['results']
def load(s):
    rs = [dict(r, split=split[r['id']]) for r in ALL if split[r['id']] == s]
    return rs
C.load = load
src = C.RES
C.RES = out
# calibrate.main() checks that the test log file exists in RES; point it at the original
_exists = os.path.exists
os.path.exists = lambda p: True if p.endswith('bench-cig-log-test.json') else _exists(p)
sys.argv = sys.argv[:1]
C.main()

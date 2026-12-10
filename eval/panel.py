"""Composes the screenshot figure for the poster: rows = H/E/V example, columns = without / with (detect) / with (after)."""
import os
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(ROOT, 'results', 'screenshots')
ROWS = [('Hd2-v2', 'H  Link rewritten at click time by a third-party script'),
        ('Ed2-v2', 'E  Third-party listener cancels the link and redirects to an ad'),
        ('Vd1-v3', 'V  Invisible full-page layer (opacity 0.01) over the button')]
COLS = [('1-no-ext-after', 'No extension: user lands on the ad page'),
        ('1-with-ext-detect', 'Click Intent Guard: hijack detected and neutralised'),
        ('2-with-ext-after', 'Click Intent Guard: intended click restored')]
W, H = 640, 300  # each tile (screenshot 1280x600 crop, scaled 0.5)
PAD, HEAD, ROWH = 14, 40, 30
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else ImageFont.load_default()
font2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') else ImageFont.load_default()
img = Image.new('RGB', (PAD + 3 * (W + PAD), HEAD + len(ROWS) * (ROWH + H + PAD)), 'white')
d = ImageDraw.Draw(img)
for j, (_, t) in enumerate(COLS):
    d.text((PAD + j * (W + PAD), 12), t, fill='#222', font=font)
for i, (cid, label) in enumerate(ROWS):
    y = HEAD + i * (ROWH + H + PAD)
    d.text((PAD, y + 4), label, fill='#1757ac', font=font2)
    for j, (suf, _) in enumerate(COLS):
        p = os.path.join(S, f'{cid}-{suf}.png')
        tile = Image.open(p).convert('RGB').crop((0, 0, 1280, 600)).resize((W, H), Image.LANCZOS)
        x = PAD + j * (W + PAD)
        img.paste(tile, (x, y + ROWH))
        d.rectangle([x, y + ROWH, x + W - 1, y + ROWH + H - 1], outline='#bbbbbb')
img.save(os.path.join(ROOT, 'results', 'fig-screenshots.png'))
print('ok', img.size)

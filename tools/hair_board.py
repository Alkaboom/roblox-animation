"""r23: Gneef hair reference board. python tools/hair_board.py <out.jpg> [list.json]
Each item: [video_id, frame, x0, y0, x1, y1, label] (box = 0-1 fractions of the 720x1280 frame) from
refs/gneef_video/<id>_0-150@1/f<frame>.jpg. Cells are square-padded and labelled."""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(here, '..', 'refs', 'gneef_video')
ITEMS = [
    ['NY5Ma2qKmzM', 96, .1, .3, .9, .85, 'hero front'], ['NY5Ma2qKmzM', 101, .1, .3, .9, .8, 'hero 3/4'],
    ['NY5Ma2qKmzM', 100, 0, .25, .75, .75, 'hero 3/4 L'], ['NY5Ma2qKmzM', 114, .05, .2, .75, .7, 'hero side'],
    ['NY5Ma2qKmzM', 52, .3, .2, 1, .6, 'hero back 3/4'], ['NY5Ma2qKmzM', 54, .5, .3, 1, .7, 'hero back'],
    ['NY5Ma2qKmzM', 3, .2, .6, .8, 1, 'hero from above'], ['NY5Ma2qKmzM', 63, .2, .35, .8, .7, 'hero top'],
    ['J0OQXSo1chk', 38, 0, .2, 1, .85, 'hero close front'], ['J0OQXSo1chk', 39, .1, .25, 1, .8, 'hero close 3/4'],
    ['J0OQXSo1chk', 50, .1, .15, .9, .65, 'hero front'], ['J0OQXSo1chk', 51, .15, .1, .95, .65, 'hero front'],
    ['J0OQXSo1chk', 28, .2, .2, 1, .75, 'hero side'], ['J0OQXSo1chk', 25, .3, .25, .9, .65, 'hero lying'],
    ['J0OQXSo1chk', 59, 0, .1, .8, .6, 'hero top/back'], ['J0OQXSo1chk', 61, .3, .4, .9, .75, 'hero back'],
    ['J0OQXSo1chk', 107, .2, .5, .8, .9, 'hero back'], ['J0OQXSo1chk', 123, 0, .15, 1, .75, 'hero scream'],
    ['J0OQXSo1chk', 136, 0, .1, 1, .8, 'hero close'], ['NY5Ma2qKmzM', 81, .25, .25, .85, .6, 'Theo front'],
    ['NY5Ma2qKmzM', 121, .1, .2, .9, .75, 'Theo close'], ['NY5Ma2qKmzM', 120, 0, .25, .7, .75, 'Theo 3/4'],
    ['NY5Ma2qKmzM', 87, .2, .3, .9, .75, 'old man front'], ['J0OQXSo1chk', 140, .2, .15, .9, .7, 'old man 3/4'],
    ['NY5Ma2qKmzM', 136, .15, .2, .85, .7, 'grandma'], ['J0OQXSo1chk', 29, 0, .15, .9, .75, 'girl'],
]
items = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else ITEMS
C, cols, lab = 300, 6, 26
try: font = ImageFont.truetype('bahnschrift.ttf', 20)
except OSError: font = ImageFont.load_default()
rows = (len(items) + cols - 1) // cols
out = Image.new('RGB', (cols * (C + 4), rows * (C + lab + 4)), (0, 0, 0)); d = ImageDraw.Draw(out)
for i, (vid, f, x0, y0, x1, y1, label) in enumerate(items):
    p = os.path.join(R, f'{vid}_0-150@1', f'f{f:04d}.jpg'); im = Image.open(p).convert('RGB'); w, h = im.size
    c = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))); k = min(C / c.width, C / c.height)
    c = c.resize((int(c.width * k), int(c.height * k)), Image.LANCZOS)
    x, y = (i % cols) * (C + 4), (i // cols) * (C + lab + 4)
    out.paste(c, (x + (C - c.width) // 2, y + lab + (C - c.height) // 2))
    d.text((x + 4, y + 3), f'{i + 1}. {label} ({vid[:4]} {f})', font=font, fill=(255, 220, 0))
out.save(sys.argv[1], quality=90); print(sys.argv[1], out.size)

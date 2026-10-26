"""Hero hair: Gneef's views (top) over our hairdev rows A and B.
python hair_compare.py <round> [hairdev image]  -> renders/<round>/hair_compare.jpg
Top: 4 Gneef views (ref_hero_sheet cells) + the shot 2 close-up. Then our row A and row B heads from the hairdev
render (front, 3/4, side, back), each followed by our shot 2 close-up for row A."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(here, '..')
rd = os.path.join(R, 'renders', sys.argv[1])
hdp = sys.argv[2] if len(sys.argv) > 2 else os.path.join(rd, 'hairdev_0.jpg')
H = 280
def fit(im): return im.resize((int(im.width * H / im.height), H), Image.LANCZOS)
S = Image.open(os.path.join(R, 'refs', 'ref_hero_sheet.jpg'))
g = [S.crop((c * 240 + 20, r * 320 + 60, c * 240 + 220, r * 320 + 260)) for c, r in ((5, 2), (3, 2), (6, 1), (7, 0))]
f5 = Image.open(os.path.join(R, 'refs', 'gneef_video', 'ref_stills', 'f0005.jpg')); w, h = f5.size
g.append(f5.crop((int(0.22 * w), int(0.33 * h), int(0.82 * w), int(0.66 * h))))
hd = Image.open(hdp)
# hairdev at 1600x900, camera FOV 26 at 12.5: row A heads centred ~y 205, row B ~y 640
A = [hd.crop((x, 45, x + 400, 365)) for x in (0, 400, 800, 1200)]
B = [hd.crop((x, 480, x + 400, 800)) for x in (0, 400, 800, 1200)]
rows = [[fit(i) for i in g], [fit(i) for i in A], [fit(i) for i in B]]
W = max(sum(i.width for i in r) for r in rows)
out = Image.new('RGB', (W, 3 * H + 60), (12, 12, 12)); d = ImageDraw.Draw(out)
try: font = ImageFont.truetype('bahnschrift.ttf', 20)
except OSError: font = ImageFont.load_default()
for k, r in enumerate(rows):
    x, y = 0, k * (H + 30)
    for i in r: out.paste(i, (x, y)); x += i.width
for k, label in enumerate(['A = current hero hair', 'B = variant']):
    d.text((6, (k + 1) * (H + 30) - 26), label, fill='cyan', font=font)
d.text((6, H + 4 - 30 + 26), '', fill='yellow', font=font)
out.save(os.path.join(rd, 'hair_compare.jpg'), quality=90); print(os.path.join(rd, 'hair_compare.jpg'))

"""r18: hair look-dev beside Gneef. python tools/hair_vs.py <round>  -> renders/<round>/hair_vs_gneef.jpg
Needs renders/<round>/hair_0..3.jpg from: node pc_render\\gneef_driver.mjs hairlab2 renders\\<round>\\hair_%d.jpg --still 0,1,2,3
Columns: ours 3.33 s angle | Gneef laugh | ours hero 4 turns | Gneef knocker | ours black 'messy' | Gneef black."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(here, '..', 'renders')
rd = os.path.join(R, sys.argv[1]); H = 640
G = Image.open(os.path.join(R, 'r16', 'gneef_hair_refs.jpg'))
g = [G.crop(b) for b in ((364, 0, 724, 376), (0, 0, 360, 376), (728, 0, 1088, 376))]
o = lambda i, box: Image.open(os.path.join(rd, f'hair_{i}.jpg')).crop(box)
cols = [(o(3, (0, 60, 1080, 1700)), 'ours'), (g[0], 'GNEEF'), (o(0, (0, 160, 1080, 1620)), 'ours'), (g[1], 'GNEEF'),
        (o(1, (0, 160, 1080, 1620)), 'ours'), (g[2], 'GNEEF')]
cols = [(im.resize((int(im.width * H / im.height), H), Image.LANCZOS), t) for im, t in cols]
out = Image.new('RGB', (sum(im.width for im, _ in cols) + 4 * len(cols), H + 40), (0, 0, 0)); d = ImageDraw.Draw(out)
try: font = ImageFont.truetype('bahnschrift.ttf', 26)
except OSError: font = ImageFont.load_default()
x = 0
for im, t in cols:
    out.paste(im, (x, 40)); d.text((x + im.width // 2, 20), f'{t} {sys.argv[1]}' if t == 'ours' else t, font=font, fill=(255, 220, 0), anchor='mm'); x += im.width + 4
p = os.path.join(rd, 'hair_vs_gneef.jpg'); out.save(p, quality=90); print(p)

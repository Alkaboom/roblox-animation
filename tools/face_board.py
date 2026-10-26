"""r24: Gneef face catalogue crop | ours, every expression. python tools/face_board.py <round>
Needs renders/<round>/fb_<i>.jpg from: node pc_render\\gneef_driver.mjs faceboard renders\\<round>\\fb_%d.jpg --still 0,1,...,27 --w 720 --h 720
-> renders/<round>/face_board.jpg (pairs in 4 columns)."""
import os, re, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from face_cat import FACES, R
here = os.path.dirname(os.path.abspath(__file__)); rd = os.path.join(here, '..', 'renders', sys.argv[1])
src = open(os.path.join(here, '..', 'gneef3d', 'web', 'shots', 'faceboard.js'), encoding='utf-8').read()
pairs = re.findall(r"\['(\w+)', '(\w+)', \d", src)
C, lab, cols = 260, 26, 4
try: font = ImageFont.truetype('bahnschrift.ttf', 20)
except OSError: font = ImageFont.load_default()
rows = (len(pairs) + cols - 1) // cols
out = Image.new('RGB', (cols * (2 * C + 16), rows * (C + lab + 6)), (0, 0, 0)); d = ImageDraw.Draw(out)
def sq(im):
    k = min(C / im.width, C / im.height); im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    p = Image.new('RGB', (C, C), (20, 20, 20)); p.paste(im, ((C - im.width) // 2, (C - im.height) // 2)); return p
for i, (g, ours) in enumerate(pairs):
    v, f, x0, y0, x1, y1 = FACES[g]; im = Image.open(os.path.join(R, v, f'f{f:04d}.jpg')).convert('RGB'); w, h = im.size
    a = sq(im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))))
    o = Image.open(os.path.join(rd, f'fb_{i}.jpg')).convert('RGB'); ow, oh = o.size; b = sq(o.crop((int(ow * 0.12), int(oh * 0.06), int(ow * 0.88), int(oh * 0.82))))
    x, y = (i % cols) * (2 * C + 16), (i // cols) * (C + lab + 6)
    out.paste(a, (x, y + lab)); out.paste(b, (x + C + 4, y + lab)); d.text((x + 4, y + 3), f'{i + 1}. {g}  |  ours: {ours}', font=font, fill=(255, 220, 0))
p = os.path.join(rd, 'face_board.jpg'); out.save(p, quality=90); print(p, out.size)

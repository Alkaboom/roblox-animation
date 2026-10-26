"""r19: progress image that shows WHAT CHANGED, cropped and enlarged: one row per change, Gneef | old | new, labelled,
with the pixel difference old->new printed on each row (Yami: full-frame sheets all looked the same).
python tools/round_cmp.py <old> <new> <rows.json>  -> renders/<new>/changes.jpg
rows.json: [{"label": "...", "gneef": "path", "gbox": [x0,y0,x1,y1], "old": "path", "new": "path", "box": [x0,y0,x1,y1]}]
Boxes are 0-1 fractions of the image; paths are relative to the project root. Prints the mean diff per row."""
import json, os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat
here = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(here, '..')
old, new, rows = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3]))
S, top, lab = 520, 44, 46
try: font, small = ImageFont.truetype('bahnschrift.ttf', 30), ImageFont.truetype('bahnschrift.ttf', 22)
except OSError: font = small = ImageFont.load_default()
def crop(p, b):
    im = Image.open(os.path.join(P, p)).convert('RGB'); w, h = im.size
    c = im.crop((int(b[0] * w), int(b[1] * h), int(b[2] * w), int(b[3] * h))); k = min(S / c.width, S / c.height); c = c.resize((max(1, int(c.width * k)), max(1, int(c.height * k))), Image.LANCZOS) # enlarge small crops too
    pad = Image.new('RGB', (S, S), (20, 20, 20)); pad.paste(c, ((S - c.width) // 2, (S - c.height) // 2)); return pad
out = Image.new('RGB', (S * 3 + 8, top + len(rows) * (S + lab + 6)), (0, 0, 0)); d = ImageDraw.Draw(out)
for c, t in enumerate(['GNEEF', old, new]): d.text((c * (S + 4) + S // 2, top // 2), t, font=font, fill=(255, 220, 0), anchor='mm')
for i, r in enumerate(rows):
    y = top + i * (S + lab + 6)
    a, b = crop(r['old'], r.get('obox', r['box'])), crop(r['new'], r['box'])
    diff = sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3
    d.text((8, y + lab // 2), f"{i + 1}. {r['label']}   (pixel change {old}->{new}: {diff:.1f})", font=small, fill=(120, 230, 255), anchor='lm')
    for c, im in enumerate([crop(r['gneef'], r.get('gbox', r['box'])), a, b]): out.paste(im, (c * (S + 4), y + lab))
    print(f"row {i + 1} diff {diff:.1f} {r['label']}")
p = os.path.join(P, 'renders', new, 'changes.jpg'); out.save(p, quality=90); print(p)

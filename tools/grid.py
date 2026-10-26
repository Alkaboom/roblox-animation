"""Contact sheet of grabbed frames: python tools/grid.py <frames_dir> <out.jpg> [first=0] [count=40] [cols=10] [cell_w=180]"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
d, out = sys.argv[1], sys.argv[2]
first, count, cols, cw = (int(x) for x in (sys.argv[3:7] + ['0', '40', '10', '180'][len(sys.argv[3:7]):]))
times = json.load(open(os.path.join(d, 'times.json'), encoding='utf-8'))['times'] if os.path.exists(os.path.join(d, 'times.json')) else None
files = sorted(f for f in os.listdir(d) if f.endswith('.jpg'))[first:first + count]
ch = int(cw * 16 / 9); rows = (len(files) + cols - 1) // cols
img = Image.new('RGB', (cols * cw, rows * ch), (0, 0, 0)); dr = ImageDraw.Draw(img)
try: font = ImageFont.truetype('arialbd.ttf', 16)
except OSError: font = ImageFont.load_default()
for i, f in enumerate(files):
    im = Image.open(os.path.join(d, f)).convert('RGB').resize((cw, ch), Image.LANCZOS)
    x, y = (i % cols) * cw, (i // cols) * ch; img.paste(im, (x, y))
    k = first + i; lab = f'{times[k]:.1f}s' if times and k < len(times) else f
    dr.rectangle([x, y, x + 52, y + 18], fill=(0, 0, 0)); dr.text((x + 3, y + 1), lab, font=font, fill=(255, 255, 0))
img.save(out, quality=85); print(out, img.size)

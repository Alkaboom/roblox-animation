"""Contact sheet of a frame folder (from yt_frames.mjs or our renders), labelled with time.
python seq_sheet.py <dir> <out.jpg> [cols=12] [cell_w=150] [first=0] [count=all]"""
import json, os, sys
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 12
cw = int(sys.argv[4]) if len(sys.argv) > 4 else 150
first = int(sys.argv[5]) if len(sys.argv) > 5 else 0
files = sorted(f for f in os.listdir(d) if f.startswith('f') and f.endswith('.jpg'))
count = int(sys.argv[6]) if len(sys.argv) > 6 else len(files)
files = files[first:first + count]
times = json.load(open(os.path.join(d, 'times.json')))['times'] if os.path.exists(os.path.join(d, 'times.json')) else None
im0 = Image.open(os.path.join(d, files[0])); ch = round(cw * im0.height / im0.width)
rows = (len(files) + cols - 1) // cols
S = Image.new('RGB', (cols * cw, rows * ch), 'black'); dr = ImageDraw.Draw(S)
for n, f in enumerate(files):
    x, y = (n % cols) * cw, (n // cols) * ch
    S.paste(Image.open(os.path.join(d, f)).convert('RGB').resize((cw, ch), Image.LANCZOS), (x, y))
    i = int(f[1:5])
    lab = f'{times[i]:.2f}' if times else f[1:5]
    dr.rectangle((x, y, x + 40, y + 12), fill='black'); dr.text((x + 2, y), lab, fill='yellow')
S.save(out, quality=90)
print(out, S.size)

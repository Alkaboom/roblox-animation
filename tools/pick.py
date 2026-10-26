"""Put chosen frames side by side, optionally cropped: python tools/pick.py <out.jpg> <cell_w> <img[:x0,y0,x1,y1 as 0-1 fractions]> ...
e.g. python tools/pick.py out.jpg 400 refs/a/f0006.jpg:0.1,0.2,0.9,0.6 refs/a/f0007.jpg"""
import sys
from PIL import Image
out, cw, items = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
cells = []
for it in items:
    p, _, box = it.partition(':') if ':' in it[2:] else (it, '', '')
    if it[1] == ':' and it.count(':') == 1: p, box = it, ''  # windows drive letter only
    elif it[1] == ':': p, box = it.rsplit(':', 1)
    im = Image.open(p).convert('RGB')
    if box:
        x0, y0, x1, y1 = (float(v) for v in box.split(',')); W, H = im.size
        im = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
    cells.append(im.resize((cw, int(cw * im.size[1] / im.size[0])), Image.LANCZOS))
H = max(c.size[1] for c in cells)
img = Image.new('RGB', (cw * len(cells) + 4 * (len(cells) - 1), H), (0, 0, 0))
for i, c in enumerate(cells): img.paste(c, (i * (cw + 4), 0))
img.save(out, quality=90); print(out, img.size)

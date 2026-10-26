# sheet.py out.jpg row_label:gneefRow ours1 ours2 ours3 ... -> Gneef row on top, ours below, same cell size
import sys
from PIL import Image, ImageDraw
G = Image.open('/mnt/project-files/gneef_10s_shots.jpg')
def gcell(r, c): return G.crop((c*180, r*320, c*180+180, r*320+320))
out = sys.argv[1]; rows = []
for spec in sys.argv[2:]:
    gr, files = spec.split(':'); files = files.split(',')
    rows.append((int(gr), files))
cw, ch = 360, 640
S = Image.new('RGB', (cw*3, ch*2*len(rows)), 'black'); d = ImageDraw.Draw(S)
for i, (gr, files) in enumerate(rows):
    for c in range(3):
        S.paste(gcell(gr, c).resize((cw, ch)), (c*cw, i*2*ch))
        if c < len(files): S.paste(Image.open(files[c]).convert('RGB').resize((cw, ch)), (c*cw, (i*2+1)*ch))
    d.text((6, i*2*ch+6), 'GNEEF', fill='yellow'); d.text((6, (i*2+1)*ch+6), 'OURS', fill='cyan')
S.save(out, quality=90)

# labsheet.py <labdir> <out.jpg> : Gneef hero zoom (3.33 s + 2.40 s) | lab views 0..5
import sys
from PIL import Image
d, out = sys.argv[1], sys.argv[2]
R = '/mnt/user-data/uploads/roblox animation/refs/gneef_video/ref_stills/'
g1 = Image.open(R + 'f0005.jpg').crop((90, 300, 490, 700)).resize((400, 400))
g2 = Image.open(R + 'f0004.jpg').crop((170, 400, 380, 610)).resize((400, 400))
labs = [Image.open(f'{d}/still_{i}.jpg') for i in range(6)]
W, H = labs[0].size
def head(im, i):  # crop the head area
    if i == 0: return im.crop((0, 0, W, W)).resize((400, 400))
    return im.crop((W * 0.2, H * 0.12, W * 0.8, H * 0.12 + W * 0.6)).resize((400, 400))
tiles = [g1, g2] + [head(l, i) for i, l in enumerate(labs)]
sheet = Image.new('RGB', (400 * 4, 800))
for i, t in enumerate(tiles): sheet.paste(t, ((i % 4) * 400, (i // 4) * 400))
sheet.save(out, quality=88)

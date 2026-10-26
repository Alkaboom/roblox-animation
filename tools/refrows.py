"""Save enlarged rows of refs/gneef_10s_shots.jpg: python refrows.py out.jpg 0 2 3"""
import sys, os
from PIL import Image
here = os.path.dirname(__file__)
G = Image.open(os.path.join(here, "..", "refs", "gneef_10s_shots.jpg"))
rows = [int(r) for r in sys.argv[2:]]
S = Image.new("RGB", (3 * 360, 640 * len(rows)))
for i, r in enumerate(rows):
    S.paste(G.crop((0, r * 320, 540, r * 320 + 320)).resize((1080, 640), Image.LANCZOS), (0, i * 640))
S.save(sys.argv[1], quality=92)

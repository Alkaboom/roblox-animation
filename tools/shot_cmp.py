"""One shot, all three still instants: Gneef | older round | newer round (rows = the shot's 3 stills).
python tools/shot_cmp.py <shot> <old_round> <new_round>  -> renders/<new_round>/s<shot>_cmp.jpg"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(here, "..", "renders")
RS = os.path.join(here, "..", "refs", "gneef_video", "ref_stills")
shot, old, new = int(sys.argv[1]), sys.argv[2], sys.argv[3]
cw, ch, top = 360, 640, 44
try: font = ImageFont.truetype("bahnschrift.ttf", 28)
except OSError: font = ImageFont.load_default()
cols = [("GNEEF", lambda i: os.path.join(RS, f"f{(shot - 1) * 3 + i:04d}.jpg")),
        (old, lambda i: os.path.join(R, old, f"s{shot}_{i}.jpg")),
        (new, lambda i: os.path.join(R, new, f"s{shot}_{i}.jpg"))]
img = Image.new("RGB", (cw * 3 + 8, top + ch * 3 + 8), (0, 0, 0)); d = ImageDraw.Draw(img)
for c, (label, path) in enumerate(cols):
    d.text((c * (cw + 4) + cw // 2, top // 2), label, font=font, fill=(255, 220, 0), anchor="mm")
    for i in range(3):
        p = path(i)
        im = Image.open(p).convert("RGB").resize((cw, ch), Image.LANCZOS) if os.path.exists(p) else Image.new("RGB", (cw, ch), (40, 40, 40))
        img.paste(im, (c * (cw + 4), top + i * (ch + 4)))
out = os.path.join(R, new, f"s{shot}_cmp.jpg"); img.save(out, quality=88); print(out)

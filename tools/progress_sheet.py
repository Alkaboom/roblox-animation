"""Progress view for the 10 s clip: per shot, Gneef next to our older and newer round (middle still of each shot).
python progress_sheet.py <old_round> <new_round>  -> renders/<new_round>/progress.jpg"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(here, "..", "renders")
RS = os.path.join(here, "..", "refs", "gneef_video", "ref_stills")
old, new = sys.argv[1], sys.argv[2]
cw, ch, gap, top = 220, 391, 14, 64
try: font = ImageFont.truetype("bahnschrift.ttf", 22); big = ImageFont.truetype("bahnschrift.ttf", 26)
except OSError: font = big = ImageFont.load_default()
def cell(path):
    if os.path.exists(path): return Image.open(path).convert("RGB").resize((cw, ch), Image.LANCZOS)
    return Image.new("RGB", (cw, ch), (40, 40, 40))
cols = [("GNEEF", (255, 220, 0), lambda k: os.path.join(RS, f"f{(k - 1) * 3 + 1:04d}.jpg")),
        (old.upper(), (170, 170, 170), lambda k: os.path.join(R, old, f"s{k}_1.jpg")),
        (new.upper(), (0, 230, 255), lambda k: os.path.join(R, new, f"s{k}_1.jpg"))]
bw = cw * 3 + gap
S = Image.new("RGB", (bw * 4 + gap, (ch + top) * 2 + gap), (12, 12, 12)); d = ImageDraw.Draw(S)
for i in range(8):
    k = i + 1; x0 = gap + (i % 4) * bw; y0 = (i // 4) * (ch + top) + gap
    d.text((x0, y0), f"Shot {k}", fill="white", font=big)
    for c, (label, colr, src) in enumerate(cols):
        S.paste(cell(src(k)), (x0 + c * cw, y0 + top - 4))
        d.text((x0 + c * cw + 6, y0 + 32), label, fill=colr, font=font)
out = os.path.join(R, new, "progress.jpg"); S.save(out, quality=88); print(out)

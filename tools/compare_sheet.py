"""Gneef-vs-ours sheets for the 10 s clip: each shot = Gneef row (from refs/gneef_10s_shots.jpg) over our row.
python compare_sheet.py <round_dir>  -> <round_dir>/cmp_a.jpg (shots 1-3), cmp_b.jpg (4-6), cmp_c.jpg (7-8)"""
import os, sys
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__))
G = Image.open(os.path.join(here, "..", "refs", "gneef_10s_shots.jpg")).convert("RGB")
rd = sys.argv[1]
cw, ch = 300, 534
# Prefer exact-instant grabs from the real short (refs/gneef_video/ref_stills, same times we render); the old sheet's
# timestamps run ~0.1 s off the video in places.
RS = os.path.join(here, "..", "refs", "gneef_video", "ref_stills")
def gcell(r, c):
    f = os.path.join(RS, f"f{r * 3 + c:04d}.jpg")
    if os.path.exists(f): return Image.open(f).convert("RGB").resize((cw, ch), Image.LANCZOS)
    return G.crop((c * 180, r * 320, c * 180 + 180, r * 320 + 320)).resize((cw, ch), Image.LANCZOS)
for name, shots in (("cmp_a", [1, 2, 3]), ("cmp_b", [4, 5, 6]), ("cmp_c", [7, 8])):
    S = Image.new("RGB", (cw * 3, ch * 2 * len(shots)), "black"); d = ImageDraw.Draw(S)
    for i, k in enumerate(shots):
        for c in range(3):
            S.paste(gcell(k - 1, c), (c * cw, i * 2 * ch))
            f = os.path.join(rd, f"s{k}_{c}.jpg")
            if os.path.exists(f):
                S.paste(Image.open(f).convert("RGB").resize((cw, ch), Image.LANCZOS), (c * cw, (i * 2 + 1) * ch))
        d.rectangle((0, i * 2 * ch, 120, i * 2 * ch + 18), fill="black"); d.text((4, i * 2 * ch + 3), f"GNEEF shot{k}", fill="yellow")
        d.rectangle((0, (i * 2 + 1) * ch, 120, (i * 2 + 1) * ch + 18), fill="black"); d.text((4, (i * 2 + 1) * ch + 3), f"OURS shot{k}", fill="cyan")
    S.save(os.path.join(rd, name + ".jpg"), quality=90)
print("sheets written")

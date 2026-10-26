"""Enlarge the timestamp labels of refs/gneef_10s_shots.jpg (3 cols x 9 rows of 180x320 cells) into one sheet."""
from PIL import Image
import os
here = os.path.dirname(__file__)
G = Image.open(os.path.join(here, "..", "refs", "gneef_10s_shots.jpg"))
rows = []
for r in range(9):
    strip = Image.new("RGB", (3 * 360, 40))
    for c in range(3):
        crop = G.crop((c * 180, r * 320, c * 180 + 120, r * 320 + 14)).resize((360, 40), Image.LANCZOS)
        strip.paste(crop, (c * 360, 0))
    rows.append(strip)
S = Image.new("RGB", (1080, 40 * 9))
for i, s in enumerate(rows):
    S.paste(s, (0, i * 40))
S.save(os.path.join(here, "labels.png"))

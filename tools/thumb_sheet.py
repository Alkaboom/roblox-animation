"""Fetch catalog thumbnails for ids in a search txt (first column) and tile them into a labelled sheet.
Usage: python thumb_sheet.py in.txt out.jpg [cols]
"""
import io, json, sys, urllib.request
from PIL import Image, ImageDraw

src, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
ids = [l.split("\t")[0] for l in open(src, encoding="utf-8") if l.strip()]
UA = {"User-Agent": "Mozilla/5.0"}
urls = {}
for i in range(0, len(ids), 30):
    q = ",".join(ids[i:i + 30])
    u = f"https://thumbnails.roblox.com/v1/assets?assetIds={q}&size=150x150&format=Png&isCircular=false"
    for d in json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30))["data"]:
        urls[str(d["targetId"])] = d.get("imageUrl")
S = 150
rows = (len(ids) + cols - 1) // cols
sheet = Image.new("RGB", (cols * S, rows * (S + 16)), (40, 40, 40))
dr = ImageDraw.Draw(sheet)
for n, i in enumerate(ids):
    x, y = (n % cols) * S, (n // cols) * (S + 16)
    if urls.get(i):
        try:
            im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(urls[i], headers=UA), timeout=30).read())).convert("RGB")
            sheet.paste(im.resize((S, S)), (x, y))
        except Exception:
            pass
    dr.text((x + 3, y + S + 2), f"{n}:{i}", fill=(255, 255, 0))
sheet.save(out, quality=88)

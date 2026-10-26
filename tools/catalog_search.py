"""Search the Roblox avatar catalog and print id / name / price / creator.
Usage: python catalog_search.py "orange hair" [subcategory] [out.json]
"""
import json, sys, urllib.parse, urllib.request

kw = sys.argv[1]
sub = sys.argv[2] if len(sys.argv) > 2 else "HairAccessories"
out = sys.argv[3] if len(sys.argv) > 3 else None
url = ("https://catalog.roblox.com/v1/search/items/details?"
       + urllib.parse.urlencode({"Keyword": kw, "Category": "All", "Limit": 30}))
req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
try:
    data = json.load(urllib.request.urlopen(req, timeout=30))
except urllib.error.HTTPError as e:
    msg = f"HTTP {e.code}: {e.read()[:500]!r}\n{url}"
    if out:
        open(out, "w", encoding="utf-8").write(msg)
    sys.exit(msg)
rows = [{"id": d.get("id"), "name": d.get("name"), "price": d.get("price"),
         "creator": d.get("creatorName"), "type": d.get("assetType")} for d in data.get("data", [])
        if sub == "any" or str(d.get("assetType")) == sub]
txt = "\n".join(f'{r["id"]}\t{r["price"]}\t{r["creator"]}\t{r["name"]}' for r in rows)
if out:
    with open(out, "w", encoding="utf-8") as f:
        f.write(txt)
else:
    print(txt)

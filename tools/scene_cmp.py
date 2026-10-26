"""r23: Gneef vs ours for a new test scene, one column per still: top = Gneef's 30 fps grab at that local time, bottom = ours.
python tools/scene_cmp.py <gneef_frames_dir> <ours_dir> <t1,t2,...> <out.jpg>   (ours = <ours_dir>/s_<i>.jpg in order)"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
gd, od, ts, out = sys.argv[1], sys.argv[2], [float(x) for x in sys.argv[3].split(',')], sys.argv[4]
cw, ch = 270, 480
try: font = ImageFont.truetype('bahnschrift.ttf', 22)
except OSError: font = ImageFont.load_default()
img = Image.new('RGB', (cw * len(ts) + 4 * len(ts), ch * 2 + 70), (0, 0, 0)); d = ImageDraw.Draw(img)
for i, t in enumerate(ts):
    f = min(299, round(t * 30)); x = i * (cw + 4)
    g = Image.open(os.path.join(gd, f'f{f:04d}.jpg')).convert('RGB').resize((cw, ch)); o = Image.open(os.path.join(od, f's_{i}.jpg')).convert('RGB').resize((cw, ch))
    img.paste(g, (x, 30)); img.paste(o, (x, 40 + ch))
    d.text((x + 4, 4), f'GNEEF {t:.2f}s', font=font, fill=(255, 220, 0)); d.text((x + 4, ch + 42 + ch - 28), 'OURS', font=font, fill=(120, 230, 255))
img.save(out, quality=88); print(out)

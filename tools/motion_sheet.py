"""Motion comparison: Gneef's real short vs our clip, sampled at the same 6 fps instants.
python motion_sheet.py <our.mp4> <out_prefix>
Writes <out_prefix>_1.jpg .. _3.jpg: each covers 3.5 s as 3 bands; a band = 7 GNEEF frames over the same 7 OURS frames."""
import os, subprocess, sys, json, tempfile
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__))
G = os.path.join(here, '..', 'refs', 'gneef_video', '-USNKk7fTzA_0-12@6')
mp4, prefix = sys.argv[1], sys.argv[2]
tmp = tempfile.mkdtemp()
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', mp4, '-vf', 'fps=6:start_time=0,scale=360:640', os.path.join(tmp, 'o%04d.jpg')], check=True)
ours = sorted(os.listdir(tmp))
times = json.load(open(os.path.join(G, 'times.json')))['times']
cw, ch = 150, 267
for part in range(3):
    S = Image.new('RGB', (7 * cw, 6 * ch + 3 * 6), 'black'); d = ImageDraw.Draw(S)
    for band in range(3):
        y0 = band * (2 * ch + 6)
        for c in range(7):
            i = part * 21 + band * 7 + c
            if i >= len(times): continue
            g = Image.open(os.path.join(G, f'f{i:04d}.jpg')).convert('RGB').resize((cw, ch))
            S.paste(g, (c * cw, y0))
            if i < len(ours):
                S.paste(Image.open(os.path.join(tmp, ours[i])).convert('RGB').resize((cw, ch)), (c * cw, y0 + ch))
            d.rectangle((c * cw, y0, c * cw + 44, y0 + 11), fill='black'); d.text((c * cw + 2, y0), f'{times[i]:.2f}', fill='yellow')
            d.rectangle((c * cw, y0 + ch, c * cw + 30, y0 + ch + 11), fill='black'); d.text((c * cw + 2, y0 + ch), 'ours', fill='cyan')
    S.save(f'{prefix}_{part + 1}.jpg', quality=88)
print('motion sheets', prefix)

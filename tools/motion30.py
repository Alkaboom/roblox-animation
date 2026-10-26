"""30 fps motion check: Gneef's grabbed frames (refs/gneef_video/<id>_<a>-<b>@30) vs our clip at the same instants.
python motion30.py <our.mp4> <gneef_folder_name> <t0> <t1> <step_frames> <out.jpg> [crop]
crop = x0,y0,x1,y1 as fractions of the frame (e.g. 0.2,0.25,0.8,0.65 for the head area); rows of 8: Gneef over ours."""
import os, subprocess, sys, json, tempfile
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__))
mp4, folder, t0, t1, step, out = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
crop = [float(v) for v in sys.argv[7].split(',')] if len(sys.argv) > 7 else [0, 0, 1, 1]
G = os.path.join(here, '..', 'refs', 'gneef_video', folder)
times = json.load(open(os.path.join(G, 'times.json')))['times']
idx = [i for i, t in enumerate(times) if t0 - 1e-3 <= t <= t1 + 1e-3][::step]
tmp = tempfile.mkdtemp()
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', mp4, '-vf', 'fps=30', os.path.join(tmp, 'o%05d.jpg')], check=True)
def cut(im):
    w, h = im.size; return im.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
cw = 200; ch = int(cw * (crop[3] - crop[1]) * 16 / 9 / (crop[2] - crop[0]))
try: font = ImageFont.truetype('bahnschrift.ttf', 16)
except OSError: font = ImageFont.load_default()
cols = 8; rows = (len(idx) + cols - 1) // cols
S = Image.new('RGB', (cols * cw, rows * (2 * ch + 8)), (10, 10, 10)); d = ImageDraw.Draw(S)
for n, i in enumerate(idx):
    t = times[i]; x = (n % cols) * cw; y = (n // cols) * (2 * ch + 8)
    g = Image.open(os.path.join(G, f'f{i:04d}.jpg')).convert('RGB')
    S.paste(cut(g).resize((cw, ch)), (x, y))
    of = os.path.join(tmp, f'o{int(round(t * 30)) + 1:05d}.jpg')
    if os.path.exists(of): S.paste(cut(Image.open(of).convert('RGB')).resize((cw, ch)), (x, y + ch))
    d.rectangle((x, y, x + 60, y + 18), fill='black'); d.text((x + 3, y + 1), f'{t:.2f}', fill='yellow', font=font)
    d.text((x + 3, y + ch + 1), 'ours', fill='cyan', font=font)
S.save(out, quality=88); print(out)

# Side-by-side: Gneef (left) vs ours (right), 30 fps, Gneef audio. Windows version of cloud/compose_sbs.py.
# usage: python pc_render\compose_sbs.py <ours.mp4 | ours_frames_dir> <out.mp4> [label]
import json, os, shutil, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OURS, OUT = sys.argv[1], sys.argv[2]
LABEL = sys.argv[3] if len(sys.argv) > 3 else 'OURS'
REF = os.path.join(ROOT, 'refs', 'gneef_video')
WAV = os.path.join(ROOT, 'refs', 'gneef_reference.wav')
N, FPS, W, H = 317, 30, 720, 1280

sets = []  # (time, path, priority)
for d, prio in [('-USNKk7fTzA_1.4-3.5@30', 0), ('-USNKk7fTzA_8.8-10.7@30', 0), ('-USNKk7fTzA_0-12@6', 1)]:
    tj = json.load(open(os.path.join(REF, d, 'times.json')))
    for i, t in enumerate(tj['times']):
        p = os.path.join(REF, d, f'f{i:04d}.jpg')
        if os.path.exists(p): sets.append((t, p, prio))

def pick(t):
    # 30 fps grab if one is within half a frame, else the latest 6 fps grab at or before t (held, like a lower-fps source)
    best = [s for s in sets if s[2] == 0 and abs(s[0] - t) <= 0.5 / FPS + 1e-6]
    if best: return min(best, key=lambda s: abs(s[0] - t))[1], True
    six = [s for s in sets if s[2] == 1 and s[0] <= t + 1e-6]
    return max(six, key=lambda s: s[0])[1], False

tmp = OUT + '_frames'; os.makedirs(tmp, exist_ok=True)
ours_dir = OURS
if os.path.isfile(OURS):  # an mp4: unpack it to f00000.jpg ...
    ours_dir = OUT + '_ours'; os.makedirs(ours_dir, exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', OURS, '-vf', f'fps={FPS}', '-start_number', '0',
                    '-q:v', '2', os.path.join(ours_dir, 'f%05d.jpg')], check=True)

font = ImageFont.truetype(r'C:\Windows\Fonts\arialbd.ttf', 34)
small = ImageFont.truetype(r'C:\Windows\Fonts\arialbd.ttf', 22)
cache = {}
last = None
for f in range(N):
    t = f / FPS
    gp, live = pick(t)
    if gp not in cache:
        cache.clear(); cache[gp] = Image.open(gp).convert('RGB').resize((W, H), Image.LANCZOS)
    g = cache[gp]
    op = os.path.join(ours_dir, f'f{f:05d}.jpg')
    if not os.path.exists(op): op = last  # clip shorter than N: hold the last frame
    last = op
    o = Image.open(op).convert('RGB')
    if o.size != (W, H): o = o.resize((W, H), Image.LANCZOS)
    c = Image.new('RGB', (W * 2 + 8, H), (0, 0, 0))
    c.paste(g, (0, 0)); c.paste(o, (W + 8, 0))
    d = ImageDraw.Draw(c)
    for x, txt in [(0, 'GNEEF'), (W + 8, LABEL)]:
        d.rectangle([x, 0, x + W, 52], fill=(0, 0, 0))
        d.text((x + W // 2, 26), txt, font=font, fill=(255, 255, 255), anchor='mm')
    d.text((12, H - 34), f'{t:5.2f}s' + ('' if live else '  (6 fps grab)'), font=small, fill=(255, 255, 0))
    c.save(os.path.join(tmp, f'c{f:05d}.jpg'), quality=90)

subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', os.path.join(tmp, 'c%05d.jpg'), '-i', WAV,
                '-af', 'apad', '-t', f'{N / FPS:.3f}', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20',
                '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k', OUT], check=True)
shutil.rmtree(tmp, ignore_errors=True)
if ours_dir != OURS: shutil.rmtree(ours_dir, ignore_errors=True)
print('wrote', OUT, os.path.getsize(OUT) // 1024, 'KB')

# Side-by-side: Gneef (left) vs ours (right), 30 fps, Gneef audio.
# usage: python3 compose_sbs.py <ours_dir> <out.mp4> [label]
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

OURS, OUT = sys.argv[1], sys.argv[2]
LABEL = sys.argv[3] if len(sys.argv) > 3 else 'OURS'
REF = '/mnt/user-data/uploads/roblox animation/refs/gneef_video'
WAV = '/mnt/user-data/uploads/roblox animation/refs/gneef_reference.wav'
N, FPS, W, H = 317, 30, 720, 1280

sets = []  # (time, path, priority)
for d, prio in [('-USNKk7fTzA_1.4-3.5@30', 0), ('-USNKk7fTzA_8.8-10.7@30', 0), ('-USNKk7fTzA_0-12@6', 1)]:
    tj = json.load(open(f'{REF}/{d}/times.json'))
    for i, t in enumerate(tj['times']):
        p = f'{REF}/{d}/f{i:04d}.jpg'
        if os.path.exists(p): sets.append((t, p, prio))

def pick(t):
    # 30 fps grab if one is within half a frame, else the latest 6 fps grab at or before t (held, like a lower-fps source)
    best = [s for s in sets if s[2] == 0 and abs(s[0] - t) <= 0.5 / FPS + 1e-6]
    if best: return min(best, key=lambda s: abs(s[0] - t))[1], True
    six = [s for s in sets if s[2] == 1 and s[0] <= t + 1e-6]
    return max(six, key=lambda s: s[0])[1], False

font = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 34)
small = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 22)
tmp = OUT + '_frames'; os.makedirs(tmp, exist_ok=True)
cache = {}
for f in range(N):
    t = f / FPS
    gp, live = pick(t)
    if gp not in cache:
        cache.clear(); cache[gp] = Image.open(gp).convert('RGB').resize((W, H), Image.LANCZOS)
    g = cache[gp]
    o = Image.open(f'{OURS}/f{f:05d}.jpg').convert('RGB')
    if o.size != (W, H): o = o.resize((W, H), Image.LANCZOS)
    c = Image.new('RGB', (W * 2 + 8, H), (0, 0, 0))
    c.paste(g, (0, 0)); c.paste(o, (W + 8, 0))
    d = ImageDraw.Draw(c)
    for x, txt in [(0, 'GNEEF'), (W + 8, LABEL)]:
        d.rectangle([x, 0, x + W, 52], fill=(0, 0, 0))
        d.text((x + W // 2, 26), txt, font=font, fill=(255, 255, 255), anchor='mm')
    d.text((12, H - 34), f'{t:5.2f}s' + ('' if live else '  (6 fps grab)'), font=small, fill=(255, 255, 0))
    c.save(f'{tmp}/c{f:05d}.jpg', quality=90)

subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{tmp}/c%05d.jpg', '-i', WAV,
                '-af', 'apad', '-t', f'{N / FPS:.3f}', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20',
                '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k', OUT], check=True)
print('wrote', OUT, os.path.getsize(OUT) // 1024, 'KB')

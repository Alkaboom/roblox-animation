"""Final audio mix for the Light story. Run from audio/:  python3 ../tools/mix_final.py
Inputs (in audio/): vo_mike_final.wav, sfx/*.mp3, bg_music_temporex_numbers.mp3
Output: Light_FINAL_mix.wav  (voice loudest, SFX ~12.5 LU under, music ~13.5 LU under, master -14 LUFS)
Cue times are keyed to the word start times in src/vo_words.json.
(The copy on Yami's Mac in light-story-kit/tools/ is the original; this one is equivalent.)"""
import subprocess, numpy as np, os, re, tempfile
TMP = tempfile.mkdtemp()
SR = 48000

def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()

def db(g): return 10 ** (g / 20)

vo = load('vo_mike_final.wav'); DUR = 65.4; N = int(DUR * SR)
V = np.zeros((N, 2), np.float32); n = min(N, len(vo)); V[:n] = vo[:n]

S = {}
for f in os.listdir('sfx'):
    if f.endswith('.mp3'):
        a = load('sfx/' + f); a /= (np.abs(a).max() + 1e-9); a *= db(-1); S[f[:-4]] = a

def place(buf, k, t, g, length=None, fi=0.003, fo=0.06, rate=1.0):
    c = S[k]
    if rate != 1.0:
        idx = np.arange(0, len(c) - 1, rate)
        c = np.stack([np.interp(idx, np.arange(len(c)), c[:, ch]) for ch in (0, 1)], 1).astype(np.float32)
    else:
        c = c.copy()
    if length: c = c[:int(length * SR)]
    a, b = int(fi * SR), int(fo * SR)
    if a: c[:a] *= np.linspace(0, 1, a)[:, None]
    if b and len(c) > b: c[-b:] *= np.linspace(1, 0, b)[:, None]
    i = int(t * SR); j = min(N, i + len(c))
    if j > i: buf[i:j] += c[:j - i] * db(g)

# (time s, sfx name, gain dB, [max length s], [playback rate])
cues = [
 (0.00,'whoosh',-11),(2.04,'sparkle',-8),(2.30,'swish',-10),
 (4.02,'twinkle',-9),(5.18,'powerdown',-15,1.1),
 (8.38,'swish',-9),(10.22,'flicker',-9,1.3),
 (10.82,'swish',-11),(13.04,'powerdown',-11,1.6),
 (14.28,'swish',-12),(17.04,'kids',-11),
 (19.88,'whoosh',-11),(21.20,'powerdown',-14,1.2),(23.06,'swish',-13),
 (25.80,'swish',-11),(26.30,'bell',-7),
 (27.30,'riser',-15),(28.30,'footsteps',-7),(29.70,'buzz',-18),
 (30.60,'swish',-11),(31.34,'footsteps',-10,0.9),
 (32.60,'run',-6,1.7),(34.40,'swish',-14),
 (36.82,'swish',-11),(37.98,'sparkle',-5),(37.96,'whoosh',-17),
 (39.92,'whoosh',-10),(40.40,'clink',-6,1.2),
 (42.90,'buzz',-11),(43.38,'buzz',-13),(43.86,'buzz',-16),
 (44.18,'whoosh',-6),(44.88,'impact',-15),
 (47.00,'riser',-9),(48.46,'smash',0),(48.46,'impact',-3),
 (50.44,'whoosh',-8),(50.90,'fireworks',-8),(51.40,'fireworks',-6,None,1.0),(51.90,'fireworks',-9,None,0.85),
 (52.10,'sparkle',-12),(52.50,'twinkle',-12),
 (53.66,'poof',-5),(55.26,'sparkle',-10),(56.80,'twinkle',-12),
 (59.40,'swish',-9),(60.46,'whoosh',-11),
 (62.94,'twinkle',-6),(63.72,'sparkle',-6),(64.30,'twinkle',-9,None,0.9),
]
X = np.zeros((N, 2), np.float32)
for c in cues:
    t, k, g = c[:3]; ln = c[3] if len(c) > 3 else None; rate = c[4] if len(c) > 4 else 1.0
    place(X, k, t, g, ln, rate=rate)

# voice envelope for ducking
env = np.abs(V).mean(1); w = int(0.15 * SR); env = np.convolve(env, np.ones(w) / w, 'same')
duck = 1 - 0.3 * np.clip(env / (env.max() * 0.2), 0, 1); X *= duck[:, None]

def lufs(buf):
    raw = os.path.join(TMP, 'm.f32'); buf.astype(np.float32).tofile(raw)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True)
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r.stderr)[-1])

Lv = lufs(V); Lx = lufs(X)
X *= db((Lv - 12.5) - Lx)                       # SFX bus ~12.5 LU under the voice
M = load('bg_music_temporex_numbers.mp3')[:N]
if len(M) < N: M = np.concatenate([M, np.zeros((N - len(M), 2), np.float32)])
Lm = lufs(M); M *= db((Lv - 13.5) - Lm)         # music bed ~13.5 LU under the voice
fi = int(0.25 * SR); M[:fi] *= np.linspace(0, 1, fi)[:, None]
fo = int(1.4 * SR); M[-fo:] *= np.linspace(1, 0, fo)[:, None]
M *= (1 - 0.32 * np.clip(env / (env.max() * 0.2), 0, 1))[:, None]   # ~3 dB dip while he talks

mix = V + X + M
raw = os.path.join(TMP, 'final.f32'); mix.astype(np.float32).tofile(raw)
Lmix = lufs(mix); g = -14.0 - Lmix
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw, '-af',
                f'volume={g:.2f}dB,alimiter=limit=0.84:attack=2:release=50:level=disabled',
                '-ar', '48000', '-c:a', 'pcm_s16le', 'Light_FINAL_mix.wav'], check=True)
print('voice', Lv, 'sfx', Lx, 'music', Lm, 'mix', Lmix, 'gain', g)

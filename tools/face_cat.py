"""r24: Gneef face catalogue. python tools/face_cat.py <out.jpg> [only_names]
FACES: name -> (video_id_dir, frame, x0, y0, x1, y1) with the box as 0-1 fractions of the frame (720x1280 grabs).
Crops are square-padded to C px and labelled with the expression name (the name face.js uses for it)."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(here, '..', 'refs', 'gneef_video')
J, N, S2, D6, A9 = 'J0OQXSo1chk_0-150@1', 'NY5Ma2qKmzM_0-150@1', '2SHj45bP9nk_0-75@1', '6GQ8fmJCd_Q_0-75@1', 'a9F3W62BZF8_0-75@1'
FACES = {
    'shock':      (J, 38, 0.05, 0.2, 0.95, 0.75),
    'squeeze':    (J, 39, 0.15, 0.25, 0.95, 0.75),
    'smug':       (J, 51, 0.15, 0.25, 0.85, 0.6),
    'scream':     (J, 123, 0.1, 0.2, 0.95, 0.7),
    'o':          (J, 136, 0.1, 0.2, 0.9, 0.7),
    'o_red':      (N, 96, 0.1, 0.35, 0.8, 0.8),
    'tired':      (N, 63, 0.2, 0.35, 0.8, 0.7),
    'frown':      (N, 121, 0.15, 0.3, 0.85, 0.7),
    'oldman_o':   (J, 140, 0.25, 0.2, 0.85, 0.55),
    'scared':     (N, 89, 0.15, 0.25, 0.85, 0.65),
    'cry':        (S2, 55, 0.2, 0.3, 0.8, 0.6),
    'squint_sad': (S2, 58, 0.05, 0.25, 0.95, 0.75),
    'O_big':      (S2, 59, 0.05, 0.25, 0.95, 0.75),
    'pout':       (S2, 57, 0.15, 0.3, 0.85, 0.65),
    'grumpy':     (S2, 65, 0.25, 0.4, 0.75, 0.6),
    'worried':    (D6, 36, 0.05, 0.15, 0.95, 0.6),
    'annoyed':    (D6, 40, 0.05, 0.15, 0.95, 0.6),
    'mom_shock':  (D6, 43, 0.1, 0.15, 0.9, 0.6),
    'angry_cry':  (D6, 47, 0.05, 0.2, 0.95, 0.65),
    'blank':      (D6, 59, 0.0, 0.2, 0.9, 0.65),
    'gasp':       (D6, 61, 0.05, 0.2, 0.95, 0.65),
    'fury':       (D6, 63, 0.0, 0.2, 0.95, 0.65),
    'terror':     (D6, 64, 0.1, 0.25, 0.95, 0.65),
    'grimace':    (D6, 73, 0.1, 0.2, 0.95, 0.65),
    'beam':       (A9, 33, 0.15, 0.2, 0.9, 0.55),
    'sweat_fear': (A9, 15, 0.15, 0.2, 0.9, 0.55),
    'nervous':    (A9, 28, 0.15, 0.2, 0.85, 0.55),
    'sad_old':    (A9, 50, 0.15, 0.25, 0.85, 0.6),
    'blush':      (A9, 61, 0.2, 0.3, 0.8, 0.6),
    'aghast':     (A9, 67, 0.15, 0.25, 0.9, 0.6),
}
if __name__ == '__main__':
    only = sys.argv[2].split(',') if len(sys.argv) > 2 else list(FACES)
    C, cols, lab = 300, 6, 28
    try: font = ImageFont.truetype('bahnschrift.ttf', 22)
    except OSError: font = ImageFont.load_default()
    rows = (len(only) + cols - 1) // cols
    out = Image.new('RGB', (cols * (C + 4), rows * (C + lab + 4)), (0, 0, 0)); d = ImageDraw.Draw(out)
    for i, n in enumerate(only):
        v, f, x0, y0, x1, y1 = FACES[n]
        im = Image.open(os.path.join(R, v, f'f{f:04d}.jpg')).convert('RGB'); w, h = im.size
        c = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))); k = min(C / c.width, C / c.height)
        c = c.resize((int(c.width * k), int(c.height * k)), Image.LANCZOS)
        x, y = (i % cols) * (C + 4), (i // cols) * (C + lab + 4)
        out.paste(c, (x + (C - c.width) // 2, y + lab + (C - c.height) // 2)); d.text((x + 4, y + 3), f'{i + 1}. {n}', font=font, fill=(255, 220, 0))
    out.save(sys.argv[1], quality=90); print(sys.argv[1], out.size)

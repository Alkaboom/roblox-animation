"""Draw Gneef-style face layers as transparent PNGs (eyes and mouths are separate decals so they combine freely).

Style rules (from refs/gneef_vs_ours_faces.jpg and gneef_character_breakdown.md):
- eyes: solid black ovals, no highlight, set low and close; emotion is carried by the eye SHAPE
  (angled cuts, shut arcs, big round, spirals), brows rare and thin
- mouths: small and thick; dark purple/red interior with top teeth on big open shapes
Output: studio/textures/eyes_<name>.png and mouth_<name>.png (512x512, decal space = head front)
"""
import math, os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "studio", "textures")
os.makedirs(OUT, exist_ok=True)
S = 512           # final size
K = 4             # supersample
N = S * K
BLACK = (12, 10, 12, 255)
INSIDE = (70, 18, 40, 255)      # dark purple-red mouth interior
TONGUE = (200, 60, 70, 255)
WHITE = (250, 250, 250, 255)

# layout in 0..1 decal space
EY = 0.50            # eye centre height
EX = (0.385, 0.615)  # eye centres
EW, EH = 0.043, 0.085  # eye half-width / half-height
MY = 0.70            # mouth centre height


def P(x, y):
    return (x * N, y * N)


def new():
    return Image.new("RGBA", (N, N), (0, 0, 0, 0))


def save(img, name):
    img.resize((S, S), Image.LANCZOS).save(os.path.join(OUT, name + ".png"))


def oval(d, cx, cy, w, h, fill=BLACK):
    d.ellipse([P(cx - w, cy - h), P(cx + w, cy + h)], fill=fill)


def cut(img, poly):
    """erase a polygon (0..1 coords) from the layer"""
    m = Image.new("L", (N, N), 0)
    ImageDraw.Draw(m).polygon([P(*p) for p in poly], fill=255)
    clear = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    img.paste(clear, (0, 0), m)


def arc(d, cx, cy, rx, ry, a0, a1, width, fill=BLACK):
    """thick arc with round caps; angles in degrees, 0 = right, 90 = down (PIL convention)"""
    pts = []
    steps = 40
    for i in range(steps + 1):
        a = math.radians(a0 + (a1 - a0) * i / steps)
        pts.append(P(cx + rx * math.cos(a), cy + ry * math.sin(a)))
    w = int(width * N)
    d.line(pts, fill=fill, width=w, joint="curve")
    for p in (pts[0], pts[-1]):
        d.ellipse([p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2], fill=fill)


def line(d, pts, width, fill=BLACK):
    w = int(width * N)
    q = [P(*p) for p in pts]
    d.line(q, fill=fill, width=w, joint="curve")
    for p in (q[0], q[-1]):
        d.ellipse([p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2], fill=fill)


# ---------------- eyes ----------------
def eyes_basic(scale=1.0, dy=0.0, dx=0.0):
    img = new(); d = ImageDraw.Draw(img)
    for x in EX:
        oval(d, x + dx, EY + dy, EW * scale, EH * scale)
    return img


def eyes_cut(slope_in, slope_out, depth):
    """cut the top of each eye with a slanted line. slope_* = height of the cut line at inner/outer edge
    measured down from the eye top, in eye-heights"""
    img = eyes_basic();
    for side, x in ((-1, EX[0]), (1, EX[1])):
        top = EY - EH
        inner_x = x - side * EW * 1.6
        outer_x = x + side * EW * 1.6
        yi = top + slope_in * EH * 2 * depth
        yo = top + slope_out * EH * 2 * depth
        cut(img, [(inner_x, yi), (outer_x, yo), (outer_x, top - 0.1), (inner_x, top - 0.1)])
    return img


def eyes_shut_happy():
    img = new(); d = ImageDraw.Draw(img)
    for x in EX:
        arc(d, x, EY + 0.03, EW * 1.2, EH * 0.7, 200, 340, 0.02)
    return img


def eyes_shut_line():  # blink
    img = new(); d = ImageDraw.Draw(img)
    for x in EX:
        line(d, [(x - EW * 1.1, EY + 0.01), (x + EW * 1.1, EY + 0.01)], 0.018)
    return img


def eyes_wince():  # > <
    img = new(); d = ImageDraw.Draw(img)
    l, r = EX
    line(d, [(l - EW, EY - EH * 0.6), (l + EW * 1.1, EY), (l - EW, EY + EH * 0.6)], 0.02)
    line(d, [(r + EW, EY - EH * 0.6), (r - EW * 1.1, EY), (r + EW, EY + EH * 0.6)], 0.02)
    return img


def eyes_one_shut():
    img = new(); d = ImageDraw.Draw(img)
    oval(d, EX[1], EY, EW, EH)
    line(d, [(EX[0] - EW * 1.1, EY + 0.005), (EX[0] + EW * 1.1, EY - 0.01)], 0.02)
    return img


def eyes_dizzy():
    img = new(); d = ImageDraw.Draw(img)
    for x in EX:
        pts = []
        for i in range(120):
            t = i / 119 * 3 * math.pi * 2
            r = 0.006 + 0.0075 * t / (2 * math.pi)
            pts.append((x + r * math.cos(t), EY + r * math.sin(t) * 1.2))
        line(d, pts, 0.012)
    return img


def eyes_brows_worried():
    img = eyes_cut(0.0, 0.45, 1.0)
    d = ImageDraw.Draw(img)
    for side, x in ((-1, EX[0]), (1, EX[1])):
        arc(d, x - side * 0.005, EY - EH - 0.045, EW * 1.4, 0.02, 200 if side < 0 else 340 - 0, 340 if side < 0 else 200, 0.008)
    return img


EYES = {
    "neutral": lambda: eyes_basic(),
    "small": lambda: eyes_basic(0.8),
    "shock": lambda: eyes_basic(1.45),
    "worried": lambda: eyes_cut(0.0, 0.42, 1.0),     # outer top cut away -> inner ends high
    "sad": lambda: eyes_cut(0.05, 0.55, 1.0),
    "angry": lambda: eyes_cut(0.45, 0.0, 1.0),       # inner top cut away -> frown
    "unimpressed": lambda: eyes_cut(0.42, 0.42, 1.0),
    "happy": eyes_shut_happy,
    "blink": eyes_shut_line,
    "wince": eyes_wince,
    "oneshut": eyes_one_shut,
    "dizzy": eyes_dizzy,
    "look_left": lambda: eyes_basic(dx=-0.02),
    "look_right": lambda: eyes_basic(dx=0.02),
    "look_up": lambda: eyes_basic(dy=-0.02),
    "worried_brows": eyes_brows_worried,
}


# ---------------- mouths ----------------
def mouth_o(size=1.0):
    img = new(); d = ImageDraw.Draw(img)
    oval(d, 0.5, MY, 0.022 * size, 0.026 * size)
    return img


def mouth_o_open():
    img = new(); d = ImageDraw.Draw(img)
    oval(d, 0.5, MY, 0.034, 0.042)
    oval(d, 0.5, MY + 0.004, 0.022, 0.028, fill=INSIDE)
    return img


def mouth_frown():
    img = new(); d = ImageDraw.Draw(img)
    arc(d, 0.5, MY + 0.035, 0.065, 0.045, 200, 340, 0.02)
    return img


def mouth_smile():
    img = new(); d = ImageDraw.Draw(img)
    arc(d, 0.5, MY - 0.035, 0.07, 0.045, 20, 160, 0.02)
    return img


def mouth_flat():
    img = new(); d = ImageDraw.Draw(img)
    line(d, [(0.46, MY), (0.54, MY)], 0.018)
    return img


def d_shape(d, top, bottom, half_w, round_up=False):
    """D mouth: flat top, round bottom (or flipped)"""
    if not round_up:
        d.pieslice([P(0.5 - half_w, top - (bottom - top)), P(0.5 + half_w, bottom)], 0, 180, fill=BLACK)
    else:
        d.pieslice([P(0.5 - half_w, top), P(0.5 + half_w, bottom + (bottom - top))], 180, 360, fill=BLACK)


def mouth_grin():
    img = new(); d = ImageDraw.Draw(img)
    top, bot, hw = MY - 0.02, MY + 0.05, 0.085
    d_shape(d, top, bot, hw)
    inner = new(); di = ImageDraw.Draw(inner)
    di.pieslice([P(0.5 - hw + 0.012, top - (bot - top) + 0.012), P(0.5 + hw - 0.012, bot - 0.012)], 0, 180, fill=INSIDE)
    img.alpha_composite(inner)
    d = ImageDraw.Draw(img)
    d.rectangle([P(0.5 - hw + 0.014, top + 0.004), P(0.5 + hw - 0.014, top + 0.024)], fill=WHITE)
    return img


def mouth_shout():
    img = new(); d = ImageDraw.Draw(img)
    top, bot, hw = MY - 0.035, MY + 0.06, 0.07
    d.ellipse([P(0.5 - hw, top), P(0.5 + hw, bot)], fill=BLACK)
    d.ellipse([P(0.5 - hw + 0.012, top + 0.012), P(0.5 + hw - 0.012, bot - 0.012)], fill=INSIDE)
    # top teeth band clipped to the inner ellipse
    teeth = new(); dt = ImageDraw.Draw(teeth)
    dt.rectangle([P(0.4, top), P(0.6, top + 0.032)], fill=WHITE)
    m = Image.new("L", (N, N), 0)
    ImageDraw.Draw(m).ellipse([P(0.5 - hw + 0.012, top + 0.012), P(0.5 + hw - 0.012, bot - 0.012)], fill=255)
    img.paste(teeth, (0, 0), Image.composite(teeth.split()[3], Image.new("L", (N, N), 0), m))
    # tongue
    tg = new(); ImageDraw.Draw(tg).ellipse([P(0.47, bot - 0.035), P(0.53 + 0.02, bot - 0.005)], fill=TONGUE)
    img.paste(tg, (0, 0), Image.composite(tg.split()[3], Image.new("L", (N, N), 0), m))
    return img


def mouth_sad_open():
    img = new(); d = ImageDraw.Draw(img)
    top, bot, hw = MY - 0.01, MY + 0.05, 0.06
    d_shape(d, top, bot, hw, round_up=True)
    inner = new(); ImageDraw.Draw(inner).pieslice([P(0.5 - hw + 0.012, top + 0.012), P(0.5 + hw - 0.012, bot + (bot - top) - 0.012)], 180, 360, fill=INSIDE)
    img.alpha_composite(inner)
    return img


def mouth_gritted():
    img = new(); d = ImageDraw.Draw(img)
    x0, x1, y0, y1 = 0.42, 0.58, MY - 0.022, MY + 0.022
    d.rounded_rectangle([P(x0, y0), P(x1, y1)], radius=int(0.018 * N), fill=BLACK)
    d.rounded_rectangle([P(x0 + 0.008, y0 + 0.008), P(x1 - 0.008, y1 - 0.008)], radius=int(0.01 * N), fill=WHITE)
    pts = []
    for i in range(9):
        pts.append((x0 + 0.012 + i * (x1 - x0 - 0.024) / 8, MY + (0.006 if i % 2 else -0.006)))
    line(d, pts, 0.006)
    return img


def mouth_wavy():
    img = new(); d = ImageDraw.Draw(img)
    pts = [(0.44 + i * 0.015, MY + (0.008 if i % 2 else -0.008)) for i in range(9)]
    line(d, pts, 0.014)
    return img


MOUTHS = {
    "o": lambda: mouth_o(),
    "o_small": lambda: mouth_o(0.7),
    "o_open": mouth_o_open,
    "frown": mouth_frown,
    "smile": mouth_smile,
    "flat": mouth_flat,
    "grin": mouth_grin,
    "shout": mouth_shout,
    "sad_open": mouth_sad_open,
    "gritted": mouth_gritted,
    "wavy": mouth_wavy,
}

if __name__ == "__main__":
    for k, f in EYES.items():
        save(f(), "eyes_" + k)
    for k, f in MOUTHS.items():
        save(f(), "mouth_" + k)
    # preview sheet on a skin-coloured square
    names = [("eyes_" + k) for k in EYES] + [("mouth_" + k) for k in MOUTHS]
    cols = 9
    T = 128
    sheet = Image.new("RGBA", (cols * T, ((len(names) + cols - 1) // cols) * T), (236, 150, 92, 255))
    for i, n in enumerate(names):
        im = Image.open(os.path.join(OUT, n + ".png")).resize((T, T), Image.LANCZOS)
        sheet.alpha_composite(im, ((i % cols) * T, (i // cols) * T))
    sheet.convert("RGB").save(os.path.join(OUT, "..", "face_preview.jpg"), quality=90)
    print("ok", len(names))

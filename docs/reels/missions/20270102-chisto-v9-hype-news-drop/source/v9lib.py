#!/usr/bin/env python3
"""CHISTO. v9 HYPE-NEWS-DROP — shared helpers.

Stolen-with-love techniques:
- metric-based word tiles + per-word pop-in with accent cross-fade
  (pattern from github.com/Manuel0516/animated-figures, scripts/gen_subtitles.py)
- 3-plane parallax BG/MID/FG layering (pattern from our v8.1 recook)
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
from pathlib import Path
import math, random
import numpy as np

SRC = Path('/home/z/my-project/work/v8/v8zip/chisto_v8_package/source/assets')
OUT = Path('/home/z/my-project/work/v9/output')
FONT_HYPE = '/home/z/my-project/work/v9/oswald.ttf'
FONT_UTIL = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'

W, H, FPS = 1080, 1920, 30
DUR = 23.80
LIME = (222, 255, 1)
WHITE = (246, 247, 239)
RED = (214, 32, 32)
DARK = (7, 11, 6)

BEAT = 60.0 / 129.2          # 0.464396 s
def b(n): return n * BEAT

# ---------------------------------------------------------------- audio/grid
CUTS = [0.0, b(6), b(12), b(18), b(24), b(32), b(37), b(39), b(41), b(43), b(46)]
SCENE_NAMES = ['breaking', 'talks', 'homefront', 'tenant', 'hold',
               'hero', 'insects', 'rodents', 'sanitation', 'payoff', 'cta']
PUNCHES = [b(30), b(32), b(37), b(39), b(41), b(46)]
SHAKES = [(b(32), 16.0), (b(33.5), 7.0), (b(35), 6.0), (b(46), 9.0)]

# ---------------------------------------------------------------- assets
_PLATES = {}
def plate(name):
    if name not in _PLATES:
        im = Image.open(SRC / name).convert('RGBA')
        base = Image.new('RGBA', im.size, (7, 11, 6, 255))
        base.alpha_composite(im)          # kill garbage RGB under alpha holes
        _PLATES[name] = base
    return _PLATES[name]

def oswald(size):
    f = ImageFont.truetype(FONT_HYPE, size)
    try:
        f.set_variation_by_name('Bold')
    except Exception:
        pass
    return f

def util(size):
    return ImageFont.truetype(FONT_UTIL, size)

# ---------------------------------------------------------------- math/ease
def clamp01(x): return max(0.0, min(1.0, x))
def smooth(x): return clamp01(x) * clamp01(x) * (3 - 2 * clamp01(x))
def progress(t, a, z): return clamp01((t - a) / (z - a)) if z > a else 1.0

# ---------------------------------------------------------------- BG plane
def cover(img, w, h):
    iw, ih = img.size
    s = max(w / iw, h / ih)
    im = img.resize((max(1, round(iw * s)), max(1, round(ih * s))), Image.Resampling.LANCZOS)
    x = (im.width - w) // 2; y = (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

def make_bg(p, zoom=1.34, dark=0.40, sat=0.85, blur=26):
    m = 150
    buf = cover(p.convert('RGB'), round((W + 2 * m) * zoom / 1.34),
                round((H + 2 * m) * zoom / 1.34))
    small = buf.resize((buf.width // 2, buf.height // 2), Image.Resampling.BILINEAR)
    small = small.filter(ImageFilter.GaussianBlur(blur))
    buf = small.resize(buf.size, Image.Resampling.BILINEAR)
    buf = ImageEnhance.Color(buf).enhance(sat)
    buf = ImageEnhance.Brightness(buf).enhance(dark)
    return buf, m

# ---------------------------------------------------------------- MID cards
def feather_mask(w, h, radius=52, feather=60):
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), radius=radius, fill=255)
    return m.filter(ImageFilter.GaussianBlur(feather))

def make_card(p, win, card_w, cx, cy, buffer_scale=1.20, glow=False,
              bright=1.0, sat=1.0):
    x0, y0, x1, y1 = win
    crop = p.crop((round(p.width * x0), round(p.height * y0),
                   round(p.width * x1), round(p.height * y1)))
    if bright != 1.0 or sat != 1.0:
        crop = ImageEnhance.Color(crop).enhance(sat)
        crop = ImageEnhance.Brightness(crop).enhance(bright)
    ar = crop.height / crop.width
    bw = round(card_w * buffer_scale); bh = round(bw * ar)
    buf = crop.resize((bw, bh), Image.Resampling.LANCZOS).convert('RGBA')
    buf.putalpha(feather_mask(bw, bh, 64, 70))
    if glow:
        g = Image.new('RGBA', (bw + 90, bh + 90), (0, 0, 0, 0))
        ImageDraw.Draw(g).rounded_rectangle((45, 45, bw + 44, bh + 44),
                                            radius=95, fill=(190, 255, 30, 110))
        g.putalpha(g.getchannel('A').filter(ImageFilter.GaussianBlur(48)))
        base = Image.new('RGBA', g.size, (0, 0, 0, 0))
        base.alpha_composite(g); base.alpha_composite(buf, (45, 45))
        buf = base
        card_w = round(card_w * (bw + 90) / bw); ar = buf.height / buf.width
    sh = Image.new('RGBA', buf.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 150), (0, 0, buf.width, buf.height), buf.getchannel('A'))
    sh = sh.filter(ImageFilter.GaussianBlur(34))
    base = Image.new('RGBA', (buf.width, buf.height + 56), (0, 0, 0, 0))
    base.alpha_composite(sh, (0, 34)); base.alpha_composite(buf, (0, 0))
    buf = base
    return {'buf': buf, 'w': card_w, 'h': round(card_w * buf.height / buf.width),
            'cx': cx, 'cy': cy}

def card_frame(card, e, drift_x=0.0, drift_y=0.0):
    z = 1.0 + 0.12 * e
    bw, bh = card['buf'].size
    cw, ch = round(bw / z), round(bh / z)
    x0 = clamp01(0.5 + drift_x) * (bw - cw); y0 = clamp01(0.5 + drift_y) * (bh - ch)
    win = card['buf'].crop((round(x0), round(y0), round(x0) + cw, round(y0) + ch))
    return win.resize((card['w'], card['h']), Image.Resampling.BICUBIC)

def paste_card(canvas, card, frame, scale=1.0, alpha=1.0):
    fr = frame
    if scale != 1.0:
        nw, nh = max(1, round(fr.width * scale)), max(1, round(fr.height * scale))
        fr = fr.resize((nw, nh), Image.Resampling.BICUBIC)
    if alpha < 1.0:
        fr = fr.copy()
        fr.putalpha(fr.getchannel('A').point(lambda q: int(q * alpha)))
    canvas.alpha_composite(fr, (round(card['cx'] - fr.width / 2),
                                round(card['cy'] - fr.height / 2)))
    return canvas

# ---------------------------------------------------------------- circle crop
def make_circle(p, win, r, ring=True):
    x0, y0, x1, y1 = win
    crop = p.crop((round(p.width * x0), round(p.height * y0),
                   round(p.width * x1), round(p.height * y1))).convert('RGB')
    s = min(crop.size)
    crop = cover(crop, s, s).resize((2 * r, 2 * r), Image.Resampling.LANCZOS)
    mask = Image.new('L', (2 * r, 2 * r), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, 2 * r - 1, 2 * r - 1), fill=255)
    im = Image.new('RGBA', (2 * r, 2 * r), (0, 0, 0, 0))
    im.paste(crop, (0, 0), mask)
    sh = Image.new('RGBA', (2 * r + 40, 2 * r + 40), (0, 0, 0, 0))
    sil = Image.new('RGBA', im.size, (0, 0, 0, 0))
    sil.paste((0, 0, 0, 160), (0, 0, im.width, im.height), im.getchannel('A'))
    sh.alpha_composite(sil.filter(ImageFilter.GaussianBlur(18)), (20, 20))
    sh.alpha_composite(im, (20, 20))
    out = sh
    if ring:
        d = ImageDraw.Draw(out)
        cc = 20 + r
        d.ellipse((cc - r - 3, cc - r - 3, cc + r + 3, cc + r + 3),
                  outline=(255, 255, 255, 210), width=5)
        d.ellipse((cc - r - 12, cc - r - 12, cc + r + 12, cc + r + 12),
                  outline=LIME + (255,), width=8)
    return out

# ---------------------------------------------------------------- polaroid
def make_polaroid(p, win, w, rot=5, caption=None):
    x0, y0, x1, y1 = win
    crop = p.crop((round(p.width * x0), round(p.height * y0),
                   round(p.width * x1), round(p.height * y1))).convert('RGB')
    cw = round(w); ch = round(cw * crop.height / crop.width)
    photo = crop.resize((cw, ch), Image.Resampling.LANCZOS)
    pad = round(w * 0.055); cap_h = round(w * 0.14)
    card = Image.new('RGBA', (cw + 2 * pad, ch + pad + cap_h), (250, 249, 244, 255))
    card.paste(photo, (pad, pad))
    if caption:
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
                               round(w * 0.085))
        d = ImageDraw.Draw(card)
        tw = d.textbbox((0, 0), caption, font=f)[2]
        d.text(((card.width - tw) // 2, ch + pad // 2), caption, font=f,
               fill=(30, 30, 30, 255))
    # tape strip
    tape = Image.new('RGBA', (round(w * 0.42), round(w * 0.10)), (222, 255, 1, 150))
    tmask = Image.new('L', tape.size, 0)
    ImageDraw.Draw(tmask).rounded_rectangle((0, 0, tape.width - 1, tape.height - 1),
                                            radius=8, fill=200)
    tape.putalpha(tmask)
    card.alpha_composite(tape.rotate(8, expand=True,
                                     resample=Image.Resampling.BICUBIC),
                         (round(card.width * 0.5 - tape.width * 0.5), -round(w * 0.03)))
    sh = Image.new('RGBA', card.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 150), (0, 0, card.width, card.height), card.getchannel('A'))
    sh = sh.filter(ImageFilter.GaussianBlur(16))
    out = Image.new('RGBA', (card.width + 30, card.height + 30), (0, 0, 0, 0))
    out.alpha_composite(sh, (14, 16)); out.alpha_composite(card, (0, 0))
    return out.rotate(rot, expand=True, resample=Image.Resampling.BICUBIC)

# ---------------------------------------------------------------- word tiles
def render_tile(word, font, stroke, fill):
    ascent, descent = font.getmetrics()
    width = int(math.ceil(font.getlength(word))) + 2 * stroke + 14
    height = ascent + descent + 2 * stroke + 14
    tile = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    d.text((stroke + 7, stroke + 7 + 6), word, font=font, fill=(0, 0, 0, 220),
           stroke_width=stroke, stroke_fill=(0, 0, 0, 210), anchor='la')
    d.text((stroke + 7, stroke + 7), word, font=font, fill=fill,
           stroke_width=stroke, stroke_fill=(0, 0, 0, 255), anchor='la')
    return tile

def tile_scaled(tile, scale, alpha):
    w = max(int(round(tile.width * scale)), 1)
    h = max(int(round(tile.height * scale)), 1)
    out = tile.resize((w, h), Image.Resampling.BICUBIC)
    if alpha < 1.0:
        out.putalpha(out.getchannel('A').point(lambda a: int(a * alpha)))
    return out

class Caption:
    """Word-by-word pop caption. Layout fixed up front; reveal times staggered."""
    def __init__(self, text, cx, y, size, fill=WHITE, accent=LIME,
                 max_w=930, line_gap=18, stroke=7):
        font = oswald(size)
        words = text.split()
        space = font.getlength(' ')
        widths = [font.getlength(w) for w in words]
        lines, cur, cw = [], [], 0.0
        for i, w in enumerate(words):
            extra = widths[i] + (space if cur else 0)
            if cur and cw + extra > max_w:
                lines.append(cur); cur, cw = [i], widths[i]
            else:
                cur.append(i); cw += extra
        if cur:
            lines.append(cur)
        ascent, descent = font.getmetrics()
        lh = ascent + descent + line_gap
        self.words = []
        for li, line in enumerate(lines):
            lw = sum(widths[i] for i in line) + space * (len(line) - 1)
            x = cx - lw / 2
            yy = y + li * lh
            for i in line:
                self.words.append({
                    'tile': render_tile(words[i], font, stroke, fill),
                    'acc': render_tile(words[i], font, stroke, accent),
                    'x': x - stroke - 7, 'y': yy - stroke - 7, 'reveal': 0.0})
                x += widths[i] + space

    def set_reveals(self, t0, delay=0.10, step=0.085):
        for i, w in enumerate(self.words):
            w['reveal'] = t0 + delay + i * step

    def draw(self, canvas, t):
        for w in self.words:
            p = smooth((t - w['reveal']) / 0.16)
            if p <= 0:
                continue
            sc = 0.72 + 0.28 * p
            tile = tile_scaled(w['tile'], sc, p)
            cx = w['x'] + w['tile'].width / 2
            cy = w['y'] + w['tile'].height / 2
            canvas.alpha_composite(tile, (round(cx - tile.width / 2),
                                          round(cy - tile.height / 2)))
            if p < 1.0:
                a = tile_scaled(w['acc'], sc, (1.0 - p) * 0.9)
                canvas.alpha_composite(a, (round(cx - a.width / 2),
                                           round(cy - a.height / 2)))

# ---------------------------------------------------------------- chips
def make_chip(label, size=52, fg=DARK, bg=LIME, border=(255, 255, 255, 255),
              rot=4):
    f = oswald(size)
    d0 = ImageDraw.Draw(Image.new('RGBA', (10, 10)))
    box = d0.textbbox((0, 0), label, font=f, stroke_width=2)
    tw, th = box[2] - box[0], box[3] - box[1]
    pad = round(size * 0.42)
    im = Image.new('RGBA', (tw + 2 * pad, th + 2 * pad), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=14, fill=bg)
    if border:
        d.rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=14,
                            outline=border, width=5)
    d.text((pad - box[0], pad - box[1]), label, font=f, fill=fg)
    sh = Image.new('RGBA', (im.width + 26, im.height + 26), (0, 0, 0, 0))
    sh.paste((0, 0, 0, 140), (0, 0, im.width, im.height), im.getchannel('A'))
    sh = sh.filter(ImageFilter.GaussianBlur(10))
    out = Image.new('RGBA', sh.size, (0, 0, 0, 0))
    out.alpha_composite(sh, (6, 10)); out.alpha_composite(im, (0, 0))
    if rot:
        out = out.rotate(rot, expand=True, resample=Image.Resampling.BICUBIC)
    return out

def pop_paste(canvas, im, x, y, p):
    """Pop-in paste: scale 1.28 -> 1.0 with smooth ease, alpha ramp."""
    if p <= 0:
        return
    e = smooth(p)
    sc = 1.28 - 0.28 * e
    w = max(1, round(im.width * sc)); h = max(1, round(im.height * sc))
    fr = im.resize((w, h), Image.Resampling.BICUBIC)
    if e < 1.0:
        fr.putalpha(fr.getchannel('A').point(lambda q: int(q * (0.35 + 0.65 * e))))
    canvas.alpha_composite(fr, (round(x - w / 2), round(y - h / 2)))

# ---------------------------------------------------------------- ticker
def make_ticker(text, size=34, color=None):
    color = color or LIME
    f = util(size)
    unit = text + '   \u2022   '
    d0 = ImageDraw.Draw(Image.new('RGBA', (10, 10)))
    uw = d0.textbbox((0, 0), unit, font=f)[2]
    strip = Image.new('RGBA', (uw * 3, size * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(strip)
    for k in range(3):
        d.text((k * uw, size * 0.28), unit, font=f, fill=color)
    return {'im': strip, 'h': size * 2}

def draw_ticker(canvas, tk, t, y, speed=150, band_alpha=185):
    band = Image.new('RGBA', (W, tk['h']), (4, 7, 3, band_alpha))
    canvas.alpha_composite(band, (0, y))
    strip = tk['im']
    x = -int((t * speed) % strip.width)
    canvas.alpha_composite(strip.crop((0, 0, min(strip.width, W - x), strip.height)),
                           (max(0, x), y))
    x2 = x + strip.width
    if x2 < W:
        canvas.alpha_composite(strip.crop((0, 0, min(strip.width, W - x2), strip.height)),
                               (max(0, x2), y))

# ---------------------------------------------------------------- lower third
def make_lower_third(box_label, band_label, y):
    out = Image.new('RGBA', (W, 170), (0, 0, 0, 0))
    d0 = ImageDraw.Draw(Image.new('RGBA', (10, 10)))
    f_box = oswald(56)
    bb = d0.textbbox((0, 0), box_label, font=f_box, stroke_width=2)
    bw = bb[2] - bb[0] + 64
    # auto-fit band type so box + band never overflow the frame
    bsize = 60
    while bsize > 30:
        f_band = oswald(bsize)
        bb2 = d0.textbbox((0, 0), band_label, font=f_band, stroke_width=2)
        bw2 = bb2[2] - bb2[0] + 76
        if 84 + bw + 10 + bw2 <= W - 44:
            break
        bsize -= 2
    f_band = oswald(bsize)
    bb2 = d0.textbbox((0, 0), band_label, font=f_band, stroke_width=2)
    bw2 = bb2[2] - bb2[0] + 76
    d = ImageDraw.Draw(out)
    d.rectangle((84, 20, 84 + bw, 20 + 84), fill=RED + (255,))
    d.text((84 + 32 - bb[0], 20 + 42 - (bb[1] + bb[3]) // 2), box_label,
           font=f_box, fill=WHITE)
    d.rectangle((84 + bw + 10, 20, 84 + bw + 10 + bw2, 20 + 84), fill=LIME + (255,))
    d.text((84 + bw + 42 - bb2[0], 20 + 42 - (bb2[1] + bb2[3]) // 2), band_label,
           font=f_band, fill=DARK)
    return out, y

# ---------------------------------------------------------------- finish FX
def vignette_table(strength=0.46):
    yy, xx = np.mgrid[0:H, 0:W]
    nx = (xx - W / 2) / (W / 2); ny = (yy - H / 2) / (H / 2)
    r = np.sqrt(nx * nx + ny * ny)
    v = np.clip(1 - strength * np.clip((r - .30) / .9, 0, 1) ** 1.55, .40, 1)
    return v.astype(np.float32)[:, :, None]

VIGN = vignette_table()
GRAINS = []
rng0 = np.random.default_rng(117)
for _ in range(10):
    GRAINS.append(rng0.integers(-3, 4, (H, W, 1), dtype=np.int16))

def finish(base_rgb, t, local_flash=0.0, particles=True):
    im = base_rgb
    if particles:
        d = ImageDraw.Draw(im, 'RGBA')
        for i in range(30):
            x = (i * 173 + int(t * 42 * (1 + i % 3))) % W
            y = (i * 277 - int(t * 66 * (1 + i % 4))) % H
            r = 1 + (i % 3)
            a = int(18 + 22 * (.5 + .5 * math.sin(t * 2 + i)))
            d.ellipse((x - r, y - r, x + r, y + r), fill=(205, 255, 35, a))
    if local_flash > 0:
        ov = Image.new('RGBA', (W, H), (225, 255, 140, int(180 * local_flash)))
        im = Image.alpha_composite(im.convert('RGBA'), ov)
    arr = np.asarray(im.convert('RGB')).astype(np.int16)
    arr = np.clip(arr * VIGN + GRAINS[int(t * FPS) % 10], 0, 255).astype(np.uint8)
    return Image.fromarray(arr)

def shake_offset(t):
    """Camera shake after accent hits: decaying random offset (deterministic)."""
    dx = dy = 0
    for t0, amp in SHAKES:
        if t0 <= t < t0 + 0.28:
            k = 1.0 - (t - t0) / 0.28
            rnd = random.Random(round(t * FPS))
            dx += int(rnd.uniform(-amp, amp) * k)
            dy += int(rnd.uniform(-amp, amp) * k)
    return dx, dy

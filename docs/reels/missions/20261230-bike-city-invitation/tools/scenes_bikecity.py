#!/usr/bin/env python3
"""scenes_bikecity.py — BIKE CITY NEW YEAR INVITATION reel (1080x1920@30).

Acts (all boundaries ON the 120 BPM beat grid, beat=0.5s):
  a1 0.0-3.0  WELCOME   «BIKE CITY ПРИВЕТСТВУЕТ ВАС!» + star + «МОЖЕТ, ПРИЕДЕШЬ?» bubble
  a2 3.0-7.0  INVITATION «ПРИГЛАШАЮ ВАС НА НОВЫЙ ГОД» + guitar occlusion + helmet sweep
  a3 7.0-11.0 DATE+PROOF  hero photo + «31 ДЕКАБРЯ · ПОЛНОЧЬ» + stage + vinyl
  a4 11.0-14.0 ENERGY    3 fast venue cuts: ОТДОХНУТЬ / ОТОРВАТЬСЯ / КОНЕЧНО ЖЕ
  a5 14.0-17.0 CHALLENGE host 21-rock «ДРУГИЕ КЛУБЫ?» «А ТЫ?» + disco
  a6 17.0-20.0 REVEAL    host 19-smile «НОВЫЙ ГОД В BIKE CITY.» + date chip + star
  a7 20.0-23.0 CTA       QR card t.me/oneBikePlsBot/bikecity «ПРОВЕРЬ САМ.»
  a8 23.0-27.0 AFTER     notification dramatization «СКАЖИ: Я ЕДУ.» + fade

Palette: BG #0b0b0b, off-white #f7f3ed, hot red #f04438. No lime.
Captions: JetBrains 54px chips y=1735 (auto-shrink to fit 980px).
VO replicas are mixed in a separate audio pass; renderer is video-only.
"""
import os, sys, subprocess, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WK = os.path.join(ROOT, "work", "bikecity")
ASSETS = os.path.join(ROOT, "assets")
OUT = os.path.join(WK, "clips")
os.makedirs(OUT, exist_ok=True)

W, H, FPS = 1080, 1920, 30
BG = (11, 11, 11)
OFF = (247, 243, 237)
RED = (240, 68, 56)
DIMG = (158, 160, 154)

F_OSW = os.path.join(WK, "fonts", "Oswald.ttf")
F_JB = os.path.join(WK, "fonts", "JetBrainsMono-ExtraBold.ttf")
F_JBR = os.path.join(WK, "fonts", "JetBrainsMono-Regular.ttf")

# ── easing ────────────────────────────────────────────────────────────
def clamp01(x): return max(0.0, min(1.0, x))
def ease_out(x):
    x = clamp01(x)
    return 1 - (1 - x) ** 3
def motion(t, t0, t1):
    return ease_out((t - t0) / max(1e-6, (t1 - t0)))
def pulse(t, period=2.0):
    return 0.5 + 0.5 * math.sin(2 * math.pi * t / period)

_cache = {}
def grain_plates(n=10, strength=7):
    key = ("grain", n, strength)
    if key not in _cache:
        rng = np.random.default_rng(7)
        plates = [np.repeat(rng.normal(0, strength, (H // 2, W)).astype(np.float32), 2, axis=0)
                  for _ in range(n)]
        _cache[key] = plates
    return _cache[key]

def vignette_mask():
    key = ("vig",)
    if key not in _cache:
        yy, xx = np.mgrid[0:H, 0:W]
        nx = (xx / W - 0.5) * 2
        ny = (yy / H - 0.5) * 2
        r = np.sqrt(nx ** 2 * 0.8 + ny ** 2)
        m = np.clip(1 - 0.30 * np.clip(r - 0.55, 0, None) ** 1.6, 0, 1)
        _cache[key] = m.astype(np.float32)
    return _cache[key]

def glow_field(color, radius=420, strength=0.5, cx=540, cy=1250):
    key = ("glow", color, radius, strength, cx, cy)
    if key not in _cache:
        yy, xx = np.mgrid[0:H, 0:W]
        r = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / radius
        a = np.clip(1 - r, 0, 1) ** 2 * strength
        layer = np.zeros((H, W, 4), np.float32)
        layer[..., 0] = color[0]; layer[..., 1] = color[1]; layer[..., 2] = color[2]
        layer[..., 3] = a * 255
        _cache[key] = layer
    return _cache[key]

def composite(base_rgb, layer_rgba):
    if layer_rgba.shape[2] == 3:
        return layer_rgba
    a = layer_rgba[..., 3:4] / 255.0
    return base_rgb * (1 - a) + layer_rgba[..., :3] * a

def font_osw(size):
    f = ImageFont.truetype(F_OSW, size)
    f.set_variation_by_axes([700])
    return f

def font_jb(size, regular=False):
    return ImageFont.truetype(F_JBR if regular else F_JB, size)

def type_layer(lines, size, color, x_center, y_top, tracking=0, line_gap=1.04):
    key = ("type", tuple(lines), size, color, x_center, y_top, tracking, line_gap)
    if key not in _cache:
        f = font_osw(size)
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        y = y_top
        for ln in lines:
            txt = ln.upper()
            if tracking:
                widths = [d.textlength(ch, font=f) + tracking for ch in txt]
                total = sum(widths) - tracking
                x = x_center - total / 2
                for ch, wd in zip(txt, widths):
                    d.text((x, y), ch, font=f, fill=color + (255,))
                    x += wd
            else:
                tw = d.textlength(txt, font=f)
                d.text((x_center - tw / 2, y), txt, font=f, fill=color + (255,))
            bb = f.getbbox("Ag")
            y += int((bb[3] - bb[1]) * line_gap) + 10
        _cache[key] = np.array(img, dtype=np.float32)
    return _cache[key]

def fit_size(text, target_w, lo=54, hi=280):
    probe = Image.new("RGBA", (10, 10)); d = ImageDraw.Draw(probe)
    s = hi
    while s > lo:
        if d.textlength(text.upper(), font=font_osw(s)) <= target_w:
            return s
        s -= 4
    return lo

def chip_layer(text, x_center=540, y_center=1735, size=54):
    text = text.upper()
    probe = Image.new("RGBA", (10, 10)); d = ImageDraw.Draw(probe)
    while size > 34:
        f = font_jb(size)
        if d.textlength(text, font=f) <= 980 - 52:
            break
        size -= 2
    f = font_jb(size)
    tw = d.textlength(text, font=f)
    bb = f.getbbox("Ag")
    th = bb[3] - bb[1]
    wbox = int(tw + 52); hbox = int(th + 26)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    x0 = int(x_center - wbox / 2); y0 = int(y_center - hbox / 2)
    dr.rounded_rectangle([x0, y0, x0 + wbox, y0 + hbox], radius=12, fill=(22, 24, 20, 235))
    dr.text((x0 + 26, y0 + 13 - bb[1]), text, font=f, fill=OFF + (255,))
    return np.array(img, dtype=np.float32)

def cutout(kind, name, height, x_center, y_bottom):
    key = ("cut", kind, name, height)
    if key in _cache:
        arr = _cache[key]
    else:
        path = os.path.join(ASSETS, "heads" if kind == "host" else "atlas", name + ".png")
        src = Image.open(path)
        a = np.array(src)[..., 3]
        ys, xs = np.where(a > 8)
        src = src.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
        nh = height
        nw = max(1, int(nh * src.width / src.height))
        arr = np.array(src.resize((nw, nh), Image.LANCZOS), dtype=np.float32)
        _cache[key] = arr
    h2, w2 = arr.shape[:2]
    full = np.zeros((H, W, 4), np.float32)
    x0 = int(x_center - w2 / 2); y0 = int(y_bottom - h2)
    sx0 = max(0, -x0); sy0 = max(0, -y0)
    dx0 = max(0, x0); dy0 = max(0, y0)
    cw = min(w2 - sx0, W - dx0); ch = min(h2 - sy0, H - dy0)
    if cw <= 0 or ch <= 0:
        return full
    full[dy0:dy0 + ch, dx0:dx0 + cw] = arr[sy0:sy0 + ch, sx0:sx0 + cw]
    return full

def host(name, height, x_center, y_bottom):
    return cutout("host", name, height, x_center, y_bottom)

def item(name, height, x_center, y_bottom):
    return cutout("item", name, height, x_center, y_bottom)

def photo_cover(name, focus_y=0.5, zoom=1.0):
    key = ("photo", name, focus_y, zoom)
    if key not in _cache:
        im = Image.open(os.path.join(ASSETS, "venue", name + ".webp")).convert("RGB")
        sw, sh = im.size
        scale = max(W / sw, H / sh) * zoom
        nw, nh = int(sw * scale + 0.5), int(sh * scale + 0.5)
        im = im.resize((nw, nh), Image.LANCZOS)
        x0 = (nw - W) // 2
        y0 = int((nh - H) * focus_y)
        _cache[key] = np.array(im.crop((x0, y0, x0 + W, y0 + H)), dtype=np.float32)
    return _cache[key]

def photo_band(name, zoom=1.1):
    """center-x-cropped vertical band (W x nh, nh > H) for cheap pan windows"""
    key = ("band", name, zoom)
    if key not in _cache:
        im = Image.open(os.path.join(ASSETS, "venue", name + ".webp")).convert("RGB")
        sw, sh = im.size
        scale = max(W / sw, H / sh) * zoom
        nw, nh = int(sw * scale + 0.5), int(sh * scale + 0.5)
        im = im.resize((nw, nh), Image.LANCZOS)
        x0 = (nw - W) // 2
        _cache[key] = np.array(im.crop((x0, 0, x0 + W, nh)), dtype=np.float32)
    return _cache[key]

def band_window(band, y_off):
    y = max(0, min(int(y_off), band.shape[0] - H))
    return band[y:y + H]

GP2 = None
VIG = None
def grade_pass(img, t):
    """apply signature grain + vignette over a composed frame"""
    global GP2, VIG
    if GP2 is None:
        GP2 = grain_plates()
        VIG = vignette_mask()
    return img * VIG[..., None] + GP2[int(t * FPS) % len(GP2)][..., None]

def shift_layer(layer, dx, dy):
    if dx == 0 and dy == 0:
        return layer
    out = np.zeros_like(layer)
    h, w = layer.shape[:2]
    ix, iy = int(round(dx)), int(round(dy))
    ys0, ys1 = max(0, iy), min(h, h + iy)
    xs0, xs1 = max(0, ix), min(w, w + ix)
    yd0, yd1 = max(0, -iy), min(h, h - iy)
    xd0, xd1 = max(0, -ix), min(w, w - ix)
    out[yd0:yd1, xd0:xd1] = layer[ys0:ys1, xs0:xs1]
    return out

def apply_alpha(layer, factor):
    out = layer.copy()
    out[..., 3] *= clamp01(factor)
    return out

def wipe_up(layer, p, feather=6):
    if p >= 1:
        return layer
    out = layer.copy()
    h = layer.shape[0]
    edge = int(p * h)
    rr = np.arange(h, dtype=np.float32)[:, None]
    a = np.clip((edge - rr) / feather + 1, 0, 1)
    out[..., 3] *= a
    return out

def bubble(text, x_center, y_center, size=44, typing=False):
    """telegram-style bubble (custom graphic). typing=True hides text."""
    key = ("bub", text, x_center, y_center, size)
    if key not in _cache:
        f = font_jb(size, regular=True)
        probe = Image.new("RGBA", (10, 10)); d = ImageDraw.Draw(probe)
        tw = d.textlength(text, font=f)
        bb = f.getbbox("Ag"); th = bb[3] - bb[1]
        wbox = int(tw + 92); hbox = int(th + 40)
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        dr = ImageDraw.Draw(img)
        x0 = int(x_center - wbox / 2); y0 = int(y_center - hbox / 2)
        dr.rounded_rectangle([x0, y0, x0 + wbox, y0 + hbox], radius=22,
                             fill=(30, 32, 28, 244), outline=(64, 66, 60, 255), width=2)
        dr.polygon([(x0 + 34, y0 + hbox - 2), (x0 + 12, y0 + hbox + 22), (x0 + 58, y0 + hbox - 2)],
                   fill=(30, 32, 28, 244))
        dr.ellipse([x0 + 22, y0 + hbox // 2 - 11, x0 + 44, y0 + hbox // 2 + 11], fill=RED + (255,))
        dr.text((x0 + 58, y0 + 20 - bb[1]), text, font=f, fill=OFF + (255,))
        # typing-only variant: erase bright text pixels
        bright = (np.array(img)[..., :3].mean(-1) > 150)
        typ = np.array(img, dtype=np.float32)
        typ[..., 3] = np.where(bright, 0, typ[..., 3])
        _cache[key] = (np.array(img, dtype=np.float32), typ)
    full, typ = _cache[key]
    return typ if typing else full

def qr_layer(url, box_px=400, cx=540, cy=560):
    key = ("qr", url, box_px, cx, cy)
    if key not in _cache:
        import qrcode
        qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=2, box_size=10)
        qr.add_data(url)
        qr.make(fit=True)
        img = qr.make_image(fill_color=(11, 11, 11), back_color=(247, 243, 237)).convert("RGB")
        img = img.resize((box_px, box_px), Image.NEAREST)
        full = np.zeros((H, W, 4), np.float32)
        full[cy - box_px // 2:cy - box_px // 2 + box_px,
             cx - box_px // 2:cx - box_px // 2 + box_px] = np.dstack(
            [np.array(img, np.float32), np.full((box_px, box_px), 255, np.float32)])
        _cache[key] = full
    return _cache[key]

class FrameWriter:
    def __init__(self, name):
        self.out = os.path.join(OUT, f"{name}.mp4")
        self.proc = subprocess.Popen(
            ["ffmpeg", "-y", "-v", "error", "-nostdin",
             "-f", "rawvideo", "-pix_fmt", "rgb24",
             "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
             "-c:v", "libx264", "-preset", "medium", "-crf", "16",
             "-pix_fmt", "yuv420p", "-profile:v", "high",
             "-color_range", "tv", "-colorspace", "bt709",
             "-color_primaries", "bt709", "-color_trc", "bt709",
             self.out], stdin=subprocess.PIPE)
        self.i = 0

    def push(self, rgb):
        self.proc.stdin.write(np.clip(rgb, 0, 255).astype(np.uint8).tobytes())
        self.i += 1

    def finish(self):
        self.proc.stdin.close()
        self.proc.wait()
        print("clip ok:", self.out, f"({self.i} frames)")

# ── frame base ───────────────────────────────────────────────────────
GP = None
def base_plate(t):
    global GP
    if GP is None:
        GP = grain_plates()
    plate = np.zeros((H, W, 3), np.float32)
    plate[..., 0] = BG[0]; plate[..., 1] = BG[1]; plate[..., 2] = BG[2]
    plate += GP[int(t * FPS) % len(GP)][..., None]
    plate *= vignette_mask()[..., None]
    return plate

def cap(chips, t):
    """subtitle chip by (text, t0, t1); slide-up in, quick out"""
    for text, t0, t1 in chips:
        if t0 <= t < t1:
            c = chip_layer(text)
            inn = motion(t, t0, t0 + 0.22)
            outg = 1.0 - clamp01((t - (t1 - 0.15)) / 0.15)
            c = shift_layer(c, 0, int(26 * (1 - inn)))
            c = apply_alpha(c, min(inn, outg))
            return c
    return None

# ══════════════════════════════════════════════════════════════════════
# ACTS
# ══════════════════════════════════════════════════════════════════════
DUR = {"a1": 3.0, "a2": 4.0, "a3": 4.0, "a4": 3.0, "a5": 3.0,
       "a6": 3.0, "a7": 3.0, "a8": 4.0}
ACT_START = {"a1": 0.0, "a2": 3.0, "a3": 7.0, "a4": 11.0,
             "a5": 14.0, "a6": 17.0, "a7": 20.0, "a8": 23.0}

def act_a1(t):
    """WELCOME 0-3.0: star flicker, BIKE CITY slam, bubble question, host 09 in."""
    img = base_plate(t)
    # red glow behind star
    gs = 0.30 + 0.12 * pulse(t, 1.6)
    if t > 0.3:
        img = composite(img, glow_field(RED, radius=520, strength=gs, cx=330, cy=930))
    # neon star: strike flicker 0.12-0.45
    flick = 0.0
    if t >= 0.12:
        flick = 1.0 if not (0.20 < t < 0.26 or 0.33 < t < 0.37) else 0.25
        flick *= motion(t, 0.12, 0.55)
    if flick > 0:
        st = item("13-star", 560, 330 + math.sin(t * 1.1) * 6, 1200)
        img = composite(img, apply_alpha(st, flick))
    # giant BIKE CITY slam
    p = motion(t, 0.28, 0.62)
    if p > 0:
        ty = type_layer(["BIKE CITY"], fit_size("BIKE CITY", 920), OFF, 540, 430)
        img = composite(img, apply_alpha(shift_layer(ty, 0, int(-46 * (1 - p))), p))
        sub = type_layer(["НОВОГОДНИЙ РОК"], 64, OFF, 540, 706)
        img = composite(img, apply_alpha(sub, motion(t, 0.5, 0.85)))
    # bubble «МОЖЕТ, ПРИЕДЕШЬ?» typing then text
    if t >= 1.15:
        b = bubble("МОЖЕТ, ПРИЕДЕШЬ?", 760, 300, typing=(t < 1.62))
        img = composite(img, apply_alpha(b, motion(t, 1.15, 1.35)))
    # host 09-speaking slides up from bottom-right
    hp = motion(t, 1.6, 2.3)
    if hp > 0:
        h = host("09-speaking", 780, 800, 1940 + int(-60 * (1 - hp)))
        img = composite(img, apply_alpha(h, hp))
    c = cap([("BIKE CITY ПРИВЕТСТВУЕТ ВАС!", 0.15, 2.5)], t)
    if c is not None:
        img = composite(img, c)
    return img

def act_a2(t):
    """INVITATION 3-7: giant invite type, guitar occlusion, helmet sweep."""
    lt = t - 3.0
    img = base_plate(t)
    img = composite(img, glow_field(RED, radius=560, strength=0.16, cx=540, cy=760))
    # giant type two lines
    p1 = motion(lt, 0.10, 0.45)
    if p1 > 0:
        ty = type_layer(["ПРИГЛАШАЮ ВАС"], fit_size("ПРИГЛАШАЮ ВАС", 950), OFF, 540, 520)
        img = composite(img, apply_alpha(shift_layer(ty, 0, int(-40 * (1 - p1))), p1))
    p2 = motion(lt, 0.60, 0.95)
    if p2 > 0:
        ty = type_layer(["НА НОВЫЙ ГОД"], fit_size("НА НОВЫЙ ГОД", 950), RED, 540, 668)
        img = composite(img, apply_alpha(shift_layer(ty, 0, int(-40 * (1 - p2))), p2))
    # host 09 continues (left-center, calmer)
    hp = motion(lt, 0.0, 0.4)
    img = composite(img, apply_alpha(host("09-speaking", 700, 300, 1980), hp))
    # guitar foreground occludes type bottom (parallax)
    gp = motion(lt, 1.4, 2.0)
    if gp > 0:
        g = item("01-guitar", 700, 820, 1560)
        img = composite(img, apply_alpha(shift_layer(g, int(-14 * (1 - gp)), 0), gp))
    # helmet sweep 2.5-3.6 (5.5-6.6 abs)
    if 2.5 <= lt <= 3.7:
        sw = (lt - 2.5) / 1.2
        hx = 1250 - sw * 1310
        img = composite(img, item("02-helmet", 430, hx, 1080))
    c = cap([("Я, DJ ОРУЖЕВ, ПРИГЛАШАЮ ВАС", 0.15, 2.0),
             ("НА НОВЫЙ ГОД К НАМ В BIKE CITY", 2.0, 3.95)], lt)
    if c is not None:
        img = composite(img, c)
    return img

def act_a3(t):
    """DATE+PROOF 7-11: hero photo, 31 ДЕКАБРЯ · ПОЛНОЧЬ plate, stage cut, vinyl."""
    lt = t - 7.0
    img = base_plate(t)
    band = photo_band("hero", 1.1)
    win = band_window(band, 40 * clamp01(lt / 4.0)) * 0.88
    if lt >= 2.2:  # 9.2 stage cut
        band2 = photo_band("stage", 1.08)
        k = clamp01((lt - 2.2) / 0.15)
        win2 = band_window(band2, 30 + 10 * clamp01((lt - 2.2) / 1.8)) * 0.9
        win = win * (1 - k) + win2 * k
    img = composite(img, np.dstack([win, np.ones((H, W, 1), np.float32) * 255]))
    # date plate red
    p = motion(lt, 0.4, 0.8)
    if p > 0:
        card = np.zeros((H, W, 4), np.float32)
        y0, y1 = 560, 780
        x0, x1 = 90, 990
        card[y0:y1, x0:x1, 0] = RED[0]; card[y0:y1, x0:x1, 1] = RED[1]; card[y0:y1, x0:x1, 2] = RED[2]
        card[y0:y1, x0:x1, 3] = 255
        img = composite(img, apply_alpha(shift_layer(card, 0, int(50 * (1 - p))), p))
        d1 = type_layer(["31 ДЕКАБРЯ"], fit_size("31 ДЕКАБРЯ", 800, hi=170), (255, 255, 255), 540, 590)
        img = composite(img, apply_alpha(shift_layer(d1, 0, int(50 * (1 - p))), p))
        d2 = type_layer(["· ПОЛНОЧЬ ·"], 56, (255, 255, 255), 540, 706)
        img = composite(img, apply_alpha(shift_layer(d2, 0, int(50 * (1 - p))), p))
    # «ЗАЖЕЧЬ ВМЕСТЕ С НАМИ.» on photo
    p2 = motion(lt, 1.6, 2.0)
    if p2 > 0:
        z = type_layer(["ЗАЖЕЧЬ ВМЕСТЕ С НАМИ."], fit_size("ЗАЖЕЧЬ ВМЕСТЕ С НАМИ.", 920), OFF, 540, 1130)
        img = composite(img, apply_alpha(shift_layer(z, 0, int(-30 * (1 - p2))), p2))
    # vinyl foreground bottom-left
    vp = motion(lt, 1.8, 2.4)
    if vp > 0:
        v = item("10-vinyl", 520, 200, 1850)
        img = composite(img, apply_alpha(shift_layer(v, int(-300 * (1 - vp)), 0), vp))
    c = cap([("ТРИДЦАТЬ ПЕРВОГО ЧИСЛА", 0.15, 1.6),
             ("ЗАЖЕЧЬ ВМЕСТЕ С НАМИ.", 1.6, 3.95)], lt)
    if c is not None:
        img = composite(img, c)
    return grade_pass(img, t)

VENUE_CUTS = [("bar", "ОТДОХНУТЬ.", 0.0), ("crowd", "ОТОРВАТЬСЯ.", 1.0), ("stage", "КОНЕЧНО ЖЕ!", 2.0)]

def act_a4(t):
    """ENERGY 11-14: three fast venue cuts on beats, fg mic/stool/disco-entry."""
    lt = t - 11.0
    if lt < 0:
        lt = 0.0
    img = base_plate(t)
    idx = min(2, int(lt / 1.0))
    name, word, off = VENUE_CUTS[idx]
    ph = photo_cover(name, focus_y=0.5, zoom=1.06) * 0.88
    img = composite(img, np.dstack([ph, np.ones((H, W, 1), np.float32) * 255]))
    wp = motion(lt, off + 0.05, off + 0.4)
    if wp > 0:
        wt = type_layer([word], fit_size(word, 900), OFF, 540, 500)
        img = composite(img, apply_alpha(shift_layer(wt, 0, int(-36 * (1 - wp))), wp))
    if idx == 0:
        mp = motion(lt, 0.2, 0.6)
        img = composite(img, apply_alpha(item("05-mic", 600, 820, 1400), mp))
    elif idx == 1:
        sp = motion(lt, 1.2, 1.6)
        img = composite(img, apply_alpha(item("07-stool", 560, 230, 1330), sp))
    else:
        dp = motion(lt, 2.4, 2.9)
        if dp > 0:  # disco enters, continues in a5
            img = composite(img, apply_alpha(item("12-disco", 460, 880, 940), dp))
    c = cap([("ОТДОХНУТЬ. ОТОРВАТЬСЯ.", 0.15, 2.35),
             ("ПОЧУВСТВОВАТЬ ДРАЙВ.", 2.65, 3.6)], lt)
    if c is not None:
        img = composite(img, c)
    return grade_pass(img, t)

def act_a5(t):
    """CHALLENGE 14-17: host 21-rock, ДРУГИЕ КЛУБЫ? / А ТЫ? stamp, disco."""
    lt = t - 14.0
    img = base_plate(t)
    img = composite(img, glow_field(RED, radius=620, strength=0.14, cx=540, cy=900))
    hp = motion(lt, 0.1, 0.7)
    if hp > 0:
        img = composite(img, apply_alpha(host("21-rock", 900, 520, 1800), hp))
    if lt >= 0.4:  # disco continues from a4
        img = composite(img, apply_alpha(item("12-disco", 460, 880 + math.sin(lt * 1.4) * 14, 940),
                                         motion(lt, 0.0, 0.3)))
    p1 = motion(lt, 0.7, 1.05)
    if p1 > 0:
        ty = type_layer(["ДРУГИЕ КЛУБЫ?"], fit_size("ДРУГИЕ КЛУБЫ?", 930), OFF, 540, 380)
        img = composite(img, apply_alpha(shift_layer(ty, 0, int(-36 * (1 - p1))), p1))
    p2 = motion(lt, 1.9, 2.25)
    if p2 > 0:
        ty = type_layer(["ПОБЫВАЛИ ТАМ?"], fit_size("ПОБЫВАЛИ ТАМ?", 860), RED, 540, 520)
        img = composite(img, apply_alpha(shift_layer(ty, 0, int(-36 * (1 - p2))), p2))
    # А ТЫ? stamp 16.3+
    sp = motion(lt, 2.3, 2.55)
    if sp > 0:
        st = type_layer(["А ТЫ?"], 210, (255, 255, 255), 750, 1050)
        img = composite(img, apply_alpha(st, sp * 0.97))
    c = cap([("ВЫ ПОТУСИЛИ В ДРУГИХ КЛУБАХ?", 0.7, 1.9),
             ("ПОБЫВАЛИ ТАМ?", 1.9, 2.95)], lt)
    if c is not None:
        img = composite(img, c)
    return img

def act_a6(t):
    """REVEAL 17-20: flash, host 19-smile hero, НОВЫЙ ГОД В BIKE CITY, date chip."""
    lt = t - 17.0
    img = base_plate(t)
    ph = photo_cover("hero", focus_y=0.28, zoom=1.16) * 0.72  # different crop, darker
    img = composite(img, np.dstack([ph, np.ones((H, W, 1), np.float32) * 255]))
    img = composite(img, glow_field(RED, radius=640, strength=0.2, cx=540, cy=700))
    # white flash
    if lt < 0.12:
        img = img * (1 - (0.12 - lt) / 0.12 * 0.85) + 215 * (0.12 - lt) / 0.12 * 0.85
    hp = motion(lt, 0.2, 0.8)
    if hp > 0:
        img = composite(img, apply_alpha(wipe_up(host("19-smile", 980, 720, 1930), hp), hp))
    # ГОУ! punch stamp
    gp = motion(lt, 0.15, 0.4)
    if 0.15 <= lt <= 1.1:
        g = type_layer(["ГОУ!"], 260, RED, 340, 900)
        img = composite(img, apply_alpha(g, gp * (1 - clamp01((lt - 0.85) / 0.25))))
    p1 = motion(lt, 0.45, 0.8)
    if p1 > 0:
        ty = type_layer(["НОВЫЙ ГОД"], fit_size("НОВЫЙ ГОД", 880), OFF, 540, 400)
        img = composite(img, apply_alpha(shift_layer(ty, 0, int(-40 * (1 - p1))), p1))
    p2 = motion(lt, 0.95, 1.3)
    if p2 > 0:
        ty = type_layer(["В BIKE CITY."], fit_size("В BIKE CITY.", 880), RED, 540, 560)
        img = composite(img, apply_alpha(shift_layer(ty, 0, int(-40 * (1 - p2))), p2))
    # date chip repeat (essential info before CTA)
    dp = motion(lt, 1.4, 1.75)
    if dp > 0:
        card = np.zeros((H, W, 4), np.float32)
        y0, y1, x0, x1 = 1080, 1216, 120, 960
        card[y0:y1, x0:x1, 0] = RED[0]; card[y0:y1, x0:x1, 1] = RED[1]; card[y0:y1, x0:x1, 2] = RED[2]
        card[y0:y1, x0:x1, 3] = 242
        img = composite(img, apply_alpha(shift_layer(card, 0, int(36 * (1 - dp))), dp))
        d = type_layer(["31 ДЕКАБРЯ · ПОЛНОЧЬ"], fit_size("31 ДЕКАБРЯ · ПОЛНОЧЬ", 760, hi=84), (255, 255, 255), 540, 1112)
        img = composite(img, apply_alpha(shift_layer(d, 0, int(36 * (1 - dp))), dp))
    # star second use
    stp = motion(lt, 1.8, 2.3)
    if stp > 0:
        img = composite(img, apply_alpha(item("13-star", 300, 160, 780), stp))
    c = cap([("ГОУ К НАМ, ГОУ!", 0.15, 1.6)], lt)
    if c is not None:
        img = composite(img, c)
    return grade_pass(img, t)

CTA_URL = "https://t.me/oneBikePlsBot/bikecity"

def act_a7(t):
    """CTA 20-23: white QR card, ПРОВЕРЬ САМ., champagne + host 22 peek."""
    lt = t - 20.0
    img = base_plate(t)
    img = composite(img, glow_field(RED, radius=700, strength=0.12, cx=540, cy=900))
    # big title
    tp = motion(lt, 0.1, 0.45)
    if tp > 0:
        ty = type_layer(["ПРОВЕРЬ САМ."], fit_size("ПРОВЕРЬ САМ.", 900), OFF, 540, 330)
        img = composite(img, apply_alpha(shift_layer(ty, 0, int(-40 * (1 - tp))), tp))
    # white card
    cp = motion(lt, 0.3, 0.7)
    if cp > 0:
        card = np.zeros((H, W, 4), np.float32)
        y0, y1, x0, x1 = 520, 1520, 120, 960
        card[y0:y1, x0:x1, 0] = 247; card[y0:y1, x0:x1, 1] = 243; card[y0:y1, x0:x1, 2] = 237
        card[y0:y1, x0:x1, 3] = 255
        img = composite(img, apply_alpha(shift_layer(card, 0, int(60 * (1 - cp))), cp))
        img = composite(img, apply_alpha(qr_layer(CTA_URL, 400, 540, 810), cp))
        # short URL chip on card
        u = type_layer(["T.ME/ONEBIKEPLSBOT/BIKECITY"], 46, (11, 11, 11), 540, 1075)
        img = composite(img, apply_alpha(u, motion(lt, 0.9, 1.2)))
        # details lines
        det = type_layer(["АФИША И БИЛЕТЫ — В TELEGRAM"], 42, (60, 62, 58), 540, 1200)
        img = composite(img, apply_alpha(det, motion(lt, 1.1, 1.4)))
        dd = type_layer(["31 ДЕКАБРЯ · ПОЛНОЧЬ"], 52, (200, 40, 30), 540, 1310)
        img = composite(img, apply_alpha(dd, motion(lt, 1.25, 1.55)))
        addr = type_layer(["БОЛЬШАЯ ПОКРОВСКАЯ, 20"], 40, (96, 98, 94), 540, 1410)
        img = composite(img, apply_alpha(addr, motion(lt, 1.4, 1.7)))
    # champagne beside card bottom-right corner
    cp2 = motion(lt, 0.5, 1.1)
    if cp2 > 0:
        img = composite(img, apply_alpha(item("15-champagne", 380, 985, 1910), cp2))
    # host 22 peek bottom-left
    hp = motion(lt, 1.2, 1.8)
    if hp > 0:
        img = composite(img, apply_alpha(host("22-laugh", 460, 130, 1950), hp))
    return img

def act_a8(t):
    """AFTER 23-27: notification dramatization, vinyl, СКАЖИ: Я ЕДУ., fade out."""
    lt = t - 23.0
    img = base_plate(t)
    # notification bubble (dramatization)
    np_ = motion(lt, 0.2, 0.5)
    if np_ > 0:
        b = bubble("DJ Оружев: Что сказать?", 540, 300, typing=(lt < 0.75))
        img = composite(img, apply_alpha(b, np_))
        lab = type_layer(["ДРАМАТИЗАЦИЯ · ФРАГМЕНТ ГОЛОСОВОГО"], 30, DIMG, 540, 396)
        img = composite(img, apply_alpha(lab, motion(lt, 0.9, 1.2) * 0.9))
    # vinyl slow sway
    vp = motion(lt, 0.4, 1.0)
    if vp > 0:
        img = composite(img, apply_alpha(item("10-vinyl", 500, 250 + math.sin(lt * 0.9) * 10, 1560), vp))
    # СКАЖИ: / Я ЕДУ.
    p1 = motion(lt, 1.5, 1.85)
    if p1 > 0:
        ty = type_layer(["СКАЖИ:"], fit_size("СКАЖИ:", 800), OFF, 540, 640)
        img = composite(img, apply_alpha(shift_layer(ty, 0, int(-36 * (1 - p1))), p1))
    p2 = motion(lt, 1.85, 2.2)
    if p2 > 0:
        ty = type_layer(["Я ЕДУ."], fit_size("Я ЕДУ.", 800), RED, 540, 790)
        img = composite(img, apply_alpha(shift_layer(ty, 0, int(-36 * (1 - p2))), p2))
    # host 22-laugh
    hp = motion(lt, 0.8, 1.5)
    if hp > 0:
        img = composite(img, apply_alpha(host("22-laugh", 640, 800, 1830), hp))
    c = cap([("Я ПОИГРАЮ ДЛЯ ВАС ОТЛИЧНУЮ МУЗЫКУ!", 0.15, 1.9)], lt)
    if c is not None:
        img = composite(img, c)
    # provenance line
    if lt > 2.0:
        prov = type_layer(["ГОЛОС: DJ ОРУЖЕВ · PRIVATE CREATIVE TEST"], 30, DIMG, 540, 1836)
        img = composite(img, apply_alpha(prov, motion(lt, 2.0, 2.3) * 0.85))
    # fade to black 3.5-4.0
    if lt > 3.4:
        img *= clamp01(1 - (lt - 3.4) / 0.6)
    return img

ACTS = {"a1": act_a1, "a2": act_a2, "a3": act_a3, "a4": act_a4,
        "a5": act_a5, "a6": act_a6, "a7": act_a7, "a8": act_a8}

def main():
    act = sys.argv[1]
    assert act in ACTS, f"unknown act {act}"
    w = FrameWriter(act)
    n = int(DUR[act] * FPS)
    t0 = ACT_START[act]
    for i in range(n):
        w.push(ACTS[act](t0 + i / FPS))
    w.finish()

if __name__ == "__main__":
    main()

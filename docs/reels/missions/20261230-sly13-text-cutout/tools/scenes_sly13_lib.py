#!/usr/bin/env python3
"""scenes_sly13.py — scene builder for SLY13 TEXT-CUTOUT / AFTER-CREDITS LAB 002.

Renders each act as a self-contained 1080x1920@30 mp4 (yuv420p, tv range).
Signature feature: OCCLUDED GIANT TYPE — giant typography lives BETWEEN the
dark plate and the transparent foreground cutout (real occlusion), with
independent parallax (foreground 24-48px, type counter-motion 8-16px).

Layer stack per mission HANDOFF.md:
  1 dark brand plate #10110F + grain
  2 giant type (Oswald 700 condensed, #E1FF01 / white)
  3 RGBA foreground (verified-alpha cutout, laptop/hand)
  4 small front captions (JetBrains Mono)
  5 (CTA scene: clean QR card, no occlusion)

All act boundaries sit ON the 120 BPM grid (beat=0.5s):
  a1 0-3 | a2 3-6 | a3 6-10 | a4 10-16 | a5 16-20 | cta 20-23 | after 23-26
"""
import os, sys, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WK = os.path.join(ROOT, "work", "sly13")
OUT = os.path.join(WK, "clips")
os.makedirs(OUT, exist_ok=True)

W, H, FPS = 1080, 1920, 30
LIME = (225, 255, 1)
WHITE = (245, 248, 244)
PLATE = (16, 17, 15)
DIMG = (150, 152, 146)

F_OSW = os.path.join(WK, "fonts", "Oswald.ttf")
F_JB = os.path.join(WK, "fonts", "JetBrainsMono-ExtraBold.ttf")
F_JBR = os.path.join(WK, "fonts", "JetBrainsMono-Regular.ttf")


def font_osw(size):
    f = ImageFont.truetype(F_OSW, size)
    f.set_variation_by_axes([700])
    return f


def font_jb(size, regular=False):
    return ImageFont.truetype(F_JBR if regular else F_JB, size)


# ── easing ────────────────────────────────────────────────────────────
def clamp01(x): return max(0.0, min(1.0, x))


def ease_out(x):  # cubic
    x = clamp01(x)
    return 1 - (1 - x) ** 3


def motion(t, t0, t1):
    """progress 0..1 eased between t0..t1 seconds"""
    return ease_out((t - t0) / max(1e-6, (t1 - t0)))


# ── layer cache ───────────────────────────────────────────────────────
_cache = {}


def grain_plates(n=10, strength=9):
    key = ("grain", n)
    if key not in _cache:
        rng = np.random.default_rng(7)
        plates = []
        for _ in range(n):
            g = rng.normal(0, strength, (H // 2, W)).astype(np.float32)
            g = np.repeat(g, 2, axis=0)
            plates.append(g)
        _cache[key] = plates
    return _cache[key]


def vignette_mask():
    key = ("vig",)
    if key not in _cache:
        yy, xx = np.mgrid[0:H, 0:W]
        nx = (xx / W - 0.5) * 2
        ny = (yy / H - 0.5) * 2
        r = np.sqrt(nx ** 2 * 0.8 + ny ** 2)
        m = np.clip(1 - 0.32 * np.clip(r - 0.55, 0, None) ** 1.6, 0, 1)
        _cache[key] = m.astype(np.float32)
    return _cache[key]


def glow_field(color, radius=420, strength=0.5, cx=540, cy=1250):
    """radial lime glow as RGBA numpy layer"""
    key = ("glow", color, radius, strength, cx, cy)
    if key not in _cache:
        yy, xx = np.mgrid[0:H, 0:W]
        r = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / radius
        a = np.clip(1 - r, 0, 1) ** 2 * strength
        layer = np.zeros((H, W, 4), np.float32)
        layer[..., 0] = color[2]; layer[..., 1] = color[1]; layer[..., 2] = color[0]
        layer[..., 3] = a * 255
        _cache[key] = layer
    return _cache[key]


def composite(base_rgb, layer_rgba):
    """alpha-composite RGBA (or RGB = fully opaque plate) float layer over RGB base"""
    if layer_rgba.shape[2] == 3:
        return layer_rgba
    a = layer_rgba[..., 3:4] / 255.0
    return base_rgb * (1 - a) + layer_rgba[..., :3] * a


def type_layer(lines, size, color, x_center, y_top, tracking=0, line_gap=1.02,
               stroke=0, stroke_fill=(0, 0, 0), uppercase=True, mono=False):
    """Render text lines to one RGBA numpy layer (transparent bg)."""
    f = font_jb(size, regular=mono) if mono else font_osw(size)
    key = ("type", tuple(lines), size, color, x_center, y_top, tracking, line_gap, stroke, uppercase, mono)
    if key in _cache:
        return _cache[key]
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    y = y_top
    for ln in lines:
        txt = ln.upper() if uppercase else ln
        if tracking:
            widths = [d.textlength(ch, font=f) + tracking for ch in txt]
            total = sum(widths) - tracking
            x = x_center - total / 2
            for ch, wd in zip(txt, widths):
                d.text((x, y), ch, font=f, fill=color + (255,),
                       stroke_width=stroke, stroke_fill=stroke_fill + (255,))
                x += wd
        else:
            tw = d.textlength(txt, font=f)
            d.text((x_center - tw / 2, y), txt, font=f, fill=color + (255,),
                   stroke_width=stroke, stroke_fill=stroke_fill + (255,))
        bb = f.getbbox("Ag")
        y += int((bb[3] - bb[1]) * line_gap) + 8
    arr = np.array(img, dtype=np.float32)
    _cache[key] = arr
    return arr


def fit_size(text, target_w, lo=60, hi=260):
    """largest Oswald size whose rendered width <= target_w"""
    probe = Image.new("RGBA", (10, 10)); d = ImageDraw.Draw(probe)
    s = hi
    while s > lo:
        f = font_osw(s)
        if d.textlength(text, font=f) <= target_w:
            return s
        s -= 4
    return lo


def fg_layer(height, x_center, y_bottom, use_bbox=True):
    """verified-alpha cutout resized to `height`, positioned by bottom center.
    use_bbox: crop to alpha bounding box first (kills empty headroom so the
    laptop physically reaches the giant type -> real occlusion).
    Returns (layer RGBA float, w, h, x0, y0)."""
    key = ("fg", height, x_center, y_bottom, use_bbox)
    if key in _cache:
        return _cache[key]
    src = Image.open(os.path.join(WK, "fg_cutout.png"))
    if use_bbox:
        a = np.array(src)[..., 3]
        ys, xs = np.where(a > 8)
        src = src.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    ratio = src.width / src.height
    nh = height
    nw = int(nh * ratio)
    im = src.resize((nw, nh), Image.LANCZOS)
    arr = np.array(im, dtype=np.float32)
    x0 = int(x_center - nw / 2); y0 = y_bottom - nh
    full = np.zeros((H, W, 4), np.float32)
    sx0 = max(0, -x0); sy0 = max(0, -y0)
    dx0 = max(0, x0); dy0 = max(0, y0)
    cw = min(nw - sx0, W - dx0); ch = min(nh - sy0, H - dy0)
    full[dy0:dy0 + ch, dx0:dx0 + cw] = arr[sy0:sy0 + ch, sx0:sx0 + cw]
    _cache[key] = (full, nw, nh, x0, y0)
    return _cache[key]


def photo_cover(path, target_w, target_h, focus_y=0.5):
    """cover-crop a photo/UI screenshot to target box -> RGB float array"""
    key = ("photo", path, target_w, target_h, focus_y)
    if key in _cache:
        return _cache[key]
    im = Image.open(path).convert("RGB")
    sw, sh = im.size
    scale = max(target_w / sw, target_h / sh)
    nw, nh = int(sw * scale + 0.5), int(sh * scale + 0.5)
    im = im.resize((nw, nh), Image.LANCZOS)
    x0 = (nw - target_w) // 2
    y0 = int((nh - target_h) * focus_y)
    arr = np.array(im.crop((x0, y0, x0 + target_w, y0 + target_h)), dtype=np.float32)
    _cache[key] = arr
    return arr


def chip_layer(text, x_center, y_center, fg=WHITE, bg=(22, 24, 20), pad=(26, 12), size=34):
    key = ("chip", text, x_center, y_center, fg, bg, pad, size)
    if key in _cache:
        return _cache[key]
    f = font_jb(size)
    probe = Image.new("RGBA", (10, 10)); d = ImageDraw.Draw(probe)
    tw = d.textlength(text, font=f)
    bb = f.getbbox("Ag")
    th = bb[3] - bb[1]
    wbox = int(tw + pad[0] * 2); hbox = int(th + pad[1] * 2)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    x0 = int(x_center - wbox / 2); y0 = int(y_center - hbox / 2)
    d.rounded_rectangle([x0, y0, x0 + wbox, y0 + hbox], radius=10, fill=bg + (235,))
    d.text((x0 + pad[0], y0 + pad[1] - bb[1]), text, font=f, fill=fg + (255,))
    arr = np.array(img, dtype=np.float32)
    _cache[key] = arr
    return arr


# ── frame helpers ─────────────────────────────────────────────────────
def shift_layer(layer, dx, dy):
    """shift RGBA layer by dx,dy px (integer part; subpixel skipped — 30fps ok)"""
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
    """reveal layer rows top-down to `p` progress"""
    if p >= 1:
        return layer
    out = layer.copy()
    h = layer.shape[0]
    edge = int(p * h)
    rr = np.arange(h, dtype=np.float32)[:, None]
    a = np.clip((edge - rr) / feather + 1, 0, 1)
    out[..., 3] *= a
    return out


class FrameWriter:
    """rawvideo pipe -> ffmpeg (no PNG disk I/O)."""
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
        self.proc.stdin.write(
            np.clip(rgb, 0, 255).astype(np.uint8).tobytes())
        self.i += 1

    def finish(self, out_path=None):
        self.proc.stdin.close()
        self.proc.wait()
        print("clip ok:", self.out, f"({self.i} frames)")

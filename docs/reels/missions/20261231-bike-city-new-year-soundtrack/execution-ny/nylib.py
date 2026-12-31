#!/usr/bin/env python3
"""nylib.py — Bike City New Year Rock Night reel library.

Mission: 20261231-bike-city-new-year-soundtrack
Identity: charcoal/black plate, warm stage practicals, red accent #F04438,
hard white Oswald 700 type, JetBrains Mono chips, controlled grain.
13 segments, cut boundaries snapped to verified onsets (see cut_manifest.json).
"""
import os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = "/home/z/my-project/work/ny"
OUT = os.path.join(ROOT, "clips")
TRUTH = "/home/z/my-project/work/truth"
PLATES = os.path.join(ROOT, "plates")
os.makedirs(OUT, exist_ok=True)

W, H, FPS = 1080, 1920, 30
RED = (240, 68, 56)          # #F04438
WHITE = (245, 248, 244)
PLATE = (11, 11, 13)         # #0B0B0D charcoal
DIMW = (150, 152, 150)

F_OSW = os.path.join(PLATES, "Oswald.ttf")
F_JB = os.path.join(PLATES, "JetBrainsMono-ExtraBold.ttf")

POSTER = os.path.join(TRUTH, "poster_image_13.jpg")
INTRO = os.path.join(TRUTH, "media", "hero.webp")   # placeholder, real paths in render_ny


def font_osw(size):
    f = ImageFont.truetype(F_OSW, size)
    f.set_variation_by_axes([700])
    return f


def font_jb(size):
    return ImageFont.truetype(F_JB, size)


def clamp01(x): return max(0.0, min(1.0, x))


def ease_out(x):
    x = clamp01(x)
    return 1 - (1 - x) ** 3


def ease_in_out(x):
    x = clamp01(x)
    return x * x * (3 - 2 * x)


def motion(t, t0, t1, ease=ease_out):
    return ease((t - t0) / max(1e-6, (t1 - t0)))


# ── cached plates ─────────────────────────────────────────────────────
_cache = {}


def grain_plates(n=10, strength=8):
    key = ("grain", n, strength)
    if key not in _cache:
        rng = np.random.default_rng(11)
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
        m = np.clip(1 - 0.30 * np.clip(r - 0.55, 0, None) ** 1.6, 0, 1)
        _cache[key] = m.astype(np.float32)
    return _cache[key]


def glow_layer(color, radius, strength, cx, cy):
    """radial glow RGBA float layer. Unit glow cached by (color,radius,cx,cy);
    strength applied per call (prevents unbounded cache on varying strengths)."""
    key = ("glow", color, radius, cx, cy)
    if key not in _cache:
        yy, xx = np.mgrid[0:H, 0:W]
        r = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / radius
        a = np.clip(1 - r, 0, 1) ** 2
        layer = np.zeros((H, W, 4), np.float32)
        layer[..., 0] = color[0]; layer[..., 1] = color[1]; layer[..., 2] = color[2]
        layer[..., 3] = a * 255
        _cache[key] = layer
    if abs(strength - 1.0) < 1e-6:
        return _cache[key]
    out = _cache[key].copy()
    out[..., 3] *= clamp01(strength)
    return out


def scrim_band(y0, y1, power=0.62, floor=0.12):
    """vertical dark gradient band RGBA layer (for type readability)."""
    key = ("scrim", y0, y1, power, floor)
    if key not in _cache:
        a = np.zeros((H, W), np.float32)
        yy = np.arange(H, dtype=np.float32)
        up = np.clip((yy - y0) / max(1.0, (y1 - y0) * 0.45), 0, 1)
        dn = np.clip((y1 - yy) / max(1.0, (y1 - y0) * 0.45), 0, 1)
        a = np.minimum(up, dn) * power + floor * 0
        a = (np.minimum(up, dn) ** 0.8) * power
        layer = np.zeros((H, W, 4), np.float32)
        layer[..., 0] = 6; layer[..., 1] = 6; layer[..., 2] = 8
        layer[..., 3] = a[..., None] * 255
        _cache[key] = layer
    return _cache[key]


def composite(base_rgb, layer_rgba):
    if layer_rgba.shape[2] == 3:
        return layer_rgba
    a = layer_rgba[..., 3:4] / 255.0
    return base_rgb * (1 - a) + layer_rgba[..., :3] * a


def type_layer(lines, size, color, x_center, y_top, tracking=0, line_gap=1.04,
               uppercase=True):
    f = font_osw(size)
    key = ("type", tuple(lines), size, color, x_center, y_top, tracking, line_gap)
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
                d.text((x, y), ch, font=f, fill=color + (255,))
                x += wd
        else:
            tw = d.textlength(txt, font=f)
            d.text((x_center - tw / 2, y), txt, font=f, fill=color + (255,))
        bb = f.getbbox("Ag")
        y += int((bb[3] - bb[1]) * line_gap) + 10
    arr = np.array(img, dtype=np.float32)
    _cache[key] = arr
    return arr


def chip_layer(text, x_center, y_center, fg=WHITE, bg=(16, 16, 18), pad=(30, 14),
               size=36, outline=None):
    key = ("chip", text, x_center, y_center, fg, bg, pad, size, outline)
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
    d.rounded_rectangle([x0, y0, x0 + wbox, y0 + hbox], radius=10, fill=bg + (225,))
    if outline:
        d.rounded_rectangle([x0, y0, x0 + wbox, y0 + hbox], radius=10,
                            outline=outline + (255,), width=3)
    d.text((x0 + pad[0], y0 + pad[1] - bb[1]), text, font=f, fill=fg + (255,))
    arr = np.array(img, dtype=np.float32)
    _cache[key] = arr
    return arr


def fit_size(text, target_w, lo=48, hi=300):
    probe = Image.new("RGBA", (10, 10)); d = ImageDraw.Draw(probe)
    s = hi
    while s > lo:
        if d.textlength(text, font=font_osw(s)) <= target_w:
            return s
        s -= 4
    return lo


def scale_layer(layer, factor):
    """scale an RGBA float layer around canvas center (zoom for punch-ins)."""
    if abs(factor - 1.0) < 1e-3:
        return layer
    im = Image.fromarray(np.clip(layer, 0, 255).astype(np.uint8))
    nw, nh = int(W * factor), int(H * factor)
    im = im.resize((nw, nh), Image.BILINEAR)
    arr = np.array(im, dtype=np.float32)
    out = np.zeros_like(layer)
    x0 = (nw - W) // 2; y0 = (nh - H) // 2
    out = arr[y0:y0 + H, x0:x0 + W]
    return out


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


def wipe_down(layer, p, feather=8):
    """reveal rows top-down to progress p."""
    if p >= 1:
        return layer
    out = layer.copy()
    h = layer.shape[0]
    edge = int(p * h)
    rr = np.arange(h, dtype=np.float32)[:, None]
    a = np.clip((edge - rr) / feather + 1, 0, 1)
    out[..., 3] *= a
    return out


def cover_big(path, zoom_margin=1.25, focus_y=0.5):
    """cover-crop to canvas at extra zoom_margin for pan/zoom headroom.
    Returns float RGB array of size (H*m, W*m)."""
    key = ("big", path, zoom_margin, focus_y)
    if key not in _cache:
        im = Image.open(path).convert("RGB")
        sw, sh = im.size
        scale = max(W / sw, H / sh) * zoom_margin
        nw, nh = int(sw * scale + 0.5), int(sh * scale + 0.5)
        im = im.resize((nw, nh), Image.LANCZOS)
        _cache[key] = (np.asarray(im, dtype=np.float32), nw, nh)
    return _cache[key]


def crop_zoom(big, z, fx=0.5, fy=0.5):
    """crop window of size W/z x H/z from big array, centered at (fx,fy), resized to canvas."""
    arr, nw, nh = big
    cw, ch = int(W / z), int(H / z)
    x0 = int(clamp01(fx) * (nw - cw))
    y0 = int(clamp01(fy) * (nh - ch))
    im = Image.fromarray(np.clip(arr[y0:y0 + ch, x0:x0 + cw], 0, 255).astype(np.uint8))
    im = im.resize((W, H), Image.LANCZOS)
    return np.asarray(im, dtype=np.float32)


def poster_card(target_w):
    """official poster resized to card width, returns RGBA layer + size (no artwork redraw)."""
    key = ("pcard", target_w)
    if key not in _cache:
        im = Image.open(POSTER).convert("RGB")
        sw, sh = im.size
        nh = int(sh * target_w / sw)
        im = im.resize((target_w, nh), Image.LANCZOS)
        arr = np.array(im, dtype=np.float32)
        layer = np.zeros((H, W, 4), np.float32)
        layer[..., 0] = arr[..., 0]; layer[..., 1] = arr[..., 1]; layer[..., 2] = arr[..., 2]
        layer[..., 3] = 255
        _cache[key] = (layer, target_w, nh)
    return _cache[key]


def paste_layer(canvas, layer, x0, y0):
    """paste an arbitrary-size RGBA layer onto canvas at (x0,y0) with clipping."""
    lh, lw = layer.shape[:2]
    sx0 = max(0, -x0); sy0 = max(0, -y0)
    dx0 = max(0, x0); dy0 = max(0, y0)
    cw = min(lw - sx0, W - dx0); ch = min(lh - sy0, H - dy0)
    if cw <= 0 or ch <= 0:
        return canvas
    region = layer[sy0:sy0 + ch, sx0:sx0 + cw]
    a = region[..., 3:4] / 255.0
    canvas[dy0:dy0 + ch, dx0:dx0 + cw] = (
        canvas[dy0:dy0 + ch, dx0:dx0 + cw] * (1 - a) + region[..., :3] * a)
    return canvas


def red_rule(y, x0, x1, thickness=10, color=RED):
    layer = np.zeros((H, W, 4), np.float32)
    layer[y:y + thickness, x0:x1, 0] = color[0]
    layer[y:y + thickness, x0:x1, 1] = color[1]
    layer[y:y + thickness, x0:x1, 2] = color[2]
    layer[y:y + thickness, x0:x1, 3] = 255
    return layer


class FrameWriter:
    """rawvideo pipe -> ffmpeg, with optional GUARD tail frames for mux gate."""
    def __init__(self, name, guard=0.0):
        self.out = os.path.join(OUT, f"{name}.mp4")
        self.frames_target = None
        self.guard = guard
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

#!/usr/bin/env python3
"""render_ny.py — one segment per process. Usage: python3 render_ny.py <seg_id>

Cut manifest (snapped to verified onsets, all deltas <= 40ms at 30fps):
  s01-intro     0.000-2.403   intro thumbnail «НОВЫЙ ГОД / БУДЕТ ГРОМЧЕ.»
  s02-stage     2.403-6.304   stage push «BIKE CITY»
  s03-loc       6.304-10.205  bar pan «НИЖНИЙ НОВГОРОД» + address chip
  s04-poster   10.205-14.106  poster emerges; stillness 12.17-14.10; date chip
  s05-reveal   14.106-18.007  mid thumbnail «РОК. / НОВЫЙ ГОД.»
  s06-atmos    18.007-21.908  stage band «BIKE CITY · НОВОГОДНЯЯ РОК-НОЧЬ»
  s07-free     21.908-25.786  fact card «ВХОД СВОБОДНЫЙ»
  s08-book     25.786-31.660  hero «БРОНЬ СТОЛОВ ОТКРЫТА»
  s09-addr     31.660-37.523  new angle «БОЛЬШАЯ ПОКРОВСКАЯ, 20»
  s10-mont     37.523-43.386  crowd montage -> poster punch @41.425
  s11-still    43.386-50.736  poster hold (continuous w/ s10B), «ПОДРОБНОСТИ — В TELEGRAM»
  s12-cta      50.736-53.138  «УВИДИМСЯ В BIKE CITY?» then simplify
  s13-qr       53.138-end     static QR endcard, hold 7.0s
"""
import sys, json
import numpy as np
from PIL import Image
from nylib import *

P = PLATES
INTRO = f"{P}/intro-stage.webp"
MIDSTAGE = f"{P}/mid-stage-v2.webp"
HERO = f"{P}/hero.webp"
STAGE = f"{P}/stage.webp"
BAR = f"{P}/bar.webp"
CROWD = f"{P}/crowd.webp"

SEGMENTS = [
    ("s01-intro", 0.000, 2.403),
    ("s02-stage", 2.403, 6.304),
    ("s03-loc", 6.304, 10.205),
    ("s04-poster", 10.205, 14.106),
    ("s05-reveal", 14.106, 18.007),
    ("s06-atmos", 18.007, 21.908),
    ("s07-free", 21.908, 25.786),
    ("s08-book", 25.786, 31.660),
    ("s09-addr", 31.660, 37.523),
    ("s10-mont", 37.523, 43.386),
    ("s11-still", 43.386, 50.736),
    ("s12-cta", 50.736, 53.138),
    ("s13-qr", 53.138, 60.13968),
]
NFRAMES = {}
_cum = 0
for _n, _a, _b in SEGMENTS[:-1]:
    _f = int((_b - _a) * 30 + 0.5)
    NFRAMES[_n] = _f
    _cum += _f
NFRAMES[SEGMENTS[-1][0]] = int((60.13968 * 30) + 0.5) - _cum + 15  # +15 guard (0.5s)

G_PUNCH = 41.425  # montage poster punch (global time)
POSTER_W0 = 640.0

_poster_cache = {}


def poster_arr(width):
    wq = int(round(width / 2) * 2)
    if wq not in _poster_cache:
        im = Image.open(POSTER).convert("RGB")
        nh = int(im.size[1] * wq / im.size[0])
        im = im.resize((wq, nh), Image.LANCZOS)
        a = np.asarray(im, np.float32)
        layer = np.zeros((nh, wq, 4), np.float32)
        layer[..., :3] = a
        layer[..., 3] = 255
        _poster_cache[wq] = layer
    return _poster_cache[wq]


def poster_geometry(tg):
    """global-time poster card width & center-y for s10B..s11 continuity."""
    w = POSTER_W0 * (1 + 0.035 * (tg - G_PUNCH) / (50.736 - G_PUNCH))
    cy = 960 + 14 * (tg - G_PUNCH) / (50.736 - G_PUNCH)
    return w, cy


def base_plate(dark=1.0):
    c = np.full((H, W, 3), PLATE, np.float32)
    return c * dark


def photo_bg(path, zoom, fx=0.5, fy=0.5, dim=1.0):
    big = cover_big(path)
    arr = crop_zoom(big, zoom, fx, fy)
    return arr * dim


def with_grain_vig(rgb, fi):
    g = grain_plates()[fi % 10]
    out = rgb + g[..., None]
    out *= vignette_mask()[..., None]
    return out


# ── s01 intro ─────────────────────────────────────────────────────────
def s01():
    n = NFRAMES["s01-intro"]
    w_ = FrameWriter("s01-intro")
    fs = min(fit_size("БУДЕТ ГРОМЧЕ.", 980), fit_size("НОВЫЙ ГОД", 980))
    l1 = type_layer(["НОВЫЙ ГОД"], fs, WHITE, 540, 700)
    l2 = type_layer(["БУДЕТ ГРОМЧЕ."], fs, RED, 540, 930)
    rule = red_rule(1175, 190, 890, 12)
    for i in range(n):
        t = i / 30.0
        bg = photo_bg(INTRO, 1.06, 0.5, 0.42, dim=0.38 + 0.20 * motion(t, 0.0, 0.6))
        c = composite(bg, scrim_band(620, 1260, power=0.55))
        # line 1: directional wipe + drift
        p1 = motion(t, 0.05, 0.38)
        c = composite(c, apply_alpha(shift_layer(wipe_down(l1, p1), 0, int(-18 * (1 - p1))), p1))
        # line 2 lands on opening transient 0.186 with overshoot settle
        p2 = clamp01((t - 0.186) / 0.30)
        if p2 > 0:
            sc = 1 + 0.10 * (1 - ease_out(p2)) ** 1.2
            c = composite(c, apply_alpha(scale_layer(shift_layer(l2, 0, int(14 * (1 - ease_out(p2)))), sc), min(1.0, p2 * 2.2)))
        # rule sweeps in
        pr = motion(t, 0.45, 0.95)
        if pr > 0:
            c = composite(c, apply_alpha(red_rule(1175, 540 - int(350 * pr), 540 + int(350 * pr), 12), pr))
        # impact glow pulse at transient
        gp = np.exp(-max(0.0, t - 0.186) * 5.0) if t >= 0.186 else 0.0
        if gp > 0.02:
            gl = glow_layer((240, 120, 60), 520, 0.30 * gp, 540, 1010)
            c = composite(c, gl)
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s02 stage ─────────────────────────────────────────────────────────
def s02():
    n = NFRAMES["s02-stage"]
    w_ = FrameWriter("s02-stage")
    big1 = cover_big(MIDSTAGE, 1.18)
    ctr = type_layer(["BIKE CITY"], 215, WHITE, 540, 860)
    up = chip_layer("НОВОГОДНЯЯ РОК-НОЧЬ", 540, 250, size=32, fg=(255, 240, 230))
    low = chip_layer("01.01.2027", 540, 1750, size=36, outline=RED)
    for i in range(n):
        t = i / 30.0
        z = 1.02 + 0.14 * motion(t, 0.0, 3.7)
        bg = crop_zoom(big1, z, 0.5, 0.36) * 0.72
        c = composite(bg, scrim_band(700, 1400, power=0.60))
        pc = motion(t, 0.08, 0.45)
        if pc > 0:
            sc = 1 + 0.07 * (1 - pc) ** 1.6
            c = composite(c, apply_alpha(scale_layer(ctr, sc), min(1.0, pc * 1.8)))
        c = composite(c, apply_alpha(up, motion(t, 0.35, 0.8)))
        c = composite(c, apply_alpha(low, motion(t, 1.3, 1.75)))
        # warm pulse per bar
        bp = 0.5 + 0.5 * np.sin(2 * np.pi * (t / 1.9553) * 1.0 - 1.2)
        c = composite(c, glow_layer((200, 90, 50), 700, 0.10 + 0.08 * bp, 540, 520))
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s03 location ──────────────────────────────────────────────────────
def s03():
    n = NFRAMES["s03-loc"]
    w_ = FrameWriter("s03-loc")
    big = cover_big(BAR, 1.30)
    ctr = type_layer(["НИЖНИЙ НОВГОРОД"], fit_size("НИЖНИЙ НОВГОРОД", 950, 60, 200), WHITE, 540, 900)
    low = chip_layer("БОЛЬШАЯ ПОКРОВСКАЯ, 20", 540, 1750, size=38, outline=RED)
    up = chip_layer("BIKE CITY", 540, 250, size=32, fg=(255, 240, 230))
    for i in range(n):
        t = i / 30.0
        fx = 0.5 + 0.16 - 0.32 * ease_in_out(t / 3.85)  # directional pan +→−
        bg = crop_zoom(big, 1.18, fx, 0.52) * 0.66
        c = composite(bg, scrim_band(760, 1360, power=0.58))
        c = composite(c, apply_alpha(up, motion(t, 0.5, 0.95)))
        c = composite(c, apply_alpha(ctr, motion(t, 0.25, 0.75)))
        c = composite(c, apply_alpha(red_rule(1150, 300, 780, 10), motion(t, 0.6, 1.1)))
        c = composite(c, apply_alpha(low, motion(t, 0.95, 1.45)))
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s04 poster anticipation + stillness date reveal ──────────────────
def s04():
    n = NFRAMES["s04-poster"]
    w_ = FrameWriter("s04-poster")
    msg = type_layer(["НОВОГОДНЯЯ РОК-НОЧЬ"], fit_size("НОВОГОДНЯЯ РОК-НОЧЬ", 900, 50, 130), WHITE, 540, 300)
    date = chip_layer("01.01.2027", 540, 1690, size=58, fg=WHITE, bg=(24, 20, 18),
                      pad=(40, 20), outline=RED)
    glow = glow_layer((210, 95, 55), 640, 0.16, 540, 1050)
    FREEZE = 1.965  # abs 12.17 → intentional near-still
    for i in range(n):
        t = i / 30.0
        c = base_plate(0.92)
        # faint stage haze behind
        c = composite(c, glow)
        # poster emerges: rise + scale, frozen at stillness
        te = min(t, FREEZE) if t <= FREEZE else FREEZE
        pe = ease_in_out(clamp01((te - 0.30) / 1.10))
        if t > FREEZE:
            pe = ease_in_out(clamp01((FREEZE - 0.30) / 1.10))
        cw = int(700 * (0.94 + 0.06 * pe))
        card = poster_arr(cw)
        ch = card.shape[0]
        x0 = 540 - cw // 2
        y0 = int(430 + 90 * (1 - pe))
        # poster soft shadow
        shadow = np.zeros((H, W, 4), np.float32)
        ys = max(0, y0 + 16); ye = min(H, y0 + ch + 30)
        xs = max(0, x0 - 16); xe = min(W, x0 + cw + 16)
        shadow[ys:ye, xs:xe, 3] = 150 * pe
        shadow[ys:ye, xs:xe, :3] = 0
        c = composite(c, shadow)
        c = paste_layer(c, apply_alpha(card, pe), x0, y0)
        # upper message
        c = composite(c, apply_alpha(msg, motion(t, 0.40, 0.95)))
        c = composite(c, apply_alpha(red_rule(455, 265, 815, 8), motion(t, 0.55, 1.05)))
        # stillness date chip — in at abs 12.3 (local 2.095), readable hold to cut
        c = composite(c, apply_alpha(date, motion(t, 2.095, 2.50)))
        # pre-impact warm ramp into the 14.095 accent
        if t > 3.55:
            c = composite(c, glow_layer((220, 100, 55), 800, 0.10 * (t - 3.55), 540, 960))
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s05 event reveal thumbnail ────────────────────────────────────────
def s05():
    n = NFRAMES["s05-reveal"]
    w_ = FrameWriter("s05-reveal")
    l1 = type_layer(["РОК."], 330, WHITE, 540, 660)
    l2 = type_layer(["НОВЫЙ ГОД."], 185, RED, 540, 1080)
    up = chip_layer("BIKE CITY", 540, 250, size=32, fg=(255, 240, 230))
    low = chip_layer("01.01.2027", 540, 1750, size=36, outline=RED)
    g_red = glow_layer((200, 60, 45), 560, 0.34, 540, 1240)
    for i in range(n):
        t = i / 30.0
        c = base_plate()
        c = composite(c, g_red)
        # line 1 punch at t=0.033
        p1 = clamp01((t - 0.033) / 0.22)
        if p1 > 0:
            sc = 1 + 0.12 * (1 - ease_out(p1)) ** 1.4
            c = composite(c, apply_alpha(scale_layer(l1, sc), min(1.0, p1 * 2.4)))
        # line 2 lands on beat 0.44 with overshoot
        p2 = clamp01((t - 0.44) / 0.26)
        if p2 > 0:
            sc = 1 + 0.09 * (1 - ease_out(p2)) ** 1.3
            c = composite(c, apply_alpha(scale_layer(shift_layer(l2, 0, int(12 * (1 - ease_out(p2)))), sc), min(1.0, p2 * 2.2)))
        pr = motion(t, 0.62, 1.05)
        if pr > 0:
            c = composite(c, apply_alpha(red_rule(1345, 540 - int(430 * pr), 540 + int(430 * pr), 14), pr))
        c = composite(c, apply_alpha(up, motion(t, 0.85, 1.25)))
        c = composite(c, apply_alpha(low, motion(t, 1.05, 1.5)))
        gp = np.exp(-max(0.0, t - 0.033) * 6.0) if t >= 0.033 else 0.0
        if gp > 0.03:
            c = composite(c, glow_layer((240, 110, 60), 620, 0.28 * gp, 540, 830))
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s06 atmosphere stage band ────────────────────────────────────────
def s06():
    n = NFRAMES["s06-atmos"]
    w_ = FrameWriter("s06-atmos")
    big = cover_big(STAGE, 1.15)
    blur_bg = Image.fromarray(np.clip(crop_zoom(big, 1.05, 0.5, 0.5), 0, 255).astype(np.uint8))
    blur_bg = blur_bg.filter(__import__("PIL.ImageFilter", fromlist=["GaussianBlur"]).GaussianBlur(24))
    blur_arr = np.asarray(blur_bg, np.float32) * 0.42
    band = None
    ctr = type_layer(["BIKE CITY"], 168, WHITE, 540, 1150)
    up = chip_layer("НОВОГОДНЯЯ РОК-НОЧЬ", 540, 250, size=32, fg=(255, 240, 230))
    low = chip_layer("НИЖНИЙ НОВГОРОД", 540, 1750, size=34)
    for i in range(n):
        t = i / 30.0
        c = composite(blur_arr.copy(), scrim_band(500, 1500, power=0.5))
        z = 1.0 + 0.10 * motion(t, 0.0, 3.7)
        # sharp band: crop a wide strip from big, zoom slowly
        arr, nw, nh = big
        bw = int(nw / z)
        bh = int(bw * 441 / 1600)
        x0 = int((nw - bw) / 2)
        y0 = int((nh - bh) * 0.42)
        strip = Image.fromarray(np.clip(arr[y0:y0 + bh, x0:x0 + bw], 0, 255).astype(np.uint8))
        strip = strip.resize((W, int(bh * W / bw)), Image.LANCZOS)
        sa = np.asarray(strip, np.float32)
        by = int(560 - 20 * motion(t, 0, 3.7))
        bh2 = sa.shape[0]
        band = np.zeros((H, W, 4), np.float32)
        band[by:by + bh2, :, :3] = sa
        band[by:by + bh2, :, 3] = 255
        # soft top/bottom edges of the band
        feather = 26
        for k in range(feather):
            a = k / feather
            band[by + k, :, 3] = np.minimum(band[by + k, :, 3], 255 * a)
            band[by + bh2 - 1 - k, :, 3] = np.minimum(band[by + bh2 - 1 - k, :, 3], 255 * a)
        c = composite(c, band)
        c = composite(c, scrim_band(1000, 1660, power=0.62))
        pc = motion(t, 0.10, 0.50)
        if pc > 0:
            sc = 1 + 0.06 * (1 - pc) ** 1.6
            c = composite(c, apply_alpha(scale_layer(ctr, sc), min(1.0, pc * 1.8)))
        c = composite(c, apply_alpha(up, motion(t, 0.30, 0.75)))
        c = composite(c, apply_alpha(low, motion(t, 1.15, 1.6)))
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s07 free entry fact card ──────────────────────────────────────────
def s07():
    n = NFRAMES["s07-free"]
    w_ = FrameWriter("s07-free")
    big = cover_big(INTRO, 1.35)
    ctr = type_layer(["ВХОД", "СВОБОДНЫЙ"], 190, WHITE, 540, 700)
    up = chip_layer("01.01.2027", 540, 320, size=40, outline=RED)
    low = chip_layer("НОВОГОДНЯЯ РОК-НОЧЬ · BIKE CITY", 540, 1730, size=34)
    for i in range(n):
        t = i / 30.0
        bg = crop_zoom(big, 1.16 + 0.05 * motion(t, 0, 3.8), 0.5, 0.3) * 0.40
        c = composite(bg, scrim_band(560, 1560, power=0.62))
        p1 = clamp01((t - 0.12) / 0.30)
        if p1 > 0:
            sc = 1 + 0.06 * (1 - ease_out(p1)) ** 1.4
            c = composite(c, apply_alpha(scale_layer(shift_layer(ctr, 0, int(16 * (1 - ease_out(p1)))), sc), min(1.0, p1 * 2.0)))
        pr = motion(t, 0.55, 1.0)
        if pr > 0:
            c = composite(c, apply_alpha(red_rule(1150, 540 - int(400 * pr), 540 + int(400 * pr), 12), pr))
        c = composite(c, apply_alpha(up, motion(t, 0.20, 0.6)))
        c = composite(c, apply_alpha(low, motion(t, 0.85, 1.3)))
        gp = np.exp(-max(0.0, t - 0.12) * 5.0) if t >= 0.12 else 0.0
        if gp > 0.03:
            c = composite(c, glow_layer((235, 115, 60), 600, 0.22 * gp, 540, 950))
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s08 table booking ────────────────────────────────────────────────
def s08():
    n = NFRAMES["s08-book"]
    w_ = FrameWriter("s08-book")
    big = cover_big(HERO, 1.28)
    ctr = type_layer(["БРОНЬ СТОЛОВ", "ОТКРЫТА"], fit_size("БРОНЬ СТОЛОВ", 940, 60, 170), WHITE, 540, 780)
    up = chip_layer("01.01.2027", 540, 300, size=36, outline=RED)
    low = chip_layer("БОЛЬШАЯ ПОКРОВСКАЯ, 20", 540, 1740, size=36)
    for i in range(n):
        t = i / 30.0
        bg = crop_zoom(big, 1.04 + 0.12 * motion(t, 0, 5.7), 0.5, 0.46) * 0.60
        c = composite(bg, scrim_band(640, 1420, power=0.60))
        p1 = motion(t, 0.40, 0.95)  # restrained lock-up (no punch)
        if p1 > 0:
            c = composite(c, apply_alpha(shift_layer(ctr, 0, int(22 * (1 - p1))), p1))
        c = composite(c, apply_alpha(red_rule(1165, 265, 815, 9), motion(t, 0.9, 1.4)))
        c = composite(c, apply_alpha(up, motion(t, 0.25, 0.7)))
        c = composite(c, apply_alpha(low, motion(t, 1.0, 1.5)))
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s09 address proof, new angle ─────────────────────────────────────
def s09():
    n = NFRAMES["s09-addr"]
    w_ = FrameWriter("s09-addr")
    big = cover_big(INTRO, 1.55)
    ctr = type_layer(["БОЛЬШАЯ", "ПОКРОВСКАЯ, 20"], 150, WHITE, 540, 840)
    up = chip_layer("BIKE CITY", 540, 250, size=32, fg=(255, 240, 230))
    low = chip_layer("ВХОД СВОБОДНЫЙ", 540, 1740, size=38, outline=RED)
    for i in range(n):
        t = i / 30.0
        fy = 0.16 + 0.20 * ease_in_out(motion(t, 0.2, 5.5, ease=lambda x: x))
        bg = crop_zoom(big, 1.30, 0.5, fy) * 0.58
        c = composite(bg, scrim_band(700, 1420, power=0.60))
        p1 = motion(t, 0.50, 1.05)
        if p1 > 0:
            c = composite(c, apply_alpha(shift_layer(ctr, 0, int(20 * (1 - p1))), p1))
        c = composite(c, apply_alpha(red_rule(1200, 340, 740, 10), motion(t, 1.0, 1.5)))
        c = composite(c, apply_alpha(up, motion(t, 0.30, 0.75)))
        c = composite(c, apply_alpha(low, motion(t, 1.25, 1.7)))
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s10 montage: crowd → poster punch ────────────────────────────────
def s10():
    n = NFRAMES["s10-mont"]
    w_ = FrameWriter("s10-mont")
    CUT = 3.902  # abs 41.425
    big = cover_big(CROWD, 1.18)
    arr, nw, nh = big
    up = chip_layer("БУДЕТ ГРОМЧЕ", 540, 250, size=34, fg=(255, 240, 230))
    datechip = chip_layer("01.01.2027 · BIKE CITY", 540, 1790, size=36, outline=RED)
    blur = Image.fromarray(np.clip(crop_zoom(big, 1.02, 0.5, 0.5), 0, 255).astype(np.uint8))
    blur = blur.filter(__import__("PIL.ImageFilter", fromlist=["GaussianBlur"]).GaussianBlur(26))
    blur_arr = np.asarray(blur, np.float32) * 0.40
    for i in range(n):
        t = i / 30.0
        tg = 37.523 + t
        if t < CUT:
            c = composite(blur_arr.copy(), scrim_band(430, 1490, power=0.45))
            z = 1.0 + 0.12 * motion(t, 0.0, CUT)
            bw = int(nw / z)
            bh = int(bw * 466 / 828)
            x0 = int((nw - bw) / 2)
            y0 = int((nh - bh) * 0.30)
            strip = Image.fromarray(np.clip(arr[y0:y0 + bh, x0:x0 + bw], 0, 255).astype(np.uint8))
            strip = strip.resize((W, int(bh * W / bw)), Image.LANCZOS)
            sa = np.asarray(strip, np.float32)
            by = int(580 - 24 * motion(t, 0, CUT))
            bh2 = sa.shape[0]
            band = np.zeros((H, W, 4), np.float32)
            band[by:by + bh2, :, :3] = sa
            band[by:by + bh2, :, 3] = 255
            feather = 26
            for k in range(feather):
                a = k / feather
                band[by + k, :, 3] = np.minimum(band[by + k, :, 3], 255 * a)
                band[by + bh2 - 1 - k, :, 3] = np.minimum(band[by + bh2 - 1 - k, :, 3], 255 * a)
            c = composite(c, band)
            c = composite(c, apply_alpha(up, motion(t, 0.35, 0.8)))
            # red heat ramp into the punch
            if t > CUT - 0.5:
                c = composite(c, glow_layer((210, 70, 45), 700, 0.22 * (t - (CUT - 0.5)) * 2, 540, 960))
        else:
            c = base_plate(0.94)
            c = composite(c, glow_layer((200, 85, 50), 620, 0.14, 540, 1000))
            pw, pcy = poster_geometry(tg)
            sc = 1.0
            dt = t - CUT
            if dt < 0.12:  # punch overshoot
                sc = 1 + 0.07 * (1 - dt / 0.12) ** 1.5
            cw = int(pw * sc)
            card = poster_arr(cw)
            ch = card.shape[0]
            x0 = int(540 - cw / 2)
            y0 = int(pcy - ch / 2)
            gp = np.exp(-dt * 6.5) if dt >= 0 else 0.0
            if gp > 0.03:
                c = composite(c, glow_layer((240, 110, 60), 640, 0.30 * gp, 540, 960))
            c = paste_layer(c, card, x0, y0)
            c = composite(c, apply_alpha(datechip, motion(t, CUT + 0.3, CUT + 0.75)))
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s11 poster stillness ─────────────────────────────────────────────
def s11():
    n = NFRAMES["s11-still"]
    w_ = FrameWriter("s11-still")
    tg0 = 43.386
    low = chip_layer("ПОДРОБНОСТИ — В TELEGRAM", 540, 1790, size=36, outline=RED)
    glow = glow_layer((200, 85, 50), 620, 0.12, 540, 1000)
    for i in range(n):
        t = i / 30.0
        tg = tg0 + t
        c = base_plate(0.94)
        c = composite(c, glow)
        pw, pcy = poster_geometry(tg)
        cw = int(pw)
        card = poster_arr(cw)
        ch = card.shape[0]
        x0 = int(540 - cw / 2)
        y0 = int(pcy - ch / 2)
        c = paste_layer(c, card, x0, y0)
        # intentional stillness: no camera motion, chip only
        c = composite(c, apply_alpha(low, motion(t, 1.46, 2.0)))
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s12 cta setup ────────────────────────────────────────────────────
def s12():
    n = NFRAMES["s12-cta"]
    w_ = FrameWriter("s12-cta")
    l1 = type_layer(["УВИДИМСЯ"], 165, WHITE, 540, 760)
    l2 = type_layer(["В BIKE CITY?"], 165, RED, 540, 975)
    g = glow_layer((200, 80, 48), 560, 0.26, 540, 1000)
    for i in range(n):
        t = i / 30.0
        c = base_plate()
        c = composite(c, g)
        p1 = clamp01((t - 0.05) / 0.24)
        if p1 > 0:
            sc = 1 + 0.09 * (1 - ease_out(p1)) ** 1.4
            c = composite(c, apply_alpha(scale_layer(l1, sc), min(1.0, p1 * 2.2)))
        p2 = clamp01((t - 0.49) / 0.26)
        if p2 > 0:
            sc = 1 + 0.08 * (1 - ease_out(p2)) ** 1.3
            c = composite(c, apply_alpha(scale_layer(shift_layer(l2, 0, int(10 * (1 - ease_out(p2)))), sc), min(1.0, p2 * 2.2)))
        # simplify the frame before endcard handoff
        dim = clamp01((t - 1.75) / 0.60)
        if dim > 0:
            c = c * (1 - 0.72 * dim)
        gp = np.exp(-max(0.0, t - 0.05) * 5.5) if t >= 0.05 else 0.0
        if gp > 0.03 and dim < 0.5:
            c = composite(c, glow_layer((240, 110, 60), 600, 0.24 * gp, 540, 870))
        w_.push(with_grain_vig(c, i))
    w_.finish()


# ── s13 static QR endcard ────────────────────────────────────────────
def s13():
    n = NFRAMES["s13-qr"]
    import qrcode
    qr = qrcode.QRCode(box_size=12, border=3,
                       error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data("https://t.me/oneBikePlsBot/bikecity")
    qr.make(fit=True)
    qim = qr.make_image(fill_color="#0B0B0D", back_color="#FFFFFF").convert("RGB")
    qim = qim.resize((470, 470), Image.NEAREST)
    card = Image.new("RGB", (550, 550), "#FFFFFF")
    card.paste(qim, (40, 40))
    ca = np.asarray(card, np.float32)

    im = Image.new("RGB", (W, H), "#0B0B0D")
    d = ImageDraw.Draw(im)
    fo200 = font_osw(108)
    t1 = "УЗНАТЬ ПОДРОБНОСТИ"
    tw = d.textlength(t1, font=fo200)
    while tw > 940:
        fo200 = font_osw(fo200.size - 4)
        tw = d.textlength(t1, font=fo200)
    d.text((540, 445), t1, font=fo200, fill=(245, 248, 244), anchor="mm")
    d.rectangle([190, 580, 890, 592], fill=(240, 68, 56))
    fj34 = font_jb(34)
    d.text((540, 200), "НОВОГОДНЯЯ РОК-НОЧЬ · BIKE CITY", font=fj34,
           fill=(255, 240, 230), anchor="mm")
    card_img = Image.fromarray(np.clip(ca, 0, 255).astype(np.uint8))
    im.paste(card_img, (265, 760))
    d.text((540, 1420), "t.me/oneBikePlsBot/bikecity", font=font_jb(46),
           fill=(245, 248, 244), anchor="mm")
    d.text((540, 1650), "01.01.2027", font=font_jb(38), fill=(240, 68, 56), anchor="mm")
    d.text((540, 1740), "ВХОД СВОБОДНЫЙ · БРОНЬ СТОЛОВ ОТКРЫТА", font=font_jb(30),
           fill=(160, 162, 160), anchor="mm")
    frame = np.asarray(im, np.float32)
    w_ = FrameWriter("s13-qr")
    for i in range(n):
        w_.push(frame)  # fully static, zero texture under QR
    w_.finish()


SEG_FN = {
    "s01-intro": s01, "s02-stage": s02, "s03-loc": s03, "s04-poster": s04,
    "s05-reveal": s05, "s06-atmos": s06, "s07-free": s07, "s08-book": s08,
    "s09-addr": s09, "s10-mont": s10, "s11-still": s11, "s12-cta": s12,
    "s13-qr": s13,
}

if __name__ == "__main__":
    seg = sys.argv[1]
    json.dump({k: v for k, v in NFRAMES.items()}, open(f"{ROOT}/qa/frames_{seg}.json", "w"))
    SEG_FN[seg]()

#!/usr/bin/env python3
"""scenes_sly13_v2.py — LAB 002 RECOOK (iteration 2) for SLY13 TEXT CUTOUT.

Changes vs v1 (all from master playback feedback + 5 retention advices):
  1 VARIETY: every act uses a DIFFERENT master-prepared cutout (17 verified RGBA
    tiles); 17-laptop-hero repeats only as the deliberate intro -> reveal callback.
  2 SUBTITLES: bottom captions are now ExtraBold chips (44px class, dark plate,
    white/lime), placed BELOW the cutout zone — never thin mono over the subject.
    No «SLY13 // ЛАБ 002» tags, no numbered chips anywhere.
  3 REAL UI: ВИТРИНА/КАТАЛОГ from the LIVE storefront /franchize/vip-bike,
    CRM from the real «Клиенты и заявки» page (header+filters, auth gate cropped
    out). Provenance JSON ships next to captures.
  4 CTA: «ПРОВЕРЬ САМ.» + QR to t.me/OneBikePlsBot/sly13 (master-approved deep
    link), white plate, static hold >=2.5s.
  5 NO fake terminal: invented git lines removed; honest «БИЗНЕС ЖИВЁТ
    В ТВОЁМ РЕПОЗИТОРИИ.» + attempt cycle «СТРОИТ. ЗАПУСКАЕТ. ПРАВИТ.»
  6 MUSIC: Big Dawgs (master-supplied this iteration), 89.29 BPM beat map,
    act cuts snapped to detected beats (median delta 0.019s).
  7 RETENTION GRAMMAR applied on the fly (see docs/reels/RETENTION-GRAMMAR.md):
    Gogol trouble-open (a1 caption), Zeigarnik open loop (a1 teaser ->
    aftercredits payoff), in medias res (frame-0 motion), Duarte «как сейчас /
    как может быть» (a2 caption swap), Pixar attempts (a4 cycle + honest
    experiment disclaimer).

Usage:
  python3 scenes_sly13_v2.py metric    # occlusion metric only
  python3 scenes_sly13_v2.py all       # build all 7 clips (beat-snapped durations)
  python3 scenes_sly13_v2.py a1 cta …  # build named clips only
"""
import os, sys, json
import numpy as np
import cv2
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenes_sly13_lib import (  # noqa: E402
    W, H, FPS, LIME, WHITE, PLATE, DIMG,
    font_osw, font_jb, clamp01, ease_out, motion, grain_plates, vignette_mask,
    glow_field, composite, type_layer, fit_size, chip_layer, shift_layer,
    apply_alpha, wipe_up, photo_cover, FrameWriter, WK, OUT)

HERE = os.path.dirname(os.path.abspath(__file__))
MISSION = os.path.dirname(HERE)
CUT = os.path.join(MISSION, "assets", "cutouts")
BM = json.load(open(os.path.join(WK, "beatmap_bigdawgs.json")))
DUR = {a["id"]: round(a["t1"] - a["t0"], 3) for a in BM["acts"]}
GUARD = 0.5          # extra settled tail frames per clip (mux length gate)

URL = "https://t.me/OneBikePlsBot/sly13"

_capcache = {}


def cap(text, y_center, size=44, fg=WHITE, bg=(16, 17, 15)):
    """readable bottom caption: ExtraBold text on a dark chip plate (feedback fix:
    v1 used thin mono regular directly over the picture)."""
    key = ("cap", text, y_center, size, fg, bg)
    if key in _capcache:
        return _capcache[key]
    lay = chip_layer(text, 540, y_center, fg=fg, bg=bg, pad=(30, 16), size=size)
    _capcache[key] = lay
    return lay


_cutcache = {}


def cutout(name, height, x_center, y_bottom):
    """verified-alpha master cutout -> full-canvas RGBA float layer (bbox-cropped)."""
    key = ("cut", name, height, x_center, y_bottom)
    if key in _cutcache:
        return _cutcache[key]
    src = Image.open(os.path.join(CUT, f"{name}.png"))
    a = np.array(src)[..., 3]
    ys, xs = np.where(a > 8)
    src = src.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    ratio = src.width / src.height
    nh = height
    nw = int(nh * ratio)
    im = src.resize((nw, nh), Image.LANCZOS)
    arr = np.array(im, dtype=np.float32)
    x0 = int(x_center - nw / 2)
    y0 = y_bottom - nh
    full = np.zeros((H, W, 4), np.float32)
    sx0 = max(0, -x0); sy0 = max(0, -y0)
    dx0 = max(0, x0); dy0 = max(0, y0)
    cw = min(nw - sx0, W - dx0); ch = min(nh - sy0, H - dy0)
    full[dy0:dy0 + ch, dx0:dx0 + cw] = arr[sy0:sy0 + ch, sx0:sx0 + cw]
    _cutcache[key] = full
    return full


_cardcache = {}


def card_contain(name, cw, ch, pad=12, bg=(26, 28, 24)):
    """cutout contained in a cw x ch card (framed-card rule for full-bleed tiles
    and mesh-cutouts alike). Returns full-canvas RGBA layer."""
    key = ("cardc", name, cw, ch, pad, bg)
    if key in _cardcache:
        return _cardcache[key]
    src = Image.open(os.path.join(CUT, f"{name}.png"))
    a = np.array(src)[..., 3]
    ys, xs = np.where(a > 8)
    src = src.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    iw, ih = src.size
    scale = min((cw - 2 * pad) / iw, (ch - 2 * pad) / ih)
    nw, nh = max(1, int(iw * scale)), max(1, int(ih * scale))
    im = src.resize((nw, nh), Image.LANCZOS)
    img = Image.new("RGBA", (cw, ch), bg + (255,))
    img.paste(im, ((cw - nw) // 2, (ch - nh) // 2), im)
    _cardcache[key] = np.array(img, dtype=np.float32)
    return _cardcache[key]


_BASES = None


def _build_bases():
    global _BASES
    plate = np.zeros((H, W, 3), np.float32)
    plate[..., 0] = PLATE[2]; plate[..., 1] = PLATE[1]; plate[..., 2] = PLATE[0]
    vig = vignette_mask()[..., None]
    _BASES = [(plate + g[..., None]) * vig for g in grain_plates()]


def base_frame(fi):
    if _BASES is None:
        _build_bases()
    return _BASES[fi % 10].copy()


def fw_shift_zoom(rgb, scale):
    if abs(scale - 1.0) < 1e-4:
        return rgb
    nw, nh = int(W * scale), int(H * scale)
    im = cv2.resize(np.clip(rgb, 0, 255).astype(np.uint8), (nw, nh),
                    interpolation=cv2.INTER_LINEAR)
    x0 = (nw - W) // 2; y0 = (nh - H) // 2
    return im[y0:y0 + H, x0:x0 + W].astype(np.float32)


def writer(name, dur):
    """FrameWriter with settled-tail guard so mux length gate always passes."""
    fw = FrameWriter(name)
    fw.total = int((dur + GUARD) * FPS)
    return fw


# ═══════════ ACT I — INTRIGUE (0–3.296s) ═════════════════════════════
# Gogol trouble-open + Zeigarnik open loop + in medias res (motion at frame 0).
def act_a1(out_path, occluded=True):
    dur = DUR["a1"]
    fw = writer("a1", dur)
    s1 = fit_size("У ТЕБЯ ЕСТЬ", 940)
    s2 = fit_size("БИЗНЕС.", 700)
    y1 = 430
    t1 = type_layer(["У ТЕБЯ ЕСТЬ"], s1, LIME, 540, y1, tracking=6)
    t2 = type_layer(["БИЗНЕС."], s2, WHITE, 540, y1 + int(s1 * 1.12), tracking=10)
    c1 = cap("БИЗНЕС ЕСТЬ. СИСТЕМЫ НЕТ.", 1775, 44, WHITE)          # trouble (Gogol)
    c2 = cap("ОДНА ДЕТАЛЬ ЭТОГО РИЛСА — В САМОМ КОНЦЕ", 1856, 33, LIME)  # open loop
    glow = glow_field(LIME, radius=520, strength=0.42, cx=540, cy=1330)
    fgl = cutout("17-laptop-hero", 1000, 540, 1730)
    n = int((dur + GUARD) * FPS)
    for fi in range(n):
        t = min(fi / FPS, dur)
        f = base_frame(fi)
        f = composite(f, glow * np.float32(0.9 + 0.1 * np.sin(2 * np.pi * 0.5 * t)))
        pr = motion(t, 0.07, 0.47)
        tt1 = wipe_up(t1, pr)
        tt2 = wipe_up(t2, ease_out((t - 0.30) / 0.55))
        dx_t = int(-14 * (1 - pr))
        f = composite(f, shift_layer(tt1, dx_t, 0))
        f = composite(f, shift_layer(tt2, int(dx_t * 0.7), 0))
        if occluded:
            dx_f = int(32 * (1 - motion(t, 0.07, 1.15)))
            dy_f = int(60 * (1 - motion(t, 0.07, 1.25)))
            f = composite(f, shift_layer(fgl, dx_f, dy_f))
            f = composite(f, apply_alpha(c1, clamp01((t - 1.05) / 0.35)))
            f = composite(f, apply_alpha(c2, clamp01((t - 1.5) / 0.35)))
        else:
            f = composite(f, shift_layer(fgl, 0, int(60 * (1 - motion(t, 0.07, 1.25)))))
            f = composite(f, shift_layer(tt1, dx_t, 0))
            f = composite(f, shift_layer(tt2, int(dx_t * 0.7), 0))
            f = composite(f, apply_alpha(c1, clamp01((t - 1.05) / 0.35)))
        f = fw_shift_zoom(f, 1.0 + 0.015 * (t / dur))
        fw.push(f)
    fw.finish(out_path)


# ═══════════ ACT II — DUARTE CONTRAST (3.296–5.995s) ═════════════════
def act_a2(out_path):
    dur = DUR["a2"]
    fw = writer("a2", dur)
    hero = photo_cover(os.path.join(WK, "ui", "sly13-hero.png"), W, H, focus_y=0.42)
    s1 = fit_size("А НЕ ПРОСТО", 940)
    t1 = type_layer(["А НЕ ПРОСТО"], s1, LIME, 540, 420, tracking=6)
    t2 = type_layer(["САЙТ."], fit_size("САЙТ.", 620), WHITE, 540, 420 + int(s1 * 1.16), tracking=12)
    c_now = cap("КАК СЕЙЧАС: ПРОСТО САЙТ.", 1790, 42, WHITE)
    c_may = cap("КАК МОЖЕТ БЫТЬ: СИСТЕМА.", 1790, 42, LIME)
    fgl = cutout("01-laptop", 940, 540, 1700)
    n = int((dur + GUARD) * FPS)
    for fi in range(n):
        t = min(fi / FPS, dur)
        f = hero * 0.24
        f *= vignette_mask()[..., None]
        f += grain_plates()[fi % 10][..., None] * 0.6
        pr = ease_out(t / 0.5)
        f = composite(f, wipe_up(shift_layer(t1, int(-10 * (1 - pr)), 0), pr))
        f = composite(f, wipe_up(shift_layer(t2, int(-7 * (1 - ease_out((t - 0.22) / 0.6))), 0),
                                 ease_out((t - 0.22) / 0.6)))
        dx_f = int(28 * (1 - motion(t, 0.05, 1.0)))
        f = composite(f, shift_layer(fgl, dx_f, 0))
        swap_t = 1.45
        if t < swap_t:
            f = composite(f, apply_alpha(c_now, clamp01((t - 0.5) / 0.3)))
        else:
            f = composite(f, apply_alpha(c_may, clamp01((t - swap_t) / 0.25)))
        f = fw_shift_zoom(f, 1.0 + 0.018 * (t / dur))
        fw.push(f)
    fw.finish(out_path)


# ═══════════ ACT III — MIDPOINT, 3 DISTINCT VERTICALS (5.995–9.973s) ═
def act_a3(out_path):
    dur = DUR["a3"]
    fw = writer("a3", dur)
    h1 = type_layer(["ОДИН ДВИЖОК."], fit_size("ОДИН ДВИЖОК.", 1000), LIME, 540, 330, tracking=6)
    h2 = type_layer(["ЛЮБОЙ БИЗНЕС."], fit_size("ЛЮБОЙ БИЗНЕС.", 1000), WHITE, 540, 330, tracking=6)
    cards = [  # three DIFFERENT subjects (feedback fix: same-picture failure);
        # 12-box-open replaces 11-cart: mesh cutout must not go below ~300px
        # (ASSETS.md rule 4) — contained size in a 300px card would alias.
        ("ПРОКАТ", "05-moto"),
        ("СЕРВИС", "06-moto-wheel"),
        ("ТОВАРЫ", "12-box-open"),
    ]
    cw, chh = 300, 620
    xs = [540 - 320, 540, 540 + 320]
    entry_t = [1.0, 2.0, 3.0]
    n = int((dur + GUARD) * FPS)
    for fi in range(n):
        t = min(fi / FPS, dur)
        f = base_frame(fi)
        f = composite(f, glow_field(LIME, radius=600, strength=0.20, cx=540, cy=400))
        if t < 1.9:
            f = composite(f, wipe_up(h1, motion(t, 0.0, 0.35)))
        else:
            f = composite(f, h2)
        for (label, cut), x0, et in zip(cards, xs, entry_t):
            p = motion(t, et, et + 0.4)
            if p <= 0:
                continue
            body = card_contain(cut, cw, chh)
            dy = int((1 - p) * 260)
            y0 = 900 + dy
            xx = int(x0 - cw / 2); yy = y0 - chh // 2
            card = np.zeros((H, W, 4), np.float32)
            ys0 = max(0, yy); ys1 = min(H, yy + chh)
            xs0 = max(0, xx); xs1 = min(W, xx + cw)
            card[ys0:ys1, xs0:xs1, :3] = body[ys0 - yy:ys1 - yy, xs0 - xx:xs1 - xx, :3]
            card[ys0:ys1, xs0:xs1, 3] = body[ys0 - yy:ys1 - yy, xs0 - xx:xs1 - xx, 3] * (0.55 + 0.45 * p)
            f = composite(f, card)
            chip = chip_layer(label, x0, yy + chh + 56, fg=LIME, size=36)
            chip = apply_alpha(chip, p)
            f = composite(f, chip)
        fw.push(f)
    fw.finish(out_path)


# ═══════════ ACT IV — REAL UI EVIDENCE (9.973–16.0s) ═════════════════
def act_a4(out_path):
    dur = DUR["a4"]
    fw = writer("a4", dur)
    segs = [
        ("ВИТРИНА.", os.path.join(WK, "ui", "vitrina-top.png"), 0.16, 0.0),
        ("КАТАЛОГ.", os.path.join(WK, "ui", "vitrina-scroll1.png"), 0.34, 1.5),
        ("CRM.", os.path.join(WK, "ui", "crm-leads-top.png"), 0.10, 3.0),
    ]
    big1 = type_layer(["БИЗНЕС ЖИВЁТ"], fit_size("БИЗНЕС ЖИВЁТ", 900), LIME, 540, 700, tracking=4)
    big2 = type_layer(["В ТВОЁМ РЕПОЗИТОРИИ."], fit_size("В ТВОЁМ РЕПОЗИТОРИИ.", 940), WHITE, 540,
                      700 + int(fit_size("БИЗНЕС ЖИВЁТ", 900) * 1.14), tracking=4)
    cyc = cap("СТРОИТ. ЗАПУСКАЕТ. ПРАВИТ.", 1120, 40, LIME)
    n = int((dur + GUARD) * FPS)
    for fi in range(n):
        t = min(fi / FPS, dur)
        f = base_frame(fi)
        f = composite(f, glow_field(LIME, radius=620, strength=0.16, cx=540, cy=500))
        seg_i = 0
        for i, (_, _, _, st) in enumerate(segs):
            if t >= st:
                seg_i = i
        label, path, fy, st = segs[seg_i]
        lt = t - st
        pw, ph = 880, 1000
        img = photo_cover(path, pw, ph, fy)
        img = np.clip(img * 1.3 + 10, 0, 255)
        pan_x = int(14 * np.sin(2 * np.pi * 0.5 * t + seg_i))
        p = motion(lt, 0.0, 0.35)
        zz = 1.0 + 0.05 * lt
        im2 = cv2.resize(np.clip(img, 0, 255).astype(np.uint8),
                         (int(pw * zz), int(ph * zz)), interpolation=cv2.INTER_LINEAR)
        px0 = 540 - pw // 2 + pan_x
        py0 = 520
        panel = np.zeros((H, W, 4), np.float32)
        crop = im2.astype(np.float32)
        ch2, cw2 = crop.shape[:2]
        xs_dst = max(0, px0)
        xs_src = max(0, -px0)
        avail = min(ch2, H - py0, W - xs_dst)
        dim = 0.45 if t >= 4.5 else 1.0
        av = (0.35 + 0.65 * p) * dim
        panel[py0:py0 + avail, xs_dst:xs_dst + min(cw2 - xs_src, W - xs_dst), :3] = \
            crop[:avail, xs_src:xs_src + min(cw2 - xs_src, W - xs_dst)]
        panel[py0:py0 + avail, xs_dst:xs_dst + min(cw2 - xs_src, W - xs_dst), 3] = 255 * av
        f = composite(f, panel)
        tl = type_layer([label], fit_size(label, 760), LIME, 540, 200, tracking=8)
        # dim the segment heading while the repo statement speaks (single voice)
        tl = apply_alpha(tl, 0.30) if t >= 4.5 else tl
        f = composite(f, wipe_up(tl, p))
        chip = chip_layer("РЕАЛЬНЫЙ ИНТЕРФЕЙС", 540, 1630, fg=WHITE, size=32)
        f = composite(f, apply_alpha(chip, p))
        # honest repo line replaces the invented git terminal (feedback fix)
        if t >= 4.5:
            tp = motion(t - 4.5, 0, 0.4)
            f = composite(f, wipe_up(big1, tp))
            f = composite(f, wipe_up(big2, ease_out((t - 4.7) / 0.4)))
            f = composite(f, apply_alpha(cyc, clamp01((t - 5.1) / 0.3)))
        fw.push(f)
    fw.finish(out_path)


# ═══════════ ACT V — REVEAL, CALLBACK CUTOUT (16.0–20.011s) ══════════
def act_a5(out_path):
    dur = DUR["a5"]
    fw = writer("a5", dur)
    s1 = fit_size("НЕ ПРОСТО САЙТ.", 1020)
    t1 = type_layer(["НЕ ПРОСТО САЙТ."], s1, LIME, 540, 400, tracking=4)
    t2 = type_layer(["СИСТЕМА", "ДЛЯ БИЗНЕСА."], fit_size("ДЛЯ БИЗНЕСА.", 1000), WHITE, 540,
                    400 + int(s1 * 1.12), tracking=6)
    c1 = cap("ПЛАТФОРМА. НЕ ШАБЛОН.", 1878, 40, WHITE)
    fgl = cutout("17-laptop-hero", 1000, 540, 1780)   # deliberate callback, new position
    n = int((dur + GUARD) * FPS)
    for fi in range(n):
        t = min(fi / FPS, dur)
        f = base_frame(fi)
        surge = max(0.0, 1.0 - t / 0.8)
        f = composite(f, glow_field(LIME, radius=760, strength=0.5 + 0.3 * surge, cx=540, cy=1400))
        if t < 2.0:
            p = motion(t, 0.0, 0.30)
            f = composite(f, wipe_up(t1, p))
            dx_f = int(-48 * (1 - p))
            dy_f = int(-60 * (1 - p))
            f = composite(f, shift_layer(fgl, dx_f, dy_f))
            flash = max(0.0, 1.0 - t / 0.25)
            f = np.clip(f + 26 * flash, 0, 255)
        else:
            p2 = motion(t - 2.0, 0.0, 0.30)
            f = composite(f, wipe_up(t2, p2))
            f = composite(f, shift_layer(fgl, int(40 * (1 - motion(t - 2.0, 0, 0.9))),
                                         int(-24 * (1 - motion(t - 2.0, 0, 0.9)))))
            flash = max(0.0, 1.0 - (t - 2.0) / 0.25)
            f = np.clip(f + 20 * flash, 0, 255)
        f = composite(f, apply_alpha(c1, clamp01((t - 2.6) / 0.4)))
        fw.push(f)
    fw.finish(out_path)


# ═══════════ ACT VI — MAIN CTA (20.011–23.328s) ══════════════════════
def make_qr(url, box_px=560):
    import qrcode
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=10, border=4)
    qr.add_data(url)
    qr.make(fit=True)
    return qr.make_image(fill_color="black", back_color="white").convert("RGB")


def act_cta(out_path):
    dur = DUR["cta"]
    fw = writer("cta", dur)
    tl = type_layer(["ПРОВЕРЬ САМ."], fit_size("ПРОВЕРЬ САМ.", 980), LIME, 540, 300, tracking=4)
    sub = type_layer(["SALAVEY13 — ПЛАТФОРМА ДЛЯ БИЗНЕСА"], 32, WHITE, 540, 470, tracking=4)
    qr_img = make_qr(URL)
    qw = 560
    qr_img = qr_img.resize((qw, qw), Image.NEAREST)
    qr_arr = np.array(qr_img, dtype=np.float32)
    capu = chip_layer("t.me/OneBikePlsBot/sly13", 540, 1520, fg=WHITE, bg=(22, 24, 20), pad=(26, 12), size=36)
    n = int((dur + GUARD) * FPS)
    for fi in range(n):
        t = min(fi / FPS, dur)
        f = base_frame(fi)
        f = composite(f, glow_field(LIME, radius=700, strength=0.22, cx=540, cy=960))
        p = motion(t, 0.0, 0.4)
        f = composite(f, wipe_up(tl, p))
        f = composite(f, apply_alpha(sub, clamp01((t - 0.3) / 0.35)))
        qp = clamp01((t - 0.45) / 0.3)
        if qp > 0:
            pad = 40
            plate = np.zeros((H, W, 4), np.float32)
            x0, y0 = 540 - qw // 2 - pad, 700 - pad
            plate[y0:y0 + qw + 2 * pad, x0:x0 + qw + 2 * pad] = (255, 255, 255, 255 * min(1, qp))
            f = composite(f, plate)
            ql = np.zeros((H, W, 4), np.float32)
            ql[700:700 + qw, 540 - qw // 2:540 + qw // 2, :3] = qr_arr
            ql[700:700 + qw, 540 - qw // 2:540 + qw // 2, 3] = 255 * qp
            f = composite(f, ql)
        f = composite(f, apply_alpha(capu, clamp01((t - 0.9) / 0.35)))
        fw.push(f)
    fw.finish(out_path)


# ═══════════ ACT VII — AFTER-CREDITS, LOOP PAYOFF (23.328–26s) ═══════
def act_after(out_path):
    dur = DUR["after"]
    fw = writer("after", dur)
    q1 = type_layer(["А ЭТОТ РИЛС?"], fit_size("А ЭТОТ РИЛС?", 900), WHITE, 540, 800, tracking=6)
    q2 = type_layer(["СОБРАН НАШИМ", "AI-ПАЙПЛАЙНОМ."], fit_size("AI-ПАЙПЛАЙНОМ.", 980), LIME,
                    540, 700, tracking=4)
    q3 = cap("ЭКСПЕРИМЕНТ. НЕ ГАРАНТИЯ РЕЗУЛЬТАТА.", 1440, 34, WHITE)
    n = int((dur + GUARD) * FPS)
    for fi in range(n):
        t = min(fi / FPS, dur)
        f = base_frame(fi) * 0.55
        f += grain_plates()[fi % 10][..., None] * 1.4
        if t < 1.2:
            p = motion(t, 0.05, 0.4)
            blink = 1.0 if (t % 0.8) < 0.55 else 0.25
            f = composite(f, apply_alpha(q1, p * blink))
        else:
            p = motion(t - 1.2, 0.0, 0.4)
            f = composite(f, wipe_up(q2, p))
            f = composite(f, apply_alpha(q3, clamp01((t - 2.0) / 0.3)))
        fw.push(f)
    fw.finish(out_path)


# ═══════════ OCCLUSION METRIC (mission hard gate) ════════════════════
def occlusion_metric():
    s1 = fit_size("У ТЕБЯ ЕСТЬ", 940)
    s2 = fit_size("БИЗНЕС.", 700)
    y1 = 430
    t1 = type_layer(["У ТЕБЯ ЕСТЬ"], s1, LIME, 540, y1, tracking=6)
    t2 = type_layer(["БИЗНЕС."], s2, WHITE, 540, y1 + int(s1 * 1.12), tracking=10)
    fgl = cutout("17-laptop-hero", 1000, 540, 1730)
    tmask = ((t1[..., 3] + t2[..., 3]) > 128)
    fmask = (fgl[..., 3] > 128)
    inter = int((tmask & fmask).sum())
    letters = int(tmask.sum())
    pct = 100.0 * inter / max(1, letters)
    print(f"occlusion: {inter} px of {letters} type px covered by foreground ({pct:.1f}% of letters)")
    if inter == 0:
        sys.exit("FAIL: no occlusion — foreground never intersects the type (mission hard fail)")
    if pct < 6:
        sys.exit(f"FAIL: occlusion too weak ({pct:.1f}% < 6%)")
    if pct > 40:
        sys.exit(f"FAIL: occlusion swallows copy ({pct:.1f}% > 40%) — letters unreadable")


# ═══════════ MAIN ════════════════════════════════════════════════════
def main():
    os.makedirs(os.path.join(WK, "qa"), exist_ok=True)
    what = sys.argv[1:] or ["all"]
    if "metric" in what:
        occlusion_metric(); return
    jobs = {
        "a1": lambda: act_a1(os.path.join(OUT, "a1.mp4")),
        "a2": lambda: act_a2(os.path.join(OUT, "a2.mp4")),
        "a3": lambda: act_a3(os.path.join(OUT, "a3.mp4")),
        "a4": lambda: act_a4(os.path.join(OUT, "a4.mp4")),
        "a5": lambda: act_a5(os.path.join(OUT, "a5.mp4")),
        "cta": lambda: act_cta(os.path.join(OUT, "cta.mp4")),
        "after": lambda: act_after(os.path.join(OUT, "after.mp4")),
    }
    for k in (what if "all" not in what else jobs.keys()):
        jobs[k]()


if __name__ == "__main__":
    main()

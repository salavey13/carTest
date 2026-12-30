#!/usr/bin/env python3
"""scenes_sly13.py — act compositions for SLY13 LAB 002 (uses scenes_sly13_lib).

Usage:
  python3 scenes_sly13.py proxy          # 3s FLAT vs OCCLUDED A/B + metric
  python3 scenes_sly13.py all            # build all 7 clips
  python3 scenes_sly13.py a1 a3 ...      # build named clips only
"""
import os, sys, subprocess, shutil
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenes_sly13_lib import (  # noqa: E402
    W, H, FPS, LIME, WHITE, PLATE, DIMG, WK, OUT,
    font_osw, font_jb, clamp01, ease_out, motion, grain_plates, vignette_mask,
    glow_field, composite, type_layer, fit_size, fg_layer, photo_cover,
    chip_layer, shift_layer, apply_alpha, wipe_up, FrameWriter)

_BASES = None


def _build_bases():
    """precompute 10 base plates (plate + grain + vignette) once"""
    global _BASES
    plate = np.zeros((H, W, 3), np.float32)
    plate[..., 0] = PLATE[2]; plate[..., 1] = PLATE[1]; plate[..., 2] = PLATE[0]
    vig = vignette_mask()[..., None]
    _BASES = [(plate + g[..., None]) * vig for g in grain_plates()]


def base_frame(fi):
    if _BASES is None:
        _build_bases()
    return _BASES[fi % 10].copy()


# ═══════════════════════════ ACT I — INTRIGUE (0-3s) ═══════════════
def act_a1(out_path, occluded=True, dur=3.0):
    """У ТЕБЯ ЕСТЬ / БИЗНЕС. — giant lime type BEHIND the cutout."""
    fw = FrameWriter(os.path.basename(out_path).replace(".mp4", ""))
    s1, s2 = fit_size("У ТЕБЯ ЕСТЬ", 940), fit_size("БИЗНЕС.", 700)
    y1 = 430
    t1 = type_layer(["У ТЕБЯ ЕСТЬ"], s1, LIME, 540, y1, tracking=6)
    t2 = type_layer(["БИЗНЕС."], s2, WHITE, 540, y1 + int(s1 * 1.12), tracking=10)
    cap = type_layer(["И ЧТО ДАЛЬШЕ?"], 40, DIMG, 540, 1540, tracking=8, mono=True)
    tag = type_layer(["SLY13 // ЛАБ 002"], 30, (96, 100, 92), 540, 150, tracking=10, mono=True)
    glow = glow_field(LIME, radius=520, strength=0.42, cx=540, cy=1330)
    fgl, fw_, fh_, fx0, fy0 = fg_layer(1000, 540, 1730)
    n = int(dur * FPS)
    for fi in range(n):
        t = fi / FPS
        f = base_frame(fi)
        f = composite(f, glow * np.float32(0.9 + 0.1 * np.sin(2 * np.pi * 0.5 * t)))
        # type entrance: 6-10 frame wipe + settle
        pr = motion(t, 0.07, 0.47)          # ~7..14 frames
        tt1 = wipe_up(t1, pr)
        tt2 = wipe_up(t2, ease_out((t - 0.30) / 0.55))
        dx_t = int(-14 * (1 - pr))          # type counter-motion (8-16px)
        f = composite(f, shift_layer(tt1, dx_t, 0))
        f = composite(f, shift_layer(tt2, int(dx_t * 0.7), 0))
        if occluded:
            dx_f = int(32 * (1 - motion(t, 0.07, 1.15)))   # fg lateral drift (24-48px)
            dy_f = int(60 * (1 - motion(t, 0.07, 1.25)))   # rises INTO the type, lid edge slides across letters
            f = composite(f, shift_layer(fgl, dx_f, dy_f))
            f = composite(f, apply_alpha(cap, clamp01((t - 1.1) / 0.4)))
        else:  # FLAT: type sits ON TOP of the foreground (no depth)
            f = composite(f, shift_layer(fgl, 0, int(60 * (1 - motion(t, 0.07, 1.25)))))
            f = composite(f, shift_layer(tt1, dx_t, 0))
            f = composite(f, shift_layer(tt2, int(dx_t * 0.7), 0))
            f = composite(f, apply_alpha(cap, clamp01((t - 1.1) / 0.4)))
        f = composite(f, apply_alpha(tag, 1.0))
        # slow push-in (unresolved tension)
        f = fw_shift_zoom(f, 1.0 + 0.015 * (t / dur))
        fw.push(f)
    fw.finish(out_path)


def fw_shift_zoom(rgb, scale):
    """center crop zoom by `scale` (cv2, SIMD)"""
    if abs(scale - 1.0) < 1e-4:
        return rgb
    nw, nh = int(W * scale), int(H * scale)
    im = cv2.resize(np.clip(rgb, 0, 255).astype(np.uint8), (nw, nh),
                    interpolation=cv2.INTER_LINEAR)
    x0 = (nw - W) // 2; y0 = (nh - H) // 2
    return im[y0:y0 + H, x0:x0 + W].astype(np.float32)


# ═══════════════════ ACT II — PARTIAL EXPLANATION (3-6s) ═══════════════
def act_a2(out_path, dur=3.0):
    """А НЕ ПРОСТО / САЙТ. — dimmed live-landing hero plate + cutout returns."""
    fw = FrameWriter("a2")
    hero = photo_cover(os.path.join(WK, "ui", "hero.png"), W, H, focus_y=0.42)
    s1 = fit_size("А НЕ ПРОСТО", 940)
    t1 = type_layer(["А НЕ ПРОСТО"], s1, LIME, 540, 420, tracking=6)
    t2 = type_layer(["САЙТ."], fit_size("САЙТ.", 620), WHITE, 540, 420 + int(s1 * 1.16), tracking=12)
    cap = type_layer(["ЭТО ЛЕНДИНГ SLY13 — ЖИВОЙ"], 34, WHITE, 540, 1580, tracking=6, mono=True)
    fgl, _, _, _, _ = fg_layer(1010, 540, 1760)
    n = int(dur * FPS)
    for fi in range(n):
        t = fi / FPS
        f = hero * 0.24  # dimmed real landing as plate
        f *= vignette_mask()[..., None]
        f += grain_plates()[fi % 10][..., None] * 0.6
        pr = ease_out(t / 0.5)
        f = composite(f, wipe_up(shift_layer(t1, int(-10 * (1 - pr)), 0), pr))
        f = composite(f, wipe_up(shift_layer(t2, int(-7 * (1 - ease_out((t - 0.22) / 0.6))), 0),
                                 ease_out((t - 0.22) / 0.6)))
        dx_f = int(28 * (1 - motion(t, 0.05, 1.0)))
        f = composite(f, shift_layer(fgl, dx_f, 0))
        f = composite(f, apply_alpha(cap, clamp01((t - 1.4) / 0.4)))
        f = fw_shift_zoom(f, 1.0 + 0.018 * (t / dur))
        fw.push(f)
    fw.finish(out_path)


# ═══════════════════ ACT III — MIDPOINT THUMBNAIL (6-10s) ══════════════
def act_a3(out_path, dur=4.0):
    """ОДИН ДВИЖОК. / ЛЮБОЙ БИЗНЕС. + 3 verified visuals on beats 14/16/18."""
    fw = FrameWriter("a3")
    h1 = type_layer(["ОДИН ДВИЖОК."], fit_size("ОДИН ДВИЖОК.", 1000), LIME, 540, 330, tracking=6)
    h2 = type_layer(["ЛЮБОЙ БИЗНЕС."], fit_size("ЛЮБОЙ БИЗНЕС.", 1000), WHITE, 540, 330, tracking=6)
    cards = [
        ("ПРОКАТ", os.path.join(WK, "img", "ducati.jpg"), 0.45),
        ("КАТАЛОГ", os.path.join(WK, "ui", "case.png"), 0.30),
        ("ЗАЯВКИ", os.path.join(WK, "ui", "qualification.png"), 0.22),
    ]
    cw, chh = 300, 620
    xs = [540 - 320, 540, 540 + 320]
    entry_t = [1.0, 2.0, 3.0]      # beats 14/16/18 == 7/8/9s
    n = int(dur * FPS)
    for fi in range(n):
        t = fi / FPS
        f = base_frame(fi)
        f = composite(f, glow_field(LIME, radius=600, strength=0.20, cx=540, cy=400))
        # heading swap at 1.9s (on half-beat after «ОДИН ДВИЖОК.» lands)
        if t < 1.9:
            f = composite(f, wipe_up(h1, motion(t, 0.0, 0.35)))
        else:
            f = composite(f, h2)
        for (label, path, fy), x0, et in zip(cards, xs, entry_t):
            p = motion(t, et, et + 0.4)
            if p <= 0:
                continue
            img = photo_cover(path, cw, chh, fy)
            img = np.clip(img * 1.35 + 12, 0, 255)      # UI screenshots are dark: lift for phone readability
            card = np.zeros((H, W, 4), np.float32)
            dy = int((1 - p) * 260)
            y0 = 900 + dy
            xx = int(x0 - cw / 2); yy = y0 - chh // 2
            card[yy:yy + chh, xx:xx + cw, :3] = img * (0.55 + 0.45 * p)
            card[yy:yy + chh, xx:xx + cw, 3] = 255 * p
            chip = chip_layer(label, x0, yy + chh + 56)
            chip = apply_alpha(chip, p)
            f = composite(f, card)
            f = composite(f, chip)
        fw.push(f)
    fw.finish(out_path)


# ═══════════════════ ACT IV — EXPLANATION (10-16s) ═════════════════════
def act_a4(out_path, dur=6.0):
    """ВИТРИНА. / КАТАЛОГ. / CRM. / ТВОЙ РЕПОЗИТОРИЙ. — real UI evidence."""
    fw = FrameWriter("a4")
    segs = [
        ("ВИТРИНА.", os.path.join(WK, "ui", "hero.png"), 0.40, 0.0),
        ("КАТАЛОГ.", os.path.join(WK, "ui", "case.png"), 0.28, 1.5),
        ("CRM.", os.path.join(WK, "ui", "qualification.png"), 0.20, 3.0),
    ]
    n = int(dur * FPS)
    term = ["$ git clone sly13/business", "$ agent deploy --prod", "OK: БИЗНЕС В ТВОЁМ РЕПОЗИТОРИИ"]
    for fi in range(n):
        t = fi / FPS
        f = base_frame(fi)
        f = composite(f, glow_field(LIME, radius=620, strength=0.16, cx=540, cy=500))
        seg_i = 0
        for i, (_, _, _, st) in enumerate(segs):
            if t >= st:
                seg_i = i
        label, path, fy, st = segs[seg_i]
        lt = t - st
        # UI crop panel: 880x1000, pan drift + scale-in on each sub-beat
        pw, ph = 880, 1000
        img = photo_cover(path, pw, ph, fy)
        img = np.clip(img * 1.3 + 10, 0, 255)   # lift dark UI crops for phone size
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
        dim = 0.45 if t >= 4.5 else 1.0          # dim panel while terminal lines speak
        av = (0.35 + 0.65 * p) * dim
        panel[py0:py0 + avail, xs_dst:xs_dst + min(cw2 - xs_src, W - xs_dst), :3] = \
            crop[:avail, xs_src:xs_src + min(cw2 - xs_src, W - xs_dst)]
        panel[py0:py0 + avail, xs_dst:xs_dst + min(cw2 - xs_src, W - xs_dst), 3] = 255 * av
        f = composite(f, panel)
        tl = type_layer([label], fit_size(label, 760), LIME, 540, 200, tracking=8)
        f = composite(f, wipe_up(tl, p))
        chip = chip_layer(f"0{seg_i + 1} / РЕАЛЬНЫЙ ИНТЕРФЕЙС", 540, 1630, size=30)
        f = composite(f, apply_alpha(chip, p))
        # terminal segment 14.5-16
        if t >= 4.5:
            tp = motion(t - 4.5, 0, 0.4)
            lines_shown = max(1, int(tp * 3))
            for li in range(lines_shown):
                ln = type_layer([term[li]], 40, LIME if li == 2 else WHITE, 540,
                                900 + li * 90, mono=True, tracking=2, uppercase=False)
                f = composite(f, apply_alpha(ln, clamp01((t - 4.5 - li * 0.35) / 0.25)))
        fw.push(f)
    fw.finish(out_path)


# ═══════════════════ ACT V — SATISFYING REVEAL (16-20s) ════════════════
def act_a5(out_path, dur=4.0):
    """НЕ ПРОСТО САЙТ. (slam on accent) -> СИСТЕМА ДЛЯ БИЗНЕСА. Cutout evolves."""
    fw = FrameWriter("a5")
    s1 = fit_size("НЕ ПРОСТО САЙТ.", 1020)
    t1 = type_layer(["НЕ ПРОСТО САЙТ."], s1, LIME, 540, 400, tracking=4)
    t2 = type_layer(["СИСТЕМА", "ДЛЯ БИЗНЕСА."], fit_size("ДЛЯ БИЗНЕСА.", 1000), WHITE, 540,
                    400 + int(s1 * 1.12), tracking=6)
    cap = type_layer(["ПЛАТФОРМА. НЕ ШАБЛОН."], 40, DIMG, 540, 1560, tracking=8, mono=True)
    fgl, _, _, _, _ = fg_layer(1000, 540, 1850)   # different position: lower, slams down
    n = int(dur * FPS)
    for fi in range(n):
        t = fi / FPS
        f = base_frame(fi)
        surge = max(0.0, 1.0 - t / 0.8)
        f = composite(f, glow_field(LIME, radius=760, strength=0.5 + 0.3 * surge, cx=540, cy=1400))
        if t < 2.0:
            p = motion(t, 0.0, 0.30)
            f = composite(f, wipe_up(t1, p))
            dx_f = int(-48 * (1 - p))          # slam parallax 48px from left
            dy_f = int(-60 * (1 - p))          # drops INTO the last line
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
        f = composite(f, apply_alpha(cap, clamp01((t - 2.6) / 0.4)))
        fw.push(f)
    fw.finish(out_path)


# ═══════════════════════ ACT VI — MAIN CTA (20-23s) ════════════════════
def make_qr(url, box_px=560):
    import qrcode
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=10, border=4)
    qr.add_data(url)
    qr.make(fit=True)
    return qr.make_image(fill_color="black", back_color="white").convert("RGB")


def act_cta(out_path, url, dur=3.0):
    fw = FrameWriter("cta")
    tl = type_layer(["ПРОВЕРИТЬ ЗАДАЧУ."], fit_size("ПРОВЕРИТЬ ЗАДАЧУ.", 980), LIME, 540, 300, tracking=4)
    sub = type_layer(["SALAVEY13 — ПЛАТФОРМА ПРОКАТА И СЕРВИСОВ"], 30, WHITE, 540, 470, tracking=4, mono=True)
    qr_img = make_qr(url)
    qw = 560
    qr_img = qr_img.resize((qw, qw), Image.NEAREST)
    qr_arr = np.array(qr_img, dtype=np.float32)
    cap = type_layer([url], 32, DIMG, 540, 1520, mono=True, tracking=1, uppercase=False)
    n = int(dur * FPS)
    for fi in range(n):
        t = fi / FPS
        f = base_frame(fi)
        f = composite(f, glow_field(LIME, radius=700, strength=0.22, cx=540, cy=960))
        p = motion(t, 0.0, 0.4)
        f = composite(f, wipe_up(tl, p))
        f = composite(f, apply_alpha(sub, clamp01((t - 0.3) / 0.35)))
        # QR on white plate, static entrance (no animation OVER the code)
        qp = clamp01((t - 0.45) / 0.3)
        if qp > 0:
            pad = 40
            plate = np.zeros((H, W, 4), np.float32)
            x0, y0 = 540 - qw // 2 - pad, 700 - pad
            plate[y0:y0 + qw + 2 * pad, x0:x0 + qw + 2 * pad] = (255, 255, 255, 255 * min(1, qp))
            f = composite(f, plate)
            ql = np.zeros((H, W, 4), np.float32)
            ql[700:700 + qw, 540 - qw // 2:540 + qw // 2, :3] = qr_arr
            ql[700:700 + qw, 540 - qw // 2:540 + qw // 2, 3] = 255 * qp   # alpha ONLY in QR box
            f = composite(f, ql)
        f = composite(f, apply_alpha(cap, clamp01((t - 0.9) / 0.35)))
        fw.push(f)
    fw.finish(out_path)


# ═══════════════════ ACT VII — AFTER-CREDITS (23-26s) ══════════════════
def act_after(out_path, dur=3.0):
    fw = FrameWriter("after")
    q1 = type_layer(["А ЭТОТ РИЛС?"], fit_size("А ЭТОТ РИЛС?", 900), WHITE, 540, 800, tracking=6)
    q2 = type_layer(["СОБРАН НАШИМ", "AI-ПАЙПЛАЙНОМ."], fit_size("AI-ПАЙПЛАЙНОМ.", 980), LIME,
                    540, 700, tracking=4)
    q3 = type_layer(["ЭКСПЕРИМЕНТ. НЕ ГАРАНТИЯ РЕЗУЛЬТАТА."], 28, DIMG, 540, 1430,
                    tracking=3, mono=True)
    n = int(dur * FPS)
    for fi in range(n):
        t = fi / FPS
        f = base_frame(fi) * 0.55   # harder tonal shift: darker
        f += grain_plates()[fi % 10][..., None] * 1.4
        if t < 1.3:
            p = motion(t, 0.05, 0.4)
            blink = 1.0 if (t % 0.8) < 0.55 else 0.25
            f = composite(f, apply_alpha(q1, p * blink))
        else:
            p = motion(t - 1.3, 0.0, 0.4)
            f = composite(f, wipe_up(q2, p))
            f = composite(f, apply_alpha(q3, clamp01((t - 2.2) / 0.3)))
        fw.push(f)
    fw.finish(out_path)


# ═══════════════════════════ PROXY A/B ═════════════════════════════
def occlusion_metric():
    """pixel-level proof + readability guard: letters must be occluded at
    settle pose, but keep the copy readable (mission corridor 6-40%)."""
    s1 = fit_size("У ТЕБЯ ЕСТЬ", 940)
    s2 = fit_size("БИЗНЕС.", 700)
    y1 = 430
    t1 = type_layer(["У ТЕБЯ ЕСТЬ"], s1, LIME, 540, y1, tracking=6)
    t2 = type_layer(["БИЗНЕС."], s2, WHITE, 540, y1 + int(s1 * 1.12), tracking=10)
    fgl, _, _, _, _ = fg_layer(1000, 540, 1730)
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


def proxy():
    occlusion_metric()
    act_a1(os.path.join(OUT, "proxy_flat.mp4"), occluded=False, dur=3.0)
    act_a1(os.path.join(OUT, "proxy_occluded.mp4"), occluded=True, dur=3.0)
    # side-by-side contact sheet: same frames, flat | occluded
    import subprocess as sp
    for tt in ("0.6", "1.2", "2.4"):
        for variant in ("flat", "occluded"):
            sp.run(["ffmpeg", "-y", "-v", "error", "-ss", tt, "-i",
                    os.path.join(OUT, f"proxy_{variant}.mp4"), "-frames:v", "1",
                    os.path.join(WK, f"qa/_proxy_{variant}_{tt}.png")], check=True)
    rows = []
    for tt in ("0.6", "1.2", "2.4"):
        a = Image.open(os.path.join(WK, f"qa/_proxy_flat_{tt}.png")).resize((360, 640))
        b = Image.open(os.path.join(WK, f"qa/_proxy_occluded_{tt}.png")).resize((360, 640))
        row = Image.new("RGB", (740, 640), (25, 25, 25))
        row.paste(a, (0, 0)); row.paste(b, (380, 0))
        rows.append(row)
    sheet = Image.new("RGB", (740, 640 * 3 + 20), (25, 25, 25))
    for i, r in enumerate(rows):
        sheet.paste(r, (0, i * 650))
    sheet.save(os.path.join(WK, "qa", "proxy_ab_sheet.png"))
    print("proxy sheet:", os.path.join(WK, "qa", "proxy_ab_sheet.png"))


# ═══════════════════════════ MAIN ══════════════════════════════════
URL = "https://v0-car-test.vercel.app/salavey13"

def main():
    os.makedirs(os.path.join(WK, "qa"), exist_ok=True)
    what = sys.argv[1:] or ["all"]
    if "proxy" in what:
        proxy(); return
    jobs = {
        "a1": lambda: act_a1(os.path.join(OUT, "a1.mp4")),
        "a2": lambda: act_a2(os.path.join(OUT, "a2.mp4")),
        "a3": lambda: act_a3(os.path.join(OUT, "a3.mp4")),
        "a4": lambda: act_a4(os.path.join(OUT, "a4.mp4")),
        "a5": lambda: act_a5(os.path.join(OUT, "a5.mp4")),
        "cta": lambda: act_cta(os.path.join(OUT, "cta.mp4"), URL),
        "after": lambda: act_after(os.path.join(OUT, "after.mp4")),
    }
    for k in (what if "all" not in what else jobs.keys()):
        jobs[k]()


if __name__ == "__main__":
    main()

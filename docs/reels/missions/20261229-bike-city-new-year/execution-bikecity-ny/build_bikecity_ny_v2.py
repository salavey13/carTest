#!/usr/bin/env python3
"""build_bikecity_ny_v2.py — BIKE CITY NEW YEAR ROCK NIGHT, v2 (boss review 2026-12-30).

Boss notes → actions:
  1. QR endcard must point to the WEB APP deep link t.me/oneBikePlsBot/bikecity.
  2. Subtitles → CENTER of screen (pro trick), cool text in upper/lower thirds
     (top = intrigue teasers, bottom = verified fact chips) so nothing overlaps.
  3. NO duplicate photos: v1 reused stage/bar/crowd/hero (8 slots / 4 photos).
     v2 roster: stage, crowd, bar, boss stage photo (full-bleed portrait scene),
     hero (details macro), official poster (reveal object) — every photo once;
     the poster returns only as the designed endcard art (reveal bookend).
  4. Story: HOOK → INTRIGUE → DETAILS → REVEAL. The official event poster
     (bike-city/image_13.jpg, «НОВЫЙ ГОД РОК-НОЧЬ 01.01.2027») becomes the
     reveal prop; a designed DATE card (typographic, crisp) punches on beat.
  5. First transition lands EXACTLY on the strongest measured kick peak
     (v1 cut on k=2 eighth, weak transient 2.4 → felt off).
  6. SNOW ON (medium parallax + wind gusts), fading out before the endcard
     so the QR zone stays clean.
Anti-shimmer split layers kept: gradients/scrims on the STATIC layer; only
photo pixels zoom/pan. All cuts on the flux-verified eighth grid.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bikecity_facts import (S, KICK, VOCAL, B, EIGHTH, FPS, TOTAL, QR_URL,
                            QR_CAPTION, POSTER, POSTER_1080, POSTER_DATE,
                            COPY, ACCENT_BGR, INTRO_BG, MID_BG, HERO, STAGE,
                            BAR, CROWD, SRC_PHOTO, OUT, EXEC, MISSION, r30)

PIPE = "/home/z/my-project/cartest/docs/reels/pipeline"
SRC_MP3 = "/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3"
W, H = 1080, 1920
SS = 1.5
RED = (240, 68, 56)
DARK = (22, 7, 5)
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

# ── v2 copy: thirds + center (boss pro-trick layout) ────────────────────────
TOP3 = {  # upper-third intrigue teasers (creative hooks, zero fact claims)
    "s1": "СМОТРИ ДО КОНЦА", "s2": "ГДЕ?", "s3": "КОГДА?",
    "s4": "ЧТО ТАМ?", "s6": "А ВОТ ДЕТАЛИ", "s7": "АФИША",
}
CHIPS = {  # lower-third VERIFIED facts (snapshot + official poster)
    "s1": "ВХОД СВОБОДНЫЙ", "s2": "БРОНЬ СТОЛОВ ОТКРЫТА",
    "s3": "БОЛЬШАЯ ПОКРОВСКАЯ, 20", "s4": "НИЖНИЙ НОВГОРОД",
    "s6": "НОВОГОДНЯЯ РОК-НОЧЬ", "s7": f"УЖЕ {POSTER_DATE}",
}
CENTER = dict(  # main message, screen center (an5), |word| = accent red
    b="НЕ ПРОСТО |НОЧЬ.|", c1="НОВЫЙ |ГОД|", c2="В |BIKE CITY|",
    e1="НОВОГОДНЯЯ", e2="|РОК-НОЧЬ.|",
)

# ══════════════ STEP 1: audio master — ONE continuous window (unchanged) ═══
def build_audio(total):
    wav = f"{OUT}/music_bikecity.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin",
                    "-i", SRC_MP3, "-ss", f"{S:.3f}", "-t", f"{total + 0.6:.3f}",
                    "-ar", "48000", "-ac", "2",
                    "-af", "aresample=48000:resampler=soxr,afade=t=in:st=0:d=0.003",
                    "-c:a", "pcm_s16le", wav], check=True)
    return wav

# ══════════════ STEP 2: flux peaks + boundary verification ══════════════════
def flux_peaks(t0, t1, thr_pct=88, min_gap=0.15):
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", SRC_MP3,
                          "-ac", "1", "-ar", "22050", "-f", "f32le", "-"],
                         capture_output=True).stdout
    x = np.frombuffer(raw, np.float32)
    HOP = 128
    n = len(x) // HOP
    e = np.sqrt((x[:n * HOP].reshape(n, HOP) ** 2).mean(axis=1) + 1e-12)
    db = 20 * np.log10(e + 1e-9)
    o = np.diff(db); o[o < 0] = 0
    k = np.hanning(9)
    fl = np.convolve(o, k / k.sum(), mode="same")
    t = np.arange(len(fl)) * HOP / 22050
    idx = np.where((t > t0) & (t < t1))[0]
    peaks, strength = [], {}
    for i in idx[1:-1]:
        if fl[i] > np.percentile(fl[idx], thr_pct) and fl[i] >= fl[i - 1] and fl[i] >= fl[i + 1]:
            if not peaks or t[i] - peaks[-1] > min_gap:
                peaks.append(round(float(t[i]), 3))
                strength[round(float(t[i]), 3)] = float(fl[i])
    return peaks, strength

def build_cut_map():
    """v2 grid: intro_exit moved ONTO the kick (k=0) — boss heard the v1 first
    cut off-beat (it landed on a weak k=2 eighth while the strong kick played
    under the card). Hook cut now snaps to the STRONGEST transient (like mid)."""
    peaks, strength = flux_peaks(S + 1.0, S + TOTAL + 0.5)
    bounds, log = {}, {}
    for name, k in GRID.items():
        target = r30(KICK - S + k * EIGHTH)
        ta = S + target
        cand = [p for p in peaks if abs(p - ta) <= 0.14]
        if name in ("mid_entry", "intro_exit"):
            pick = max(cand, key=lambda p: strength[p]) if cand else ta
        else:
            pick = min(cand, key=lambda p: abs(p - ta)) if cand else ta
        v = r30(max(pick - S, target - 0.14))
        bounds[name] = round(v, 3)
        log[name] = dict(grid_video=round(target, 3), snapped_video=round(v, 3),
                         delta_ms=round((v - target) * 1000),
                         peak_strength=round(strength.get(pick, 0), 1),
                         snapped_to_peak=bool(cand))
    c5, c6, c9 = bounds["mid_entry"], bounds["mid_exit"], bounds["ec_entry"]
    mid_hold = round(c6 - c5, 3)
    ec_hold = round(TOTAL - c9, 3)
    assert 0.9 <= mid_hold <= 1.25, f"mid hold {mid_hold}s outside 0.9-1.2 contract"
    assert ec_hold >= 3.9, f"endcard hold {ec_hold}s < 3.9s"
    # v2 guarantee: the hook cut sits on the strongest transient == the kick
    assert bounds["intro_exit"] == bounds["kick"], \
        f"hook cut {bounds['intro_exit']} != kick {bounds['kick']}"
    return dict(S=S, kick_video=round(KICK - S, 3), vocal_video=round(VOCAL - S, 3),
                B_global=B, eighth=EIGHTH, boundaries_video=bounds, snap_log=log,
                mid_hold=mid_hold, ec_hold=ec_hold, total=TOTAL,
                v2_note="intro_exit ON kick (strongest peak) per boss review")

# ══════════════ STEP 3: composition (PIL) ═══════════════════════════════════
def ascent_of(fs):
    return ImageFont.truetype(FONT_B, fs).getmetrics()[0]

def fit_card_fs(text, start_fs, max_w=880):
    fs = start_fs
    while fs > 40:
        tl = ImageDraw.Draw(Image.new("RGB", (8, 8))).textlength(
            text.replace("|", ""), font=ImageFont.truetype(FONT_B, fs)) * 0.88
        if tl <= max_w:
            return fs
        fs -= 4
    return fs

def cover(im, w, h):
    r = max(w / im.width, h / im.height)
    im2 = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x = (im2.width - w) // 2; y = (im2.height - h) // 2
    return im2.crop((x, y, x + w, y + h))

def blurfill_bg(src, ss=SS, band_y=0.36):
    im = Image.open(src).convert("RGB")
    W2, H2 = round(W * ss), round(H * ss)
    bg = cover(im, W2, H2).filter(ImageFilter.GaussianBlur(26))
    bg = Image.eval(bg, lambda p: int(p * 0.55))
    fw = W2
    fh = round(fw * im.height / im.width)
    if fh > H2:
        fh = H2; fw = round(H2 * im.width / im.height)
    fg = im.resize((fw, fh), Image.LANCZOS)
    bg.paste(fg, ((W2 - fw) // 2, int((H2 - fh) * band_y)))
    return bg

def fullbleed_bg(src, ss=SS):
    """Portrait sources (~9:16): true full-bleed cover at supersample."""
    im = Image.open(src).convert("RGB")
    return cover(im, round(W * ss), round(H * ss))

def scrim_layer(y0=1420, power=1.5, a_max=215, center_band=False):
    """Static scrims (anti-shimmer). v2: optional CENTER band for the
    center-screen subtitles (boss pro trick) — soft cosine band 790–1120."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    if center_band:
        for y in range(790, 1120, 4):
            ph = (y - 790) / 330
            a = int(118 * np.sin(np.pi * ph) ** 1.4)
            d.line([(0, y), (W, y)], fill=(8, 6, 5, a))
    for y in range(y0, H, 4):
        a = int(a_max * ((y - y0) / (H - y0)) ** power)
        d.line([(0, y), (W, y)], fill=(8, 6, 5, a))
    return layer

def date_plate_png():
    """ACT reveal card: dark plate, red glow — typography lives in ASS (crisp)."""
    img = Image.new("RGB", (W, H), (16, 9, 7))
    glow = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(glow)
    for r in range(760, 0, -16):
        gd.ellipse([540 - r, 1210 - int(r * 0.72), 540 + r, 1210 + int(r * 0.72)],
                   fill=int(26 * (1 - r / 760)))
    red = Image.new("RGB", (W, H), RED)
    img = Image.composite(red, img, glow)
    d = ImageDraw.Draw(img)
    for y in range(0, H, 4):  # gentle top scrim so the plate isn't flat black
        a = int(30 * (1 - y / H))
        d.line([(0, y), (W, y)], fill=(2, 1, 1, a))
    d.rectangle([36, 36, W - 36, H - 36], outline=(88, 26, 20), width=3)
    return img

def endcard_png():
    """Reveal endcard v2: official poster art (headline crop) + t.me QR."""
    import qrcode
    from PIL import ImageEnhance
    poster = Image.open(POSTER_1080).convert("RGB")
    img = Image.new("RGB", (W, H), DARK)
    top = poster.crop((0, 0, W, 860))
    top = ImageEnhance.Brightness(top).enhance(1.16)
    top = ImageEnhance.Contrast(top).enhance(1.05)
    img.paste(top, (0, 0))
    seam = Image.new("L", (W, 160), 0)
    sd = ImageDraw.Draw(seam)
    for y in range(160):
        sd.line([(0, y), (W, y)], fill=int(255 * (y / 160) ** 1.3))
    img.paste(Image.blend(img.crop((0, 700, W, 860)), Image.new("RGB", (W, 160), DARK), 0.5),
              (0, 700), seam)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 860, W, H], fill=DARK)
    d.text((W // 2, 940), f"{POSTER_DATE} · НОВОГОДНЯЯ РОК-НОЧЬ",
           font=ImageFont.truetype(FONT_B, 40), fill=RED, anchor="mm")
    d.text((W // 2, 1022), COPY["ec_cta"], font=ImageFont.truetype(FONT_B, 78),
           fill=(245, 242, 238), anchor="mm")
    qr = qrcode.QRCode(box_size=10, border=2,
                       error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(QR_URL); qr.make(fit=True)
    qim = qr.make_image(fill_color="black", back_color="white").convert("RGB")
    qim = qim.resize((430, 430), Image.NEAREST)
    plate = Image.new("RGB", (470, 470), (250, 250, 250))
    plate.paste(qim, (20, 20))
    img.paste(plate, ((W - 470) // 2, 1110))
    d.text((W // 2, 1636), QR_CAPTION, font=ImageFont.truetype(FONT_B, 34),
           fill=(210, 214, 218), anchor="mm")
    d.text((W // 2, 1706), COPY["ec_fact1"], font=ImageFont.truetype(FONT_B, 40),
           fill=RED, anchor="mm")
    d.text((W // 2, 1770), COPY["ec_fact2"], font=ImageFont.truetype(FONT_B, 34),
           fill=(210, 200, 196), anchor="mm")
    d.text((W // 2, 1836), "ВСЯ ИНФОРМАЦИЯ И СТОЛЫ — ПО QR",
           font=ImageFont.truetype(FONT_B, 30), fill=(160, 150, 146), anchor="mm")
    return img

# ══════════════ STEP 4: clip builder (zoompan, split layers) ════════════════
def build_clip(bg_jpg, layer_png, out_mp4, dur, motion="center"):
    frames = int(dur * FPS) + 14
    z_in = f"1+0.06*on/{frames}"
    z_out = f"1.06-0.06*on/{frames}"
    z_push = f"1+0.07*on/{frames}"
    z_punch = f"1+0.07/(1+on*0.8)+0.02*on/{frames}"
    z_pan = "1.25"
    z_macro = f"1.45+0.33*on/{frames}"          # details macro: deep, growing
    z_od = f"1.30-0.24*on/{frames}"             # poster reveal: real pull-back
    cx, cy = "iw/2-(iw/zoom)/2", "ih/2-(ih/zoom)/2"
    pan_x = f"(iw-iw/zoom)*on/{frames}"
    pan_xr = f"(iw-iw/zoom)*(1-on/{frames})"
    pan_y = f"(ih-ih/zoom)*on/{frames}"
    macro_x = f"(iw-iw/zoom)*(0.18+0.32*on/{frames})"   # L edge → center
    macro_y = f"(ih-ih/zoom)*0.42"
    cfg = {
        "center":  (z_in, cx, cy),
        "lr":      (z_pan, pan_x, cy),
        "rl":      (z_pan, pan_xr, cy),
        "up":      (z_pan, cx, pan_y),
        "zoomout": (z_out, cx, cy),
        "punch":   (z_punch, cx, cy),
        "push":    (z_push, cx, cy),
        "macro":   (z_macro, macro_x, macro_y),
        "zoomout_deep": (z_od, cx, cy),
    }[motion]
    vf = (f"zoompan=z='{cfg[0]}':x='{cfg[1]}':y='{cfg[2]}'"
          f":d=1:s={W}x{H}:fps={FPS}")
    fc = f"[0:v]{vf}[bg];[bg][1:v]overlay=0:0,format=yuv420p[v]"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin",
                    "-loop", "1", "-framerate", str(FPS), "-i", bg_jpg,
                    "-loop", "1", "-framerate", str(FPS), "-i", layer_png,
                    "-filter_complex", fc, "-map", "[v]", "-t", f"{dur + 0.45:.3f}",
                    "-c:v", "libx264", "-preset", "ultrafast", "-crf", "20",
                    out_mp4], check=True)

# ══════════════ STEP 5: ASS helpers ═════════════════════════════════════════
def card_line(text, baseline, fs, accent=False, punch=False, start_delay=0.0):
    """Designed plate lines (an7, x=90) — the card system from v1.
    v2 fix: colour tag is BRACE-LESS so it merges into the single anim block
    (punch+accent previously emitted `...blur0.6{\c&H..&}}` → libass rendered
    a literal '}' glyph before the text — first exercised by the date card)."""
    top = round(baseline - ascent_of(fs))
    col = r"\c&H" + ACCENT_BGR + r"&" if accent else ""
    if punch:
        anim = (r"{\an7\pos(90,%d)\move(90,%d,90,%d,0,160)\fad(70,50)\fscx88"
                r"\t(0,120,\fscx104)\t(120,220,\fscx100)\blur0.6%s}"
                % (top, top + 22, top, col))
    else:
        clip_y0, clip_y1 = top - 8, top + int(fs * 1.18)
        anim = (r"{\an7\pos(90,%d)\move(90,%d,90,%d,0,300)\fad(180,90)\fscx88"
                r"\clip(80,%d,95,%d)\t(0,330,\clip(80,%d,1000,%d))\blur0.5%s}"
                % (top, top + 30, top, clip_y0, clip_y1, clip_y0, clip_y1, col))
    return dict(text=text, fs=fs, anim=anim, start_delay=start_delay)

def center_sub(text, fs):
    """BOSS PRO TRICK: main message in the MIDDLE of the screen.
    Pop-in scale + glow + slight rise; |word| → accent red (mux accent())."""
    anim = (r"{\an5\pos(540,930)\move(540,962,540,930,0,240)\fad(90,110)"
            r"\fscx72\fscy72\t(0,140,\fscx106\fscy106)\t(140,240,\fscx100\fscy100)"
            r"\blur0.7}")
    return dict(text=text, anim=anim, fs=fs)

def top_third(text):
    """Upper-third teaser: small caps kicker with tracking, red bullet."""
    y = 300
    anim = (r"{\an8\pos(540,%d)\fad(140,120)\fscx86\t(0,200,\fscx100)"
            r"\blur0.3\fscx100\fsp6}" % y)
    return dict(text="• " + text + " •", anim=anim, fs=46)

def chip(text):
    """Lower-third VERIFIED fact chip: opaque dark box via Chip style
    (BorderStyle=3, outline colour = box fill — engine-level, v2)."""
    anim = r"{\an2\pos(540,1608)\fad(150,120)\blur0.2\fscx88\t(0,180,\fscx100)}"
    return dict(text=text, anim=anim, fs=44, style="Chip")

# ══════════════ STEP 6: assemble ════════════════════════════════════════════
GRID = {name: k for name, k in [
    ("kick", 0), ("intro_exit", 0),          # v2: hook cut ON the kick
    ("b1_exit", 8), ("c1_exit", 14), ("c2_exit", 20), ("mid_entry", 27),
    ("mid_exit", 30), ("e1_exit", 36), ("e2_exit", 42), ("ec_entry", 49)]}

def main():
    os.makedirs(OUT, exist_ok=True)
    if not os.path.exists(POSTER_1080):
        p = Image.open(POSTER).convert("RGB")
        p.resize((1080, round(1080 * p.height / p.width)), Image.LANCZOS) \
         .filter(ImageFilter.UnsharpMask(2, 110, 3)).save(POSTER_1080)
    cm = build_cut_map()
    b = cm["boundaries_video"]
    c1, c2, c3 = b["intro_exit"], b["b1_exit"], b["c1_exit"]
    c4, c5, c6 = b["c2_exit"], b["mid_entry"], b["mid_exit"]
    c7, c8, c9 = b["e1_exit"], b["e2_exit"], b["ec_entry"]
    total = cm["total"]
    print("cut map v2:", json.dumps(cm, ensure_ascii=False))
    wav = build_audio(total)

    o = 0.15
    scenes, trans = [], []

    def add(src, motion, t_start, t_end, kind, scrim_y0=1420, prev_overlap=0.0,
            center_band=False):
        dur = round((t_end - t_start) + prev_overlap, 3)
        bid = f"s{len(scenes)}"
        if kind == "plate":
            Image.open(src).convert("RGB").save(f"{OUT}/{bid}_bg.jpg", quality=92)
        elif kind == "fullbleed":
            fullbleed_bg(src).save(f"{OUT}/{bid}_bg.jpg", quality=92)
        else:
            blurfill_bg(src).save(f"{OUT}/{bid}_bg.jpg", quality=92)
        scrim_layer(y0=scrim_y0, center_band=center_band).save(f"{OUT}/{bid}_layer.png")
        build_clip(f"{OUT}/{bid}_bg.jpg", f"{OUT}/{bid}_layer.png",
                   f"{OUT}/{bid}.mp4", dur, motion if isinstance(motion, str) else motion[0])
        scenes.append(dict(id=bid, file=f"{bid}.mp4", offset=0.0,
                           duration=dur, fit="cover"))

    # ACT 1 — HOOK: intro card, cut lands ON the kick (stack-right 0.15 on c1)
    add(INTRO_BG, "center", 0, c1, "plate", scrim_y0=1080, prev_overlap=o)
    trans.append(dict(type="stack", frm="right", dur=o))
    # ACT 2 — INTRIGUE: stage sweep -> crowd push (ГДЕ?)
    add(STAGE, "lr", c1, c2, "photo", center_band=True);  trans.append(dict(type="cut"))
    add(CROWD, "push", c2, c3, "photo", center_band=True, prev_overlap=o)
    trans.append(dict(type="stack", frm="left", dur=o))
    # ACT 3 — INTRIGUE: bar pan -> boss stage photo full-bleed (КОГДА? / ЧТО ТАМ?)
    add(BAR, "rl", c3, c4, "photo", center_band=True);  trans.append(dict(type="cut"))
    add(SRC_PHOTO, "push", c4, c5, "fullbleed", center_band=True);  trans.append(dict(type="cut"))
    # ACT 4 — MID hinge card (punch, hard cuts, no white flash)
    add(MID_BG, "punch", c5, c6, "plate", scrim_y0=1920);  trans.append(dict(type="cut"))
    # details act: hero macro + poster wide (real pull-back reveal)
    add(HERO, "macro", c6, c7, "photo", center_band=True);  trans.append(dict(type="cut"))
    add(POSTER_1080, "zoomout_deep", c7, c8, "fullbleed", center_band=True);  trans.append(dict(type="cut"))
    # ACT 6 — DATE reveal card (punch) -> xfade breath into QR endcard
    add_date_plate()
    add(f"{OUT}/s8_bg.jpg", "punch", c8, c9, "plate", scrim_y0=1920, prev_overlap=0.24)
    trans.append(dict(type="xfade", effect="fade", dur=0.24))
    endcard_png().save(f"{OUT}/endcard.png")

    # timeline self-check: simulate mux_pro acc exactly (1-frame tolerance)
    assert abs(scenes[0]["duration"] - (c1 + o)) <= 0.001, "intro must carry stack overlap"
    durs_all = [s["duration"] for s in scenes] + [round(total - c9, 3)]
    acc, starts = 0.0, [0.0]
    for k in range(1, len(durs_all)):
        t = trans[k - 1]
        ov = float(t.get("dur", 0.6)) if t["type"] != "cut" else 0.0
        acc = acc + durs_all[k - 1] - ov
        starts.append(round(acc, 3))
    for name, got, want in zip(["s1", "s2", "s3", "s4", "mid", "s6", "s7", "s8", "ec"],
                               starts[1:], [c1, c2, c3, c4, c5, c6, c7, c8, c9]):
        assert abs(got - want) <= 0.034, f"timeline drift: {name} starts {got}, expected {want}"
    print("timeline check OK: starts", starts[1:])

    # ── subtitles v2: center message + upper teaser + lower chip ──
    subs = []

    def push(cd, t0, t1):
        d = dict(start=round(t0 + cd.get("start_delay", 0), 3),
                 end=round(t1, 3), text=cd["text"], anim=cd["anim"],
                 fs=cd.get("fs"))
        if cd.get("style"):
            d["style"] = cd["style"]
        subs.append(d)

    # intro card (hook) — v1 system
    push(card_line(COPY["intro_l1"], 1250, fit_card_fs(COPY["intro_l1"], 104)),
         0.18, c1 - 0.10)
    push(card_line("|" + COPY["intro_l2"], 1390, fit_card_fs(COPY["intro_l2"], 128)),
         0.28, c1 - 0.10)
    push(dict(text=COPY["intro_kicker"],
              anim=r"{\an7\pos(90,%d)\fad(260,110)\fs34\fscx92\blur0.25}"
                   % round(1510 - ascent_of(34)), fs=34), 0.30, c1 - 0.10)

    # intrigue act: center message across two scenes + top teasers + chips
    bs = center_sub(CENTER["b"], 96)
    subs.append(dict(start=round(c1 + 0.30, 3), end=round(c3 - 0.15, 3),
                     text=bs["text"], anim=bs["anim"], fs=96))
    push(top_third(TOP3["s1"]), c1 + 0.12, c2 - 0.10)
    push(top_third(TOP3["s2"]), c2 + 0.10, c3 - 0.12)
    push(chip(CHIPS["s1"]), c1 + 0.35, c2 - 0.12)
    push(chip(CHIPS["s2"]), c2 + 0.15, c3 - 0.15)

    cs1 = center_sub(CENTER["c1"], 108); cs2 = center_sub(CENTER["c2"], 96)
    subs.append(dict(start=round(c3 + 0.25, 3), end=round(c4 - 0.10, 3),
                     text=cs1["text"], anim=cs1["anim"], fs=108))
    subs.append(dict(start=round(c4 + 0.10, 3), end=round(c5 - 0.10, 3),
                     text=cs2["text"], anim=cs2["anim"], fs=96))
    push(top_third(TOP3["s3"]), c3 + 0.10, c4 - 0.10)
    push(top_third(TOP3["s4"]), c4 + 0.10, c5 - 0.10)
    push(chip(CHIPS["s3"]), c3 + 0.30, c4 - 0.12)
    push(chip(CHIPS["s4"]), c4 + 0.15, c5 - 0.12)

    # mid hinge card — v1 system
    push(card_line(COPY["mid_l1"], 1160, 140, punch=True), c5 + 0.03, c6 - 0.05)
    push(card_line("|" + COPY["mid_l2"], 1320, fit_card_fs(COPY["mid_l2"], 96), punch=True),
         c5 + 0.11, c6 - 0.05)
    push(dict(text=COPY["mid_kicker"],
              anim=r"{\an7\pos(90,%d)\fad(200,80)\fs34\fscx92\blur0.25}"
                   % round(1480 - ascent_of(34)), fs=34), c5 + 0.15, c6 - 0.05)

    es1 = center_sub(CENTER["e1"], 100); es2 = center_sub(CENTER["e2"], 104)
    subs.append(dict(start=round(c6 + 0.25, 3), end=round(c7 + 0.95, 3),
                     text=es1["text"], anim=es1["anim"], fs=100))
    # v2 fix: es2 must END before the DATE card (no text-on-card collision;
    # v1's linger-into-next-scene pattern only worked over plain photo reprises)
    subs.append(dict(start=round(c7 + 1.00, 3), end=round(c8 - 0.10, 3),
                     text=es2["text"], anim=es2["anim"], fs=104))
    push(top_third(TOP3["s6"]), c6 + 0.10, c7 - 0.10)
    push(top_third(TOP3["s7"]), c7 + 0.10, c8 - 0.10)
    push(chip(CHIPS["s6"]), c6 + 0.30, c7 - 0.12)
    push(chip(CHIPS["s7"]), c7 + 0.15, c8 - 0.12)

    # DATE reveal card — typography in ASS (crisp), answers the КОГДА? teaser
    date_fs = fit_card_fs(POSTER_DATE, 158)
    push(card_line("ДАТА", 880, 48, accent=True, punch=True), c8 + 0.03, c9 - 0.05)
    push(card_line(POSTER_DATE, 1090, date_fs, punch=True), c8 + 0.10, c9 - 0.05)
    push(card_line("НОВОГОДНЯЯ РОК-НОЧЬ", 1260, 62, punch=True), c8 + 0.18, c9 - 0.05)
    push(dict(text="ВХОД СВОБОДНЫЙ",
              anim=r"{\an7\pos(90,%d)\fad(200,80)\fs40\fscx92\blur0.25}"
                   % round(1420 - ascent_of(40)), fs=40), c8 + 0.26, c9 - 0.05)

    recipe = dict(
        slug="bikecity-new-year-rock", outdir=OUT, width=W, height=H, fps=FPS,
        scenes=scenes, transitions=trans, subtitles=subs,
        endcard=dict(image="endcard.png", duration=round(total - c9, 3)),
        look=dict(sharpen=0.32, contrast=1.05, saturation=1.06, brightness=0.004,
                  cool=0.0, vignette="PI/4.8", grain=4,
                  exclude_scenes=["s0", "s5", "s8", "endcard"]),
        snow=dict(file="snow_overlay.mp4", opacity=1.0),
        audio_pro=dict(file="music_bikecity.wav", lufs=-14, fade_out=0.9),
        encode=dict(preset="medium", crf=18),
        sub_style=dict(accent_bgr=ACCENT_BGR, alignment=2, fontsize=66, glow=1.2,
                       spacing=1.2, outline=3.2, shadow=1.6, margin_v=240),
    )
    json.dump(recipe, open(f"{OUT}/recipe.json", "w"), ensure_ascii=False, indent=1)
    write_gate_a_jsons_v2(cm)

    # SNOW — boss: «Where snow???» → medium parallax + wind, gone before endcard
    snow_mp4 = f"{OUT}/snow_overlay.mp4"
    subprocess.run(["python3", f"{PIPE}/snow_overlay.py", "--duration", f"{total:.3f}",
                    "--preset", "medium", "--wind", "--seed", "7",
                    "--fade-in", "0.6:1.6", "--fade-out", f"{c8 + 0.2:.2f}:{c9 - 0.15:.2f}",
                    "--out", snow_mp4], check=True)

    run = subprocess.run(["python3", f"{PIPE}/mux_pro.py", f"{OUT}/recipe.json"],
                         capture_output=True, text=True)
    print(run.stdout[-1600:])
    if run.returncode != 0:
        print(run.stderr[-1800:]); sys.exit(1)
    print("RENDER OK v2:", f"{OUT}/bikecity-new-year-rock.mp4")

def add_date_plate():
    """s8 background plate (drawn right in place so scene index lines up)."""
    date_plate_png().save(f"{OUT}/s8_bg.jpg", quality=92)

def write_gate_a_jsons_v2(cm):
    """Gate A manifests for v2 (story roster, no duplicates; poster provenance)."""
    import hashlib
    def sha(p):
        h = hashlib.sha256()
        with open(p, "rb") as f:
            for c in iter(lambda: f.read(1 << 20), b""):
                h.update(c)
        return h.hexdigest()
    scenario = {
        "mission": "20261229-bike-city-new-year", "version": "v2 (boss review)",
        "title": "BIKE CITY — NEW YEAR ROCK NIGHT (hook → intrigue → details → reveal)",
        "format": "1080x1920@30 H264 High yuv420p tv/bt709 faststart, AAC",
        "duration_target_s": [22, 25], "planned_total_s": TOTAL,
        "boss_notes_applied": [
            "QR → web app deep link t.me/oneBikePlsBot/bikecity (probed 200)",
            "center-screen subtitles + upper teasers + lower verified chips",
            "zero duplicate photos (v1 reused stage/bar/crowd/hero)",
            "story arc: hook → intrigue → details → reveal (official poster + date card)",
            "first cut ON the strongest kick peak (v1 cut on weak k=2 eighth)",
            "snow ON: medium parallax + wind, fades out before the QR endcard",
        ],
        "story_acts": [
            dict(act="HOOK", window_s=[0.0, "intro_exit@=kick"],
                 copy="ЭТО БУДЕТ / ГРОМКО. + kicker BIKE CITY / NEW YEAR",
                 visual="precook intro plate", motion="drift zoom; title rise/wipe; cut ON kick"),
            dict(act="INTRIGUE", window_s=["=kick", "c1_exit@6.97"],
                 copy="center «НЕ ПРОСТО НОЧЬ.» + top «СМОТРИ ДО КОНЦА»→«ГДЕ?» + chips",
                 visual="stage sweep → crowd push", motion="pan / push on eighth grid"),
            dict(act="INTRIGUE (partial)", window_s=["6.97", "mid_entry@11.17"],
                 copy="center «НОВЫЙ ГОД» / «В BIKE CITY» + top «КОГДА?»→«ЧТО ТАМ?»",
                 visual="bar pan → boss stage photo FULL-BLEED portrait scene",
                 motion="pan / push; boss photo promoted from plate-only to scene"),
            dict(act="HINGE", window_s=["11.17", "12.27"],
                 copy="РОК. / НОВЫЙ ГОД. (mid plate punch)", visual="mid-stage-v2 plate",
                 motion="punch on measured accent"),
            dict(act="DETAILS", window_s=["12.27", "e2_exit@16.2"],
                 copy="center «НОВОГОДНЯЯ» / «РОК-НОЧЬ.» + top «А ВОТ ДЕТАЛИ»→«АФИША»",
                 visual="hero MACRO pan (bike in neon) → official poster wide",
                 motion="macro 1.45→1.78 L→C; poster zoom-out"),
            dict(act="REVEAL-DATE", window_s=["16.2", "ec_entry@18.47"],
                 copy="ДАТА / 01.01.2027 / НОВОГОДНЯЯ РОК-НОЧЬ / ВХОД СВОБОДНЫЙ",
                 visual="designed date plate (crisp ASS typography, red glow)",
                 motion="punch on beat; snow fades out before endcard"),
            dict(act="REVEAL-QR", window_s=["18.47", "22.553"],
                 copy="УЗНАТЬ ПОДРОБНОСТИ + QR t.me/oneBikePlsBot/bikecity",
                 visual="official poster art headline crop + dark QR field",
                 motion="xfade 0.24 breath; QR hold 4.09s >= 120 frames"),
        ],
        "event_facts_shown": dict(
            verified_claims=["ВХОД СВОБОДНЫЙ", "БРОНЬ СТОЛОВ ОТКРЫТА",
                             "БОЛЬШАЯ ПОКРОВСКАЯ, 20", "НИЖНИЙ НОВГОРОД"],
            poster_sourced=dict(date=POSTER_DATE,
                                provenance="official carpix asset bike-city/image_13.jpg",
                                master_todo="sync Supabase occurrences (snapshot still has none)"),
        ),
        "excluded": {"date/time/programme beyond poster": "no occurrences in snapshot",
                     "tickets/registration CTA": "brief: no tickets promise",
                     "venue logo watermark": "private-review guard"},
        "source_revision": {"note": "see git commit; sha16 of inputs in assets.json"},
    }
    assets = {
        "inventory": dict(
            audio=sha(f"{OUT}/music_bikecity.wav"),
            boss_stage_photo=sha(SRC_PHOTO),
            intro_stage_webp=sha(INTRO_BG), poster_1080=sha(POSTER_1080),
            carpix_hero=sha(HERO), carpix_stage=sha(STAGE), carpix_bar=sha(BAR),
            carpix_crowd=sha(CROWD)),
        "policy": ("v2 ROSTER — every photo used EXACTLY ONCE: stage(s1), crowd(s2), "
                   "bar(s3), boss stage photo(s4, full-bleed scene), hero(s6 macro), "
                   "poster(s7). Poster art returns ONLY as the designed endcard art "
                   "crop (reveal bookend, different framing). No scattered reprises."),
        "poster_provenance": "carpix bike-city/image_13.jpg — official event poster (date printed on it)",
    }
    audio = {
        "file": "Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3",
        "source_window": [S, round(S + TOTAL, 3)],
        "anchors": dict(kick=KICK, vocal=VOCAL, beat_s=B, bpm=round(60 / B, 1)),
        "v2_change": "cut grid unchanged EXCEPT intro_exit moved onto the kick "
                     "(strongest peak) — boss heard the v1 first transition off-beat",
        "master_rules": "ONE continuous window, loudnorm -14 LUFS linear, 0.9s tail fade",
    }
    focus = {
        "motion_rules": "motivated motion only; v2 adds macro (details) and keeps "
                        "punch/pan/push/stack/xfade; zero static scenes",
        "hype_tricks_v2": ["center-screen subs (pro trick)", "upper-third teasers",
                           "lower-third fact chips", "poster reveal + date card punch",
                           "snow parallax with wind", "macro details act"],
    }
    json.dump(cm, open(f"{OUT}/beat-map-bikecity.json", "w"), ensure_ascii=False, indent=1)
    for name, obj in [("scenario.json", scenario), ("assets.json", assets),
                      ("audio.json", audio), ("focus-plans.json", focus)]:
        json.dump(obj, open(os.path.join(MISSION, name), "w", encoding="utf-8"),
                  ensure_ascii=False, indent=1)
        print("wrote", name)

if __name__ == "__main__":
    main()

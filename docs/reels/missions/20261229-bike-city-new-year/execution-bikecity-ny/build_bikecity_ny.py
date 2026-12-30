#!/usr/bin/env python3
"""build_bikecity_ny.py — BIKE CITY NEW YEAR ROCK NIGHT teaser
(mission 20261229-bike-city-new-year, contract aa1abe6).

Four acts on ONE continuous Big Dawgs window (hash == reel-b cache):
  0–3.00 intro card «ЭТО БУДЕТ / ГРОМКО.»
  3.00–6.97 light sweeps «НЕ ПРОСТО НОЧЬ.»
  6.97–11.27 partial «НОВЫЙ ГОД / В BIKE CITY»
  11.27–12.27 MID card «РОК. / НОВЫЙ ГОД.» (punch on measured accent)
  12.27–18.53 explanation «НОВОГОДНЯЯ / РОК-НОЧЬ.»
  18.53–22.55 reveal endcard «УЗНАТЬ ПОДРОБНОСТИ» + QR (hold 4.02s)
Anti-shimmer split layers (card_clip lesson): gradients/text scrims live on the
STATIC layer; only photo pixels zoom/pan. Photo scenes use blur-fill band comps
(16:9 sources stay sharp, fit-width) at 1.5x supersample for smooth zoompan.
No snow (not in contract), no white flash into mid, all cuts on eighth grid.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bikecity_facts import (S, KICK, VOCAL, B, EIGHTH, FPS, EC_HOLD, TOTAL,
                            GRID, COPY, ACCENT_BGR, INTRO_BG, MID_BG, HERO,
                            STAGE, BAR, CROWD, QR_URL, OUT, EXEC, MISSION,
                            write_gate_a_jsons, r30)

PIPE = "/home/z/my-project/cartest/docs/reels/pipeline"
SRC_MP3 = "/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3"
W, H = 1080, 1920
SS = 1.5
RED = (240, 68, 56)
DARK = (22, 7, 5)
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

# ══════════════ STEP 1: audio master — ONE continuous window ══════════════
def build_audio(total):
    wav = f"{OUT}/music_bikecity.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin",
                    "-i", SRC_MP3, "-ss", f"{S:.3f}", "-t", f"{total + 0.6:.3f}",
                    "-ar", "48000", "-ac", "2",
                    "-af", "aresample=48000:resampler=soxr,afade=t=in:st=0:d=0.003",
                    "-c:a", "pcm_s16le", wav], check=True)
    d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                              "format=duration", "-of", "csv=p=0", wav],
                             capture_output=True, text=True).stdout)
    print(f"audio master: {d:.2f}s (source window {S:.2f}–{S + total:.2f})")
    return wav

# ══════════════ STEP 2: flux peaks + boundary verification ═════════════════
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
    """Boundaries on eighth grid, each snapped to a measured flux peak.
    Mid entry additionally = strongest accent in its window (contract:
    single punch-in on measured accent)."""
    peaks, strength = flux_peaks(S + 1.0, S + TOTAL + 0.5)
    bounds, log = {}, {}
    for name, k in GRID.items():
        target = r30(KICK - S + k * EIGHTH)          # video time, frame-aligned
        ta = S + target                               # audio time
        cand = [p for p in peaks if abs(p - ta) <= 0.14]
        if name == "mid_entry":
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
    return dict(S=S, kick_video=round(KICK - S, 3), vocal_video=round(VOCAL - S, 3),
                B_global=B, eighth=EIGHTH, boundaries_video=bounds, snap_log=log,
                mid_hold=mid_hold, ec_hold=ec_hold, total=TOTAL)

# ══════════════ STEP 3: composition (PIL) ══════════════════════════════════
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
    """Supersampled comp: blurred dark cover bg + sharp fit-width photo band
    (16:9 sources keep native sharpness at fit-width <= 1080)."""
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

def scrim_layer(y0=1420, power=1.5, a_max=215):
    """Static bottom scrim (anti-shimmer: gradients never live on the zooming bg)."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for y in range(y0, H, 4):
        a = int(a_max * ((y - y0) / (H - y0)) ** power)
        d.line([(0, y), (W, y)], fill=(8, 6, 5, a))
    return layer

def endcard_png():
    import qrcode
    from PIL import ImageEnhance
    img = Image.new("RGB", (W, H), DARK)
    hero = Image.open(HERO).convert("RGB")
    top = cover(hero, W, 860)
    top = ImageEnhance.Brightness(top).enhance(1.22)
    top = ImageEnhance.Contrast(top).enhance(1.06)
    img.paste(top, (0, 0))
    seam = Image.new("L", (W, 160), 0)
    sd = ImageDraw.Draw(seam)
    for y in range(160):
        sd.line([(0, y), (W, y)], fill=int(255 * (y / 160) ** 1.3))
    img.paste(Image.blend(img.crop((0, 700, W, 860)), Image.new("RGB", (W, 160), DARK), 0.5),
              (0, 700), seam)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 860, W, H], fill=DARK)
    d.text((W // 2, 940), COPY["ec_kicker"], font=ImageFont.truetype(FONT_B, 40),
           fill=RED, anchor="mm")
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
    d.text((W // 2, 1636), "v0-car-test.vercel.app/franchize/bike-city",
           font=ImageFont.truetype(FONT_B, 31), fill=(200, 206, 212), anchor="mm")
    d.text((W // 2, 1706), COPY["ec_fact1"], font=ImageFont.truetype(FONT_B, 40),
           fill=RED, anchor="mm")
    d.text((W // 2, 1770), COPY["ec_fact2"], font=ImageFont.truetype(FONT_B, 34),
           fill=(210, 200, 196), anchor="mm")
    d.text((W // 2, 1836), COPY["ec_tg"], font=ImageFont.truetype(FONT_B, 30),
           fill=(160, 150, 146), anchor="mm")
    return img

# ══════════════ STEP 4: clip builder (zoompan, split layers) ═══════════════
def build_clip(bg_jpg, layer_png, out_mp4, dur, motion="center"):
    frames = int(dur * FPS) + 14                     # +0.45s mux tail pad
    z_in = f"1+0.06*on/{frames}"
    z_out = f"1.06-0.06*on/{frames}"
    z_push = f"1+0.07*on/{frames}"
    z_punch = f"1+0.07/(1+on*0.8)+0.02*on/{frames}"   # fast settle, no commas
    z_pan = "1.25"                                    # headroom for sweeps
    cx, cy = "iw/2-(iw/zoom)/2", "ih/2-(ih/zoom)/2"
    pan_x = f"(iw-iw/zoom)*on/{frames}"
    pan_xr = f"(iw-iw/zoom)*(1-on/{frames})"
    pan_y = f"(ih-ih/zoom)*on/{frames}"
    cfg = {
        "center":  (z_in, cx, cy),
        "lr":      (z_pan, pan_x, cy),
        "rl":      (z_pan, pan_xr, cy),
        "up":      (z_pan, cx, pan_y),
        "zoomout": (z_out, cx, cy),
        "punch":   (z_punch, cx, cy),
        "push":    (z_push, cx, cy),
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

# ══════════════ STEP 5: ASS helpers ════════════════════════════════════════
def card_line(text, baseline, fs, accent=False, punch=False, start_delay=0.0):
    top = round(baseline - ascent_of(fs))
    col = r"{\c&H" + ACCENT_BGR + r"&}" if accent else ""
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

def bottom_sub(text, fs=66, y=1552):
    anim = r"{\an2\move(540,%d,540,%d,0,260)\fad(90,90)\blur0.5\fs%d}" % (y + 38, y, fs)
    return dict(text=text, anim=anim, fs=fs)

# ══════════════ STEP 6: assemble ═══════════════════════════════════════════
def main():
    os.makedirs(OUT, exist_ok=True)
    cm = build_cut_map()
    b = cm["boundaries_video"]
    c1, c2, c3 = b["intro_exit"], b["b1_exit"], b["c1_exit"]
    c4, c5, c6 = b["c2_exit"], b["mid_entry"], b["mid_exit"]
    c7, c8, c9 = b["e1_exit"], b["e2_exit"], b["ec_entry"]
    total = cm["total"]
    print("cut map:", json.dumps(cm, ensure_ascii=False))
    write_gate_a_jsons(cut_map=cm)
    wav = build_audio(total)

    o = 0.15
    scenes, trans = [], []

    def add(src, motion, t_start, t_end, kind, scrim_y0=1420, prev_overlap=0.0):
        dur = round((t_end - t_start) + prev_overlap, 3)
        bid = f"s{len(scenes)}"
        if kind == "plate":
            Image.open(src).convert("RGB").save(f"{OUT}/{bid}_bg.jpg", quality=92)
            mo = motion
        else:
            blurfill_bg(src).save(f"{OUT}/{bid}_bg.jpg", quality=92)
            mo = motion
        scrim_layer(y0=scrim_y0).save(f"{OUT}/{bid}_layer.png")
        build_clip(f"{OUT}/{bid}_bg.jpg", f"{OUT}/{bid}_layer.png",
                   f"{OUT}/{bid}.mp4", dur, mo)
        scenes.append(dict(id=bid, file=f"{bid}.mp4", offset=0.0,
                           duration=dur, fit="cover"))

    # ACT 1 — intro card 0 -> c1 (stack-right 0.15 lands ON c1)
    add(INTRO_BG, "center", 0, c1, "plate", scrim_y0=1080, prev_overlap=o)
    trans.append(dict(type="stack", frm="right", dur=o))
    # ACT 2 — stage sweep -> crowd push
    add(STAGE, "lr", c1, c2, "photo");  trans.append(dict(type="cut"))
    add(CROWD, "push", c2, c3, "photo", prev_overlap=o)
    trans.append(dict(type="stack", frm="left", dur=o))
    # ACT 3 — bar pan -> hero up-pan
    add(BAR, "rl", c3, c4, "photo");  trans.append(dict(type="cut"))
    add(HERO, "up", c4, c5, "photo");  trans.append(dict(type="cut"))
    # ACT 4 — MID card (punch, hard cut in/out, no white flash)
    add(MID_BG, "punch", c5, c6, "plate", scrim_y0=1920)   # plate scrim baked
    trans.append(dict(type="cut"))
    # ACT 5 — explanation: stage alt -> bar zoomout -> crowd reprise
    add(STAGE, "rl", c6, c7, "photo");  trans.append(dict(type="cut"))
    add(BAR, "zoomout", c7, c8, "photo");  trans.append(dict(type="cut"))
    add(CROWD, "push", c8, c9, "photo", prev_overlap=0.24)
    trans.append(dict(type="xfade", effect="fade", dur=0.24))
    # ACT 6 — reveal endcard (mux endcard slot, NOT a scene)
    endcard_png().save(f"{OUT}/endcard.png")

    # timeline self-check: simulate mux_pro acc exactly (start of label k =
    # end of label k-1 minus overlap of transition k-1); 1-frame tolerance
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

    # ── subtitles ──
    subs = []

    def push(cd, t0, t1):
        subs.append(dict(start=round(t0 + cd.get("start_delay", 0), 3),
                         end=round(t1, 3), text=cd["text"], anim=cd["anim"],
                         fs=cd.get("fs")))

    push(card_line(COPY["intro_l1"], 1250, fit_card_fs(COPY["intro_l1"], 104)),
         0.18, c1 - 0.10)
    push(card_line("|" + COPY["intro_l2"], 1390, fit_card_fs(COPY["intro_l2"], 128)),
         0.28, c1 - 0.10)
    push(dict(text=COPY["intro_kicker"],
              anim=r"{\an7\pos(90,%d)\fad(260,110)\fs34\fscx92\blur0.25}"
                   % round(1510 - ascent_of(34)), fs=34), 0.30, c1 - 0.10)

    bs = bottom_sub(COPY["b"], 66)
    subs.append(dict(start=round(c1 + 0.30, 3), end=round(c3 - 0.15, 3),
                     text=bs["text"], anim=bs["anim"], fs=66))
    cs1 = bottom_sub(COPY["c1"], 76); cs2 = bottom_sub(COPY["c2"], 76)
    subs.append(dict(start=round(c3 + 0.25, 3), end=round(c4 - 0.10, 3),
                     text=cs1["text"], anim=cs1["anim"], fs=76))
    subs.append(dict(start=round(c4 + 0.10, 3), end=round(c5 - 0.10, 3),
                     text=cs2["text"], anim=cs2["anim"], fs=76))

    push(card_line(COPY["mid_l1"], 1160, 140, punch=True), c5 + 0.03, c6 - 0.05)
    push(card_line("|" + COPY["mid_l2"], 1320, fit_card_fs(COPY["mid_l2"], 96), punch=True),
         c5 + 0.11, c6 - 0.05)
    push(dict(text=COPY["mid_kicker"],
              anim=r"{\an7\pos(90,%d)\fad(200,80)\fs34\fscx92\blur0.25}"
                   % round(1480 - ascent_of(34)), fs=34), c5 + 0.15, c6 - 0.05)

    es1 = bottom_sub(COPY["e1"], 76); es2 = bottom_sub(COPY["e2"], 76)
    subs.append(dict(start=round(c6 + 0.25, 3), end=round(c7 + 0.95, 3),
                     text=es1["text"], anim=es1["anim"], fs=76))
    subs.append(dict(start=round(c7 + 1.00, 3), end=round(c8 + 1.30, 3),
                     text=es2["text"], anim=es2["anim"], fs=76))

    recipe = dict(
        slug="bikecity-new-year-rock", outdir=OUT, width=W, height=H, fps=FPS,
        scenes=scenes, transitions=trans, subtitles=subs,
        endcard=dict(image="endcard.png", duration=round(total - c9, 3)),
        look=dict(sharpen=0.32, contrast=1.05, saturation=1.06, brightness=0.004,
                  cool=0.0, vignette="PI/4.8", grain=4,
                  exclude_scenes=["s0", "s5", "endcard"]),
        audio_pro=dict(file="music_bikecity.wav", lufs=-14, fade_out=0.9),
        encode=dict(preset="medium", crf=18),
        sub_style=dict(accent_bgr=ACCENT_BGR, alignment=2, fontsize=66, glow=1.2,
                       spacing=1.2, outline=3.2, shadow=1.6, margin_v=240),
    )
    json.dump(recipe, open(f"{OUT}/recipe.json", "w"), ensure_ascii=False, indent=1)

    run = subprocess.run(["python3", f"{PIPE}/mux_pro.py", f"{OUT}/recipe.json"],
                         capture_output=True, text=True)
    print(run.stdout[-1600:])
    if run.returncode != 0:
        print(run.stderr[-1800:]); sys.exit(1)
    print("RENDER OK:", f"{OUT}/bikecity-new-year-rock.mp4")

if __name__ == "__main__":
    main()

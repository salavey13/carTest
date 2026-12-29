#!/usr/bin/env python3
"""build_reel_b.py — REEL B: WINTER SALE × IRBIS CATALOGUE DROP (mission 20261231-winter-irbis-reel-b).

Master brief compliance:
  four-act story (INTRIGUE -> PARTIAL -> EXPLANATION -> REVEAL), motivated motion,
  heroes ONLY from main-root landing sections #winter-sale + #irbis (2+2),
  SOLD-OUT irbis-sf300-pro-2026 excluded, no rental anywhere,
  one continuous boss-attached master window (vocal+kick simultaneous first cut),
  endcard QR hold >= 120f, snow fades before endcard.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reelb_facts import (S, KICK, VOCAL, B, TARGET_TOTAL, EC_HOLD, HEROES, REVEAL,
                         PAIRS, BADGE, QR_URL, ASSETS, SRC_MP3)

REPO = "/home/z/my-project/cartest"
OUT = "/home/z/my-project/work/reel-b"
PIPE = f"{REPO}/docs/reels/pipeline"
os.makedirs(OUT, exist_ok=True)

W, H, FPS = 1080, 1920, 30
CYAN = (34, 211, 238)
ZINC_BG = (11, 13, 16)
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

# ════════════════ STEP 1: audio master — ONE continuous window ══════════════
def build_audio(total):
    wav = f"{OUT}/music_reelb.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin",
                    "-i", SRC_MP3, "-ss", f"{S:.3f}", "-t", f"{total + 0.6:.3f}",
                    "-ar", "48000", "-ac", "2",
                    "-af", "aresample=48000:resampler=soxr,afade=t=in:st=0:d=0.003",
                    "-c:a", "pcm_s16le", wav], check=True)
    d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                              "-of", "csv=p=0", wav], capture_output=True, text=True).stdout)
    print(f"audio master: {d:.2f}s (source window {S:.2f}–{S + total:.2f})")
    return wav

# ════════════════ STEP 2: cut map — snap to measured events ═════════════════
def flux_peaks(t0, t1, thr_pct=88, min_gap=0.15):
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", SRC_MP3, "-ac", "1",
                          "-ar", "22050", "-f", "f32le", "-"], capture_output=True).stdout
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
    peaks = []
    for i in idx[1:-1]:
        if fl[i] > np.percentile(fl[idx], thr_pct) and fl[i] >= fl[i - 1] and fl[i] >= fl[i + 1]:
            if not peaks or t[i] - peaks[-1] > min_gap:
                peaks.append(round(float(t[i]), 3))
    return peaks

def snap(target_audio, region=0.45):
    peaks = flux_peaks(target_audio - region, target_audio + region)
    if not peaks:
        return round(target_audio, 3)
    return min(peaks, key=lambda p: abs(p - target_audio))

def f2v(t_audio):
    return t_audio - S

def r30(t):
    return round(t * FPS) / FPS

def build_cut_map():
    kick_v = r30(KICK - S)                       # 2.333 — act 1 -> act 2 break
    e1 = r30(kick_v - 0.15)                      # slide starts, lands ON the kick
    e2 = r30(f2v(snap(4.75 + S)))                # s2 -> identity plate
    e3 = r30(f2v(snap(7.0 + S)))                 # act 3 opens (h1)
    # local beat grid in act 3 region
    pk = flux_peaks(e3 + S - 0.3, e3 + S + 12.5)
    iv = [pk[i + 1] - pk[i] for i in range(len(pk) - 1) if 0.55 < pk[i + 1] - pk[i] < 0.80]
    B2 = round(float(np.median(iv)), 4) if iv else B
    ent = {}
    for k, key in [(3, "h2"), (6, "h3"), (9, "h4"), (12, "p1"), (14, "p2"), (16, "reveal")]:
        ent[key] = r30(e3 + k * B2)
    end_entry = r30(e3 + 19 * B2)                # reveal holds 3 beats, then endcard
    total = round(end_entry + EC_HOLD, 3)
    m = dict(S=S, kick_video=kick_v, vocal_video=round(VOCAL - S, 3), B_global=B, B_grid=B2,
             entrances_video=[e1, e2, e3] + [ent[k] for k in ("h2", "h3", "h4", "p1", "p2", "reveal")]
             + [end_entry],
             total=total, ec_hold=round(total - end_entry, 3))
    return m

# ════════════════ STEP 3: composition (PIL) ═════════════════════════════════
def cover(im, w, h):
    r = max(w / im.width, h / im.height)
    im2 = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x = (im2.width - w) // 2; y = (im2.height - h) // 2
    return im2.crop((x, y, x + w, y + h))

def blur_fill(src, dark=0.55):
    im = Image.open(src).convert("RGB")
    bg = cover(im, W, H).filter(ImageFilter.GaussianBlur(26))
    bg = Image.eval(bg, lambda p: int(p * dark))
    fh = H
    fw = round(im.width * fh / im.height)
    if fw > W:
        fh = round(H * W / fw); fw = W
        fg = im.resize((fw, fh), Image.LANCZOS)
        bg.paste(fg, (0, (H - fh) // 2))
    else:
        fg = im.resize((fw, fh), Image.LANCZOS)
        bg.paste(fg, ((W - fw) // 2, 0))
    return bg

def intro_plate():
    """ACT 1 — dark silhouette of the flagship + rim light + diagonal light band.
    Text arrives via ASS (plate stays text-free per brief)."""
    img = Image.new("RGB", (W, H), ZINC_BG)
    glow = Image.new("RGB", (W, H), ZINC_BG)
    gd = ImageDraw.Draw(glow)
    cx, cy, r = W // 2, 760, 620
    for i in range(r, 0, -8):
        ad = int(30 * (1 - i / r))
        gd.ellipse([cx - i, cy - i, cx + i, cy + i], fill=(8 + ad, 52 + ad, 64 + ad))
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    img = Image.blend(img, glow, 0.85)
    # silhouette product
    im = Image.open(REVEAL["img"]).convert("RGB")
    fh = 1440; fw = round(im.width * fh / im.height)
    if fw > W:
        fh = round(fh * W / fw); fw = W
    fg = im.resize((fw, fh), Image.LANCZOS)
    fg = Image.eval(fg, lambda p: int(((p / 255) ** 1.35) * 66))   # dark shape, readable form
    img.paste(fg, ((W - fw) // 2, 240))
    # diagonal light band (the "moving light" reads via drift zoom)
    band = Image.new("L", (W, H), 0)
    bd = ImageDraw.Draw(band)
    bd.polygon([(W * 0.45, 0), (W * 0.75, 0), (W * 0.25, H), (-W * 0.05, H)], fill=46)
    band = band.filter(ImageFilter.GaussianBlur(90))
    tint = Image.new("RGB", (W, H), (120, 200, 225))
    img = Image.composite(Image.blend(img, tint, 0.18), img, band)
    return img

def chip(d, x, y, text, size, accent):
    f = ImageFont.truetype(FONT_B, size)
    tw = d.textlength(text, font=f)
    pad = 24
    w = tw + pad * 2; h = size + 22
    d.rounded_rectangle([x, y, x + w, y + h], radius=10, outline=accent, width=2,
                        fill=(10, 12, 16, 170))
    d.text((x + pad, y + 9), text, font=f, fill=(240, 244, 248))
    return x + w

def hero_layer(item, avail_line=None):
    accent = item["accent"]
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for y in range(1180, H, 4):
        a = int(200 * ((y - 1180) / (H - 1180)) ** 1.4)
        d.line([(0, y), (W, y)], fill=(8, 10, 13, a))
    d.text((60, 1368), item["price"], font=ImageFont.truetype(FONT_B, 112), fill=accent)
    y_extra = 1368
    if avail_line:
        d.text((60, 1502), avail_line, font=ImageFont.truetype(FONT_B, 34), fill=(190, 198, 206))
    # adaptive chips: shrink until row fits
    size = 40
    while size >= 24:
        f = ImageFont.truetype(FONT_B, size)
        total_w = sum(d.textlength(c, font=f) + 48 for c in item["chips"]) + 18 * (len(item["chips"]) - 1)
        if total_w <= 960:
            break
        size -= 2
    x = 60
    for c in item["chips"]:
        x = chip(d, x, 1560, c, size, accent)
        x += 18
    return layer

def pair_png(left, img_l, right, img_r):
    canvas = Image.new("RGB", (W, H), ZINC_BG)
    tw, th, ty = 500, 889, 430
    for x0, name, src in [(40, left, img_l), (540, right, img_r)]:
        im = Image.open(src).convert("RGB")
        tile = cover(im, tw, th)
        canvas.paste(tile, (x0, ty))
        dd = ImageDraw.Draw(canvas)
        dd.rectangle([x0, ty - 6, x0 + tw, ty - 2], fill=CYAN)
        f = ImageFont.truetype(FONT_B, 34)
        nw = dd.textlength(name, font=f)
        dd.text((x0 + (tw - nw) / 2, ty + th + 26), name, font=f, fill=(235, 240, 245))
    return canvas

def endcard_png():
    import qrcode
    img = Image.new("RGB", (W, H), ZINC_BG)
    d = ImageDraw.Draw(img)
    for y in range(420):
        a = int(70 * (1 - y / 420))
        d.line([(0, y), (W, y)], fill=(ZINC_BG[0] + a // 5, ZINC_BG[1] + a // 3, ZINC_BG[2] + a // 2))
    d.text((W // 2, 250), "VIP BIKE · WINTER GARAGE SALE", font=ImageFont.truetype(FONT_B, 44),
           fill=CYAN, anchor="mm")
    qr = qrcode.QRCode(box_size=12, border=2, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(QR_URL); qr.make(fit=True)
    qim = qr.make_image(fill_color="black", back_color="white").convert("RGB")
    qim = qim.resize((560, 560), Image.NEAREST)
    plate = Image.new("RGB", (600, 600), (250, 250, 250))
    plate.paste(qim, (20, 20))
    img.paste(plate, ((W - 600) // 2, 620))
    d.text((W // 2, 1350), "ВЫБРАТЬ БАЙК", font=ImageFont.truetype(FONT_B, 72),
           fill=CYAN, anchor="mm")
    d.text((W // 2, 1445), QR_URL.replace("https://", ""), font=ImageFont.truetype(FONT_B, 40),
           fill=(235, 240, 245), anchor="mm")
    d.text((W // 2, 1535), "19 МОДЕЛЕЙ В ПРОДАЖЕ · ЦЕНЫ ОТ 170 000 ₽",
           font=ImageFont.truetype(FONT_B, 38), fill=(190, 198, 206), anchor="mm")
    d.text((W // 2, 1615), "ПОМОЩЬ С ВЫБОРОМ · @I_O_S_NN",
           font=ImageFont.truetype(FONT_B, 34), fill=(150, 158, 166), anchor="mm")
    return img

# ════════════════ STEP 4: assemble recipe ═══════════════════════════════════
def main():
    cm = build_cut_map()
    e1, e2, e3, h2e, h3e, h4e, pa, p2e, rve, ee = cm["entrances_video"]
    total = cm["total"]
    B2 = cm["B_grid"]
    print("cut map:", json.dumps(cm, ensure_ascii=False))
    wav = build_audio(total)

    snow = f"{OUT}/snow_overlay.mp4"
    if os.path.exists(snow):
        os.remove(snow)
    subprocess.run(["python3", f"{PIPE}/snow_overlay.py", "--duration", f"{total:.2f}",
                    "--preset", "medium", "--out", snow,
                    "--fade-in", "0.5:1.8", "--fade-out", f"{ee - 1.4:.2f}:{ee:.2f}"],
                   check=True)

    scenes, trans, subs = [], [], []
    o1, o2 = 0.15, 0.13
    card_dur = durs_intro = e1 + o1

    # ACT 1 — intro plate (drift zoom, text via ASS)
    intro_plate().save(f"{OUT}/intro_bg.jpg", quality=92)
    Image.new("RGBA", (W, H), (0, 0, 0, 0)).save(f"{OUT}/intro_layer.png")
    subprocess.run(["python3", f"{PIPE}/card_clip.py", f"{OUT}/intro_bg.jpg",
                    f"{OUT}/intro_layer.png", f"{OUT}/intro.mp4",
                    "--dur", f"{card_dur + 0.45:.3f}", "--zoom-max", "0.04"], check=True)
    scenes.insert(0, dict(id="intro", file="intro.mp4", offset=0.0,
                          duration=round(durs_intro, 3), fit="cover"))

    # ACT 2a — partial reveal (SK700 PRO full-bleed, no price/name yet)
    s2_dur = (e2 - e1) + o2
    blur_fill(REVEAL["img"]).save(f"{OUT}/s2_bg.jpg", quality=92)
    Image.new("RGBA", (W, H), (0, 0, 0, 0)).save(f"{OUT}/s2_layer.png")
    subprocess.run(["python3", f"{PIPE}/card_clip.py", f"{OUT}/s2_bg.jpg",
                    f"{OUT}/s2_layer.png", f"{OUT}/s2.mp4",
                    "--dur", f"{s2_dur + 0.45:.3f}", "--zoom-max", "0.05"], check=True)
    scenes.append(dict(id="s2", file="s2.mp4", offset=0.0, duration=round(s2_dur, 3), fit="cover"))

    # ACT 2b — identity plate (approved campaign photo)
    s3_dur = (e3 - e2) + o2
    blur_fill(f"{ASSETS}/winter-campaign.webp", dark=0.62).save(f"{OUT}/s3_bg.jpg", quality=92)
    Image.new("RGBA", (W, H), (0, 0, 0, 0)).save(f"{OUT}/s3_layer.png")
    subprocess.run(["python3", f"{PIPE}/card_clip.py", f"{OUT}/s3_bg.jpg",
                    f"{OUT}/s3_layer.png", f"{OUT}/s3.mp4",
                    "--dur", f"{s3_dur + 0.45:.3f}", "--zoom-max", "0.03"], check=True)
    scenes.append(dict(id="s3", file="s3.mp4", offset=0.0, duration=round(s3_dur, 3), fit="cover"))

    # ACT 3 — four heroes (2 winter + 2 irbis), lower-3rd + name clip-reveal
    ent = [e3, h2e, h3e, h4e, pa]
    for i, h in enumerate(HEROES):
        bg = blur_fill(h["img"])
        bgp = f"{OUT}/{h['id']}_bg.jpg"; bg.save(bgp, quality=92)
        avail = h["chips"][0] if h["chips"][0].startswith("В НАЛИЧИИ") else None
        hero_layer(h).save(f"{OUT}/{h['id']}_layer.png")
        nxt_stack = 0.15 if i < 3 else 0.0      # h4 -> pair1 is a hard cut
        dur = (ent[i + 1] - ent[i]) + nxt_stack
        clip = f"{OUT}/{h['id']}.mp4"
        subprocess.run(["python3", f"{PIPE}/card_clip.py", bgp, f"{OUT}/{h['id']}_layer.png",
                        clip, "--dur", f"{dur + 0.45:.3f}", "--zoom-max", "0.06"], check=True)
        scenes.append(dict(id=h["id"], file=f"{h['id']}.mp4", offset=0.0,
                           duration=round(dur + 0.05, 3), fit="cover"))

    # breadth pairs (images only — the badge carries the number)
    pair_dur = round(2 * B2, 3)
    for i, (l, r) in enumerate(PAIRS):
        p = pair_png(l[0], l[1], r[0], r[1])
        pp = f"{OUT}/pair{i + 1}.jpg"; p.save(pp, quality=92)
        Image.new("RGBA", (W, H), (0, 0, 0, 0)).save(f"{OUT}/pair{i + 1}_layer.png")
        clip = f"{OUT}/pair{i + 1}.mp4"
        subprocess.run(["python3", f"{PIPE}/card_clip.py", pp, f"{OUT}/pair{i + 1}_layer.png",
                        clip, "--dur", f"{pair_dur + 0.45:.3f}", "--zoom-max", "0.05"], check=True)
        scenes.append(dict(id=f"pair{i + 1}", file=f"pair{i + 1}.mp4", offset=0.0,
                           duration=round((p2e - pa) if i == 0 else pair_dur, 3), fit="cover"))

    # ACT 4 — reveal (flagship returns, act-1 answer)
    rve_dur = round(ee - rve, 3)
    blur_fill(REVEAL["img"]).save(f"{OUT}/reveal_bg.jpg", quality=92)
    hero_layer(REVEAL, avail_line="ПОД ПРЕДЗАКАЗ · РОЗНИЦА ПО ПРАЙСУ IRBIS").save(
        f"{OUT}/reveal_layer.png")
    subprocess.run(["python3", f"{PIPE}/card_clip.py", f"{OUT}/reveal_bg.jpg",
                    f"{OUT}/reveal_layer.png", f"{OUT}/reveal.mp4",
                    "--dur", f"{rve_dur + 0.45:.3f}", "--zoom-max", "0.05"], check=True)
    scenes.append(dict(id="reveal", file="reveal.mp4", offset=0.0,
                       duration=rve_dur, fit="cover"))

    endcard_png().save(f"{OUT}/endcard.png")

    trans = [
        dict(type="stack", frm="right", dur=o1),            # intro -> s2 (card breaks ON kick)
        dict(type="stack", frm="left", dur=o2),             # s2 -> s3 identity
        dict(type="stack", frm="right", dur=0.15),          # s3 -> h1 (act 3 opens)
        dict(type="stack", frm="left", dur=0.15),           # h1 -> h2
        dict(type="stack", frm="right", dur=0.15),          # h2 -> h3
        dict(type="stack", frm="left", dur=0.15),           # h3 -> h4
        dict(type="cut"),                                    # h4 -> pair1 (on beat)
        dict(type="cut"),                                    # pair1 -> pair2 (on beat)
        dict(type="xfade", effect="fade", dur=0.30),         # pair2 -> reveal (breath)
        dict(type="xfade", effect="fade", dur=0.24),         # reveal -> endcard
    ]

    # ── subtitles (ASS) ──
    subs.append(dict(start=0.80, end=round(e1 - 0.02, 3), text="КОЕ-ЧТО ЗАЕХАЛО.",
                     anim=r"{\an2\move(540,1525,540,1495,0,300)\fad(140,90)\fs84\blur0.6}"))
    subs.append(dict(start=round(e1 + 0.18, 3), end=round(e1 + 1.38, 3),
                     text="И ЭТО ТОЛЬКО НАЧАЛО.",
                     anim=r"{\an2\pos(540,1500)\fad(90,110)\fs56\blur0.5}"))
    subs.append(dict(start=round(e1 + 1.42, 3), end=round(e2 - 0.05, 3),
                     text="IRBIS · СНЕГОХОД",
                     anim=r"{\an2\pos(540,1580)\fad(90,110)\fs60\blur0.4}"))
    subs.append(dict(start=round(e2 + 0.10, 3), end=round(e2 + 1.12, 3),
                     text="WINTER GARAGE SALE",
                     anim=r"{\an2\move(540,1460,540,1430,0,260)\fad(90,80)\fs74\blur0.4}"))
    subs.append(dict(start=round(e2 + 1.16, 3), end=round(e3 - 0.05, 3),
                     text="IRBIS DROP · СНЕГОХОДЫ · КВАДРО · КРОСС",
                     anim=r"{\an2\pos(540,1520)\fad(90,80)\fs42\blur0.3}"))
    hero_names = [h["name"] for h in HEROES] + [REVEAL["name"]]
    hero_ents = [e3, h2e, h3e, h4e, rve]
    hero_ends = [h2e, h3e, h4e, pa, round(rve + 1.00, 3)]   # reveal name short — line follows
    for i, name in enumerate(hero_names):
        plain = len(name.replace("|", ""))
        fs = 74 if plain <= 16 else 60
        anim = (r"{\an2\move(540,1345,540,1300,0,240)\fad(70,170)"
                r"\clip(30,1230,40,1420)\t(0,330,\clip(30,1230,1050,1420))"
                + r"\fs" + str(fs) + "}")
        subs.append(dict(start=round(hero_ents[i] + 0.10, 3), end=round(hero_ends[i], 3),
                         text=name, anim=anim, fs=fs))
    if REVEAL.get("line"):
        subs.append(dict(start=round(rve + 1.05, 3), end=round(ee - 0.05, 3),
                         text=REVEAL["line"],
                         anim=r"{\an5\pos(540,1060)\fad(120,160)\fs84\blur0.5}"))
    subs.append(dict(start=round(pa + 0.10, 3), end=round(rve - 0.05, 3),
                     text=BADGE,
                     anim=(r"{\an2\pos(540,1710)\fad(90,110)\fscx76\fscy76"
                           r"\t(0,130,\fscx108\fscy108)\t(130,230,\fscx100\fscy100)\blur1.2}")))

    recipe = dict(
        slug="vipbike-winter-irbis-reel-b",
        outdir=OUT, width=W, height=H, fps=FPS,
        scenes=scenes, transitions=trans,
        subtitles=subs,
        endcard=dict(image="endcard.png", duration=round(total - ee, 3)),
        look=dict(sharpen=0.32, contrast=1.05, saturation=1.06, brightness=0.004,
                  cool=0.05, vignette="PI/4.8", grain=4,
                  exclude_scenes=["intro", "endcard"]),
        snow=dict(file="snow_overlay.mp4", opacity=1.0),
        audio_pro=dict(file="music_reelb.wav", lufs=-14, fade_out=0.9),
        encode=dict(preset="medium", crf=18),
        sub_style=dict(accent_bgr="EED322", alignment=8, fontsize=62, glow=1.2,
                       spacing=1.2, outline=3.2, shadow=1.6, margin_v=320),
    )
    json.dump(recipe, open(f"{OUT}/recipe.json", "w"), ensure_ascii=False, indent=1)
    json.dump(dict(cut_map=cm, pair_dur=pair_dur,
                   endcard_dur=recipe["endcard"]["duration"],
                   window=[S, round(S + total, 3)],
                   anchors=dict(kick=KICK, vocal=VOCAL, beat=B, pairs_beat=B2,
                                first_cut_video=e1, first_slide_lands=cm["kick_video"],
                                act3_start=e3, reveal=rve, endcard_entry=ee)),
              open(f"{OUT}/beat-map-reelb.json", "w"), ensure_ascii=False, indent=1)

    run = subprocess.run(["python3", f"{PIPE}/mux_pro.py", f"{OUT}/recipe.json"],
                         capture_output=True, text=True)
    print(run.stdout[-1600:])
    if run.returncode != 0:
        print(run.stderr[-1500:]); sys.exit(1)
    print("RENDER OK:", f"{OUT}/vipbike-winter-irbis-reel-b.mp4")

if __name__ == "__main__":
    main()

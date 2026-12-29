#!/usr/bin/env python3
"""build_dawgs_fixed.py — Big Dawgs FIXED version rebuild (mission 20261230-vip-bike-winter).

User-approved model, rebuilt repo-resident after sandbox recycle:
  intro picture/fade → 4 hero items (9:16, full stats, lower-3rd, partial title
  reveal) → 'the rest' fast pairs (IMAGES ONLY — specs dropped per boss call)
  → endcard QR. One continuous Big Dawgs master window, lyric-aligned first cut.

Boss call baked in: fast section shows NO specs — it only proves the catalogue
is bigger than the featured four. Counter line: "И ЕЩЁ 20+ МОДЕЛЕЙ В ПРОДАЖЕ".
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

REPO = "/home/z/my-project/cartest"
MIRROR = f"{REPO}/public/supabase-mirror/carpix"
IRBIS916 = "/home/z/my-project/download/irbis_images_916"
SRC_MP3 = "/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3"
OUT = "/home/z/my-project/work/dawgs-fixed"
PIPE = f"{REPO}/docs/reels/pipeline"
os.makedirs(OUT, exist_ok=True)

W, H, FPS = 1080, 1920, 30

# ── measured anchors (scripts/dawgs_window_scan.py + dawgs_grid_refine.py) ──
S = 29.97          # audio window start (video t=0); strong hit lands at 30.035
KICK = 32.66       # kick that launches the vocal phrase
VOCAL = 32.79      # first lyric onset — hero 1 lands EXACTLY here
B = 0.5168         # measured local beat 116.1 BPM (double-time hats 232)
TARGET_TOTAL = 24.0
EC_HOLD = 4.0      # mission spec: QR hold >= 120f

HEROES = [
    dict(id="h1", name="79BIKE|FALCON GT", price="372 000 ₽",
         chips=["17 кВт", "100 км/ч", "120 км хода"],
         img=f"{MIRROR}/falcon-gt-2026/image_1.jpg", studio=False),
    dict(id="h2", name="LIVEWIRE|ONE", price="1 897 500 ₽",
         chips=["75 кВт", "177 км/ч", "15,4 кВт·ч"],
         img=f"{MIRROR}/livewire-one/image_1.jpg", studio=False),
    dict(id="h3", name="DUCATI|PANIGALE S AERO", price="530 000 ₽",
         chips=["130 км/ч", "150 км хода", "72V 120 Ач"],
         img=f"{MIRROR}/ducati-panigale-s-electro-black-aero/image_1.jpg", studio=False),
    dict(id="h4", name="IRBIS|SF300 PRO", price="553 985 ₽",
         chips=["снегоход", "70 км/ч", "2026"],
         img=f"{IRBIS916}/irbis-sf300-pro-2026.jpg", studio=True),
]
PAIRS = [
    ("FALCON GT ’25", f"{MIRROR}/falcon-gt-2025/image_1.jpg", "SK500 EFI", f"{IRBIS916}/irbis-sk500-efi.jpg"),
    ("Y-VOLT SURGE V", f"{MIRROR}/y-volt-surge-v/image_1.jpg", "RERODE R1+", f"{MIRROR}/rerode-r1-plus/image_1.jpg"),
    ("NIBBLER 300 4V", f"{MIRROR}/nibbler-regumoto-4v/image_1.jpg", "KTR250", f"{IRBIS916}/irbis-ktr250.jpg"),
    ("WENBOX U2 PRO", f"{MIRROR}/wenbox-u2-pro/image_1.jpg", "ATV 250", f"{IRBIS916}/irbis-atv-250.jpg"),
]
QR_URL = "https://t.me/oneBikePlsBot/app"

# ════════════════════ STEP 1: audio master (ONE continuous window) ═════════
def build_audio(total):
    wav = f"{OUT}/music_dawgs.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin",
                    "-i", SRC_MP3, "-ss", f"{S:.3f}", "-t", f"{total + 0.6:.3f}",
                    "-ar", "48000", "-ac", "2",
                    "-af", "aresample=48000:resampler=soxr,afade=t=in:st=0:d=0.003",
                    "-c:a", "pcm_s16le", wav], check=True)
    d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                              "-of", "csv=p=0", wav], capture_output=True, text=True).stdout)
    print(f"audio master: {wav} {d:.2f}s (window {S:.2f}–{S + total:.2f} of source)")
    return wav

# ════════════════════ STEP 2: cut map — snap entrances to measured events ══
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
    return t_audio - S  # audio time → video time

def r30(t):
    return round(t * FPS) / FPS

def build_cut_map():
    # hero entrances (video targets from bar-multiple design) → snap to events
    e1 = r30(KICK - S)                          # slide start; lands at VOCAL
    targets = [6.05, 9.35, 12.65]               # h2, h3, h4 entrances (video)
    e = [e1]
    for tv in targets:
        e.append(r30(f2v(snap(tv + S))))
    pair_anchor = r30(f2v(snap(15.95 + S)))     # first pair cut
    # pair grid: local beat in pairs region
    pk = flux_peaks(pair_anchor + S - 0.4, pair_anchor + S + 6.2)
    iv = [pk[i + 1] - pk[i] for i in range(len(pk) - 1) if 0.44 < pk[i + 1] - pk[i] < 0.62]
    B2 = round(float(np.median(iv)), 4) if iv else B
    end_entry = r30(pair_anchor + 8 * B2)       # after 4 pairs × 2 beats
    total = round(end_entry + EC_HOLD, 3)
    m = dict(S=S, kick=S + e1 if False else KICK, vocal=VOCAL, B=B2,
             entrances_video=e + [pair_anchor, end_entry], total=total,
             ec_hold=round(total - end_entry, 3))
    return m

# ════════════════════ STEP 3: image composition (PIL) ══════════════════════
CYAN = (34, 211, 238)
ZINC_BG = (11, 13, 16)
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def cover(im, w, h):
    r = max(w / im.width, h / im.height)
    im2 = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x = (im2.width - w) // 2; y = (im2.height - h) // 2
    return im2.crop((x, y, x + w, y + h))

def blur_fill(src, dark=0.55, studio=False):
    """9:16 canvas: blurred cover bg + whole photo fit-height centered.
    studio=True: white product shot on DARK zinc canvas, photo in upper zone —
    lower 3rd stays dark so title/price/chips keep contrast."""
    im = Image.open(src).convert("RGB")
    if studio:
        bg = Image.new("RGB", (W, H), ZINC_BG)
        d = ImageDraw.Draw(bg)
        for y in range(H):  # subtle top-down cold gradient
            a = int(26 * (1 - y / H))
            d.line([(0, y), (W, y)], fill=(11 + a, 13 + a, 16 + a))
        fh = 1020
        fw = round(im.width * fh / im.height)
        if fw > W:
            fh = round(fh * W / fw); fw = W
        fg = im.resize((fw, fh), Image.LANCZOS)
        glow = Image.new("RGB", (W, H), ZINC_BG)
        gd = ImageDraw.Draw(glow)
        gd.ellipse([(W - fw) // 2 - 120, 120, (W + fw) // 2 + 120, 120 + fh + 240],
                   fill=(34, 52, 60))
        glow = glow.filter(ImageFilter.GaussianBlur(120))
        bg = Image.blend(bg, glow, 0.5)
        bg.paste(fg, ((W - fw) // 2, 150))
        return bg
    bg = cover(im, W, H).filter(ImageFilter.GaussianBlur(26))
    bg = Image.eval(bg, lambda p: int(p * dark))
    fh = H
    fw = round(im.width * fh / im.height)
    if fw > W:
        fh = round(H * W / fw); fw = W
        fg = im.resize((fw, fh), Image.LANCZOS)
        canvas_y = (H - fh) // 2
        bg.paste(fg, (0, canvas_y))
    else:
        fg = im.resize((fw, fh), Image.LANCZOS)
        bg.paste(fg, ((W - fw) // 2, 0))
    return bg

def chip(d, x, y, text, size=40):
    f = ImageFont.truetype(FONT_B, size)
    tw = d.textlength(text, font=f)
    pad = 26
    w = tw + pad * 2; h = size + 24
    d.rounded_rectangle([x, y, x + w, y + h], radius=10, outline=CYAN, width=2,
                        fill=(10, 12, 16, 170))
    d.text((x + pad, y + 10), text, font=f, fill=(240, 244, 248))
    return x + w

def hero_layer(item):
    """Lower-3rd static layer: price + chips. Name arrives via ASS (animated)."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i, y in enumerate(range(1180, H, 4)):      # scrim: lower 3rd only
        a = int(200 * ((y - 1180) / (H - 1180)) ** 1.4)
        d.line([(0, y), (W, y)], fill=(8, 10, 13, a))
    d.text((60, 1368), item["price"], font=ImageFont.truetype(FONT_B, 112),
           fill=CYAN)
    x = 60
    for c in item["chips"]:
        x = chip(d, x, 1560, c)
        x += 18
    return layer

def pair_png(idx, left, img_l, right, img_r):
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
    d.text((W // 2, 320), "ЗИМА. НЕ ПАУЗА.", font=ImageFont.truetype(FONT_B, 92),
           fill=CYAN, anchor="mm")
    d.text((W // 2, 460), "ЗИМНЯЯ ПРОДАЖА • 20+ МОДЕЛЕЙ",
           font=ImageFont.truetype(FONT_B, 46), fill=(235, 240, 245), anchor="mm")
    qr = qrcode.QRCode(box_size=12, border=2, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(QR_URL); qr.make(fit=True)
    qim = qr.make_image(fill_color="black", back_color="white").convert("RGB")
    qim = qim.resize((560, 560), Image.NEAREST)
    plate = Image.new("RGB", (600, 600), (250, 250, 250))
    plate.paste(qim, (20, 20))
    img.paste(plate, ((W - 600) // 2, 640))
    d.text((W // 2, 1360), "ЗАБРАТЬ СВОЙ БАЙК", font=ImageFont.truetype(FONT_B, 56),
           fill=CYAN, anchor="mm")
    d.text((W // 2, 1450), QR_URL.replace("https://", ""), font=ImageFont.truetype(FONT_B, 40),
           fill=(235, 240, 245), anchor="mm")
    d.text((W // 2, 1560), "@salavey13", font=ImageFont.truetype(FONT_B, 38),
           fill=(150, 158, 166), anchor="mm")
    return img

# ════════════════════ STEP 4: cut map + assets + clips + recipe ════════════
def main():
    cm = build_cut_map()
    e1, e2, e3, e4, pa, ee = cm["entrances_video"]
    total = cm["total"]
    B2 = cm["B"]
    print("cut map:", json.dumps(cm, ensure_ascii=False))
    wav = build_audio(total)

    # snow (built-in direction diagnostic runs inside the tool);
    # fade-out ENDS at endcard entry — QR plate stays unobstructed (mission spec)
    snow = f"{OUT}/snow_overlay.mp4"
    if os.path.exists(snow):
        os.remove(snow)
    subprocess.run(["python3", f"{PIPE}/snow_overlay.py", "--duration", f"{total:.2f}",
                    "--preset", "medium", "--out", snow,
                    "--fade-in", "0.5:1.8", "--fade-out", f"{ee - 1.4:.2f}:{ee:.2f}"],
                   check=True)

    # intro card (proven engine)
    subprocess.run(["python3", f"{PIPE}/make_intro_card.py", OUT, "--dur", "3.4", "--zoom", "0.03"],
                   check=True)

    # hero backgrounds + lower-3rd layers → card clips
    scenes, trans, subs = [], [], []
    o_stack1, o_stack = 0.13, 0.15
    durs = {}
    durs["intro"] = e1 + o_stack1
    ent = [e1, e2, e3, e4, pa]
    for i, h in enumerate(HEROES):
        bg = blur_fill(h["img"], studio=h["studio"])
        bgp = f"{OUT}/{h['id']}_bg.jpg"; bg.save(bgp, quality=92)
        hero_layer(h).save(f"{OUT}/{h['id']}_layer.png")
        dur = (ent[i + 1] - ent[i]) + (o_stack if i < 3 else 0.0)
        durs[h["id"]] = round(dur + 0.05, 3)
        clip = f"{OUT}/{h['id']}.mp4"
        subprocess.run(["python3", f"{PIPE}/card_clip.py", bgp, f"{OUT}/{h['id']}_layer.png",
                        clip, "--dur", f"{durs[h['id']] + 0.35:.3f}", "--zoom-max", "0.06"],
                       check=True)
        # scene enters via stack slide, so its mux duration counts from slide start
        scenes.append(dict(id=h["id"], file=f"{h['id']}.mp4", offset=0.0,
                           duration=round(durs[h['id']], 3), fit="cover"))

    # pairs (images only — boss call: no specs)
    pair_dur = round(2 * B2, 3)
    for i, (nl, il, nr, ir) in enumerate(PAIRS):
        p = pair_png(i, nl, il, nr, ir)
        pp = f"{OUT}/pair{i + 1}.jpg"; p.save(pp, quality=92)
        Image.new("RGBA", (W, H), (0, 0, 0, 0)).save(f"{OUT}/pair{i + 1}_layer.png")
        clip = f"{OUT}/pair{i + 1}.mp4"
        subprocess.run(["python3", f"{PIPE}/card_clip.py", pp, f"{OUT}/pair{i + 1}_layer.png",
                        clip, "--dur", f"{pair_dur + 0.35:.3f}", "--zoom-max", "0.05"],
                       check=True)
        scenes.append(dict(id=f"pair{i + 1}", file=f"pair{i + 1}.mp4", offset=0.0,
                           duration=pair_dur, fit="cover"))

    endcard_png().save(f"{OUT}/endcard.png")

    # intro scene (prepended)
    scenes.insert(0, dict(id="intro", file="intro_card.mp4", offset=0.0,
                          duration=round(durs["intro"], 3), fit="cover"))

    # junctions: 9 (intro,h1..h4,p1..p4) + endcard via recipe.endcard
    trans = [
        dict(type="stack", frm="right", dur=o_stack1),   # intro → h1 (kick→vocal land)
        dict(type="stack", frm="left", dur=o_stack),     # h1 → h2
        dict(type="stack", frm="right", dur=o_stack),    # h2 → h3
        dict(type="stack", frm="left", dur=o_stack),     # h3 → h4
        dict(type="cut"),                                 # h4 → pair1 (on beat)
        dict(type="cut"), dict(type="cut"), dict(type="cut"),
        dict(type="xfade", effect="fade", dur=0.24),      # pair4 → endcard
    ]

    # subtitles: partial title reveals + badge (lower 3rd, never covering subject)
    for i, h in enumerate(HEROES):
        t0 = ent[i] + 0.10
        t1 = ent[i + 1] - 0.05
        plain_len = len(h["name"].replace("|", ""))
        fs = 74 if plain_len <= 16 else 60
        anim = (r"{\an2\move(540,1345,540,1300,0,240)\fad(70,170)"
                r"\clip(30,1230,40,1420)\t(0,330,\clip(30,1230,1050,1420))"
                + r"\fs" + str(fs) + "}")
        subs.append(dict(start=round(t0, 3), end=round(t1, 3), text=h["name"],
                         anim=anim, fs=fs))
    badge_t0 = pa + 3 * 2 * B2 + 0.05
    subs.append(dict(start=round(badge_t0, 3), end=round(pa + 4 * 2 * B2 - 0.05, 3),
                     text="И ЕЩЁ 20+ МОДЕЛЕЙ В ПРОДАЖЕ",
                     anim=(r"{\an2\pos(540,1560)\fad(90,110)\fscx76\fscy76"
                           r"\t(0,130,\fscx108\fscy108)\t(130,230,\fscx100\fscy100)\blur1.2}")))

    recipe = dict(
        slug="vipbike-bigdawgs-focus",
        outdir=OUT, width=W, height=H, fps=FPS,
        scenes=scenes, transitions=trans,
        subtitles=subs,
        endcard=dict(image="endcard.png", duration=round(total - ee, 3)),
        look=dict(sharpen=0.32, contrast=1.05, saturation=1.06, brightness=0.004,
                  cool=0.05, vignette="PI/4.8", grain=4,
                  exclude_scenes=["intro", "endcard"]),
        snow=dict(file="snow_overlay.mp4", opacity=1.0),
        audio_pro=dict(file="music_dawgs.wav", lufs=-14, fade_out=0.9),
        encode=dict(preset="medium", crf=18),
        sub_style=dict(accent_bgr="EED322", alignment=8, fontsize=62, glow=1.2,
                       spacing=1.2, outline=3.2, shadow=1.6, margin_v=320),
    )
    json.dump(recipe, open(f"{OUT}/recipe.json", "w"), ensure_ascii=False, indent=1)
    json.dump(dict(cut_map=cm, hero_dur={k: durs.get(k) for k in durs},
                   pair_dur=pair_dur, endcard_dur=recipe["endcard"]["duration"],
                   window=[S, round(S + total, 3)],
                   anchors=dict(kick=KICK, vocal=VOCAL, beat=B, pairs_beat=B2)),
              open(f"{OUT}/beat-map-dawgs.json", "w"), ensure_ascii=False, indent=1)

    run = subprocess.run(["python3", f"{PIPE}/mux_pro.py", f"{OUT}/recipe.json"],
                         capture_output=True, text=True)
    print(run.stdout[-1600:])
    if run.returncode != 0:
        print(run.stderr[-1500:]); sys.exit(1)
    print("RENDER OK:", f"{OUT}/vipbike-bigdawgs-focus.mp4")

if __name__ == "__main__":
    main()

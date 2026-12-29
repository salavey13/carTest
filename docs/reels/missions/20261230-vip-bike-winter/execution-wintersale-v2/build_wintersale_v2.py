#!/usr/bin/env python3
"""build_wintersale_v2.py — WINTER SALE reel v2 (mission 20261230-vip-bike-winter, run 2).

Boss directive: «recreate winter sale reels video mission — include bikes from
2 respective sections on main root vip-bike landing; you used old audio, use
attached instead». Old = Volatile Reaction tandem reels; new master = Big Dawgs
(attached MP3, sha256 15ef1c57… — the mission source, anchors re-verified).

Sections mirrored VERBATIM from components/landing/vip-bike (make no mistakes):
  - WinterSale  (id=winter-sale):  5 sale bikes, approved prices/quantities/accents
  - BikeShowcase(id=catalog):      8 rent bikes → pairs, IMAGES ONLY (boss call:
                                   no specs in the fast block), badge «АРЕНДА: 8
                                   БАЙКОВ, ОТ 6 000 ₽/ДЕНЬ» (verified numbers)

Structure: intro → 5 mains (lower-3rd, partial title reveal, stack slides) →
2 rent pairs on beat → badge → endcard QR. One continuous Big Dawgs window.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

REPO = "/home/z/my-project/cartest"
MIRROR = f"{REPO}/public/supabase-mirror/carpix"
SRC_MP3 = "/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3"
OUT = "/home/z/my-project/work/wintersale-v2"
PIPE = f"{REPO}/docs/reels/pipeline"
os.makedirs(OUT, exist_ok=True)

W, H, FPS = 1080, 1920, 30

# measured anchors from scripts/dawgs_window_scan.py / dawgs_grid_refine.py
S = 29.97; KICK = 32.66; VOCAL = 32.79; B = 0.5168; EC_HOLD = 4.0

# ── WinterSale.tsx WINTER_STOCK (verbatim prices/quantities/notes/accents) ──
MAIN = [
    dict(id="sequence-zero", name="SEQUENCE ZERO", price="800 000 ₽",
         sub="Премиальный электрический спорт", qty="В НАЛИЧИИ • 2 КРАСНЫХ",
         img=f"{MIRROR}/sequence-zero/image_1.jpg", accent="#F04444", featured=True),
    dict(id="y-volt-surge-v", name="Y-VOLT SURGE V", price="495 000 ₽",
         sub="Флагманский электрический эндуро", qty="В НАЛИЧИИ • 1 БЕЛЫЙ",
         img=f"{MIRROR}/y-volt-surge-v/image_1.jpg", accent="#22D3EE"),
    dict(id="falcon-gt-2026", name="FALCON GT", price="372 000 ₽",
         sub="Динамика и мощность", qty="В НАЛИЧИИ • 1 ЭКЗЕМПЛЯР",
         img=f"{MIRROR}/falcon-gt-2026/image_1.jpg", accent="#EAB308"),
    dict(id="falcon-pro-2026", name="FALCON PRO", price="310 000 ₽",
         sub="Баланс для активных маршрутов", qty="В НАЛИЧИИ • 1 ЭКЗЕМПЛЯР",
         img=f"{MIRROR}/falcon-pro/image_1.jpg", accent="#A3E635"),
    dict(id="falcon-lite-2026", name="FALCON LITE", price="280 000 ₽",
         sub="Лёгкий вход в мир электроэндуро", qty="В НАЛИЧИИ • 1 ЭКЗЕМПЛЯР",
         img=f"{MIRROR}/falcon-lite-2026/image_1.jpg", accent="#38BDF8"),
]
# ── BikeShowcase.tsx FEATURED_BIKES — rent fleet, images only in pairs ──────
PAIRS = [
    ("KAWASAKI NINJA 650", f"{MIRROR}/kawasaki-ex650k/image_1.jpg",
     "SUZUKI GSX-S1000F", f"{MIRROR}/suzuki-gsx-s1000f/image_1.jpg"),
    ("NIBBLER 300 4V", f"{MIRROR}/nibbler-regumoto-4v/image_1.jpg",
     "MOTOLAND BREAKOUT", f"{MIRROR}/motoland-breakout/image_1.jpg"),
]
BADGE = "АРЕНДА: 8 БАЙКОВ, ОТ 6 000 ₽/ДЕНЬ"
QR_URL = "https://t.me/oneBikePlsBot/app"

CYAN = (34, 211, 238)
ZINC_BG = (11, 13, 16)
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def hex_rgb(hx):
    return tuple(int(hx[i:i + 2], 16) for i in (1, 3, 5))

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

def hero_layer(item):
    acc = hex_rgb(item["accent"])
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for y in range(1140, H, 4):
        a = int(205 * ((y - 1140) / (H - 1140)) ** 1.35)
        d.line([(0, y), (W, y)], fill=(8, 10, 13, a))
    # layout contract (no collisions): kicker chip top-left (landing-style) →
    # ASS title row ~1245 → subtitle 1320 → price 1395 → qty chips 1570
    kf = ImageFont.truetype(FONT_B, 28)
    ktw = d.textlength("WINTER GARAGE SALE", font=kf)
    d.rounded_rectangle([48, 84, 48 + ktw + 48, 84 + 56], radius=28,
                        outline=acc, width=2, fill=(8, 10, 13, 190))
    d.text((48 + 24, 96), "WINTER GARAGE SALE", font=kf, fill=acc)
    d.text((60, 1320), item["sub"], font=ImageFont.truetype(FONT_B, 40),
           fill=(228, 233, 238))
    d.text((60, 1392), item["price"], font=ImageFont.truetype(FONT_B, 110), fill=acc)
    x = 60
    f = ImageFont.truetype(FONT_B, 38)
    tw = d.textlength(item["qty"], font=f); pad = 24
    d.rounded_rectangle([x, 1572, x + tw + pad * 2, 1572 + 62], radius=10,
                        outline=acc, width=2, fill=(10, 12, 16, 170))
    d.text((x + pad, 1582), item["qty"], font=f, fill=(240, 244, 248))
    return layer

def pair_png(nl, il, nr, ir):
    canvas = Image.new("RGB", (W, H), ZINC_BG)
    tw, th, ty = 500, 889, 430
    dd = ImageDraw.Draw(canvas)
    for x0, name, src in [(40, nl, il), (540, nr, ir)]:
        im = Image.open(src).convert("RGB")
        canvas.paste(cover(im, tw, th), (x0, ty))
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
    d.text((W // 2, 300), "ЗИМА. НЕ ПАУЗА.", font=ImageFont.truetype(FONT_B, 92),
           fill=CYAN, anchor="mm")
    d.text((W // 2, 440), "WINTER GARAGE SALE • 5 МОДЕЛЕЙ",
           font=ImageFont.truetype(FONT_B, 46), fill=(235, 240, 245), anchor="mm")
    qr = qrcode.QRCode(box_size=12, border=2, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(QR_URL); qr.make(fit=True)
    qim = qr.make_image(fill_color="black", back_color="white").convert("RGB").resize((560, 560), Image.NEAREST)
    plate = Image.new("RGB", (600, 600), (250, 250, 250)); plate.paste(qim, (20, 20))
    img.paste(plate, ((W - 600) // 2, 620))
    d.text((W // 2, 1340), "ВЫБРАТЬ БАЙК", font=ImageFont.truetype(FONT_B, 56), fill=CYAN, anchor="mm")
    d.text((W // 2, 1432), QR_URL.replace("https://", ""), font=ImageFont.truetype(FONT_B, 40),
           fill=(235, 240, 245), anchor="mm")
    d.text((W // 2, 1540), "@salavey13", font=ImageFont.truetype(FONT_B, 38),
           fill=(150, 158, 166), anchor="mm")
    return img

# ── audio + cut map (same verified anchors; snap entrances to events) ──────
def flux_peaks(t0, t1, thr_pct=88, min_gap=0.15):
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", SRC_MP3, "-ac", "1",
                          "-ar", "22050", "-f", "f32le", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32); HOP = 128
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

def snap(target, region=0.45):
    pk = flux_peaks(target - region, target + region)
    return min(pk, key=lambda p: abs(p - target)) if pk else round(target, 3)

def r30(t):
    return round(t * FPS) / FPS

def main():
    # targets: e1 kick→vocal; mains ~3.2s; pairs; endcard 4.0 hold
    e1 = r30(KICK - S)
    targets = [6.05, 9.35, 12.65, 15.95]        # mains 2..5 entrances (video)
    ent = [e1] + [r30(snap(t + S) - S) for t in targets]
    pair_anchor = r30(snap(19.35 + S) - S)
    pk = flux_peaks(pair_anchor + S - 0.4, pair_anchor + S + 3.2)
    iv = [pk[i + 1] - pk[i] for i in range(len(pk) - 1) if 0.44 < pk[i + 1] - pk[i] < 0.62]
    B2 = round(float(np.median(iv)), 4) if iv else B
    end_entry = r30(pair_anchor + 2 * 2 * B2)
    total = round(end_entry + EC_HOLD, 3)
    cm = dict(S=S, kick=KICK, vocal=VOCAL, B=B2, entrances_video=ent + [pair_anchor, end_entry],
              total=total, ec_hold=round(total - end_entry, 3))
    print("cut map:", json.dumps(cm, ensure_ascii=False))

    wav = f"{OUT}/music_dawgs.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", SRC_MP3,
                    "-ss", f"{S:.3f}", "-t", f"{total + 0.6:.3f}",
                    "-ar", "48000", "-ac", "2",
                    "-af", "aresample=48000:resampler=soxr,afade=t=in:st=0:d=0.003",
                    "-c:a", "pcm_s16le", wav], check=True)

    snow = f"{OUT}/snow_overlay.mp4"
    subprocess.run(["python3", f"{PIPE}/snow_overlay.py", "--duration", f"{total:.2f}",
                    "--preset", "medium", "--out", snow,
                    "--fade-in", "0.5:1.8", "--fade-out", f"{end_entry - 1.4:.2f}:{end_entry:.2f}"],
                   check=True)
    subprocess.run(["python3", f"{PIPE}/make_intro_card.py", OUT, "--dur", "3.4", "--zoom", "0.03"],
                   check=True)

    scenes, subs = [], []
    o_stack1, o_stack = 0.13, 0.15
    ent_full = ent + [pair_anchor]
    for i, m in enumerate(MAIN):
        bg = blur_fill(m["img"])
        bgp = f"{OUT}/{m['id']}_bg.jpg"; bg.save(bgp, quality=92)
        hero_layer(m).save(f"{OUT}/{m['id']}_layer.png")
        dur = (ent_full[i + 1] - ent_full[i]) + (o_stack if i < 4 else 0.0) + 0.05
        clip = f"{OUT}/{m['id']}.mp4"
        subprocess.run(["python3", f"{PIPE}/card_clip.py", bgp, f"{OUT}/{m['id']}_layer.png",
                        clip, "--dur", f"{dur + 0.35:.3f}", "--zoom-max", "0.06"], check=True)
        scenes.append(dict(id=m["id"], file=f"{m['id']}.mp4", offset=0.0,
                           duration=round(dur, 3), fit="cover"))
        anim = (r"{\an2\move(540,1292,540,1248,0,240)\fad(70,170)"
                r"\clip(30,1190,40,1330)\t(0,330,\clip(30,1190,1050,1330))"
                + r"\fs" + ("60" if len(m["name"]) > 14 else "74") + "}")
        subs.append(dict(start=round(ent_full[i] + 0.10, 3),
                         end=round(ent_full[i + 1] - 0.05, 3), text=m["name"],
                         anim=anim, fs=74))
    pair_dur = round(2 * B2, 3)
    for i, (nl, il, nr, ir) in enumerate(PAIRS):
        p = pair_png(nl, il, nr, ir)
        pp = f"{OUT}/pair{i + 1}.jpg"; p.save(pp, quality=92)
        Image.new("RGBA", (W, H), (0, 0, 0, 0)).save(f"{OUT}/pair{i + 1}_layer.png")
        subprocess.run(["python3", f"{PIPE}/card_clip.py", pp, f"{OUT}/pair{i + 1}_layer.png",
                        f"{OUT}/pair{i + 1}.mp4", "--dur", f"{pair_dur + 0.35:.3f}",
                        "--zoom-max", "0.05"], check=True)
        scenes.append(dict(id=f"pair{i + 1}", file=f"pair{i + 1}.mp4", offset=0.0,
                           duration=pair_dur, fit="cover"))
    badge_t0 = pair_anchor + 2 * B2 + 0.05
    subs.append(dict(start=round(badge_t0, 3), end=round(pair_anchor + 2 * 2 * B2 - 0.05, 3),
                     text=BADGE,
                     anim=(r"{\an2\pos(540,1560)\fs48\fad(90,110)\fscx76\fscy76"
                           r"\t(0,130,\fscx108\fscy108)\t(130,230,\fscx100\fscy100)\blur1.2}")))
    endcard_png().save(f"{OUT}/endcard.png")
    scenes.insert(0, dict(id="intro", file="intro_card.mp4", offset=0.0,
                          duration=round(e1 + o_stack1, 3), fit="cover"))
    trans = [dict(type="stack", frm="right", dur=o_stack1),
             dict(type="stack", frm="left", dur=o_stack),
             dict(type="stack", frm="right", dur=o_stack),
             dict(type="stack", frm="left", dur=o_stack),
             dict(type="stack", frm="right", dur=o_stack),
             dict(type="cut"), dict(type="cut"),
             dict(type="xfade", effect="fade", dur=0.24)]
    recipe = dict(
        slug="vipbike-winter-sale-v2", outdir=OUT, width=W, height=H, fps=FPS,
        scenes=scenes, transitions=trans, subtitles=subs,
        endcard=dict(image="endcard.png", duration=round(total - end_entry, 3)),
        look=dict(sharpen=0.32, contrast=1.05, saturation=1.06, brightness=0.004,
                  cool=0.05, vignette="PI/4.8", grain=4, exclude_scenes=["intro", "endcard"]),
        snow=dict(file="snow_overlay.mp4", opacity=1.0),
        audio_pro=dict(file="music_dawgs.wav", lufs=-14, fade_out=0.9),
        encode=dict(preset="medium", crf=18),
        sub_style=dict(accent_bgr="EED322", alignment=8, fontsize=62, glow=1.2,
                       spacing=1.2, outline=3.2, shadow=1.6, margin_v=320),
    )
    json.dump(recipe, open(f"{OUT}/recipe.json", "w"), ensure_ascii=False, indent=1)
    json.dump(dict(cut_map=cm, window=[S, round(S + total, 3)],
                   anchors=dict(kick=KICK, vocal=VOCAL, beat=B, pairs_beat=B2),
                   mains=[m["id"] for m in MAIN], pairs=PAIRS, badge=BADGE),
              open(f"{OUT}/beat-map-wintersale-v2.json", "w"), ensure_ascii=False, indent=1)
    run = subprocess.run(["python3", f"{PIPE}/mux_pro.py", f"{OUT}/recipe.json"],
                         capture_output=True, text=True)
    print(run.stdout[-1200:])
    if run.returncode != 0:
        print(run.stderr[-1200:]); sys.exit(1)
    print("RENDER OK:", f"{OUT}/vipbike-winter-sale-v2.mp4")

if __name__ == "__main__":
    main()

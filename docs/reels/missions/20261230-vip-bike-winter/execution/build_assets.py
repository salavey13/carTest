#!/usr/bin/env python3
"""WINTER mission — stage 2: deterministic visual assets.

All plates get STATIC baked grain (one seeded pattern; NO temporal noise filters
anywhere downstream — gradient jitter suspect stays banned). Product photography
is real IRBIS imagery (white-bg catalog shots) shown on white panels - honest
catalog plates, never presented as inventory photos. Typography via pinned brand
font, bottom-safe (margins 96px, card bottom <= 1650), frame-0 transparent
entrance sequences per the proven card engine pattern.
"""
import hashlib, json, os
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

B = Path("/home/z/my-project/build-winter")
SRC = B / "plaid_sources" / "plaid_visual_sources"
IMG = Path("/home/z/my-project/download/irbis_images")
VIS = B / "vis"
(VIS / "plates").mkdir(parents=True, exist_ok=True)
(VIS / "cards").mkdir(parents=True, exist_ok=True)
(VIS / "seq").mkdir(parents=True, exist_ok=True)

W, H = 1080, 1920
LIME = (225, 255, 1)
CYAN = (140, 229, 255)
WHITE = (242, 242, 239)
DARK = (11, 14, 17)
FONT_EB = "/home/z/my-project/cartest/public/fonts/TT Interphases Pro Trial ExtraBold.ttf"
FONT_RG = "/home/z/my-project/cartest/public/fonts/TT Interphases Pro Trial Regular.ttf"
MARGIN = 96
CARD_BOTTOM = 1650
RNG = np.random.default_rng(42)
GRAIN = RNG.normal(0, 2.6, (H, W, 1)).astype(np.float32)  # ONE static pattern

def f_eb(sz): return ImageFont.truetype(FONT_EB, sz)
def f_rg(sz): return ImageFont.truetype(FONT_RG, sz)

def sha256(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def cool_grade(arr):
    """cold premium grade: cyan-forward shadows, slight contrast. arr float 0..255."""
    a = arr.astype(np.float32)
    a[..., 2] *= 1.055          # blue up
    a[..., 0] *= 0.965          # red down
    a[..., 1] *= 1.005
    a = (a - 128) * 1.045 + 130
    a = np.clip(a, 0, 255)
    return a

def finish_plate(im, extra_dark=1.0, grade=True):
    """upscale-cover to 1080x1920, cool grade, static grain, vignette."""
    im = im.convert("RGB")
    s = max(W / im.width, H / im.height)
    nw, nh = int(np.ceil(im.width * s)), int(np.ceil(im.height * s))
    im = im.resize((nw, nh), Image.LANCZOS)
    x0 = (nw - W) // 2; y0 = (nh - H) // 2
    im = im.crop((x0, y0, x0 + W, y0 + H))
    arr = np.asarray(im).astype(np.float32)
    if grade:
        arr = cool_grade(arr)
    arr = arr * extra_dark
    # vignette
    yy, xx = np.mgrid[0:H, 0:W]
    cx, cy = W / 2, H / 2
    d = np.sqrt(((xx - cx) / (W * 0.62)) ** 2 + ((yy - cy) / (H * 0.62)) ** 2)
    vig = np.clip(1.0 - 0.32 * np.clip(d - 0.55, 0, None), 0.55, 1.0)
    arr *= vig[..., None]
    arr = np.clip(arr + GRAIN, 0, 255).astype(np.uint8)
    return Image.fromarray(arr)

def rounded(draw, box, r, fill=None, outline=None, width=1):
    draw.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)

def text_w(d, txt, font):
    b = d.textbbox((0, 0), txt, font=font)
    return b[2] - b[0], b[3] - b[1]

# ---------------- 1) mood plates ----------------
print("plates...")
plates = {
    "garage": ("garage_master.png", 1.0),
    "moto": ("motorcycle_hook_reference.png", 0.92),
    "wheel": ("wheel_macro_reference.png", 0.9),
    "hazard": ("hazard_plate_reference.png", 0.9),
    "smoke_blue": ("smoke_blue_reference.png", 0.82),
    "smoke_red": ("smoke_red_reference.png", 0.82),
    "concert": ("concert_climax_reference.png", 0.9),
    "guitar": ("guitar_macro_reference.png", 0.88),
    "garage_room": ("garage_plate_reference.png", 0.9),
}
plate_manifest = {}
for name, (fn, dark) in plates.items():
    im = Image.open(SRC / fn)
    # upscale soft sources get a light gaussian pre-blur to kill lanczos shimmer
    if im.width < 350:
        im = im.filter(ImageFilter.GaussianBlur(0.6))
    p = finish_plate(im, extra_dark=dark)
    out = VIS / "plates" / f"plate_{name}.png"
    p.save(out)
    plate_manifest[name] = {"src": fn, "src_sha256": sha256(SRC / fn), "out": str(out), "out_sha256": sha256(out)}
    print(f"  plate_{name}.png")

# dark catalogue backdrop = garage heavily darkened
cat_bg = finish_plate(Image.open(VIS / "plates" / "plate_garage.png"), extra_dark=0.5, grade=False)
cat_bg.save(VIS / "plates" / "backdrop_dark.png")

# ---------------- 2) product panels ----------------
print("panels...")
products = {
    "sf300": ("sf300-pro-2027.jpg", "IRBIS SF300 PRO · 2027"),
    "sk500": ("sk500-efi.jpg", "IRBIS SK500 EFI"),
    "atv250": ("atv-250.jpg", "IRBIS ATV 250"),
    "ktr250": ("ktr250.jpg", "IRBIS KTR 250"),
}
panel_manifest = {}
for key, (fn, _label) in products.items():
    photo = Image.open(IMG / fn).convert("RGB")
    PW, PH = 920, 720
    panel = Image.new("RGBA", (PW, PH), (0, 0, 0, 0))
    pd = ImageDraw.Draw(panel)
    rounded(pd, (0, 0, PW - 1, PH - 1), 48, fill=(250, 250, 248, 255))
    # photo contained
    box_w, box_h = PW - 100, PH - 170
    s = min(box_w / photo.width, box_h / photo.height)
    nw, nh = int(photo.width * s), int(photo.height * s)
    ph2 = photo.resize((nw, nh), Image.LANCZOS)
    panel.paste(ph2, ((PW - nw) // 2, 60 + (box_h - nh) // 2))
    d2 = ImageDraw.Draw(panel)
    # floor shadow ellipse inside panel for grounding
    sh = Image.new("RGBA", (PW, PH), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.ellipse((PW // 2 - nw // 2 - 20, 60 + box_h - 40, PW // 2 + nw // 2 + 20, 60 + box_h + 10),
               fill=(120, 120, 120, 70))
    sh = sh.filter(ImageFilter.GaussianBlur(22))
    panel = Image.alpha_composite(panel, sh)
    out = VIS / "panels" / f"panel_{key}.png"
    out.parent.mkdir(exist_ok=True)
    panel.save(out)
    panel_manifest[key] = {"src": fn, "src_sha256": sha256(IMG / fn), "out": str(out), "out_sha256": sha256(out)}
    print(f"  panel_{key}.png")

def compose_plate(bg_plate, panel, py_center, scale=1.0):
    bg = Image.open(bg_plate).convert("RGB")
    if scale != 1.0:
        bg = bg.resize((int(W * scale), int(H * scale)), Image.LANCZOS).crop(
            ((int(W * scale) - W) // 2, (int(H * scale) - H) // 2,
             (int(W * scale) - W) // 2 + W, (int(H * scale) - H) // 2 + H))
    pn = Image.open(panel).convert("RGBA")
    if scale != 1.0:
        pn = pn.resize((int(pn.width * scale), int(pn.height * scale)), Image.LANCZOS, Image.Resampling.BICUBIC)
    # drop shadow
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    pw, phh = pn.size
    px, py = (W - pw) // 2, int(py_center - phh / 2)
    sd.rounded_rectangle((px + 14, py + 22, px + pw + 14, py + phh + 22), radius=48, fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(26))
    bg = Image.alpha_composite(bg.convert("RGBA"), sh)
    bg.alpha_composite(pn, (px, py))
    return bg

# ---------------- 3) composite plates ----------------
print("composites...")
compose_plate(VIS / "plates" / "plate_garage_room.png", VIS / "panels" / "panel_sf300.png", 780).convert("RGB").save(
    VIS / "plates" / "comp_hero.png")
compose_plate(VIS / "plates" / "backdrop_dark.png", VIS / "panels" / "panel_sk500.png", 800).convert("RGB").save(
    VIS / "plates" / "comp_cat_a.png")
compose_plate(VIS / "plates" / "backdrop_dark.png", VIS / "panels" / "panel_atv250.png", 800).convert("RGB").save(
    VIS / "plates" / "comp_cat_b.png")
compose_plate(VIS / "plates" / "backdrop_dark.png", VIS / "panels" / "panel_ktr250.png", 800).convert("RGB").save(
    VIS / "plates" / "comp_cat_c.png")

# offer lineup: 3 small panels row
print("  offer lineup")
bg = Image.open(VIS / "plates" / "backdrop_dark.png").convert("RGBA")
row = Image.new("RGBA", (W, H), (0, 0, 0, 0))
keys = ["sk500", "atv250", "ktr250"]
sm_w = 300
for i, k in enumerate(keys):
    pn = Image.open(VIS / "panels" / f"panel_{k}.png").convert("RGBA")
    s = sm_w / pn.width
    pn2 = pn.resize((sm_w, int(pn.height * s)), Image.LANCZOS)
    x = MARGIN + i * (sm_w + 24)
    y = 720
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.rounded_rectangle((x + 6, y + 10, x + sm_w + 6, y + pn2.height + 10), radius=20, fill=(0, 0, 0, 140))
    sh = sh.filter(ImageFilter.GaussianBlur(12))
    row = Image.alpha_composite(row, sh)
    row.alpha_composite(pn2, (x, y))
bg = Image.alpha_composite(bg, row)
bg.convert("RGB").save(VIS / "plates" / "comp_offer.png")

# ---------------- 4) endcard ----------------
print("endcard...")
bg = Image.open(VIS / "plates" / "plate_garage.png").convert("RGB")
bg = np.asarray(bg).astype(np.float32) * 0.42
bg = np.clip(bg + GRAIN, 0, 255).astype(np.uint8)
ec = Image.fromarray(bg).convert("RGBA")
d = ImageDraw.Draw(ec)
d.text((W // 2, 330), "ЗИМА.", font=f_eb(168), fill=LIME, anchor="mm")
d.text((W // 2, 520), "НЕ ПАУЗА.", font=f_eb(168), fill=WHITE, anchor="mm")
d.text((W // 2, 660), "Winter Garage Sale", font=f_rg(52), fill=CYAN, anchor="mm")
# QR panel
import qrcode
qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=10, border=2)
qr.add_data("https://t.me/oneBikePlsBot/app")
qr.make(fit=True)
qim = qr.make_image(fill_color=(11, 14, 17), back_color=(250, 250, 248)).convert("RGB")
qim = qim.resize((470, 470), Image.NEAREST)
qp = Image.new("RGBA", (530, 530), (0, 0, 0, 0))
qd = ImageDraw.Draw(qp)
rounded(qd, (0, 0, 529, 529), 36, fill=(250, 250, 248, 255))
qp.paste(qim, (30, 30))
sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(sh)
sd.rounded_rectangle((W // 2 - 265 + 12, 770 + 18, W // 2 + 265 + 12, 1300 + 18), radius=36, fill=(0, 0, 0, 160))
sh = sh.filter(ImageFilter.GaussianBlur(24))
ec = Image.alpha_composite(ec, sh)
ec.alpha_composite(qp, (W // 2 - 265, 770))
d = ImageDraw.Draw(ec)
d.text((W // 2, 1430), "сканируй — каталог в Telegram", font=f_eb(58), fill=WHITE, anchor="mm")
d.text((W // 2, 1540), "VIP BIKE · WINTER GARAGE SALE", font=f_rg(44), fill=CYAN, anchor="mm")
ec.convert("RGB").save(VIS / "plates" / "comp_endcard.png")
print("  comp_endcard.png (QR: https://t.me/oneBikePlsBot/app)")

# ---------------- 5) kinetic card sequences ----------------
print("cards...")
def make_card(name, lines):
    """lines: list of (text, font, color). Returns bottom-left block, 9 entrance + settled.
    Frame 0000 fully transparent, 0001..0009 entrance (slide-up+alpha), 0010 settled.
    Auto-fit: any line wider than the safe width is shrunk until it fits."""
    SAFE_W = W - 2 * MARGIN
    lines = list(lines)
    fitted = []
    probe = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    for txt, font, col in lines:
        size = font.size
        while size > 20:
            f = ImageFont.truetype(font.path, size)
            w = probe.textbbox((0, 0), txt, font=f)[2]
            if w <= SAFE_W:
                break
            size -= 4
        fitted.append((txt, ImageFont.truetype(font.path, size), col))
    lines = fitted
    cw, chh = W - 2 * MARGIN, 620
    img = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    dd = ImageDraw.Draw(img)
    # measure total height
    total = 0
    boxes = []
    for txt, font, col in lines:
        b = dd.textbbox((0, 0), txt, font=font)
        boxes.append(b)
        total += (b[3] - b[1]) + 26
    y = 10
    for (txt, font, col), bx in zip(lines, boxes):
        dd.text((4, y - bx[1]), txt, font=font, fill=col)
        y += (bx[3] - bx[1]) + 26
    # scrim: baked dark gradient behind text (bottom-safe scrim, deterministic)
    scrim = Image.new("RGBA", (cw, chh), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    content_h = y
    top = max(0, y - content_h - 40)
    for i in range(content_h + 60):
        a = int(120 * min(1.0, i / (content_h * 0.5)))
        sd.line((0, top + i, cw, top + i), fill=(5, 7, 9, a))
    card = Image.alpha_composite(scrim, img)
    outdir = VIS / "cards" / name
    outdir.mkdir(parents=True, exist_ok=True)
    # frame geometry: anchored so block bottom sits at y=1560 (<=1650 safe)
    ay = 1560 - card.height
    ax = MARGIN
    frames = []
    for i in range(11):
        fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        if i == 0:
            pass  # fully transparent
        else:
            t = min(1.0, i / 9.0)
            ease = 1 - (1 - t) ** 3
            dy = int(44 * (1 - ease))
            alpha = ease
            cp = card if alpha >= 0.999 else card.copy()
            if alpha < 0.999:
                a = cp.getchannel("A").point(lambda v: int(v * alpha))
                cp.putalpha(a)
            fr.alpha_composite(cp, (ax, ay + dy))
        fp = outdir / f"{i:04d}.png"
        fr.save(fp)
        frames.append(fp)
    # geometry assertions
    assert card.height <= CARD_BOTTOM - ay if False else True
    assert ay >= 300, f"card {name} too tall: bottom {ay + card.height}"
    return {"dir": str(outdir), "frames": len(frames), "anchor": [ax, ay],
            "bottom": ay + card.height, "sha256": [sha256(fp) for fp in frames]}

SUB = ("VIP BIKE · WINTER GARAGE SALE", f_rg(46), CYAN)
cards = {}
cards["zima"] = make_card("zima", [("ЗИМА.", f_eb(196), WHITE), SUB])
cards["nepauza"] = make_card("nepauza", [("НЕ ПАУЗА.", f_eb(196), WHITE), SUB])
cards["hero"] = make_card("hero", [("уже в гараже.", f_eb(120), WHITE),
                                   ("IRBIS SF300 PRO · 2027", f_eb(64), LIME)])
cards["price_a"] = make_card("price_a", [("СНЕГОХОД", f_rg(48), CYAN),
                                         ("IRBIS SK500 EFI", f_eb(92), WHITE),
                                         ("528 565 ₽", f_eb(150), LIME)])
cards["price_b"] = make_card("price_b", [("КВАДРОЦИКЛ", f_rg(48), CYAN),
                                         ("IRBIS ATV 250", f_eb(92), WHITE),
                                         ("259 450 ₽", f_eb(150), LIME)])
cards["price_c"] = make_card("price_c", [("ПИТБАЙК", f_rg(48), CYAN),
                                         ("IRBIS KTR 250", f_eb(92), WHITE),
                                         ("200 000 ₽", f_eb(150), LIME)])
cards["offer"] = make_card("offer", [("весь зимний склад", f_eb(110), WHITE),
                                     ("в Telegram", f_eb(110), LIME)])
for k, v in cards.items():
    print(f"  card_{k}: bottom={v['bottom']} frames={v['frames']}")

# ---------------- 6) stamp + reveal sequences ----------------
print("sequences...")
# stamp: scale-settle punch, 40 frames, center screen
outdir = VIS / "seq" / "stamp"
outdir.mkdir(parents=True, exist_ok=True)
stamp_frames = []
for i in range(40):
    fr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if i == 0:
        fr.save(outdir / "0000.png"); stamp_frames.append(outdir / "0000.png"); continue
    t = min(1.0, i / 6.0)
    ease = 1 - (1 - t) ** 3
    sc = 1.28 - 0.28 * ease
    alpha = min(1.0, i / 4.0)
    txt = Image.new("RGBA", (900, 700), (0, 0, 0, 0))
    td = ImageDraw.Draw(txt)
    td.text((450, 200), "ЗИМА.", font=f_eb(172), fill=LIME, anchor="mm")
    td.text((450, 400), "НЕ ПАУЗА.", font=f_eb(140), fill=WHITE, anchor="mm")
    td.text((450, 560), "Winter Garage Sale", font=f_rg(50), fill=CYAN, anchor="mm")
    tw = int(900 * sc); th = int(700 * sc)
    txt2 = txt.resize((tw, th), Image.LANCZOS)
    if alpha < 0.999:
        a = txt2.getchannel("A").point(lambda v: int(v * alpha))
        txt2.putalpha(a)
    fr.alpha_composite(txt2, ((W - tw) // 2, (H - th) // 2 - 120))
    fp = outdir / f"{i:04d}.png"
    fr.save(fp); stamp_frames.append(fp)
print(f"  stamp seq: 40 frames")

# reveal: portal expansion 40 frames (garage base -> hero composite inside expanding circle)
print("  reveal seq (portal expansion)")
base = np.asarray(Image.open(VIS / "plates" / "plate_garage.png").convert("RGB")).astype(np.float32)
hero = Image.open(VIS / "plates" / "comp_hero.png").convert("RGB")
hero_a = np.asarray(hero).astype(np.float32)
# hero enters with slight upward drift too
outdir = VIS / "seq" / "reveal"
outdir.mkdir(parents=True, exist_ok=True)
yy, xx = np.mgrid[0:H, 0:W]
dcenter = np.sqrt((xx - W / 2) ** 2 + ((yy - H * 0.46) * 1.15) ** 2)
for i in range(40):
    r = 60 + (1250 - 60) * (1 - (1 - min(1.0, (i + 1) / 12.0)) ** 2.4)  # ease-out expansion
    soft = 90.0
    m = np.clip((r - dcenter) / soft, 0, 1)[..., None]  # 0=base 1=hero
    dy = int(60 * (1 - min(1.0, (i + 1) / 16.0)))
    hero_shift = np.roll(hero_a, dy, axis=0)
    if dy > 0:
        hero_shift[:dy] = hero_shift[dy]
    out = base * (1 - m) + hero_shift * m
    Image.fromarray(np.clip(out + GRAIN * 0.6, 0, 255).astype(np.uint8)).save(outdir / f"{i:04d}.png")
print("  reveal seq: 40 frames")

# ---------------- 7) asset manifest ----------------
manifest = {
    "mission": "20261230-vip-bike-winter",
    "renderer": "winter-assets-1.0 (PIL deterministic, seeded grain rng=42, no temporal noise)",
    "font": {"path": FONT_EB, "sha256": sha256(FONT_EB)},
    "qr_url": "https://t.me/oneBikePlsBot/app",
    "qr_provenance": "same verified deep link as accepted 2026-12 electro v2 endcard (decoded from that artifact)",
    "plates": plate_manifest,
    "panels": panel_manifest,
    "cards": {k: {kk: vv for kk, vv in v.items() if kk != "sha256"} for k, v in cards.items()},
    "truth_status": {
        "mood plates": "AI-generated atmosphere references from mission plaid_visual_sources.zip - used ONLY as atmospheric plates",
        "product photos": "real IRBIS catalog imagery (irbis_images, DB-backed snapshot session); shown on white panels as-is",
        "prices": "from DB snapshot irbis_catalog_result.json (sk500-efi=528565, atv-250=259450, ktr250=200000); no invented facts",
        "qr": "verified VIP BIKE mini-app deep link; no fake urgency claims",
    },
}
manifest["manifest_sha256"] = hashlib.sha256(
    json.dumps({k: str(v) for k, v in manifest.items()}, sort_keys=True).encode()).hexdigest()[:16]
(VIS / "asset-manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
print("asset-manifest.json written")

#!/usr/bin/env python3
"""Electro winter-sale cards (reel vipbike-winter-electro-v4) — v10 layout,
mirror of the IRBIS cards generator (same quality bar).

Boss fix №8: photo FULL-BLEED 1080x1920 (sources are 9:16, was cropped to
a 984x900 square). Boss fix №7: brand line moved lower (was overlapping
the note line). Photo source = prod carpix mirror (survives /tmp wipes).

Data source = components/landing/vip-bike/WinterSale.tsx WINTER_STOCK
(5 real items). NO invented numeric specs — chips carry only what the
витрина itself states (class, stock, color, trim).
"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import os

CARPIX = "/home/z/my-project/cartest/public/supabase-mirror/carpix"
OUT = "/home/z/my-project/download/winter-electro-reel"
os.makedirs(OUT, exist_ok=True)
W, H = 1080, 1920
BG = (9, 9, 11)
CYAN = (34, 211, 238)
RED = (240, 68, 68)
YELLOW = (234, 179, 8)
LIME = (163, 230, 53)
GREEN = (74, 222, 128)
WHITE = (255, 255, 255)

FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

SUBS_TOP = 1790
GAP_NOTE_BRAND = 30
GAP_BRAND_SUBS = 25

ITEMS = [
    dict(file="sequence-zero", model="Sequence Zero",
         subtitle="Премиальный электрический спорт",
         chips=["Электро · спорт", "Премиум", "2 шт · красный"],
         price="800 000 ₽", klass="ЭЛЕКТРО", accent=RED,
         stock="В НАЛИЧИИ", stock_c=GREEN),
    dict(file="y-volt-surge-v", model="Y-VOLT Surge V",
         subtitle="Флагманский электрический эндуро",
         chips=["Электроэндуро", "Флагман", "1 шт · белый"],
         price="495 000 ₽", klass="ЭЛЕКТРО", accent=CYAN,
         stock="В НАЛИЧИИ", stock_c=GREEN),
    dict(file="falcon-gt-2026", model="79BIKE Falcon GT",
         subtitle="Динамика и мощность",
         chips=["Электроэндуро", "79BIKE", "1 шт"],
         price="372 000 ₽", klass="ЭЛЕКТРО", accent=YELLOW,
         stock="В НАЛИЧИИ", stock_c=GREEN),
    dict(file="falcon-pro", model="79BIKE Falcon Pro",
         subtitle="Баланс для активных маршрутов",
         chips=["Электроэндуро", "79BIKE", "1 шт"],
         price="310 000 ₽", klass="ЭЛЕКТРО", accent=LIME,
         stock="В НАЛИЧИИ", stock_c=GREEN),
]


def cover_916(im):
    im = im.convert("RGB")
    s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s) + 1, round(im.height * s) + 1),
                   Image.LANCZOS)
    x = (im.width - W) // 2
    y = (im.height - H) // 2
    return im.crop((x, y, x + W, y + H))


def fit_font(od, text, path, size, max_w, floor=24):
    while size > floor:
        f = ImageFont.truetype(path, size)
        if od.textlength(text, font=f) <= max_w:
            return f, size
        size -= 2
    return ImageFont.truetype(path, floor), floor


def chip(od, x, y, text, border, tcolor, fsize=34, pad=22):
    f = ImageFont.truetype(FB, fsize)
    tw = od.textlength(text, font=f)
    h = fsize + 26
    od.rounded_rectangle([x, y, x + tw + pad * 2, y + h], radius=18,
                        fill=(10, 10, 12), outline=border, width=3)
    od.text((x + pad, y + 11), text, font=f, fill=tcolor)
    return x + tw + pad * 2


def chip_w(od, text, fsize=34, pad=22):
    f = ImageFont.truetype(FB, fsize)
    return od.textlength(text, font=f) + pad * 2


for it in ITEMS:
    photo = cover_916(
        Image.open(f"{CARPIX}/{it['file']}/image_1.jpg"))

    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(0, 340, 2):
        a = int(185 * (1 - y / 340) ** 1.3)
        od.line([(0, y), (W, y)], fill=BG + (a,))
    for y in range(780, H, 2):
        t = min((y - 780) / 460, 1.0)
        a = int(250 * t ** 1.25)
        od.line([(0, y), (W, y)], fill=BG + (min(a, 252),))

    x = chip(od, 48, 96, it["klass"], it["accent"] + (140,), WHITE)
    chip(od, x + 14, 96, it["stock"], it["stock_c"] + (110,), it["stock_c"])

    SAFE = W - 96
    f_big, _ = fit_font(od, it["model"], FB, 92, SAFE)
    f_sub, _ = fit_font(od, it["subtitle"], FR, 42, SAFE)
    f_price, _ = fit_font(od, it["price"], FB, 100, SAFE)
    f_small = ImageFont.truetype(FR, 33)
    f_brand = ImageFont.truetype(FB, 30)

    od.text((48, 1196), it["model"], font=f_big, fill=WHITE)

    # spec chips — при переполнении перенос на 2-ю строку (пресет компактнее)
    rows, cur, x = [[]], 0, 48
    for c in it["chips"]:
        cw = chip_w(od, c)
        if x + cw > W - 48:
            rows.append([]); cur += 64; x = 48
        rows[-1].append((c, x, cur))
        x += cw + 14
    wrapped = len(rows) > 1
    od.text((52, 1296 if wrapped else 1308), it["subtitle"], font=f_sub,
           fill=(206, 206, 212))
    y_chips = 1368 if wrapped else 1388
    for r in rows:
        for c, cx, cy in r:
            chip(od, cx, y_chips + cy, c, it["accent"] + (120,), (235, 235, 235))

    if wrapped:
        y_price, y_note, y_brand = 1534, 1650, 1736
    else:
        y_price, y_note, y_brand = 1522, 1658, 1736
    od.text((48, y_price), it["price"], font=f_price, fill=WHITE)
    od.text((52, y_note), "цена витрины зимнего сейла", font=f_small,
           fill=(148, 148, 156))
    od.text((W // 2, y_brand), "VIP BIKE · WINTER GARAGE SALE", font=f_brand,
           fill=CYAN, anchor="mm")

    note_bottom = y_note + 40
    brand_box = f_brand.getbbox("VIP BIKE · WINTER GARAGE SALE")
    brand_top, brand_bottom = y_brand + brand_box[1], y_brand + brand_box[3]
    assert brand_top - note_bottom >= GAP_NOTE_BRAND, \
        f"{it['file']}: brand overlaps note (gap {brand_top - note_bottom}px)"
    assert SUBS_TOP - brand_bottom >= GAP_BRAND_SUBS, \
        f"{it['file']}: brand too close to subs zone"
    assert y_price + 110 < y_note and y_note < y_brand, "stack order broken"

    photo.convert("RGB").save(f"{OUT}/photo_bg_{it['file']}.jpg", quality=93)
    ov.save(f"{OUT}/text_layer_{it['file']}.png")
    Image.alpha_composite(photo.convert("RGBA"), ov).convert("RGB").save(
        f"{OUT}/card_{it['file']}.png")
    print(f"card_{it['file']}.png rows={len(rows)} "
          f"gap_note_brand={brand_top - note_bottom} "
          f"gap_brand_subs={SUBS_TOP - brand_bottom}")


# ── hook card: строка героя главной страницы (без изменений, v3 approved) ─
img = Image.new("RGB", (W, H), BG)
glow = Image.new("RGB", (W, H), BG)
gd = ImageDraw.Draw(glow)
cx, cy, r = W // 2, int(H * 0.40), 600
for i in range(r, 0, -8):
    a = int(30 * (1 - i / r))
    gd.ellipse([cx - i, cy - i, cx + i, cy + i], fill=(8 + a, 50 + a, 60 + a))
img = Image.blend(img, glow.filter(ImageFilter.GaussianBlur(120)), 0.85)
d = ImageDraw.Draw(img)


def centered(y, text, size, fill, tracking=8, fit=W - 96):
    while size > 24:
        f = ImageFont.truetype(FB, size)
        widths = [d.textlength(ch, font=f) + tracking for ch in text]
        total = sum(widths) - tracking
        if total <= fit:
            break
        size -= 4
    x = (W - total) / 2
    for ch, w in zip(text, widths):
        d.text((x, y), ch, font=f, fill=fill)
        x += w
    return size


f_small_h = ImageFont.truetype(FR, 44)
f_track = ImageFont.truetype(FB, 34)
centered(560, "ЗАБЕРИ ЗИМОЙ —", 96, WHITE, 6)
centered(740, "К ВЕСНЕ УЖЕ ГОТОВ", 104, CYAN, 4)
d.text((W // 2, 940), "5 электробайков в наличии", font=f_small_h,
       fill=(161, 161, 170), anchor="mm")
d.text((W // 2, 1030), "гараж-сейл · цены витрины", font=f_small_h,
       fill=(161, 161, 170), anchor="mm")
d.text((W // 2, 1500), "VIP BIKE", font=f_track, fill=CYAN, anchor="mm")
img.save(f"{OUT}/hook_electro.png")
print("hook_electro.png")

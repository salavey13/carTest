#!/usr/bin/env python3
"""Catalog-example cards for the winter reel ENDING — v10 (boss fix №8).

Boss: «pictures actually 9:16 but you crop them to squares - use full
beauty potential» → photo is now FULL-BLEED 1080x1920 (sources are 9:16
already, cover-fit loses <1px). Text lives on a bottom scrim gradient.

Boss fix №7: brand line «VIP BIKE · WINTER GARAGE SALE» was drawn at
y=1668 mm-anchor while the note line above (y=1630, 33px) reached y≈1670
— visible overlap. Brand moved to y=1748; generator asserts the gaps
(note→brand ≥ 30px, brand→subs-zone ≥ 25px) so it can never regress.

Layout (px): chips 96 · model 1196 · subtitle 1308 · spec chips 1388
(wrap 1460) · price 1522 · note 1658 · brand 1736 · subs zone 1790+.
"""
from PIL import Image, ImageDraw, ImageFont
import os

SRC = "/home/z/my-project/download/irbis_images_916"
OUT = "/home/z/my-project/download/winter-irbis-reel"
W, H = 1080, 1920
BG = (9, 9, 11)
CYAN = (34, 211, 238)
AMBER = (245, 158, 11)
RED = (239, 68, 68)
GREEN = (74, 222, 128)
YELLOW = (251, 191, 36)
ZINC = (161, 161, 170)
WHITE = (255, 255, 255)

FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

SUBS_TOP = 1790          # mux subs zone top (fontsize 56, margin_v 60)
GAP_NOTE_BRAND = 30      # boss fix №7: measured, asserted
GAP_BRAND_SUBS = 25

ITEMS = [
    dict(file="irbis-sf300-pro-2027", model="SF300 PRO · 2027",
         subtitle="Турист PRO нового года",
         chips=["290 см³", "29 л.с.", "до 70 км/ч", "Белый"],
         price="564 000 ₽", klass="СНЕГОХОД", accent=CYAN,
         stock="ПОД ПРЕДЗАКАЗ", stock_c=YELLOW),
    dict(file="irbis-sk500-efi", model="SK500 EFI",
         subtitle="Утилитарный · впрыск EFI",
         chips=["460 см³", "21 л.с.", "до 45 км/ч", "Белый и синий"],
         price="528 565 ₽", klass="СНЕГОХОД", accent=CYAN,
         stock="В НАЛИЧИИ", stock_c=GREEN),
    dict(file="irbis-atv-250", model="ATV 250",
         subtitle="Утилитарный квадроцикл",
         chips=["250 см³", "18 л.с.", "до 65 км/ч", "Синий"],
         price="259 450 ₽", klass="КВАДРОЦИКЛ", accent=AMBER,
         stock="В НАЛИЧИИ", stock_c=GREEN),
    dict(file="irbis-ktr250", model="KTR250",
         subtitle="Эндуро · 6-ступка",
         chips=["249 см³", "24.5 л.с.", "до 110 км/ч", "Оранжевый"],
         price="200 000 ₽", klass="КРОССОВЫЙ", accent=RED,
         stock="В НАЛИЧИИ", stock_c=GREEN, promo="АКЦИЯ"),
]


def cover_916(im):
    """9:16 source -> exact 1080x1920, no artistic crop (boss fix №8)."""
    im = im.convert("RGB")
    s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s) + 1, round(im.height * s) + 1),
                   Image.LANCZOS)
    x = (im.width - W) // 2
    y = (im.height - H) // 2
    return im.crop((x, y, x + W, y + H))


def fit_font(d, text, path, size, max_w, floor=24):
    while size > floor:
        f = ImageFont.truetype(path, size)
        if d.textlength(text, font=f) <= max_w:
            return f, size
        size -= 2
    return ImageFont.truetype(path, floor), floor


def chip(d, x, y, text, border, tcolor, fsize=34, pad=22):
    f = ImageFont.truetype(FB, fsize)
    tw = d.textlength(text, font=f)
    h = fsize + 26
    d.rounded_rectangle([x, y, x + tw + pad * 2, y + h], radius=18,
                        fill=(10, 10, 12), outline=border, width=3)
    d.text((x + pad, y + 11), text, font=f, fill=tcolor)
    return x + tw + pad * 2


def chip_w(d, text, fsize=34, pad=22):
    f = ImageFont.truetype(FB, fsize)
    return d.textlength(text, font=f) + pad * 2


for it in ITEMS:
    photo = cover_916(Image.open(f"{SRC}/{it['file']}.jpg"))

    # ВЕСЬ арт (скрим-градиенты + чипы + текст) живёт на СТАТИЧНОМ
    # RGBA-оверлее: флиикер градиентов лечился тем, что зумпан кропит
    # только фото, а текст-слой рендерится один раз (boss round 2)
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(0, 340, 2):
        a = int(185 * (1 - y / 340) ** 1.3)
        od.line([(0, y), (W, y)], fill=BG + (a,))
    for y in range(780, H, 2):
        t = min((y - 780) / 460, 1.0)
        a = int(250 * t ** 1.25)
        od.line([(0, y), (W, y)], fill=BG + (min(a, 252),))

    # чипы класса/стока/акции поверх верхнего градиента
    x = chip(od, 48, 96, it["klass"], it["accent"] + (140,), WHITE)
    x = chip(od, x + 14, 96, it["stock"], it["stock_c"] + (110,), it["stock_c"])
    if it.get("promo"):
        f_p = ImageFont.truetype(FB, 30)
        pw = od.textlength(it["promo"], font=f_p)
        od.rounded_rectangle([x + 14, 96, x + 14 + pw + 36, 96 + 56], radius=18,
                             fill=(240, 240, 240))
        od.text((x + 32, 107), it["promo"], font=f_p, fill=(10, 10, 12))

    SAFE = W - 96
    f_big, _ = fit_font(od, it["model"], FB, 92, SAFE)
    f_sub, _ = fit_font(od, it["subtitle"], FR, 42, SAFE)
    f_price, _ = fit_font(od, it["price"], FB, 100, SAFE)
    f_small = ImageFont.truetype(FR, 33)
    f_brand = ImageFont.truetype(FB, 30)

    od.text((48, 1196), it["model"], font=f_big, fill=WHITE)

    # spec chips (акцент класса) — при переполнении перенос на 2-ю строку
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

    # пресет стека: в two-row всё компактнее, чтобы бренд-лайн не уехал
    # в суб-зону (гейты ниже); в single-row — свободнее
    if wrapped:
        y_price, y_note, y_brand = 1534, 1650, 1736
    else:
        y_price, y_note, y_brand = 1522, 1658, 1736
    od.text((48, y_price), it["price"], font=f_price, fill=WHITE)
    od.text((52, y_note), "розница по прайсу IRBIS", font=f_small,
            fill=(148, 148, 156))
    od.text((W // 2, y_brand), "VIP BIKE · WINTER GARAGE SALE", font=f_brand,
            fill=CYAN, anchor="mm")

    # ── гейты: бренд-лайн не липнет к note и к суб-зоне (boss fix №7) ──
    note_bottom = y_note + 40
    brand_box = f_brand.getbbox("VIP BIKE · WINTER GARAGE SALE")
    brand_top, brand_bottom = y_brand + brand_box[1], y_brand + brand_box[3]
    assert brand_top - note_bottom >= GAP_NOTE_BRAND, \
        f"{it['file']}: brand overlaps note (gap {brand_top - note_bottom}px)"
    assert SUBS_TOP - brand_bottom >= GAP_BRAND_SUBS, \
        f"{it['file']}: brand too close to subs zone"
    assert y_price + 110 < y_note and y_note < y_brand, "stack order broken"

    # три артефакта: чистое фото (зумится), текст-слой (статичный оверлей),
    # сплющенная превьюшка для аудитов
    photo.convert("RGB").save(f"{OUT}/photo_bg_{it['file']}.jpg", quality=93)
    ov.save(f"{OUT}/text_layer_{it['file']}.png")
    Image.alpha_composite(photo.convert("RGBA"), ov).convert("RGB").save(
        f"{OUT}/card_{it['file']}.png")
    print(f"card_{it['file']}.png rows={len(rows)} "
          f"gap_note_brand={brand_top - note_bottom} "
          f"gap_brand_subs={SUBS_TOP - brand_bottom}")
print("ok: full-bleed 9:16 + static text overlay (no gradient flicker)")

#!/usr/bin/env python3
"""make_reset_assets.py — активы CREATIVE RESET «ЗИМА РЕШАЕТ» (winter sale).

Слои по-новой: запечены ТОЛЬКО скрим + чипы класса/стока + бренд-строка.
Имя/подзаголовок/цену ведёт типографик-движок (PRICE_LOCKUP extended) —
«цена как протагонист», вход цены на бите.

Плашки: тёплый off-black + едва заметный teal-глей + СТАТИЧЕСКИй дизеринг
(±1 уровень) — пространственные ступени на 8-битном градиенте ломаются,
во времени дизер неподвижен (шиммера нет, замер grad_sweep).

Цены — только верифицированные (WinterSale.tsx / карточки v15, ₽ реальные).
"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import os
import numpy as np

CARPIX = "/home/z/my-project/cartest/public/supabase-mirror/carpix"
OUT = "/home/z/my-project/work/creative-reset/assets"
os.makedirs(OUT, exist_ok=True)
W, H = 1080, 1920
BG = (11, 11, 13)
ACID = (225, 255, 1)
CYAN = (34, 211, 238)
GREEN = (74, 222, 128)
WHITE = (245, 244, 240)
GREY = (166, 162, 154)
FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONTS = "/home/z/my-project/cartest/docs/reels/pipeline/fonts"



def vf_font(path, size, axis_value):
    f = ImageFont.truetype(path, size)
    try:
        f.set_variation_by_axes([axis_value])
    except Exception:
        pass
    return f


def oswald(size, wght=700):
    return vf_font(f"{FONTS}/Oswald-VF.ttf", size, wght)


def jbmono(size, wght=500):
    return vf_font(f"{FONTS}/JetBrainsMono-VF.ttf", size, wght)


def dither(im, amp=1):
    """Пространственный дизер КАЖДОГО пикселя (не每 второй строки!) —
    периодический паттерн по строкам сам является бэндингом (поймано
    qa_reset: ∂²y=20.8). Случайное ±1 на пиксель ломает контуры квантования
    и невидимо; во времени паттерн неподвижен (один кадр)."""
    a = np.asarray(im).astype(np.int16)
    rng = np.random.default_rng(2812)
    noise = rng.integers(-amp, amp + 1, size=a.shape, dtype=np.int16)
    a = np.clip(a + noise, 0, 255).astype(np.uint8)
    return Image.fromarray(a)


def plate(name, glow_alpha=22, glow_y=0.38, glow_color=(10, 60, 66)):
    im = Image.new("RGB", (W, H), BG)
    glow = Image.new("RGB", (W, H), BG)
    gd = ImageDraw.Draw(glow)
    cx, cy, r = W // 2, int(H * glow_y), 640
    for i in range(r, 0, -10):
        a = int(glow_alpha * (1 - i / r))
        c = tuple(min(255, v + a) for v in glow_color)
        gd.ellipse([cx - i, cy - i, cx + i, cy + i], fill=c)
    im = Image.blend(im, glow.filter(ImageFilter.GaussianBlur(140)), 0.8)
    im = dither(im)
    im.save(f"{OUT}/{name}.png")
    print("plate:", name)


def cover_916(im):
    im = im.convert("RGB")
    s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s) + 1, round(im.height * s) + 1), Image.LANCZOS)
    x = (im.width - W) // 2
    y = (im.height - H) // 2
    return im.crop((x, y, x + W, y + H))


def chip(od, x, y, text, border, tcolor, fsize=32, pad=20):
    f = jbmono(fsize)
    tw = od.textlength(text, font=f)
    h = fsize + 24
    od.rounded_rectangle([x, y, x + tw + pad * 2, y + h], radius=16,
                         fill=(10, 10, 12), outline=border, width=3)
    od.text((x + pad, y + 10), text, font=f, fill=tcolor)
    return x + tw + pad * 2


ITEMS = [
    dict(file="sequence-zero", klass="ЭЛЕКТРО", accent=(240, 68, 68),
         stock="В НАЛИЧИИ", stock_c=GREEN),
    dict(file="y-volt-surge-v", klass="ЭЛЕКТРО", accent=CYAN,
         stock="В НАЛИЧИИ", stock_c=GREEN),
    dict(file="falcon-gt-2026", klass="ЭЛЕКТРО", accent=(234, 179, 8),
         stock="В НАЛИЧИИ", stock_c=GREEN),
    dict(file="irbis-sf300-pro-2027", klass="СНЕГОХОД", accent=WHITE,
         stock="ПОД ПРЕДЗАКАЗ", stock_c=(234, 179, 8)),
]

for i, it in enumerate(ITEMS):
    src = f"{CARPIX}/{it['file']}/image_1.jpg"
    if it["file"].startswith("irbis-"):
        # IRBIS-фулблефы уже сгенерированы в раунде v12 из prod-carpix
        src = f"/home/z/my-project/download/winter-irbis-reel/photo_bg_{it['file']}.jpg"
        photo = Image.open(src)  # уже 1080x1920 full-bleed
    else:
        photo = cover_916(Image.open(src))
    photo.save(f"{OUT}/photo_{i}.jpg", quality=95)

    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(0, 320, 2):
        a = int(170 * (1 - y / 320) ** 1.3)
        od.line([(0, y), (W, y)], fill=BG + (a,))
    for y in range(1690, H, 2):
        t = min((y - 1690) / 230, 1.0)
        a = int(245 * t ** 1.25)
        od.line([(0, y), (W, y)], fill=BG + (min(a, 250),))
    x = chip(od, 48, 96, it["klass"], it["accent"] + (140,), WHITE)
    chip(od, x + 14, 96, it["stock"], it["stock_c"] + (110,), it["stock_c"])
    f_brand = jbmono(30)
    od.text((W // 2, 1810), f"VIP BIKE · 0{i+1}/05", font=f_brand,
            fill=(140, 138, 132), anchor="mm")
    ov.save(f"{OUT}/layer_{i}.png")
    print(f"card {i}: {it['file']} (скрим+чипы+бренд, без имени/цены)")

# климакс-фон: Falcon Pro на весь экран + скримы для типографики
photo = cover_916(Image.open(f"{CARPIX}/falcon-pro/image_1.jpg"))
photo.save(f"{OUT}/photo_climax.jpg", quality=95)
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
od = ImageDraw.Draw(ov)
for y in range(0, 620, 2):
    a = int(165 * (1 - y / 620) ** 1.2)
    od.line([(0, y), (W, y)], fill=BG + (a,))
for y in range(1200, H, 2):
    t = min((y - 1200) / 500, 1.0)
    a = int(240 * t ** 1.2)
    od.line([(0, y), (W, y)], fill=BG + (min(a, 248),))
ov.save(f"{OUT}/layer_climax.png")
print("climax bg + scrim")

plate("plate_intro", glow_alpha=26, glow_y=0.42)
plate("plate_end", glow_alpha=16, glow_y=0.45, glow_color=(12, 52, 60))
print("assets done:", OUT)

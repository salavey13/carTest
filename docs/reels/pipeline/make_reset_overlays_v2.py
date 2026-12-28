#!/usr/bin/env python3
"""make_reset_overlays_v2.py — регенерация потерянных оверлеев price_seq и
price_yvolt (песочник частично съел sequences: 0 и 2/84 фреймов).

Грамматика восстановлена пиксельным анализом уцелевших price_gt/price_sf:
  f01-02: модель+подзаголовок, fade-in (alpha 107/255 -> 200/255)
  f03-06: цена pop-in: alpha ramp + scale 0.965 -> 0.99 -> 1.0
  f06-80: ПОЛНАЯ статика (анти-шиммер: ни движения, ни мерцания)
  f81-83: fade-out x0.75 / x0.5 / x0.25
Метрики стиля сняты с price_gt frame_0040 (bands):
  model y1192 caps 51 ink/caps 8.65 | sub caps 32 | price caps 145 ink/caps 5.23
  -> Liberation Serif Bold ~size200 + tracking ~+9px (0.045em), поле x=96.

Цены/подзаголовки — только верифицированные из WinterSale.tsx:
  Sequence Zero — «Премиальный электрический спорт» — 800 000 ₽
  Y-VOLT Surge V — «Флагманский электрический эндуро» — 495 000 ₽
"""
import json, os
import numpy as np
from PIL import Image, ImageFont, ImageDraw

OV = "/home/z/my-project/work/creative-reset/overlays"
W, H = 1080, 1920
N_FRAMES = 84
LEFT = 96
TOP = 1192            # y модели (как у price_gt)
Y_SUB = TOP + 91      # sub band y1283 (замер)
Y_PRICE = TOP + 151   # price band y1343 (замер)
MODEL_SIZE = 70
SUB_SIZE = 44
PRICE_SIZE = 200
TRACK = 0.045         # em, межбуквенный трекинг (замер price_gt)
MAX_INK = 900         # правое поле: 1080-96-84
WARM = (245, 244, 240)
GREY = (166, 162, 154)
WHITE = (255, 255, 255)
FB = "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"
FR = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"
# ₽ (U+20BD) есть в Liberation? если нет — глиф берём из DejaVu Serif Bold
FALLBACK_RUB = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"

ITEMS = {
    "price_seq": {
        "model": "SEQUENCE ZERO",
        "subtitle": "Премиальный электрический спорт",
        "price": "800 000 ₽",
    },
    "price_yvolt": {
        "model": "Y-VOLT SURGE V",
        "subtitle": "Флагманский электрический эндуро",
        "price": "495 000 ₽",
    },
}


def rub_font(path, size):
    f = ImageFont.truetype(path, size)
    if f.getmask("₽").getbbox() is None:            # нет глифа — DejaVu
        f = ImageFont.truetype(FALLBACK_RUB, size)
    return f


def draw_tracked(text, font, fill, size, canvas_w=W):
    """Построчная отрисовка с трекингом; возвращает плотный RGBA-слой."""
    im = Image.new("RGBA", (canvas_w, int(size * 1.9)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x = 0.0
    step = getattr(font, "_track_px", 0)
    for ch in text:
        d.text((x, size * 0.1), ch, font=font, fill=fill + (255,))
        x += d.textlength(ch, font=font) + step
    bb = im.getbbox()
    return im.crop((0, bb[1], im.width, bb[3]))


def tracked_font(path, size):
    f = ImageFont.truetype(path, size)
    f._track_px = size * TRACK
    return f


def fit_price(text):
    """Размер цены: caps как у price_gt (~145-148), ink <= 900."""
    for size in (200, 195, 190, 185, 180, 175, 170, 165, 160):
        f = tracked_font(FB, size)
        rub = rub_font(FB, size)
        layer = draw_tracked_mixed(text, f, rub, WHITE, size)
        w = layer.getbbox()[2] - layer.getbbox()[0]
        if w <= MAX_INK:
            return size, f, rub, layer, w
    raise SystemExit("price fit FAIL")


def draw_tracked_mixed(text, font, rub, fill, size):
    im = Image.new("RGBA", (W, int(size * 1.9)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x = 0.0
    step = size * TRACK
    for ch in text:
        f = rub if ch == "₽" else font
        d.text((x, size * 0.1), ch, font=f, fill=fill + (255,))
        x += d.textlength(ch, font=f) + step
    bb = im.getbbox()
    return im.crop((0, bb[1], im.width, bb[3]))


def scale_layer(layer, k):
    if k == 1.0:
        return layer
    w, h = layer.size
    return layer.resize((max(1, int(w * k)), max(1, int(h * k))), Image.LANCZOS)


def dim(im, k):
    r, g, b, a = im.split()
    a = a.point(lambda v: round(v * k))
    return Image.merge("RGBA", (r, g, b, a))


def gen(name, spec):
    d_out = f"{OV}/{name}"
    os.makedirs(d_out, exist_ok=True)
    json.dump(dict(spec, top=TOP, frames=N_FRAMES),
              open(f"{OV}/data_{name}.json", "w"), ensure_ascii=False, indent=1)

    mf = tracked_font(FB, MODEL_SIZE)
    sf = ImageFont.truetype(FR, SUB_SIZE)
    size_p, f_p, rub_p, lp0, pw = fit_price(spec["price"])
    lm = draw_tracked(spec["model"], mf, WARM, MODEL_SIZE)
    ls = draw_tracked(spec["subtitle"], sf, GREY, SUB_SIZE)
    lp = lp0
    print(f"{name}: price size {size_p} ink_w {pw}, model {lm.getbbox()[2]}, "
          f"sub {ls.getbbox()[2]}")

    def compose(price_scale=1.0, model_alpha=1.0, price_alpha=1.0):
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        m = lm.copy()
        m.putalpha(m.split()[3].point(lambda a: round(a * model_alpha)))
        im.alpha_composite(m, (LEFT, TOP))
        s = ls.copy()
        s.putalpha(s.split()[3].point(lambda a: round(a * model_alpha)))
        im.alpha_composite(s, (LEFT, Y_SUB))
        p = scale_layer(lp, price_scale)
        p = p.copy()
        p.putalpha(p.split()[3].point(lambda a: round(a * price_alpha)))
        im.alpha_composite(p, (LEFT, Y_PRICE))
        return im

    hold = compose()
    for f in range(N_FRAMES):
        if f == 0:
            im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        elif f in (1, 2):
            a = (107, 200)[f - 1] / 255.0
            im = compose(model_alpha=a, price_alpha=0.0)
        elif f == 3:
            im = compose(model_alpha=0.94, price_alpha=0.94, price_scale=0.965)
        elif f == 4:
            im = compose(model_alpha=0.99, price_alpha=0.99, price_scale=0.99)
        elif 5 <= f <= 80:
            im = hold
        elif f == 81:
            im = dim(hold, 0.75)
        elif f == 82:
            im = dim(hold, 0.5)
        elif f == 83:
            im = dim(hold, 0.25)
        else:
            im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        im.save(f"{d_out}/frame_{f:04d}.png")


def verify(name):
    prof = []
    for f in (0, 1, 3, 6, 40, 80, 81, 82, 83):
        a = np.asarray(Image.open(f"{OV}/{name}/frame_{f:04d}.png"))[:, :, 3]
        ys, xs = np.where(a > 8)
        prof.append((f, (int(ys.min()), int(ys.max()), int(xs.max()), int(a.max()))
                     if len(ys) else 0))
    ok = (prof[0][1] == 0 and prof[2][1][3] in (239, 240) and prof[4][1] == prof[5][1]
          and prof[5][1][3] == 255 and prof[6][1][3] == 191
          and prof[7][1][3] == 128 and prof[8][1][3] == 64
          and prof[5][1][2] <= LEFT + MAX_INK)
    for p in prof:
        print("  f%02d" % p[0], p[1])
    print(f"{name}: geometry gate", "PASS" if ok else "FAIL")
    return ok


if __name__ == "__main__":
    import glob
    for stray in glob.glob(f"{OV}/price_yvolt/frame_*.png"):
        os.remove(stray)
    ok = True
    for name, spec in ITEMS.items():
        gen(name, spec)
        ok &= verify(name)
    raise SystemExit(0 if ok else 1)

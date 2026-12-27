#!/usr/bin/env python3
"""reel-from-scrolls: QR-эндкард 1080×1920 из recipe.json (endcard-секция).

Тёмные модули QR на БЕЛОЙ плашке (сканер-контраст — known bug #5),
акцентная рамка, заголовок/CTA/handle из рецепта.
"""
import json, os, sys
import qrcode
from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1920

def font(size, bold=True):
    p = f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if bold else ''}.ttf"
    return ImageFont.truetype(p, size)

def main():
    recipe_path = sys.argv[1] if len(sys.argv) > 1 else "recipe.json"
    r = json.load(open(recipe_path))
    ec = r.get("endcard") or {}
    outdir = r["outdir"]
    accent = tuple(ec.get("accent", [16, 185, 129]))
    bg = tuple(ec.get("bg", [10, 13, 18]))
    white = (232, 240, 235)

    img = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(img)
    for y in range(260):
        a = int(60 * (1 - y / 260))
        d.line([(0, y), (W, y)], fill=(bg[0] + a // 6, bg[1] + a // 3, bg[2] + a // 4))

    def fit_w(text, size, limit=W - 96):
        # measure-fit: длинные строки (таглайн/CTA) не должны вылезать за
        # 1080-96 — ужимаем кегль до влезания (boss: «text doesn't fit»)
        f = font(size)
        while size > 24 and d.textlength(text, font=f) > limit:
            size -= 2
            f = font(size)
        return f

    d.text((W // 2, 330), ec.get("title", "BRAND"),
           font=fit_w(ec.get("title", "BRAND"), ec.get("title_size", 84)),
           fill=accent, anchor="mm")
    if ec.get("tagline"):
        d.text((W // 2, 470), ec["tagline"], font=fit_w(ec["tagline"], 46),
               fill=white, anchor="mm")

    qr = qrcode.QRCode(box_size=14, border=2, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(ec.get("qr_url", "https://t.me/"))
    qr.make(fit=True)
    qimg = qr.make_image(fill_color=tuple(bg), back_color=(255, 255, 255)).convert("RGB")
    pad = 48
    # Плашка: тёмный квадрат -> СКРУГЛЁННАЯ белая заливка -> QR -> рамка.
    # Раньше белым был весь квадрат и за скруглённой рамкой в углах
    # оставались белые «пустоты» без тёмного фона (glitchy corners).
    # Теперь углы за рамкой = фон эндкарда.
    pw = ph = max(qimg.size) + pad * 2
    plate = Image.new("RGB", (pw, ph), bg)
    ImageDraw.Draw(plate).rounded_rectangle(
        [0, 0, pw - 1, ph - 1], radius=28, fill=(255, 255, 255))
    plate.paste(qimg, (pad, pad))
    ImageDraw.Draw(plate).rounded_rectangle(
        [0, 0, pw - 1, ph - 1], radius=28, outline=accent, width=10)
    plate = plate.resize((760, 760))
    img.paste(plate, ((W - 760) // 2, 640))

    if ec.get("cta"):
        d.text((W // 2, 1530), ec["cta"], font=fit_w(ec["cta"], 46),
               fill=white, anchor="mm")
    if ec.get("sub_cta"):
        d.text((W // 2, 1630), ec["sub_cta"], font=font(34, bold=False),
               fill=(147, 169, 156), anchor="mm")
    if ec.get("handle"):
        d.text((W // 2, 1790), ec["handle"],
               font=fit_w(ec["handle"], 46), fill=accent, anchor="mm")

    path = os.path.join(outdir, ec.get("image", "endcard.png"))
    img.save(path)
    print("endcard ok:", path)

if __name__ == "__main__":
    main()

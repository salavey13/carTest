#!/usr/bin/env python3
"""make_reset_overlays.py — все типографик-композиции флагмана «ЗИМА РЕШАЕТ»."""
import base64, io, json, os, subprocess
import qrcode

TYP = "/home/z/my-project/cartest/docs/reels/pipeline/typography"
W = "/home/z/my-project/work/creative-reset"
os.makedirs(f"{W}/overlays", exist_ok=True)

def render(tpl, data, name):
    dp = f"{W}/overlays/data_{name}.json"
    json.dump(data, open(dp, "w"), ensure_ascii=False)
    subprocess.run(["node", f"{TYP}/render_overlay.mjs",
                    f"{TYP}/templates/{tpl}.html", dp,
                    f"{W}/overlays/{name}"], check=True)

# 1) интро-слэм
render("EDITORIAL_SLAM", {
    "kicker": "VIP BIKE / ГАРАЖ-СЕЙЛ · 28.12",
    "lines": ["ЗИМА.", "НЕ ПАУЗА."],
    "top": 560, "size": 168, "frames": 84,
}, "intro_slam")

# 2) кинетик-маск (брутал-перебивка)
render("KINETIC_MASK", {
    "kicker": "WINTER GARAGE SALE",
    "text": "5 БАЙКОВ\nК ВЕСНЕ ГОТОВЫ",
    "accent": True, "frames": 36,
}, "mask")

# 3) ценовые локапы (верифицированные цены витрины)
CARDS = [
    ("seq",   dict(model="SEQUENCE ZERO", subtitle="Премиальный электро-спорт",
                   price="800 000 ₽")),
    ("yvolt", dict(model="Y-VOLT SURGE V", subtitle="Флагманский электро-эндуро",
                   price="495 000 ₽")),
    ("gt",    dict(model="FALCON GT", subtitle="Динамика и мощность",
                   price="372 000 ₽")),
    ("sf",    dict(model="IRBIS SF300 PRO", subtitle="Снегоход PRO нового года",
                   price="564 000 ₽")),
]
for tag, d in CARDS:
    d = dict(d, top=1150, frames=84)
    render("PRICE_LOCKUP", d, f"price_{tag}")

# 4) климакс: слэм + цена героя
render("EDITORIAL_SLAM", {
    "kicker": "", "lines": ["НЕ ЖДИ", "ВЕСНЫ."],
    "top": 300, "size": 150, "frames": 84,
}, "climax_slam")
render("PRICE_LOCKUP", {
    "model": "FALCON", "subtitle": "доступный вход в электро",
    "price": "ОТ 280 000 ₽", "top": 1330, "price_size": 150, "frames": 84,
}, "climax_price")

# 5) эндкард с QR (верифицированный URL)
qr = qrcode.QRCode(border=2, box_size=10)
qr.add_data("https://t.me/oneBikePlsBot/app")
qr.make(fit=True)
img = qr.make_image(fill_color="black", back_color="white").convert("RGB")
buf = io.BytesIO(); img.save(buf, format="PNG")
render("CTA_ENDCARD", {
    "headline": "ЗИМА РЕШАЕТ",
    "qr_dataurl": "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode(),
    "cta": "SCAN · ГАРАЖ-СЕЙЛ", "frames": 96,
}, "endcard")

print("overlays ok")

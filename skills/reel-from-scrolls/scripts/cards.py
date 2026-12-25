#!/usr/bin/env python3
"""reel-from-scrolls: карточки-сцены 1080×1920 из recipe.json.

Рендерит по секциям рецепта:
  - intro  → intro.png  : аватар-круг + хэндл + био с твистом (часть 1 «4-й стены»)
  - hook   → hook.png   : большой панч-текст (часть 2)

Поля рецепта (все необязательны, кроме путей):

"intro": {
  "image": "intro.png",            // имя файла в outdir
  "avatar": "/abs/avatar.png",     // квадратная картинка, режется в круг
  "handle": "@salavey13",
  "lines": ["экс-разработчик,", "огромный стаж"],
  "accent_line": "этот сайт собрал ИИ",
  "hint": "(листай — покажу:)"
},
"hook": {
  "image": "hook.png",
  "big": "ХОЧЕШЬ",                 // ≤8 символов на строку!
  "big2": "ЖЁСТКО?",               // вторая строка панча, акцентный цвет
  "small": "смотри, что он ещё умеет ↓"
}

Цвета наследуются от endcard-секции: accent / bg.
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter

W, H = 1080, 1920

def font(size, bold=True):
    p = f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if bold else ''}.ttf"
    return ImageFont.truetype(p, size)

def glow_bg(accent, bg):
    """Тёмный фон с мягким свечением акцента по центру."""
    img = Image.new("RGB", (W, H), bg)
    glow = Image.new("RGB", (W, H), bg)
    gd = ImageDraw.Draw(glow)
    gd.ellipse([W//2-700, 220, W//2+700, 1620], fill=accent)
    glow = glow.filter(ImageFilter.GaussianBlur(180))
    img = Image.blend(img, glow, 0.16)
    d = ImageDraw.Draw(img)
    for y in range(200):
        a = int(50 * (1 - y / 200))
        d.line([(0, y), (W, y)], fill=(bg[0]+a//6, bg[1]+a//3, bg[2]+a//4))
    return img

def render_intro(cfg, accent, bg, outdir):
    img = glow_bg(accent, bg)
    d = ImageDraw.Draw(img)
    white = (238, 234, 228)
    grey = (150, 150, 158)

    av_path = cfg.get("avatar")
    if av_path and os.path.exists(av_path):
        size = 300
        av = Image.open(av_path).convert("RGB")
        av = ImageOps.fit(av, (size, size), Image.LANCZOS)
        mask = Image.new("L", (size*4, size*4), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, size*4, size*4], fill=255)
        mask = mask.resize((size, size), Image.LANCZOS)
        cx, cy, r = W//2, 560, size//2
        ring = 8
        d.ellipse([cx-r-ring, cy-r-ring, cx+r+ring, cy+r+ring], fill=accent)
        img.paste(av, (cx-r, cy-r), mask)
    if cfg.get("handle"):
        d.text((W//2, 790), cfg["handle"], font=font(52), fill=grey, anchor="mm")

    y = 980
    for line in cfg.get("lines", []):
        d.text((W//2, y), line, font=font(72), fill=white, anchor="mm")
        y += 110
    if cfg.get("accent_line"):
        y += 30
        d.text((W//2, y), cfg["accent_line"], font=font(76), fill=accent, anchor="mm")
        y += 130
    if cfg.get("hint"):
        d.text((W//2, y+40), cfg["hint"], font=font(42, bold=False), fill=grey, anchor="mm")

    path = os.path.join(outdir, cfg.get("image", "intro.png"))
    img.save(path)
    print("intro card ok:", path)

def render_hook(cfg, accent, bg, outdir):
    img = glow_bg(accent, bg)
    d = ImageDraw.Draw(img)
    white = (238, 234, 228)
    grey = (150, 150, 158)

    y = 800
    # авто-усадка панча: длинные слова («ПОСЛОЖНЕЕ?» = 10 знаков) должны
    # влезать в 1080 — раньше правило было «≤8 символов», теперь шрифт
    # сам ужимается до max_w (bug #15: обрезанный хук).
    max_w = 980
    for key, fill in (("big", white), ("big2", accent)):
        if cfg.get(key):
            size = 128
            f = font(size)
            while f.getlength(cfg[key]) > max_w and size > 48:
                size -= 6
                f = font(size)
            d.text((W//2, y), cfg[key], font=f, fill=fill, anchor="mm")
            y += 180
    if cfg.get("small"):
        d.text((W//2, y+80), cfg["small"], font=font(46, bold=False), fill=grey, anchor="mm")

    path = os.path.join(outdir, cfg.get("image", "hook.png"))
    img.save(path)
    print("hook card ok:", path)

def main():
    recipe_path = sys.argv[1] if len(sys.argv) > 1 else "recipe.json"
    only = sys.argv[2] if len(sys.argv) > 2 else ""   # "intro" | "hook" | ""
    r = json.load(open(recipe_path))
    outdir = r["outdir"]
    ec = r.get("endcard") or {}
    accent = tuple(ec.get("accent", [249, 115, 22]))
    bg = tuple(ec.get("bg", [9, 9, 11]))
    if only in ("", "intro") and r.get("intro"):
        render_intro(r["intro"], accent, bg, outdir)
    if only in ("", "hook") and r.get("hook"):
        render_hook(r["hook"], accent, bg, outdir)

if __name__ == "__main__":
    main()

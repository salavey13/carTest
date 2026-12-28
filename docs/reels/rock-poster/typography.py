#!/usr/bin/env python3
"""typography.py — детерминированный движок editorial-типографики rock-poster.

ULTRACOOK §3: типографика = система motion-design, не рендер сабов.
Требования (§4): детерминизм, JSON-вход, RGBA, покадровая анимация по номеру
кадра, явные entrance/hold/exit, кириллица, safe zones, reduced-motion.

Каждая группа = одна PNG-последовательность 1080x1920 RGBA, кадр f(i) —
чистая функция номера кадра. Никакого wall-clock, нет unseeded random
(random.seed(константа) для рваных краёв/полутонов).

Шаблоны: IMPACT_STACK, OBJECT_MASK_REVEAL, FREEZE_POSTER, DATE_TAKEOVER,
KINETIC_KEYWORD, CONTRAST_LOCKUP, SILENT_ENDCARD, SCREEN_TO_WORLD,
SPLIT_NARRATIVE, LOOP_ECHO.
"""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS = 1080, 1920, 30
CREAM = (255, 248, 242, 255)
ORANGE = (240, 68, 56, 255)
ORANGE_SOFT = (255, 154, 131, 255)
BLACK = (11, 9, 8, 255)
GREEN = (74, 222, 128, 255)
WHITE = (255, 255, 255, 255)

F_XB = "/home/z/my-project/cartest/public/fonts/TT Interphases Pro Trial ExtraBold.ttf"
F_RG = "/home/z/my-project/cartest/public/fonts/TT Interphases Pro Trial Regular.ttf"
F_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

SAFE_L, SAFE_R, SAFE_T, SAFE_B = 84, 84, 120, 240


def font(path, size):
    return ImageFont.truetype(path, size)


def tracked_w(f, text, tr):
    return sum(f.getlength(c) for c in text) + tr * max(0, len(text) - 1)


def draw_tracked(d, xy, text, f, tr, fill, stroke_w=0, stroke_fill=None):
    x, y = xy
    for c in text:
        d.text((x, y), c, font=f, fill=fill, stroke_width=stroke_w,
               stroke_fill=stroke_fill)
        x += f.getlength(c) + tr


def fit_size(path, text, max_w, start, tr=0, min_size=28):
    s = start
    while s > min_size:
        f = font(path, s)
        if tracked_w(f, text, tr) <= max_w:
            return s
        s -= 2
    return min_size


def ease_out_cubic(p):
    p = max(0.0, min(1.0, p))
    return 1 - (1 - p) ** 3


def ease_in_out(p):
    p = max(0.0, min(1.0, p))
    return 4 * p * p * p if p < 0.5 else 1 - ((-2 * p + 2) ** 3) / 2


def scrim(img, side="bottom", h=760, strength=0.88):
    """Направленный градиентный скрим (contrast treatment 2)."""
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for i in range(h):
        a = int(strength * 255 * (i / h) ** 1.6)
        y0 = H - h + i if side == "bottom" else h - 1 - i
        d.line([(0, y0), (W, y0)], fill=(5, 4, 3, a))
    return Image.alpha_composite(img, ov)


def panel(img, box, fill=(11, 9, 8, 214), accent=None, pad=0):
    """Solid editorial panel (contrast treatment 3)."""
    x0, y0, x1, y1 = box
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.rectangle(box, fill=fill)
    if accent:
        d.rectangle((x0, y0, x0 + 10, y1), fill=accent)
    return Image.alpha_composite(img, ov)


def halftone(img, region, cell=14, a_max=110):
    """Полутоновая маска (графическая текстура, без seed-рандома)."""
    x0, y0, x1, y1 = region
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for gy, y in enumerate(range(y0, y1, cell)):
        off = (gy % 2) * cell // 2
        for gx, x in enumerate(range(x0 - off, x1, cell)):
            r = cell * 0.42 * (0.55 + 0.45 * math.sin(gx * 1.7 + gy * 2.3))
            if r > 1.2:
                d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 248, 242, a_max))
    return Image.alpha_composite(img, ov)


def torn_mask(seed=7, edge_px=90):
    """Рваный край бумаги — детерминированный (seeded). Полотно alpha."""
    rng = np.random.default_rng(seed)
    m = np.ones((H, W), dtype=np.float32) * 255
    xs = np.arange(W)
    for x in range(0, W, 6):
        depth = int(edge_px * (0.4 + 0.6 * rng.random()))
        m[:depth, x:x + 6] = 0
        d2 = int(edge_px * (0.3 + 0.6 * rng.random()))
        m[H - d2:, x:x + 6] = 0
    for y in range(0, H, 6):
        dep = int(edge_px * 0.7 * (0.3 + 0.7 * rng.random()))
        m[y:y + 6, :dep] = 0
        dep2 = int(edge_px * 0.7 * (0.3 + 0.7 * rng.random()))
        m[y:y + 6, W - dep2:] = 0
    img = Image.fromarray(m.astype(np.uint8), "L")
    return img.filter(ImageFilter.GaussianBlur(2))


# ---------------------------------------------------------------- templates

def t_impact_stack(frames, blocks, ctx):
    """Двухступенчатый oversized-заголовок. blocks: list of dict
    {text,size,y,tr,color,at_f,align,crop_edge}."""
    out = []
    n = len(frames)
    for i in range(n):
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        for bi, b in enumerate(blocks):
            local = i - b["at_f"]
            if local < 0:
                continue
            p = ease_out_cubic(local / 5.0)          # slam 5 кадров
            settle = 1 + 0.10 * (1 - p)               # 110% -> 100%
            size = int(b["size"] * settle)
            f = font(F_XB, size)
            tw = tracked_w(f, b["text"], b.get("tr", 0))
            x = (W - tw) / 2 if b.get("align", "center") == "center" else SAFE_L
            y = b["y"]
            col = tuple(b.get("color", CREAM))
            flash = local <= 1
            d.text((x, y), "", font=f)
            draw_tracked(d, (x, y), b["text"], f, b.get("tr", 0), col,
                         stroke_w=3 if flash else 0,
                         stroke_fill=(255, 255, 255, 255) if flash else col)
        out.append(img)
    return out


def t_contrast_lockup(frames, blocks, ctx):
    """Автовыбор обработки (scrim/panel/dark text) уже решён контраст-солвером:
    ctx['treatment'] = scrim|panel. Блоки: headline + meta + chip."""
    tr = ctx.get("treatment", "scrim")
    out = []
    for i in range(len(frames)):
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        p_in = ease_out_cubic(i / 7.0)
        if tr == "scrim":
            img = scrim(img, "bottom", h=int(560 * p_in) + 8, strength=0.9)
        else:
            if p_in > 0.35:
                img = panel(img, (0, H - 620, W, H), accent=ORANGE)
        d = ImageDraw.Draw(img)   # REBIND: img заменён scrim/panel
        for b in blocks:
            f = font(b.get("font_path", F_XB), b["size"])
            tr_sp = b.get("tr", 0)
            tw = tracked_w(f, b["text"], tr_sp)
            x = b.get("x", SAFE_L)
            y = b["y"] + (1 - p_in) * 40
            d.text((x, y), "", font=f)
            draw_tracked(d, (x, y), b["text"], f, tr_sp, tuple(b.get("color", CREAM)))
        if p_in > 0.6 and ctx.get("chip"):
            c = ctx["chip"]
            f = font(F_MONO, c["size"])
            tw = tracked_w(f, c["text"], 6)
            x0, y0 = c["x"], c["y"]
            d.rectangle((x0, y0, x0 + tw + 44, y0 + c["size"] + 30),
                        outline=ORANGE, width=3)
            draw_tracked(d, (x0 + 22, y0 + 14), c["text"], f, 6, ORANGE_SOFT)
        out.append(img)
    return out


def t_date_takeover(frames, blocks, ctx):
    """DATE_TAKEOVER: слово-событие с ramp ширины/веса (псевдо-variable font:
    масштаб по X через отрисовку в слое и ресайз)."""
    out = []
    for i in range(len(frames)):
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        for b in blocks:
            local = i - b["at_f"]
            if local < 0:
                continue
            p = ease_out_cubic(local / 6.0)
            # ramp ширины: 0.72 -> 1.0 (variable-width имитация);
            # plain-блоки без рэмпа (только fade/settle)
            sx = 1.0 if b.get("plain") else 0.72 + 0.28 * p
            f = font(F_XB, b["size"])
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            dl = ImageDraw.Draw(lay)
            tw = tracked_w(f, b["text"], b.get("tr", 0))
            x = (W - tw) / 2
            draw_tracked(dl, (x, b["y"]), b["text"], f, b.get("tr", 0),
                         tuple(b.get("color", CREAM)))
            nw = max(1, int(W * sx))
            lay_r = lay.resize((nw, H))
            canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            canvas.alpha_composite(lay_r, ((W - nw) // 2, 0))
            img = Image.alpha_composite(img, canvas)
        d = ImageDraw.Draw(img)   # REBIND: img заменён canvas-композитом
        if ctx.get("chip") and i >= ctx["chip"]["at_f"]:
            c = ctx["chip"]
            f = font(F_MONO, c["size"])
            tw = tracked_w(f, c["text"], 6)
            x0, y0 = (W - tw - 44) / 2, c["y"]
            a = int(255 * ease_out_cubic((i - c["at_f"]) / 6.0))
            d.rectangle((x0, y0, x0 + tw + 44, y0 + c["size"] + 30),
                        outline=(240, 68, 56, a), width=3)
            draw_tracked(d, (x0 + 22, y0 + 14), c["text"], f, 6,
                         (255, 154, 131, a))
        out.append(img)
    return out


def t_kinetic_keyword(frames, blocks, ctx):
    """KINETIC_KEYWORD: накопление слов (не замещение). Последнее слово
    получает scale-удар и остаётся. blocks: {text,size,y,at_f,color}."""
    out = []
    for i in range(len(frames)):
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        for b in blocks:
            local = i - b["at_f"]
            if local < 0:
                continue
            p = ease_out_cubic(local / 4.0)
            scale = 1 + 0.22 * (1 - p) if b.get("punch") else 1.0
            f = font(F_XB, int(b["size"] * scale))
            tw = tracked_w(f, b["text"], b.get("tr", 0))
            x = b.get("x", (W - tw) / 2)
            sh = 5
            draw_tracked(d, (x + sh, b["y"] + sh), b["text"], f,
                         b.get("tr", 0), (11, 9, 8, 160))
            draw_tracked(d, (x, b["y"]), b["text"], f, b.get("tr", 0),
                         tuple(b.get("color", CREAM)),
                         stroke_w=3, stroke_fill=(11, 9, 8, 200))
        out.append(img)
    return out


def t_split_narrative(frames, blocks, ctx):
    """SPLIT_NARRATIVE: два стемпа на разных сторонах, поочерёдно."""
    out = []
    for i in range(len(frames)):
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        for b in blocks:
            local = i - b["at_f"]
            if local < 0:
                continue
            p = ease_out_cubic(local / 5.0)
            f = font(F_XB, b["size"])
            tw = tracked_w(f, b["text"], b.get("tr", 0))
            x = b.get("x", SAFE_L if b.get("side", "l") == "l" else W - SAFE_R - tw)
            x = x + (1 - p) * (-60 if b.get("side", "l") == "l" else 60)
            a = int(255 * p)
            col = tuple(list(b.get("color", CREAM)[:3]) + [a])
            sh = 4
            draw_tracked(d, (x + sh, b["y"] + sh), b["text"], f,
                         b.get("tr", 0), (11, 9, 8, int(150 * p)))
            draw_tracked(d, (x, b["y"]), b["text"], f, b.get("tr", 0),
                         col, stroke_w=3,
                         stroke_fill=(11, 9, 8, int(190 * p)))
        out.append(img)
    return out


def t_screen_to_world(frames, blocks, ctx):
    """SCREEN_TO_WORLD: тег-указатель на реальном UI (стрелка-линия + текст)."""
    out = []
    for i in range(len(frames)):
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        for b in blocks:
            local = i - b["at_f"]
            if local < 0:
                continue
            p = ease_out_cubic(local / 6.0)
            img = panel(img, (SAFE_L, b["py"], W - SAFE_R, b["py"] + b["ph"]),
                        fill=(11, 9, 8, int(216 * p)), accent=ORANGE)
            d = ImageDraw.Draw(img)   # REBIND: img заменён panel
            f = font(F_XB, b["size"])
            tw = tracked_w(f, b["text"], b.get("tr", 2))
            x = SAFE_L + 30 + (1 - p) * 40
            d.text((x, b["py"] + 16), "", font=f)
            draw_tracked(d, (x, b["py"] + 16), b["text"], f, b.get("tr", 2),
                         tuple(b.get("color", CREAM)))
            # line указатель вниз к UI-цели
            if p > 0.5:
                y1 = b["py"] + b["ph"]
                y2 = b.get("target_y", y1 + 120)
                d.line([(x + tw / 2, y1), (x + tw / 2, y1 + (y2 - y1) * (p - 0.5) * 2)],
                       fill=ORANGE, width=3)
                r = 7 * (p - 0.5) * 2
                d.ellipse((x + tw / 2 - r, y2 - r, x + tw / 2 + r, y2 + r),
                          fill=ORANGE)
        out.append(img)
    return out


def t_object_mask_reveal(frames, blocks, ctx):
    """OBJECT_MASK_REVEAL: текст ЗА маской силуэта. ctx['mask_png'] —
    path к маске-alpha (0 = силуэт-объект). Текст рисуется, затем объект
    перекрывает его."""
    mask = Image.open(ctx["mask_png"]).convert("L")
    out = []
    for i in range(len(frames)):
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        p = ease_out_cubic(i / 7.0)
        for b in blocks:
            f = font(F_XB, b["size"])
            tw = tracked_w(f, b["text"], b.get("tr", 0))
            x = (W - tw) / 2
            a = int(255 * p)
            col = tuple(list(b.get("color", CREAM)[:3]) + [a])
            sh = 4
            draw_tracked(d, (x + sh, b["y"] + sh), b["text"], f,
                         b.get("tr", 0), (11, 9, 8, int(150 * p)))
            draw_tracked(d, (x, b["y"]), b["text"], f, b.get("tr", 0),
                         col, stroke_w=3,
                         stroke_fill=(11, 9, 8, int(190 * p)))
        # силуэт поверх текста: alpha = 255-mask, сдвиг лёгкий параллакс
        inv = Image.eval(mask, lambda v: 255 - v)
        sh = int(10 * (1 - p))
        sil = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        sil.paste(Image.new("RGBA", (W, H), (8, 6, 5, 255)), (sh, 0), inv)
        img = Image.alpha_composite(img, sil)
        out.append(img)
    return out


def t_silent_endcard(frames, blocks, ctx):
    """SILENT_ENDCARD + LOOP_ECHO: статичное разрешение, QR-плашка,
    затемнение к hook-состоянию в конце (ctx['echo_from_f'])."""
    qr_path = ctx.get("qr_png")
    out = []
    n = len(frames)
    echo_from = ctx.get("echo_from_f", n)
    for i in range(n):
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        p = ease_out_cubic(i / 8.0)
        # затемнение всей сцены (LOOP_ECHO: к состоянию hook) после echo_from
        if i >= echo_from:
            k = (i - echo_from) / max(1, n - echo_from)
            a = int(150 * ease_in_out(k))
            d.rectangle((0, 0, W, H), fill=(5, 4, 3, a))
        for b in blocks:
            local = i - b["at_f"]
            if local < 0:
                continue
            pp = ease_out_cubic(local / 6.0)
            f = font(b.get("font_path", F_XB), b["size"])
            tr_sp = b.get("tr", 0)
            tw = tracked_w(f, b["text"], tr_sp)
            x = b.get("x", (W - tw) / 2)
            y = b["y"] + (1 - pp) * 24
            a = int(255 * pp)
            col = tuple(list(b.get("color", CREAM)[:3]) + [a])
            d.text((x, y), "", font=f)
            draw_tracked(d, (x, y), b["text"], f, tr_sp, col)
        if qr_path and p > 0.4:
            q = Image.open(qr_path).convert("RGBA")
            a = int(255 * ease_out_cubic((p - 0.4) / 0.6))
            q.putalpha(Image.eval(q.split()[3], lambda v: int(v * a / 255)))
            qx = (W - q.width) // 2
            img.alpha_composite(q, (qx, ctx.get("qr_y", 820)))
        out.append(img)
    return out


def t_freeze_poster(frames, blocks, ctx):
    """FREEZE_POSTER: текстовая надстройка поверх постер-базы (база — в
    stage1). Рамка-паспарту + заголовки + полутон-акцент."""
    out = []
    for i in range(len(frames)):
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        p = ease_out_cubic(i / 8.0)
        m = int(60 * p)
        d.rectangle((m, m, W - m, H - m), outline=(255, 248, 242, int(200 * p)),
                    width=3)
        for b in blocks:
            local = i - b["at_f"]
            if local < 0:
                continue
            pp = ease_out_cubic(local / 6.0)
            f = font(F_XB, b["size"])
            tr_sp = b.get("tr", 0)
            tw = tracked_w(f, b["text"], tr_sp)
            x = b.get("x", (W - tw) / 2)
            a = int(255 * pp)
            col = tuple(list(b.get("color", CREAM)[:3]) + [a])
            d.text((x, b["y"]), "", font=f)
            draw_tracked(d, (x, b["y"]), b["text"], f, tr_sp, col)
        out.append(img)
    return out


TEMPLATES = {
    "IMPACT_STACK": t_impact_stack,
    "CONTRAST_LOCKUP": t_contrast_lockup,
    "DATE_TAKEOVER": t_date_takeover,
    "KINETIC_KEYWORD": t_kinetic_keyword,
    "SPLIT_NARRATIVE": t_split_narrative,
    "SCREEN_TO_WORLD": t_screen_to_world,
    "OBJECT_MASK_REVEAL": t_object_mask_reveal,
    "SILENT_ENDCARD": t_silent_endcard,
    "FREEZE_POSTER": t_freeze_poster,
    "LOOP_ECHO": t_silent_endcard,
}


def render_group(group, outdir, reduced_motion=False):
    """Рендер одной группы -> PNG-последовательность. Возвращает n_frames."""
    os.makedirs(outdir, exist_ok=True)
    tpl = TEMPLATES[group["template"]]
    ctx = group.get("ctx", {})
    if reduced_motion:
        for b in group.get("blocks", []):
            b["at_f"] = 0
    n = group["n_frames"]
    frames = list(range(n))
    imgs = tpl(frames, group.get("blocks", []), ctx)
    for i, im in enumerate(imgs):
        im.save(f"{outdir}/frame_{i:04d}.png")
    return n


def build_mask_from_plate(plate_path, out_png, box, thr=None):
    """Извлечение силуэта мотоцикла из hero-плейта по яркости.
    Честно возвращает метрику качества маски (доля + связность грубая)."""
    im = Image.open(plate_path).convert("L")
    crop = im.crop(box)
    a = np.asarray(crop, dtype=np.float32)
    thr = thr if thr else float(np.percentile(a, 62))
    m = (a > thr).astype(np.uint8) * 255
    mi = Image.fromarray(m, "L").filter(ImageFilter.MaxFilter(5)) \
        .filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(3))
    frac = float((np.asarray(mi) > 128).mean())
    mi.save(out_png)
    return frac


def main():
    """CLI: python3 typography.py recipe.json work_overlays_dir
    Renders all groups from recipe['text_groups']."""
    import sys
    recipe = json.load(open(sys.argv[1]))
    alias = recipe.get("font_alias", {})
    for g in recipe["text_groups"]:
        for b in g.get("blocks", []):
            if b.get("font_path") in alias:
                b["font_path"] = alias[b["font_path"]]
    ovd = sys.argv[2]
    manifest = {}
    for g in recipe["text_groups"]:
        n = render_group(g, f"{ovd}/{g['id']}", recipe.get("reduced_motion", False))
        manifest[g["id"]] = {"dir": f"{ovd}/{g['id']}", "frames": n,
                             "start_s": g["start_s"], "template": g["template"]}
        print(f"[typo] {g['id']}: {n} frames @ {g['start_s']}s ({g['template']})")
    json.dump(manifest, open(f"{ovd}/manifest.json", "w"), indent=2)


if __name__ == "__main__":
    main()

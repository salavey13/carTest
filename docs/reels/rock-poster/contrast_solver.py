#!/usr/bin/env python3
"""contrast_solver.py — контраст-солвер для критичных текстовых зон (§3.E/§13.P3).

Для каждой зоны: сэмпл кадра stage1 под боксом текста -> локальная яркость +
плотность краёв -> выбор обработки:
  direct | scrim | panel | dark_text
Регрессия IRBIS (white-on-white): если luma>140 и treatment выбран direct —
форсируется panel, решение помечается forced_by="irbis-regression".

Выход: contrast-decisions.json + contrast-analysis.png (сетки-кропы).
"""
import json, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

BASE = sys.argv[1] if len(sys.argv) > 1 else \
    "/home/z/my-project/work/rock-poster/stage1/base.mp4"
RECIPE = sys.argv[2] if len(sys.argv) > 2 else \
    "/home/z/my-project/cartest/docs/reels/rock-poster/recipe.json"
OUTD = sys.argv[3] if len(sys.argv) > 3 else \
    "/home/z/my-project/download/bike-city-rock-poster"


def frame_at(path, t):
    r = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{t:.3f}", "-i", path,
         "-frames:v", "1", "-vf", "format=yuvj420p", "-f", "rawvideo",
         "-pix_fmt", "rgb24", "-"],
        capture_output=True)
    a = np.frombuffer(r.stdout, np.uint8)
    return a.reshape(1920, 1080, 3)


def measure(img, box):
    x0, y0, x1, y1 = box
    crop = img[y0:y1, x0:x1].astype(np.float32)
    luma = (0.2126 * crop[..., 0] + 0.7152 * crop[..., 1] +
            0.0722 * crop[..., 2])
    mean_l = float(luma.mean())
    g = Image.fromarray(luma.astype(np.uint8)).filter(
        ImageFilter.FIND_EDGES)
    edges = float((np.asarray(g) > 60).mean())
    return mean_l, edges


def solve(mean_l, edges):
    """Пороговые правила (не псевдо-WCAG: честно 'эвристика по видео-сэмплу')."""
    if mean_l > 140:
        return "panel", "irbis-regression" if edges < 0.08 else "panel"
    if mean_l > 95 or edges > 0.14:
        return "panel", "high-luma-or-busy"
    if mean_l > 60:
        return "scrim", "mid-luma"
    return "direct", "dark-zone"


def main():
    recipe = json.load(open(RECIPE))
    regions = recipe["text_regions"]
    decisions, crops = [], []
    for r in regions:
        img = frame_at(BASE, r["t"])
        ml, ed = measure(img, r["box"])
        tr, why = solve(ml, ed)
        decisions.append({
            "id": r["id"], "t": r["t"], "box": r["box"],
            "mean_luma": round(ml, 1), "edge_density": round(ed, 3),
            "treatment": tr, "why": why,
            "note": "эвристика по видео-сэмплу, не WCAG-клеймо"})
        crops.append((r["id"], img[r["box"][1]:r["box"][3],
                                   r["box"][0]:r["box"][2]], tr, ml))
    json.dump(decisions, open(f"{OUTD}/contrast-decisions.json", "w"),
              indent=2, ensure_ascii=False)

    # визуальный лист: кроп зоны + значения + выбор
    n = len(crops)
    cw = 320
    rows = []
    for cid, crop, tr, ml in crops:
        h = int(crop.shape[0] * cw / crop.shape[1])
        c = Image.fromarray(crop).resize((cw, h))
        cell = Image.new("RGB", (cw, h + 64), (16, 14, 13))
        cell.paste(c, (0, 24))
        d = ImageDraw.Draw(cell)
        d.text((6, 4), f"{cid}  L={ml:.0f}  -> {tr}", fill=(255, 232, 120))
        rows.append(cell)
    total_h = sum(r.height + 6 for r in rows)
    sheet = Image.new("RGB", (cw + 12, total_h + 6), (16, 14, 13))
    y = 3
    for r in rows:
        sheet.paste(r, (6, y))
        y += r.height + 6
    sheet.save(f"{OUTD}/contrast-analysis.png")
    print(json.dumps([{ "id": d_["id"], "treatment": d_["treatment"]}
                      for d_ in decisions], indent=0))


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Extract 16 cells from lime-chroma 4x4 foreground atlas.

- split 1254x1254 into 4x4 cells (~313px)
- chroma key: HSV green mask + despill (green channel clamp)
- alpha: soft threshold, edge feather 1px
- QA: per-item stats + 3-plate contact sheet (black/white/red)
"""
import json
import numpy as np
import cv2
from PIL import Image
from pathlib import Path

ROOT = Path("/home/z/my-project/cartest/docs/reels/missions/20261230-bike-city-invitation")
SRC = Path("/home/z/my-project/upload/foreground-atlas.png")
OUT = ROOT / "assets" / "atlas"
OUT.mkdir(parents=True, exist_ok=True)

NAMES = [
    "01-guitar", "02-helmet", "03-cola", "04-moto",
    "05-mic", "06-jacket", "07-stool", "08-drums",
    "09-boots", "10-vinyl", "11-wheel", "12-disco",
    "13-star", "14-sunglasses", "15-champagne", "16-gloves",
]

im = np.array(Image.open(SRC).convert("RGB"))
H, W = im.shape[:2]
ch, cw = H // 4, W // 4

report = []
plates = []
for i, name in enumerate(NAMES):
    r, c = divmod(i, 4)
    cell = im[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]
    hsv = cv2.cvtColor(cell, cv2.COLOR_RGB2HSV).astype(int)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    # lime chroma: hue ~35-85 (opencv 0-180), high sat
    chroma = ((h >= 30) & (h <= 95) & (s > 90) & (v > 60)).astype(np.uint8)
    fg = 1 - chroma
    # despill
    f = cell.astype(int)
    rC, gC, bC = f[..., 0], f[..., 1], f[..., 2]
    spill = (gC > ((rC + bC) // 2)) & (fg > 0)
    g2 = np.where(spill, (rC + bC) // 2, gC)
    clean = np.stack([rC, g2, bC], -1).astype(np.uint8)
    # alpha
    a = (fg * 255).astype(np.uint8)
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats((a > 100).astype(np.uint8), 8)
    if n > 2:
        areas = stats[1:, cv2.CC_STAT_AREA]
        keep = 1 + int(np.argmax(areas))
        a[(lab != keep) & (a > 100)] = 0
    a = cv2.GaussianBlur(a, (0, 0), 0.8)
    out = np.dstack([clean, a])
    ys, xs = np.where(a > 60)
    if len(xs) < 400:
        report.append({"name": name, "error": "empty cell", "px": int(len(xs))})
        continue
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    pad = 4
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(out.shape[1] - 1, x1 + pad), min(out.shape[0] - 1, y1 + pad)
    img = Image.fromarray(out[y0:y1 + 1, x0:x1 + 1], "RGBA")
    img.save(OUT / f"{name}.png")
    cov = float((a > 128).mean())
    report.append({"name": name, "size": img.size, "coverage": round(cov, 3)})
    # QA plate thumb
    scale = 220 / max(img.size)
    th = img.resize((max(1, int(img.size[0] * scale)), max(1, int(img.size[1] * scale))), Image.LANCZOS)
    plates.append((name, th))

# 3-plate contact: each item over black/white/red in one grid
CELL = 236
sheet = Image.new("RGB", (CELL * 4 * 3 + 60, CELL * 4 + 50), (18, 18, 18))
d = [(0, 0, 0), (255, 255, 255), (240, 68, 56)]
for col, bg in enumerate(d):
    for i, (name, th) in enumerate(plates):
        r, c = divmod(i, 4)
        plate = Image.new("RGBA", (CELL, CELL), bg + (255,))
        plate.alpha_composite(th, ((CELL - th.size[0]) // 2, (CELL - th.size[1]) // 2))
        sheet.paste(plate.convert("RGB"), (10 + col * (CELL * 4 + 20) + c * CELL, 30 + r * CELL))
sheet = sheet.resize((sheet.size[0] * 3 // 5, sheet.size[1] * 3 // 5))
sheet.save(ROOT / "work" / "atlas_qa.png")
print(json.dumps(report, indent=1))
print("qa sheet:", sheet.size)

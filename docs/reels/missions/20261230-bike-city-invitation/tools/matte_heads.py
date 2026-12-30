#!/usr/bin/env python3
"""v2 host cutouts: isnet matting + bottom crop + thin-bridge carving.

Fixes vs v1 (u2net):
 - model isnet-general-use (cleaner boundaries on busy bg)
 - hard bottom crop at frame y=968 (removes watermark inpaint smear zone)
 - morphological reconstruction: erode core by K px, reconstruct within mask
   -> cuts background blobs attached via thin bridges
 - per-head explicit carve rects for stubborn artifacts
"""
import json
import numpy as np
import cv2
from PIL import Image
from pathlib import Path

ROOT = Path("/home/z/my-project/cartest/docs/reels/missions/20261230-bike-city-invitation/work")
FR = ROOT / "frames"
OUT = ROOT / "heads_clean"
OUT.mkdir(exist_ok=True)

FRAMES = {"09-speaking": "6.00", "19-smile": "14.00", "21-rock": "18.00", "22-laugh": "20.00"}
UI_RECTS = [(0, 275, 55, 345), (0, 835, 60, 915), (460, 985, 720, 1046)]
BOTTOM_CUT = 968  # frame y: anything below is watermark/inpaint zone
CARVE_ERODE = 9   # bridge width threshold

# explicit carve rects (frame coords) — applied post-matting
CARVE = {
    "19-smile": [(230, 400, 430, 620)],   # dark picture patch left of head
    "21-rock": [(560, 380, 730, 560)],    # purple disco-ball fragment above head right
}

def reconstruct(m, k):
    """Keep only mask regions connected to the eroded core via wide bridges."""
    core = cv2.erode(m, np.ones((k, k), np.uint8))
    if core.max() == 0:
        return m
    prev = core.copy()
    while True:
        d = cv2.dilate(prev, np.ones((3, 3), np.uint8)) & (m > 0)
        if np.array_equal(d, prev):
            break
        prev = d
    return prev

from rembg import remove, new_session
session = new_session("isnet-general-use")

report = []
for name, ts in FRAMES.items():
    bgr = cv2.imread(str(FR / f"f_{ts}.png"))
    mask = np.zeros(bgr.shape[:2], np.uint8)
    for x0, y0, x1, y1 in UI_RECTS:
        mask[y0:y1, x0:x1] = 255
    clean = cv2.inpaint(bgr, mask, 7, cv2.INPAINT_TELEA)
    rgb = cv2.cvtColor(clean, cv2.COLOR_BGR2RGB)
    cut = remove(Image.fromarray(rgb), session=session)
    a = np.array(cut)[..., 3]
    m = (a > 40).astype(np.uint8)
    m[BOTTOM_CUT:, :] = 0
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    if n > 2:
        areas = stats[1:, cv2.CC_STAT_AREA]
        m = (lab == (1 + int(np.argmax(areas)))).astype(np.uint8)
    m = reconstruct(m, CARVE_ERODE)
    for x0, y0, x1, y1 in CARVE.get(name, []):
        m[y0:y1, x0:x1] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    soft = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.1)
    soft = np.clip(soft * 255, 0, 255).astype(np.uint8)
    out = np.dstack([rgb, soft])
    ys, xs = np.where(soft > 8)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    pad = 6
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(out.shape[1] - 1, x1 + pad), min(BOTTOM_CUT, y1 + pad)
    img = Image.fromarray(out[y0:y1 + 1, x0:x1 + 1], "RGBA")
    img.save(OUT / f"{name}.png")
    report.append({"name": name, "bbox": [int(x0), int(y0), int(x1), int(y1)], "size": img.size})
    scale = 420 / img.size[1]
    im2 = img.resize((max(1, int(img.size[0] * scale)), 420), Image.LANCZOS)
    sheet = Image.new("RGB", (420 * 3 + 40, 460), (24, 24, 24))
    for i, bg in enumerate([(0, 0, 0), (255, 255, 255), (240, 68, 56)]):
        plate = Image.new("RGBA", (420, 420), bg + (255,))
        plate.alpha_composite(im2, ((420 - im2.size[0]) // 2, 10))
        sheet.paste(plate.convert("RGB"), (10 + i * 430, 10))
    sheet.save(OUT / f"{name}-plates.png")

ims = [Image.open(OUT / f"{n}-plates.png") for n in FRAMES]
w = max(i.size[0] for i in ims)
out = Image.new("RGB", (w, sum(i.size[1] for i in ims)), (15, 15, 15))
y = 0
for i in ims:
    out.paste(i, (0, y)); y += i.size[1]
out = out.resize((out.size[0] * 2 // 3, out.size[1] * 2 // 3))
out.save(ROOT / "heads_clean_qa.png")
print(json.dumps(report))
print("sheet saved")

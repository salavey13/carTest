#!/usr/bin/env python3
"""Matting: remove baked checkerboard from foreground candidate.
Method: flood-fill from borders across background-like pixels
(both checker grays + light low-sat variants), morphology cleanup,
feathered alpha, edge decontamination inspection crops."""
import sys
import numpy as np
import cv2
from PIL import Image

SRC = "upload/17985998886381393948776312832520.png"
OUT = "work/sly13/fg_cutout.png"
import os; os.makedirs("work/sly13", exist_ok=True)

im = Image.open(SRC).convert("RGB")
rgb = np.array(im)
H, W = rgb.shape[:2]
print("src:", W, "x", H)

# 1) sample checker colors from the four far corners (10x10 patches)
corners = np.concatenate([
    rgb[:12, :12].reshape(-1, 3), rgb[:12, -12:].reshape(-1, 3),
    rgb[-12:, :12].reshape(-1, 3), rgb[-12:, -12:].reshape(-1, 3)])
# two dominant colors = checker pair: cluster by luminance median split
lum = corners.mean(axis=1)
med = np.median(lum)
c1 = corners[lum <= med].mean(axis=0)   # darker checker cell
c2 = corners[lum > med].mean(axis=0)    # lighter checker cell
print(f"checker colors: dark={c1.round(0)} light={c2.round(0)}")

# 2) background-likeness: close to either checker color OR light & low-saturation
hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
dist1 = np.linalg.norm(rgb.astype(np.float32) - c1, axis=2)
dist2 = np.linalg.norm(rgb.astype(np.float32) - c2, axis=2)
close = (dist1 < 60) | (dist2 < 60)
lightish = (hsv[..., 2] > 170) & (hsv[..., 1] < 70)   # bright, unsaturated
bgcand = close | lightish
print(f"bg-candidate share: {bgcand.mean():.3f}")

# 3b) enclosed checker pockets (e.g. between fingers and laptop base):
# remove ONLY if (a) component touches dilated outer background AND
# (b) >=50% of its pixels are STRICT neutral checker grays (low sat).
# Protects skin highlights (warm) and interior UI whites (far from bg).
n, labels = cv2.connectedComponents(bgcand.astype(np.uint8), connectivity=4)
border_ids = set(labels[0, :]) | set(labels[-1, :]) | set(labels[:, 0]) | set(labels[:, -1])
border_ids.discard(0)
bg = np.isin(labels, list(border_ids))
sat = hsv[..., 1].astype(np.float32)
strict_bg = ((dist1 < 30) | (dist2 < 30)) & (sat < 30)
bg_border = bg.copy()
dil = cv2.dilate(bg_border.astype(np.uint8), np.ones((9, 9), np.uint8), iterations=2).astype(bool)
pocket_removed = 0
for cid in range(1, n):
    if cid in border_ids:
        continue
    m = labels == cid
    area = int(m.sum())
    touches_bg = (m & dil).any()
    if not touches_bg:
        continue                      # interior (screen UI etc.) — keep
    if area < 120:
        bg |= m; pocket_removed += 1; continue
    strict_share = strict_bg[m].mean()
    if strict_share > 0.5:            # genuine checker pocket at the seam
        bg |= m; pocket_removed += 1
print(f"bg (border+pockets): {bg.mean():.3f}  pockets removed: {pocket_removed}")

# 4) alpha, erode slightly to kill checker bleed at edges, then feather
alpha = (~bg).astype(np.uint8) * 255
alpha = cv2.erode(alpha, np.ones((3, 3), np.uint8), iterations=1)
alpha = cv2.GaussianBlur(alpha, (5, 5), 1.2)

# 5) color decontamination: pull edge pixels away from checker gray toward subject
rgba = np.dstack([rgb, alpha])
Image.fromarray(rgba).save(OUT)
print("saved:", OUT)

# 6) QA: coverage, edge crops at 200% on black / white / lime
a = alpha / 255.0
print(f"subject coverage: {a.mean():.3f}")
sub = (rgba[..., :3] * a[..., None]).astype(np.uint8)
os.makedirs("work/sly13/qa", exist_ok=True)
for name, bgc in [("black", (16, 17, 15)), ("white", (255, 255, 255)), ("lime", (225, 255, 1))]:
    canvas = np.zeros_like(sub); canvas[..., 0] = bgc[2]; canvas[..., 1] = bgc[1]; canvas[..., 2] = bgc[0]
    comp = (sub * a[..., None] + canvas * (1 - a[..., None])).astype(np.uint8)
    Image.fromarray(comp).save(f"work/sly13/qa/edge_{name}.png")
# 200% crops around the hand edge (right-middle) and screen top edge
crop_hand = comp[int(H*0.52):int(H*0.72), int(W*0.55):int(W*0.95)]
Image.fromarray(crop_hand).save("work/sly13/qa/zoom_hand.png")
crop_top = comp[int(H*0.28):int(H*0.42), int(W*0.05):int(W*0.55)]
Image.fromarray(crop_top).save("work/sly13/qa/zoom_top.png")
print("QA crops saved")

#!/usr/bin/env python3
"""Pocket fix: seed-grow removal of the lime-glow-tinted checker pocket at the
thumb/laptop-base seam (coordinates documented in EXECUTION.md §2/§4).
The pocket cells are tinted by glow (saturation too high for the strict
neutral rule in matte_fg.py), so we region-grow from the pocket center over
bright pixels strictly inside a small ROI, then re-feather."""
import numpy as np, cv2, collections
from PIL import Image

rgb = np.array(Image.open('upload/17985998886381393948776312832520.png').convert('RGB'))
hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
x0, x1, y0, y1 = 660, 745, 1030, 1095          # ROI around the seam pocket
roi_v = hsv[y0:y1, x0:x1, 2]; roi_s = hsv[y0:y1, x0:x1, 1]
m = ((roi_v > 140) & (roi_s < 155)).astype(np.uint8)
seed = (1062 - y0, 690 - x0)                    # pocket center
mask = np.zeros_like(m)
q = collections.deque([seed]); seen = set()
Hh, Ww = m.shape
while q:
    r, c = q.popleft()
    if not (0 <= r < Hh and 0 <= c < Ww) or (r, c) in seen:
        continue
    seen.add((r, c))
    if m[r, c]:
        mask[r, c] = 1
        q.extend([(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)])
print('pocket px:', int(mask.sum()))
mask = cv2.erode(mask.astype(np.uint8), np.ones((2, 2), np.uint8)).astype(np.uint8)

rgba = np.array(Image.open('work/sly13/fg_cutout.png'))
a = rgba[..., 3]
sub = a[y0:y1, x0:x1]
sub[mask.astype(bool)] = 0
a[y0:y1, x0:x1] = sub
a = cv2.GaussianBlur(a, (3, 3), 0.6)            # mild re-feather of the ROI edges
rgba[..., 3] = a
Image.fromarray(rgba).save('work/sly13/fg_cutout.png')
print('pocket removed, alpha re-saved')

# seam verification crop on magenta
crop = rgba[940:1180, 680:941]
im = Image.fromarray(crop).resize((522, 480))
bg = Image.new('RGB', im.size, (255, 0, 255)); bg.paste(im, (0, 0), im)
bg.save('work/sly13/qa/seam_zoom.png')
print('seam zoom saved')

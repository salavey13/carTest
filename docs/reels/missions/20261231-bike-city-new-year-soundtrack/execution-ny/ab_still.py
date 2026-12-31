#!/usr/bin/env python3
"""ab_still.py v2 — stillness hold (A, shipped) vs continuous slow push (B, rejected).
Low-res 270x480 re-implement of s04 geometry, trough window abs 12.17-14.0."""
import numpy as np, json
from PIL import Image, ImageDraw, ImageFont

W2, H2 = 270, 480
QA = "/home/z/my-project/work/ny/qa"
P = "/home/z/my-project/work/ny/plates"
POSTER = "/home/z/my-project/work/truth/poster_image_13.jpg"
FREEZE = 1.965  # local time of abs 12.17

poster = Image.open(POSTER).convert("RGB")

def ease_io(x):
    x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)

def frame(t, hold=True):
    if hold:
        pe = ease_io((min(t, FREEZE) - 0.30) / 1.10)
        sc = 0.94 + 0.06 * pe
        rise = (1 - pe)
    else:
        pe = ease_io((t - 0.30) / 1.10)
        sc = 0.94 + 0.06 * pe + 0.010 * max(0.0, t - FREEZE)  # push keeps creeping
        rise = (1 - pe)
    cw = int(W2 * 0.62 * sc)
    ch = int(cw * 836 / 471)
    im = poster.resize((max(2, cw), max(2, ch)), Image.BILINEAR)
    canvas = np.full((H2, W2, 3), (11, 11, 13), np.float32)
    x0 = (W2 - cw) // 2
    y0 = int(((H2 - ch) * 0.62) - rise * H2 * 0.062)
    canvas[y0:y0 + ch, x0:x0 + cw] = np.asarray(im, np.float32)
    return canvas

# sample 8 frames across the trough
fi_samples = [60, 63, 66, 69, 72, 75, 78, 81]
sheet = Image.new("RGB", (len(fi_samples) * (W2 + 4), H2 * 2 + 26), (20, 20, 22))
d = ImageDraw.Draw(sheet)
fnt = ImageFont.truetype(f"{P}/JetBrainsMono-ExtraBold.ttf", 12)
for k, fi in enumerate(fi_samples):
    t = fi / 30.0
    xa = k * (W2 + 4)
    sheet.paste(Image.fromarray(np.clip(frame(t, True), 0, 255).astype(np.uint8)), (xa, 0))
    sheet.paste(Image.fromarray(np.clip(frame(t, False), 0, 255).astype(np.uint8)), (xa, H2 + 22))
d.text((6, 2), "A (shipped): stillness hold through trough", font=fnt, fill=(255, 255, 255))
d.text((6, H2 + 24), "B (rejected): slow push continues", font=fnt, fill=(255, 255, 255))
sheet.save(f"{QA}/qa_stillness_ab.png")
print("A/B sheet:", sheet.size)

def motion_energy(hold):
    prev = None; tot = 0.0; cnt = 0
    for fi in range(int(FREEZE * 30), int(3.80 * 30)):
        f = frame(fi / 30.0, hold=hold)
        if prev is not None:
            tot += float(np.abs(f - prev).mean()); cnt += 1
        prev = f
    return tot / max(1, cnt)

ea, eb = motion_energy(True), motion_energy(False)
print(f"motion energy A(hold)={ea:.4f}  B(push)={eb:.4f}")
json.dump({"motion_energy_A_hold": round(ea, 5), "motion_energy_B_push": round(eb, 5),
           "interpretation": "A frozen solid (only film grain moves in the shipped 1080p render); B keeps ~0.4px/frame poster creep",
           "decision": "A shipped — date chip stays readable, 14.095 impact lands stronger; matches HANDOFF stillness contract"},
          open(f"{QA}/qa_stillness_ab.json", "w"), indent=1)
print("saved qa_stillness_ab.json")

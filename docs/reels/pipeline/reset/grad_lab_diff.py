#!/usr/bin/env python3
"""grad_lab_diff.py — дифференциальная диагностика v16 vs v15 (gradient lab).

Шаг 1: где именно v16 отличается от v15?
  - вне окна типографики (17.0с, 30.0с): обязано быть 0;
  - внутри окна (19.0с): дифф обязан быть только на пикселях текста.
Если вне окна дифф != 0 или внутри дифф размазан по всему кадру —
оверлей меняет цветовое пространство всей картинки (вот он, «глитч»).
"""
import subprocess
import numpy as np

D = "/home/z/my-project/download"
V15 = f"{D}/winter-irbis-reel/vipbike-winter-irbis-v15.mp4"
V16 = f"{D}/winter-irbis-reel/vipbike-winter-irbis-v17.mp4"

def frame(path, t):
    r = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", str(t),
                        "-i", path, "-frames:v", "1", "-f", "rawvideo",
                        "-pix_fmt", "rgb24", "-"], capture_output=True)
    return np.frombuffer(r.stdout, np.uint8).reshape(1920, 1080, 3).astype(np.int16)

for t, label in [(17.0, "вне окна"), (30.0, "вне окна"), (19.0, "внутри окна"), (19.6, "внутри окна")]:
    a, b = frame(V15, t), frame(V16, t)
    d = np.abs(a - b)
    frac = float((d.max(axis=2) > 6).mean())
    ys, xs = np.where(d.max(axis=2) > 6)
    bbox = (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())) if len(xs) else None
    print(f"t={t:5} ({label}): доля пикселей с диффом>6 = {frac:.4f}, "
          f"средний дифф = {float(d.mean()):.3f}, bbox = {bbox}")

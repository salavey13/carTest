#!/usr/bin/env python3
"""grad_sweep.py — сплошной дифф по таймлайну + бэндинг на плашках.

Меряем на ФИНАЛЬНЫХ декодированных mp4 (что смотрит босс):
  1) v16 vs v15 и v10 vs v9 по всей длительности (каждые 0.5с):
     доля пикселей дифф>6 + bbox — где РЕАЛЬНО расходятся;
  2) пространственный бэндинг (2-я производная) на интро/эндкарде/Reel B:
     полосы на гладком градиенте = высокочастотная периодическая энергия.
"""
import subprocess
import numpy as np

D = "/home/z/my-project/download"

def frame(path, t):
    out = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", str(t),
                          "-i", path, "-frames:v", "1", "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return np.frombuffer(out, np.uint8).reshape(1920, 1080, 3).astype(np.int16)

def banding_score(im):
    """Пространственные полосы: |∂²/∂y²| по столбцам градиента.
    Гладкий градиент → близко к 0; бэндинг → ступенчатые контуры."""
    g = im.astype(np.float32).mean(axis=2)
    d2 = np.abs(np.diff(g, 2, axis=0))
    return float(d2.mean()), float(np.percentile(d2, 99))

pairs = [
    ("irbis v16 vs v15", f"{D}/winter-irbis-reel/vipbike-winter-irbis-v15.mp4",
     f"{D}/winter-irbis-reel/vipbike-winter-irbis-v16.mp4"),
    ("electro v10 vs v9", f"{D}/winter-electro-reel/vipbike-winter-electro-v9.mp4",
     f"{D}/winter-electro-reel/vipbike-winter-electro-v10.mp4"),
]
for label, old, new in pairs:
    worst = []
    for t in [0.3, 0.7, 1.0, 2.0, 5.0, 10.0, 15.0, 20.0, 25.0, 30.0, 36.0, 38.0, 40.5]:
        a, b = frame(old, t), frame(new, t)
        d = np.abs(a - b).max(axis=2)
        share = float((d > 6).mean())
        worst.append((share, t, float(d.mean())))
    worst.sort(reverse=True)
    print(f"== {label}: топ-3 расхождения:")
    for share, t, m in worst[:3]:
        print(f"   t={t}: доля={share:.4f}, mean={m:.2f}")

print()
print("== Бэндинг (2-я производная; больше = ступенчатее):")
probes = [
    ("v15 интро", f"{D}/winter-irbis-reel/vipbike-winter-irbis-v15.mp4", 0.7, (400, 400, 700, 1500)),
    ("v16 интро", f"{D}/winter-irbis-reel/vipbike-winter-irbis-v16.mp4", 0.7, (400, 400, 700, 1500)),
    ("v15 эндкард", f"{D}/winter-irbis-reel/vipbike-winter-irbis-v15.mp4", 38.0, (150, 350, 950, 1550)),
    ("v16 эндкард", f"{D}/winter-irbis-reel/vipbike-winter-irbis-v16.mp4", 38.0, (150, 350, 950, 1550)),
    ("Reel B канва", f"{D}/vipbike-process-reel-b.mp4", 10.0, (0, 1300, 1080, 1700)),
]
for label, path, t, (x0, y0, x1, y1) in probes:
    im = frame(path, t)[y0:y1, x0:x1]
    m, p99 = banding_score(im)
    print(f"   {label:14s} t={t}: mean∂²={m:.3f}, p99={p99:.1f}")

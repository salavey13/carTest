#!/usr/bin/env python3
"""gradient_stability.py — гейт «jitter градиентов».

Меряет ВРЕМЕННУЮ (кадр-к-кадру) стабильность яркости в зонах с плавными
градиентами: интро-карточка (0.6–1.3 с) и QR-эндкард (36.5–37.2 с).
Метод: 8 кадров, фиксированная сетка точек, per-точечная std по времени,
медиана и p95 в уровнях 8-бит. Зерно allf=t+u даёт шиммер → высокий std.

Usage: python3 gradient_stability.py reel.mp4 [label]
"""
import subprocess, sys
import numpy as np

W, H = 270, 480


def grab(path, t):
    r = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{t}", "-i", path,
         "-frames:v", "1", "-vf", f"scale={W}:{H},format=gray",
         "-f", "rawvideo", "-"], capture_output=True)
    if len(r.stdout) < W * H:
        return None
    return np.frombuffer(r.stdout, np.uint8).reshape(H, W).astype(np.float32)


def stability(path, t_list, y0, y1):
    frames = [f for f in (grab(path, t) for t in t_list) if f is not None]
    zone = np.stack([f[y0:y1] for f in frames])  # (T, h, w)
    per_point = zone.std(axis=0)  # temporal std per pixel
    return float(np.median(per_point)), float(np.percentile(per_point, 95))


def main():
    path = sys.argv[1]
    label = sys.argv[2] if len(sys.argv) > 2 else path.split("/")[-1]
    # интро: центр-верх карточки (градиент zinc+cyan glow), y 120..300 из 480
    m_intro, p95_intro = stability(path, np.arange(0.6, 1.35, 0.1), 120, 300)
    # эндкард: зона вокруг QR-плашки, y 150..350
    m_ec, p95_ec = stability(path, np.arange(36.6, 37.35, 0.1), 150, 350)
    print(f"{label:34s} intro std: median={m_intro:5.2f} p95={p95_intro:6.2f} | "
          f"endcard std: median={m_ec:5.2f} p95={p95_ec:6.2f}  (8-bit levels)")


if __name__ == "__main__":
    main()

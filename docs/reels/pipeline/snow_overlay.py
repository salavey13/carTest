#!/usr/bin/env python3
"""snow_overlay.py — параллакс-снегопад для зимних рилсов (PRO-look).

Генерирует 1080x1920@30 mp4: чёрный фон + белые хлопки трёх слоёв
глубины (близкие/средние/дальние), с покачиванием и ветром.
Яркость хлопка ВПЕЧАНА в пиксели (пик ~0.5), поэтому в mux_pro его
достаточно наложить через blend=screen без доп. прозрачности.

Рампы вшиты в кадры:
  --fade-in  0.9:2.2   (тишина на интро-карточке → снег вползает)
  --fade-out 34.4:35.9 (ноль ДО эндкарда с QR — сканируемость!)

Использование:
  python3 snow_overlay.py --duration 42.5 --out snow_overlay.mp4 \
      [--fade-in 0.9:2.2] [--fade-out 34.4:35.9] [--seed 7]
"""
import argparse, subprocess, sys
import numpy as np

W, H, FPS = 1080, 1920, 30

# слой: (кол-во, r_mean, r_sigma, скорость px/s ±, яркость, амплитуда sway, sway Гц)
LAYERS = [
    (26,  5.6, 1.6, (260, 90), 0.52, 22, 0.34),   # близкий: крупный, быстрый, мягкий
    (58,  3.2, 0.9, (170, 55), 0.42, 14, 0.50),   # средний
    (150, 1.6, 0.5, (95, 30),  0.34, 8, 0.70),    # дальний: мелочь, много
]


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / max(e1 - e0, 1e-6), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def ramp(t, fi, fo):
    a, b = fi
    c, d = fo
    return smoothstep(a, b, t) * (1.0 - smoothstep(c, d, t))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--duration", type=float, required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--fade-in", default="0.9:2.2")
    p.add_argument("--fade-out", default="34.4:35.9")
    p.add_argument("--seed", type=int, default=7)
    p.add_argument("--width", type=int, default=1080)
    p.add_argument("--height", type=int, default=1920)
    p.add_argument("--fps", type=int, default=30)
    a = p.parse_args()
    W, H, FPS = a.width, a.height, a.fps
    fi = tuple(float(x) for x in a.fade_in.split(":"))
    fo = tuple(float(x) for x in a.fade_out.split(":"))
    rng = np.random.default_rng(a.seed)

    flakes = []  # per-layer arrays
    for n, rm, rs, (v0, vsig), lum, sw_amp, sw_hz in LAYERS:
        flakes.append({
            "r": rng.normal(rm, rs, n).clip(0.7, None),
            "x": rng.uniform(0, W, n),
            "y": rng.uniform(-H, H, n),
            "v": rng.normal(v0, vsig, n).clip(30, None),
            "lum": np.full(n, lum) * rng.uniform(0.75, 1.15, n),
            "ph": rng.uniform(0, 2 * np.pi, n),
            "amp": np.full(n, sw_amp) * rng.uniform(0.6, 1.3, n),
            "hz": np.full(n, sw_hz) * rng.uniform(0.8, 1.25, n),
            "lum0": lum,
        })

    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error",
         "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "pipe:0",
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
         "-pix_fmt", "yuv420p", "-movflags", "+faststart", a.out],
        stdin=subprocess.PIPE)

    n_frames = int(a.duration * FPS)
    dt = 1.0 / FPS
    # precompute kernels per unique radius bucket (квантование радиуса → кэш)
    kcache = {}

    def kernel(r):
        key = round(float(r) * 2) / 2  # шаг 0.5 px
        if key in kcache:
            return kcache[key]
        rr = max(1.0, key * 2.2)
        size = int(np.ceil(rr * 2)) * 2 + 1
        yy, xx = np.mgrid[0:size, 0:size]
        cy = cx = (size - 1) / 2
        d2 = (yy - cy) ** 2 + (xx - cx) ** 2
        k = np.exp(-d2 / (2 * (key * 1.05) ** 2))
        kcache[key] = (k.astype(np.float32), size)
        return kcache[key]

    print(f"snow: {n_frames} кадров, {sum(len(f['r']) for f in flakes)} хлопков, "
          f"fade-in {fi}, fade-out {fo}")
    for t_i in range(n_frames):
        t = t_i * dt
        g = ramp(t, fi, fo)
        canvas = np.zeros((H, W), dtype=np.float32)
        for f in flakes:
            f["y"] = (f["y"] + f["v"] * dt) % (H + 80) - 40
            xs = f["x"] + np.sin(2 * np.pi * f["hz"] * t + f["ph"]) * f["amp"]
            xs = np.mod(xs, W)
            ys = f["y"]
            bright = f["lum"] * g
            for i in range(len(f["r"])):
                b = bright[i]
                if b < 0.004:
                    continue
                k, size = kernel(f["r"][i])
                x0 = int(xs[i]) - size // 2
                y0 = int(ys[i]) - size // 2
                x1, y1 = x0 + size, y0 + size
                sx0, sy0 = max(x0, 0), max(y0, 0)
                sx1, sy1 = min(x1, W), min(y1, H)
                if sx0 >= sx1 or sy0 >= sy1:
                    continue
                sub = canvas[sy0:sy1, sx0:sx1]
                kk = k[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0]
                np.maximum(sub, kk * b, out=sub)
        frame = (np.clip(canvas, 0, 1) * 255).astype(np.uint8)
        ff.stdin.write(frame.tobytes())
        if t_i % 300 == 0:
            print(f"  кадр {t_i}/{n_frames} (t={t:.1f}s)", flush=True)
    ff.stdin.close()
    ff.wait()
    if ff.returncode != 0:
        sys.exit(f"FAIL: ffmpeg вернул {ff.returncode}")
    print("snow ok:", a.out)


if __name__ == "__main__":
    main()

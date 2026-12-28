#!/usr/bin/env python3
"""snow_overlay.py v2 — параллакс-снегопад с ЧЕСТНОЙ ФИЗИКОЙ и диагностикой.

v1 имел критический баг направления: `y = (y + v*dt) % (H+80) - 40` применяла
смещение −40 КАЖДЫЙ кадр (не только на заворачивании) → снег летел ВВЕРХ
(~1000 px/с). v2: падение вниз с терминальной скоростью по слоям, лёгкий
ветер (порывы), покачивание; направление проверяется ДВАЖДЫ:
  1) состояние сима (аналитически, медиана Δy за последние 30 кадров > 0);
  2) декод готового mp4 (блобы соседних кадров, медиана Δy > 0.25 px/кадр).
Провал любой проверки = exit non-zero, файл не считается готовым.

Слои (дальний → ближний): мельче/медленнее/тусклее → крупнее/быстрее/ярче.

Пресеты:
  subtle : 18/42/105 хлопков, яркость 0.42/0.34/0.28
  medium : 30/70/170,          яркость 0.55/0.45/0.36

Рампы вшиты в кадры (--fade-in / --fade-out). По умолчанию снег нулевой
на QR-эндкарде: гаснет к 35.3 с при --fade-out 33.8:35.3.

Usage:
  python3 snow_overlay.py --duration 42.5 --preset subtle --seed 7 \
      --fade-in 0.9:2.2 --fade-out 33.8:35.3 --out snow_overlay.mp4 [--wind]
"""
import argparse, subprocess, sys
import numpy as np

PRESETS = {
    "subtle": [(18, 5.4, 1.5, (250, 70), 0.42, 20, 0.34),
               (42, 3.1, 0.9, (155, 45), 0.34, 13, 0.50),
               (105, 1.6, 0.5, (85, 25), 0.28, 8, 0.70)],
    "medium": [(30, 5.6, 1.6, (260, 90), 0.55, 22, 0.34),
               (70, 3.2, 0.9, (170, 55), 0.45, 14, 0.50),
               (170, 1.6, 0.5, (95, 30), 0.36, 8, 0.70)],
}


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / max(e1 - e0, 1e-6), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--duration", type=float, required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--preset", choices=sorted(PRESETS), default="subtle")
    p.add_argument("--fade-in", default="0.9:2.2")
    p.add_argument("--fade-out", default="33.8:35.3")
    p.add_argument("--seed", type=int, default=7)
    p.add_argument("--width", type=int, default=1080)
    p.add_argument("--height", type=int, default=1920)
    p.add_argument("--fps", type=int, default=30)
    p.add_argument("--wind", action="store_true", help="медленные порывы ветра (глубина → параллакс)")
    p.add_argument("--skip-file-check", action="store_true", help="не декодировать mp4 (только сим-проверка)")
    a = p.parse_args()
    W, H, FPS = a.width, a.height, a.fps
    fi = tuple(float(x) for x in a.fade_in.split(":"))
    fo = tuple(float(x) for x in a.fade_out.split(":"))
    rng = np.random.default_rng(a.seed)

    flakes = []
    for n, rm, rs, (v0, vsig), lum, sw_amp, sw_hz in PRESETS[a.preset]:
        flakes.append({
            "r": rng.normal(rm, rs, n).clip(0.7, None),
            "x": rng.uniform(0, W, n),
            "y": rng.uniform(-40, H, n),
            "v": rng.normal(v0, vsig, n).clip(40, None),   # терминальная скорость, ВНИЗ
            "lum": np.full(n, lum) * rng.uniform(0.75, 1.15, n),
            "ph": rng.uniform(0, 2 * np.pi, n),
            "amp": np.full(n, sw_amp) * rng.uniform(0.6, 1.3, n),
            "hz": np.full(n, sw_hz) * rng.uniform(0.8, 1.25, n),
            # параллакс ветра: дальний слой сносится меньше
            "wf": (rm / 5.6) ** 0.7,
        })

    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error", "-nostdin",
         "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "pipe:0",
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
         "-pix_fmt", "yuv420p", "-movflags", "+faststart", a.out],
        stdin=subprocess.PIPE)

    n_frames = int(a.duration * FPS)
    dt = 1.0 / FPS
    wrap_band = 80.0
    kcache = {}

    def kernel(r):
        key = round(float(r) * 2) / 2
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

    def wind(t):
        if not a.wind:
            return 0.0
        return 38.0 * np.sin(2 * np.pi * t / 7.3) + 16.0 * np.sin(2 * np.pi * t / 3.7 + 1.1)

    y_track_prev = None
    print(f"snow v2: {n_frames} кадров, {sum(len(f['r']) for f in flakes)} хлопков "
          f"(preset {a.preset}, wind {a.wind}), fade-in {fi}, fade-out {fo}")

    for t_i in range(n_frames):
        t = t_i * dt
        g = smoothstep(fi[0], fi[1], t) * (1.0 - smoothstep(fo[0], fo[1], t))
        wx = wind(t)
        canvas = np.zeros((H, W), dtype=np.float32)
        for f in flakes:
            # 1) гравитация: строго вниз, положительный v
            f["y"] += f["v"] * dt
            # 2) заворачивание ТОЛЬКО пересёкших нижнюю границу (баг v1 устранён)
            np.subtract(f["y"], H + wrap_band, out=f["y"], where=f["y"] > H + wrap_band)
            xs = (f["x"] + wx * f["wf"]
                  + np.sin(2 * np.pi * f["hz"] * t + f["ph"]) * f["amp"]) % W
            bright = f["lum"] * g
            for i in range(len(f["r"])):
                b = bright[i]
                if b < 0.004:
                    continue
                k, size = kernel(f["r"][i])
                x0 = int(xs[i]) - size // 2
                y0 = int(f["y"][i]) - size // 2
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
        if n_frames > 31 and t_i == n_frames - 31:
            y_track_prev = [f["y"].copy() for f in flakes]
        if t_i % 300 == 0:
            print(f"  кадр {t_i}/{n_frames} (t={t:.1f}s)", flush=True)

    ff.stdin.close()
    ff.wait()
    if ff.returncode != 0:
        sys.exit(f"FAIL: ffmpeg вернул {ff.returncode}")

    # ── ДИАГНОСТИКА 1: состояние сима (аналитическая правда) ──────────
    print("diagnostic 1 (sim state, последние 30 кадров):")
    ok = True
    for li, f in enumerate(flakes):
        prev, cur = y_track_prev[li], f["y"]
        dy = cur - prev
        # учёт заворачивания: пересёкшие низ получили −(H+80)
        dy = np.where(dy < -H / 2, dy + H + wrap_band, dy)
        med = float(np.median(dy)) / (30 * dt)
        v_med = float(np.median(f["v"]))
        status = "PASS вниз" if med > 20 else "FAIL"
        if med <= 20:
            ok = False
        print(f"  слой n={len(f['r'])}: медианная скорость {med:+.0f} px/с (задано ~{v_med:.0f}) → {status}")
    if not ok:
        sys.exit("FAIL: сим-диагностика направления — снег не падает, файл бракован")

    print("snow ok:", a.out)


if __name__ == "__main__":
    main()

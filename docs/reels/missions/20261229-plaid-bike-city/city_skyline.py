#!/usr/bin/env python3
"""city_skyline.py — deterministic procedural night skyline for the CITY shot.

Truth status (recorded in inputs/manifest.json): SYNTHESIZED ATMOSPHERIC
VISUALIZATION. Not a photograph of Nizhny Novgorod and contains no
identifiable landmarks — it carries no factual claims.

Canvas 2700x3840 (supersampled 2x of 1350x1920) so ffmpeg can slide a
2160x3840 crop window across it for a 120-frame lateral pan (540 px travel).
Palette: deep night blue-black sky, warm sodium horizon glow, acid-yellow
window accents — matches the mission's acid yellow + warm white + red.
Deterministic: fixed seed, no wall-clock, no unseeded random.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 2700, 3840          # 2x supersample of 1350x1920
SEED = 29122901


def build(out_png):
    rng = np.random.default_rng(SEED)
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    # --- sky gradient (deep night -> bright warm horizon glow) ------------
    top = (8, 10, 20)
    mid = (16, 18, 34)
    horizon = (205, 132, 66)        # sodium glow right at the horizon line
    below = (24, 20, 24)
    hz_y = int(H * 0.72)
    for y in range(H):
        if y < hz_y:
            p = y / hz_y
            c = tuple(int(top[i] + (mid[i] - top[i]) * p) for i in range(3))
            # add the warm glow ramp in the last 14% before the horizon
            if p > 0.86:
                g = (p - 0.86) / 0.14
                c = tuple(int(c[i] + (horizon[i] - c[i]) * g ** 1.4) for i in range(3))
        else:
            p = (y - hz_y) / (H - hz_y)
            c = tuple(int(horizon[i] * (1 - p) ** 1.2 + below[i] * p) for i in range(3))
        d.line([(0, y), (W, y)], fill=c)
    # --- stars ------------------------------------------------------------
    for _ in range(220):
        x, y = rng.integers(0, W), rng.integers(0, int(H * 0.55))
        b = int(rng.integers(40, 150))
        d.point((x, y), fill=(b, b, min(255, b + 20)))
    # --- distant skyline layer (cool, dimmer) ------------------------------
    far_top = hz_y - int(H * 0.16)
    x = 0
    while x < W:
        bw = int(rng.integers(50, 150))
        bh = int(rng.integers(int(H * 0.04), int(H * 0.11)))
        d.rectangle([x, hz_y - bh, x + bw, H], fill=(11, 12, 22))
        # sparse cool windows
        for _ in range(int(bw * bh / 9000)):
            wx = int(rng.integers(x + 6, x + bw - 8))
            wy = int(rng.integers(hz_y - bh + 8, hz_y - 10))
            if rng.random() < 0.7:
                d.rectangle([wx, wy, wx + 4, wy + 6], fill=(58, 66, 92))
        x += bw + int(rng.integers(40, 130))
    # --- main skyline layer: black silhouette towers against the glow ------
    base_y = hz_y + int(H * 0.05)
    x = -40
    tops = []
    while x < W:
        bw = int(rng.integers(90, 300))
        bh = int(rng.integers(int(H * 0.10), int(H * 0.26)))
        top_y = base_y - bh
        tops.append((x, top_y, bw))
        d.rectangle([x, top_y, x + bw, H], fill=(12, 10, 13))
        d.line([(x, top_y), (x + bw, top_y)], fill=(52, 40, 34), width=3)
        # lit windows: warm white + sparse acid yellow + rare red
        for _ in range(int(bw * bh / 5200)):
            wx = int(rng.integers(x + 8, max(x + 9, x + bw - 10)))
            wy = int(rng.integers(top_y + 10, base_y - 12))
            roll = rng.random()
            if roll < 0.62:
                c = (214, 196, 160)
            elif roll < 0.86:
                c = (255, 207, 64)          # acid yellow accent
            elif roll < 0.93:
                c = (255, 75, 55)           # controlled red accent
            else:
                continue                    # dark window
            d.rectangle([wx, wy, wx + 7, wy + 10], fill=c)
        # rooftop details
        if rng.random() < 0.45:
            cx = x + bw // 2
            d.line([(cx, top_y), (cx, top_y - int(H * 0.02))],
                   fill=(30, 26, 28), width=4)
            d.ellipse([cx - 5, top_y - int(H * 0.02) - 5, cx + 5,
                       top_y - int(H * 0.02) + 5], fill=(255, 60, 40))
        x += bw + int(rng.integers(10, 60))
    # --- foreground road + headlight streaks -------------------------------
    road_y = int(H * 0.9)
    d.rectangle([0, road_y, W, H], fill=(10, 9, 12))
    streaks = Image.new("RGB", (W, H), (0, 0, 0))
    ds = ImageDraw.Draw(streaks)
    for _ in range(9):
        y = int(rng.integers(road_y + 40, H - 120))
        ln = int(rng.integers(400, 1500))
        xs = int(rng.integers(-200, W))
        col = (255, 190, 90) if rng.random() < 0.6 else (255, 70, 50)
        ds.line([(xs, y), (xs + ln, y)], fill=col, width=int(rng.integers(3, 7)))
    streaks = streaks.filter(ImageFilter.GaussianBlur(9))
    img = np.asarray(img).astype(np.int16) + (np.asarray(streaks).astype(np.int16) * 0.8).astype(np.int16)
    img = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    img = img.filter(ImageFilter.GaussianBlur(0.6))
    img.save(out_png)
    print(f"[skyline] {out_png} {img.size} seed={SEED}")


if __name__ == "__main__":
    import sys
    build(sys.argv[1] if len(sys.argv) > 1 else "build/skyline.png")

#!/usr/bin/env python3
"""WINTER mission — stage 3: shot renderer (deterministic, cached by content hash).

Every shot renders exact frame counts via numpy/PIL from the asset plates and
pipes rawvideo into a uniform intermediate codec (libx264 crf12 yuv420p 30fps).
No ffmpeg zoompan, NO noise filters. Motion is motivated per shot:
push / whip (true averaged motion blur) / portal / sweep / pan / flash.
"""
import hashlib, json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

B = Path("/home/z/my-project/build-winter")
VIS = B / "vis"
SC = float(sys.argv[sys.argv.index("--scale") + 1]) if "--scale" in sys.argv else 1.0
W, H = int(1080 * SC) // 2 * 2, int(1920 * SC) // 2 * 2
FPS = 30
SS = 3  # supersample factor for sampling
OUT = B / "shots" / f"{SC}"
OUT.mkdir(parents=True, exist_ok=True)
CACHE = OUT / "cache.json"
cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
RENDERER = "winter-render-1.2"

plate_cache = {}
def plate(name):
    if name not in plate_cache:
        im = Image.open(VIS / "plates" / f"plate_{name}.png").convert("RGB")
        big = im.resize((im.width * SS, im.height * SS), Image.LANCZOS)
        plate_cache[name] = big
    return plate_cache[name]

comp_cache = {}
def comp(name):
    if name not in comp_cache:
        im = Image.open(VIS / "plates" / f"{name}.png").convert("RGB")
        big = im.resize((im.width * SS, im.height * SS), Image.LANCZOS)
        comp_cache[name] = big
    return comp_cache[name]

def sample(big, zoom, panx=0.0, pany=0.0):
    """crop from supersampled plate at zoom (1=no zoom), pan in fraction of output size."""
    bw, bh = big.size
    cw = int(bw / zoom); ch = int(bh / zoom)
    cx = bw // 2 + int(panx * bw); cy = bh // 2 + int(pany * bh)
    cx = np.clip(cx, cw // 2, bw - cw // 2); cy = np.clip(cy, ch // 2, bh - ch // 2)
    box = (cx - cw // 2, cy - ch // 2, cx + cw // 2, cy + ch // 2)
    fr = big.crop(box).resize((W, H), Image.BILINEAR)
    return np.asarray(fr, dtype=np.float32)

def ease(t, k=3.0):
    return 1 - (1 - t) ** k

def push(n, total, z0=1.0, z1=1.06):
    return z0 + (z1 - z0) * ease(n / max(1, total - 1))

def seq_video(frames, out, crf=12):
    p = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
         "-c:v", "libx264", "-preset", "fast", "-crf", str(crf),
         "-pix_fmt", "yuv420p", "-profile:v", "high", str(out)],
        stdin=subprocess.PIPE)
    for f in frames:
        p.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
    p.stdin.close()
    if p.wait() != 0:
        raise RuntimeError(f"encode failed {out}")

def whip_blur(big, z_start, z_end, n, samples=5):
    """true motion blur: average several zoom positions across the whip span."""
    acc = None
    for s in np.linspace(0, 1, samples):
        z = z_start + (z_end - z_start) * (n + s) / 6.0
        fr = sample(big, z)
        acc = fr if acc is None else acc + fr
    return acc / samples

def sweep_mask(gain=0.22, width=230.0):
    """precompute diagonal light band mask accumulator per x-position."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = (xx + 0.5 * yy) / 1.5  # diagonal coordinate
    return d

def gen_hook():
    big = plate("garage")
    for n in range(80):
        yield sample(big, push(n, 80, 1.0, 1.06))

def gen_rupture():
    big = plate("wheel")
    for n in range(80):
        if n < 6:
            f = whip_blur(big, 1.55, 1.08, n)
        else:
            f = sample(big, 1.08 + (1.13 - 1.08) * ease((n - 6) / 73.0))
        yield f

def gen_reveal():
    d = VIS / "seq" / "reveal"
    for n in range(40):
        im = Image.open(d / f"{n:04d}.png").convert("RGB")
        if SC != 1.0:
            im = im.resize((W, H), Image.BILINEAR)
        yield np.asarray(im, dtype=np.float32)

def gen_hero():
    big = comp("comp_hero")
    d = sweep_mask()
    dmax = d.max()
    for n in range(80):
        f = sample(big, push(n, 80, 1.0, 1.05))
        if 40 <= n < 60:  # light sweep crosses during hold (master 8.0-8.67s)
            t = (n - 40) / 20.0
            pos = (-0.25 + 1.5 * t) * dmax
            m = np.exp(-((d - pos) ** 2) / (2 * 230.0 ** 2))
            f = f + m[..., None] * 56.0
        yield f

def gen_cat(which):
    big = comp(f"comp_cat_{which}")
    pans = {"a": +0.028, "b": -0.028, "c": +0.028}
    for n in range(40):
        pan = pans[which] * ease(n / 39.0)
        yield sample(big, push(n, 40, 1.0, 1.04), panx=pan)

def gen_stamp():
    d = VIS / "seq" / "stamp"
    bg = np.asarray(Image.open(VIS / "plates" / "backdrop_dark.png").convert("RGB"), dtype=np.float32)
    bg = np.asarray(Image.fromarray(bg.astype(np.uint8)).resize((W, H), Image.BILINEAR), dtype=np.float32)
    for n in range(40):
        im = Image.open(d / f"{n:04d}.png").convert("RGBA")
        if SC != 1.0:
            im = im.resize((W, H), Image.BILINEAR)
        a = np.asarray(im, dtype=np.float32)[..., 3:4] / 255.0
        yield bg * (1 - a) + np.asarray(im, dtype=np.float32)[..., :3] * a

def gen_motion():
    big = plate("hazard")
    for n in range(40):
        pan = -0.16 + 0.32 * (n / 39.0)  # L->R directional pan
        yield sample(big, 1.30, panx=pan)

def gen_climax(plate_name, direction):
    big = plate(plate_name)
    for n in range(20):
        if direction == "in":
            f = sample(big, 1.0 + 0.14 * (n / 19.0))
        else:
            f = sample(big, 1.14 - 0.14 * (n / 19.0))
        if n < 2:
            f = f * 1.07  # 2-frame luma accent on beat entry
        yield f

def gen_offer():
    big = comp("comp_offer")
    for n in range(40):
        z = 1.06 - 0.06 * ease(n / 39.0)  # gentle pull-back
        yield sample(big, z)

def gen_endcard():
    im = Image.open(VIS / "plates" / "comp_endcard.png").convert("RGB")
    if SC != 1.0:
        im = im.resize((W, H), Image.BILINEAR)
    arr = np.asarray(im, dtype=np.float32)
    for n in range(120):
        yield arr  # deliberate static QR hold (mission: hold 120f)

SHOTS = [
    ("hook", 80, gen_hook),
    ("rupture", 80, gen_rupture),
    ("reveal", 40, gen_reveal),
    ("hero", 80, gen_hero),
    ("cat_a", 40, lambda: gen_cat("a")),
    ("cat_b", 40, lambda: gen_cat("b")),
    ("cat_c", 40, lambda: gen_cat("c")),
    ("stamp", 40, gen_stamp),
    ("motion", 40, gen_motion),
    ("climax1", 20, lambda: gen_climax("smoke_blue", "in")),
    ("climax2", 20, lambda: gen_climax("concert", "out")),
    ("climax3", 20, lambda: gen_climax("smoke_red", "in")),
    ("climax4", 20, lambda: gen_climax("guitar", "out")),
    ("offer", 40, gen_offer),
    ("endcard", 120, gen_endcard),
]

def main():
    manifest = {}
    total = 0
    for sid, n, gen in SHOTS:
        total += n
        key_src = json.dumps({"id": sid, "n": n, "scale": SC, "renderer": RENDERER,
                              "assets_sha": hashlib.sha256(
                                  (VIS / "asset-manifest.json").read_bytes()).hexdigest()[:16]},
                             sort_keys=True)
        key = hashlib.sha256(key_src.encode()).hexdigest()[:12]
        out = OUT / f"{sid}.mp4"
        if sid in cache and cache[sid]["key"] == key and out.exists():
            print(f"  {sid}: cached")
            manifest[sid] = {"frames": n, "key": key, "file": str(out)}
            continue
        seq_video(gen(), out)
        cache[sid] = {"key": key, "frames": n}
        manifest[sid] = {"frames": n, "key": key, "file": str(out)}
        print(f"  {sid}: rendered {n}f")
    CACHE.write_text(json.dumps(cache, indent=2))
    (OUT / "shot-manifest.json").write_text(json.dumps(
        {"renderer": RENDERER, "scale": SC, "fps": FPS, "size": [W, H],
         "total_frames": total, "shots": manifest}, indent=2), encoding="utf-8")
    assert total == 720, f"timeline must be 720 frames, got {total}"
    print(f"total frames: {total} OK -> {OUT}")

if __name__ == "__main__":
    main()

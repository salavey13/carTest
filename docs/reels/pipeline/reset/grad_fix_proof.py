#!/usr/bin/env python3
"""grad_fix_proof.py — unit-пруф фикса оверлея на 2с клипе hook.mp4.

yuva420p: дифф от базы вне пикселей текста обязан быть ~0 (раньше был
средний 2.4 по кадру). Замер поdecoded-выходу.
"""
import subprocess
import numpy as np

R = "/home/z/my-project/download/winter-irbis-reel"
HOOK = f"{R}/hook.mp4"
SLAM = "/home/z/my-project/work/typo-reels/slam-irbis"
OUT = "/tmp/grad_lab/hook_fixed.mp4"

import os
os.makedirs("/tmp/grad_lab", exist_ok=True)
fc = ("[0:v]fps=30,format=yuv420p,trim=duration=1.8,setpts=PTS-STARTPTS[base];"
      "[1:v]format=yuva420p,setpts=PTS+0.2/TB[t];"
      "[base][t]overlay=0:0:eof_action=pass,format=yuv420p")
r = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-t", "1.8",
                    "-i", HOOK, "-framerate", "30", "-start_number", "0",
                    "-i", f"{SLAM}/frame_%04d.png",
                    "-filter_complex", fc, "-c:v", "libx264", "-crf", "18",
                    "-pix_fmt", "yuv420p", OUT], capture_output=True, text=True)
if r.returncode != 0:
    print(r.stderr[-400:]); raise SystemExit(1)

def frame(path, t):
    out = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", str(t),
                          "-i", path, "-frames:v", "1", "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return np.frombuffer(out, np.uint8).reshape(1920, 1080, 3).astype(np.int16)

# контрольная сборка БЕЗ оверлея (тот же трим, тот же кодек) — движение
# источника сокращается в диффе, остаётся только вклад оверлея
OUT0 = "/tmp/grad_lab/hook_plain.mp4"
r = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-t", "1.8",
                    "-i", HOOK,
                    "-filter_complex",
                    "[0:v]fps=30,format=yuv420p,trim=duration=1.8,setpts=PTS-STARTPTS",
                    "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p",
                    OUT0], capture_output=True, text=True)
if r.returncode != 0:
    print(r.stderr[-400:]); raise SystemExit(1)

for t in (0.5, 1.2):
    comp = frame(OUT, t)
    plain = frame(OUT0, t)
    d = np.abs(comp - plain).max(axis=2)
    mask = d > 6
    frac = float(mask.mean())
    ys, xs = np.where(mask)
    bbox = (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())) if len(xs) else None
    mean_outside = float(d[~mask].mean()) if mask.any() else 0.0
    print(f"t={t}: дифф>6 доля={frac:.4f}, bbox={bbox}, средний дифф вне текста={mean_outside:.2f}")
    verdict = "ТОЛЬКО текст" if bbox and frac < 0.12 and 300 < bbox[1] < 1750 else "ПЛИВЁТ ВСЕМ КАДРОМ"
    print("  вердикт:", verdict)

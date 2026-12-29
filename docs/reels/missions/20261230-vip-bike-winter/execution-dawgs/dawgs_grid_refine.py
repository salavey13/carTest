#!/usr/bin/env python3
"""dawgs_grid_refine.py — local beat grid around the chosen window (29.5-34s)."""
import subprocess
import numpy as np

SRC = "/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3"
SR = 22050
HOP = 128

raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", SRC, "-ac", "1",
                      "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
x = np.frombuffer(raw, np.float32)
n = len(x) // HOP
e = np.sqrt((x[:n * HOP].reshape(n, HOP) ** 2).mean(axis=1) + 1e-12)
db = 20 * np.log10(e + 1e-9)
o = np.diff(db); o[o < 0] = 0
k = np.hanning(9)
fl = np.convolve(o, k / k.sum(), mode="same")
t = np.arange(len(fl)) * HOP / SR

# strong peaks in 29.0-34.5s
seg = (t > 29.0) & (t < 34.5)
idx = np.where(seg)[0]
peaks = []
for i in idx[1:-1]:
    if fl[i] > np.percentile(fl[idx], 88) and fl[i] >= fl[i - 1] and fl[i] >= fl[i + 1]:
        if not peaks or t[i] - peaks[-1][0] > 0.12:
            peaks.append((round(float(t[i]), 3), round(float(fl[i]), 1)))
print("peaks (t, flux):")
for p in peaks:
    print(" ", p)
iv = [round(peaks[i + 1][0] - peaks[i][0], 3) for i in range(len(peaks) - 1)]
print("intervals:", iv)

# also low-band (kick) onsets in same region
raw2 = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", SRC, "-ac", "1",
                       "-ar", str(SR), "-af", "lowpass=f=150", "-f", "f32le", "-"],
                      capture_output=True).stdout
x2 = np.frombuffer(raw2, np.float32)
n2 = len(x2) // HOP
e2 = np.sqrt((x2[:n2 * HOP].reshape(n2, HOP) ** 2).mean(axis=1) + 1e-12)
db2 = 20 * np.log10(e2 + 1e-9)
o2 = np.diff(db2); o2[o2 < 0] = 0
fl2 = np.convolve(o2, k / k.sum(), mode="same")
peaks2 = []
for i in np.where((t > 29.0) & (t < 34.5))[0][1:-1]:
    if fl2[i] > np.percentile(fl2[(t > 29.0) & (t < 34.5)], 85) and fl2[i] >= fl2[i - 1] and fl2[i] >= fl2[i + 1]:
        if not peaks2 or t[i] - peaks2[-1] > 0.15:
            peaks2.append(round(float(t[i]), 3))
print("kick-band peaks:", peaks2)
iv2 = [round(peaks2[i + 1] - peaks2[i], 3) for i in range(len(peaks2) - 1)]
print("kick intervals:", iv2)

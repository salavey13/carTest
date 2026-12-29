#!/usr/bin/env python3
"""Timing plot v2: waveform + cuts, and SIGNED phase of each cut vs nearest beat."""
import json, subprocess
from pathlib import Path
import numpy as np
import librosa
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.font_manager as fm

fm.fontManager.addfont('/usr/share/fonts/truetype/chinese/NotoSansSC-Regular.ttf')
plt.rcParams['font.sans-serif'] = ['Noto Sans SC', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False

B = Path("/home/z/my-project/build-winter")
DL = Path("/home/z/my-project/download/winter-vipbike")
bmap = json.loads((B / "audio" / "beat-map.json").read_text())
T_BEAT = bmap["beat_interval_ms"] / 1000.0
CUTS = [80, 86, 160, 200, 280, 320, 360, 400, 440, 480, 500, 520, 540, 560, 600]

dec = subprocess.run(["ffmpeg", "-v", "error", "-i", str(DL / "winter-vipbike-master.mp4"),
                      "-map", "0:a:0", "-ar", "48000", "-ac", "1", "-f", "f64le", "-"],
                     capture_output=True, check=True)
y = np.frombuffer(dec.stdout, dtype="<f8")

fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(14, 8), constrained_layout=True,
                               gridspec_kw={"height_ratios": [2.2, 1.2]})
t = np.arange(len(y)) / 48000.0
ax1.plot(t[::32], y[::32], lw=0.35, color="#7fd0e8")
rms = librosa.feature.rms(y=y.astype(np.float32), hop_length=1024, frame_length=2048)[0]
tr = librosa.frames_to_time(np.arange(len(rms)), sr=48000, hop_length=1024)
ax1.plot(tr, rms / rms.max() * 0.95, lw=1.1, color="#c8e000", label="RMS")
for cf in CUTS:
    ax1.axvline(cf / 30.0, color="#ff450f", lw=0.9, alpha=0.8)
ax1.set_xlim(0, 24)
ax1.set_title("WINTER master — waveform (cyan), RMS (lime), 15 cuts (red)")
ax1.set_xlabel("master time (s)")
ax1.legend(loc="upper right")

# signed phase: distance to nearest beat in [-333.4, +333.4] ms
rows = []
for cf in CUTS:
    tc = cf / 30.0
    k = round(tc / T_BEAT)
    signed = (tc - k * T_BEAT) * 1000.0
    rows.append((cf, tc, k, signed))
phases = [r[3] for r in rows]
colors = ["#2ecc71" if abs(p) <= 20 else "#e67e22" for p in phases]
ax2.axhline(0, color="#8ce5ff", lw=1.4)
ax2.axhspan(-20, 20, color="#8ce5ff", alpha=0.12)
ax2.bar(range(len(rows)), phases, color=colors, width=0.6)
ax2.axhline(0, color="#123", lw=0.8)
ax2.set_xticks(range(len(rows)))
ax2.set_xticklabels([f"f{r[0]}\n({r[2]}beats)" for r in rows], fontsize=8)
ax2.set_ylabel("signed offset to nearest beat (ms)")
ax2.set_title("every cut vs beat grid (green = within ±20ms; 86f whip-land is intentional offbeat)")
tbl = "  ".join(f"f{cf}:{p:+.1f}ms" for cf, _, _, p in rows)
print(tbl)
fig.savefig(B / "qa" / "timing-plot.png", dpi=130)
plt.close(fig)
print("timing-plot.png v2 saved")

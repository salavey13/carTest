#!/usr/bin/env python3
"""qa_evidence.py — contact sheet, proxies, beat plot, cut deltas, A/B stillness."""
import json, subprocess, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FINAL = "/home/z/my-project/work/ny/qa/final_encode.mp4"
QA = "/home/z/my-project/work/ny/qa"
WAV = "/home/z/my-project/work/truth/soundtrack.wav"
os.makedirs(QA, exist_ok=True)

SEGS = [
    ("s01-intro", 0.000, 2.403), ("s02-stage", 2.403, 6.304), ("s03-loc", 6.304, 10.205),
    ("s04-poster", 10.205, 14.106), ("s05-reveal", 14.106, 18.007), ("s06-atmos", 18.007, 21.908),
    ("s07-free", 21.908, 25.786), ("s08-book", 25.786, 31.660), ("s09-addr", 31.660, 37.523),
    ("s10-mont", 37.523, 43.386), ("s11-still", 43.386, 50.736), ("s12-cta", 50.736, 53.138),
    ("s13-qr", 53.138, 60.13968),
]
ANCH_CONCAT = [2.403, 6.304, 10.205, 14.106, 18.007, 21.908, 25.786, 31.660, 37.523,
               43.386, 50.736, 53.138]
# real concat boundaries in frames
bounds = [72, 189, 306, 423, 540, 657, 773, 949, 1125, 1301, 1521, 1593]
internal = {"s10-mont": (3.902, 41.425)}

def sh(cmd): return subprocess.run(cmd, shell=True, capture_output=True, text=True)

# ── cut deltas ────────────────────────────────────────────────────────
deltas = []
for b, a in zip(bounds, ANCH_CONCAT):
    t = b / 30.0
    deltas.append({"frame": b, "actual": round(t, 4), "anchor": a, "delta": round(t - a, 4)})
# internal montage cut
ic_t = (1125 + 117) / 30.0
deltas.append({"frame": 1242, "actual": round(ic_t, 4), "anchor": 41.425, "delta": round(ic_t - 41.425, 4), "internal": True})
max_d = max(abs(d["delta"]) for d in deltas)
print("cut deltas:", json.dumps(deltas))
print("max |delta|:", round(max_d, 4))
json.dump({"cuts": deltas, "max_abs_delta": max_d}, open(f"{QA}/qa_beat_cuts.json", "w"), indent=1)

# ── contact sheet: key moments (phone-sized) ─────────────────────────
shots = [
    ("01 intro impact", 0.50), ("02 intro hold", 2.10), ("03 stage punch", 2.90),
    ("04 bike-city", 5.60), ("05 location", 8.30), ("06 poster emerge", 11.30),
    ("07 STILLNESS date", 13.30), ("08 reveal ROCK", 14.80), ("09 NY line", 15.30),
    ("10 atmos band", 20.00), ("11 free entry", 24.30), ("12 booking", 28.60),
    ("13 address", 34.80), ("14 crowd mont", 40.20), ("15 poster punch", 41.90),
    ("16 stillness hold", 48.50), ("17 cta setup", 51.60), ("18 endcard", 56.60),
]
cols, cw, chh = 5, 216, 384
rows = (len(shots) + cols - 1) // cols
sheet = Image.new("RGB", (cols * cw + (cols + 1) * 8, rows * chh + (rows + 1) * 8 + 16), (14, 14, 16))
d = ImageDraw.Draw(sheet)
fnt = ImageFont.truetype("/home/z/my-project/work/ny/plates/JetBrainsMono-ExtraBold.ttf", 15)
for k, (label, t) in enumerate(shots):
    r, c = divmod(k, cols)
    outp = f"{QA}/kf_{k:02d}.png"
    sh(f"ffmpeg -nostdin -y -v error -ss {t} -i {FINAL} -frames:v 1 -vf scale={cw}:{chh} {outp}")
    im = Image.open(outp)
    x = 8 + c * (cw + 8); y = 8 + r * (chh + 8)
    sheet.paste(im, (x, y))
    d.text((x + 4, y + chh - 20), label, font=fnt, fill=(255, 255, 255))
sheet.save(f"{QA}/qa_contact.png")
print("contact sheet:", sheet.size)

# ── beat plot: RMS + cut markers ─────────────────────────────────────
import wave
w = wave.open(WAV); n = w.getnframes()
a = np.frombuffer(w.readframes(n), dtype=np.int16).reshape(-1, 2).mean(axis=1).astype(np.float32) / 32768.0
sr = 44100
hop = 2205  # 50ms
env = np.array([a[i:i + hop].max() for i in range(0, len(a) - hop, hop)])
ts = np.arange(len(env)) * 0.05
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
fm.fontManager.addfont('/usr/share/fonts/truetype/chinese/NotoSansSC-Regular.ttf')
plt.rcParams['font.sans-serif'] = ['Noto Sans SC', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
fig, ax = plt.subplots(figsize=(12, 4.2), constrained_layout=True)
ax.plot(ts, env, lw=0.9, color="#F04438")
for an in ANCH_CONCAT + [41.425]:
    ax.axvline(an, color="#3b82f6", lw=0.8, alpha=0.7)
for t0, t1 in ((12.0, 14.0), (46.0, 50.0)):
    ax.axvspan(t0, t1, color="#facc15", alpha=0.18)
ax.set_title("Bike City NY — cut anchors on source RMS (blue=cut, yellow=energy trough)")
ax.set_xlabel("t, s"); ax.set_ylabel("peak")
fig.savefig(f"{QA}/qa_beat_plot.png", dpi=110)
print("beat plot saved")

# ── proxies: normal + half speed (actual track) ──────────────────────
sh(f"ffmpeg -nostdin -y -v error -i {FINAL} -vf scale=540:960 -c:v libx264 -preset fast -crf 26 -c:a aac -b:a 128k -movflags +faststart {QA}/proxy_normal_540x960.mp4")
sh(f"ffmpeg -nostdin -y -v error -i {FINAL} -vf scale=540:960,setpts=2.0*PTS -af atempo=0.5 -c:v libx264 -preset fast -crf 26 -c:a aac -b:a 96k -movflags +faststart {QA}/proxy_halfspeed_540x960.mp4")
for p in ("proxy_normal_540x960.mp4", "proxy_halfspeed_540x960.mp4"):
    r = sh(f"ffprobe -v error -show_entries format=duration -of csv=p=0 {QA}/{p}").stdout.strip()
    print(p, r, "s")
print("evidence done")

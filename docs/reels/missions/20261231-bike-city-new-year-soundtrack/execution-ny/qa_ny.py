#!/usr/bin/env python3
"""qa_ny.py — full QA chain for the Bike City New Year reel (mission 20261231)."""
import json, subprocess, os
import numpy as np

FINAL = "/home/z/my-project/work/ny/qa/final_encode.mp4"
SRC = "/home/z/my-project/work/truth/soundtrack.wav"
QA = "/home/z/my-project/work/ny/qa"
os.makedirs(QA, exist_ok=True)
report = {}

def sh(cmd):
    return subprocess.run(cmd, shell=True, capture_output=True, text=True)

# 1) faststart check: moov before mdat
with open(FINAL, "rb") as f:
    head = f.read(4096)
i_moov, i_mdat = head.find(b"moov"), head.find(b"mdat")
report["faststart_moov_first"] = bool(0 < i_moov < i_mdat or (i_moov > 0 and i_mdat < 0))
print("faststart:", report["faststart_moov_first"], "(moov@", i_moov, "mdat@", i_mdat, ")")

# 2) full decode, no errors
r = sh(f"ffmpeg -nostdin -v error -i {FINAL} -f null - 2>&1 | head -5")
report["full_decode_errors"] = r.stdout.strip() or "NONE"
print("full decode errors:", report["full_decode_errors"])

# 3) loudness / true peak
r = sh(f"ffmpeg -nostdin -hide_banner -i {FINAL} -map 0:a -af loudnorm=print_format=json -f null - 2>&1")
try:
    js = r.stdout[r.stdout.rindex("{"):].split("}")[0] + "}"
    ln = json.loads(js)
    report["loudness"] = {k: ln[k] for k in ("input_i", "input_tp", "input_lra")}
except Exception as e:
    report["loudness"] = f"PARSE_FAIL {e} {r.stdout[-400:]}"
print("loudness:", report["loudness"])

# 4) audio continuity: decode final audio, cross-correlate vs source, Pearson
r = sh(f"ffmpeg -nostdin -y -v error -i {FINAL} -map 0:a -acodec pcm_s16le -ar 44100 -ac 2 {QA}/final_audio.wav")
import wave
def load(p):
    w = wave.open(p); n = w.getnframes()
    a = np.frombuffer(w.readframes(n), dtype=np.int16).reshape(-1, 2).mean(axis=1).astype(np.float64) / 32768.0
    return a
src = load(SRC); fin = load(f"{QA}/final_audio.wav")
print("src samples:", len(src), "final samples:", len(fin))
# cross-correlate on a 20s window to find lag
Wn = 44100 * 20
seg = src[44100 * 10: 44100 * 10 + Wn]
best, blag = -2, 0
for lag in range(-3000, 3001, 10):
    s = fin[44100 * 10 + lag: 44100 * 10 + lag + Wn]
    if len(s) < Wn: break
    c = np.corrcoef(seg, s)[0, 1]
    if c > best: best, blag = c, lag
for l in range(blag - 12, blag + 13):
    s = fin[44100 * 10 + l: 44100 * 10 + l + Wn]
    c = np.corrcoef(seg, s)[0, 1]
    if c > best: best, blag = c, l
# full-timeline Pearson at aligned lag: compare 4 windows
pearsons = []
for t0 in (2, 18, 34, 50):
    a = src[t0 * 44100: (t0 + 6) * 44100]
    b = fin[t0 * 44100 + blag: (t0 + 6) * 44100 + blag]
    if len(b) == len(a):
        pearsons.append(float(np.corrcoef(a, b)[0, 1]))
report["audio_lag_samples"] = blag
report["audio_pearson_windows"] = [round(p, 5) for p in pearsons]
report["audio_pearson_min"] = min(pearsons)
print(f"lag={blag} samples; pearson windows={report['audio_pearson_windows']}")

# 5) QR decode from final MP4 endcard frames
r = sh(f"ffmpeg -nostdin -y -v error -i {FINAL} -map 0:v -frames:v 1 -ss 54.0 {QA}/qr_t54.png && "
       f"ffmpeg -nostdin -y -v error -i {FINAL} -map 0:v -frames:v 1 -ss 56.5 {QA}/qr_t565.png && "
       f"ffmpeg -nostdin -y -v error -i {FINAL} -map 0:v -frames:v 1 -ss 58.8 {QA}/qr_t588.png && "
       f"ffmpeg -nostdin -y -v error -i {FINAL} -map 0:v -frames:v 1 -ss 59.9 {QA}/qr_t599.png")
from pyzbar.pyzbar import decode as qr_decode
from PIL import Image
qrs = []
for f in ("qr_t54", "qr_t565", "qr_t588", "qr_t599"):
    d = qr_decode(Image.open(f"{QA}/{f}.png"))
    qrs.append({"frame": f, "data": d[0].data.decode() if d else None})
report["qr_decodes"] = qrs
print("QR:", [q["data"] for q in qrs])

json.dump(report, open(f"{QA}/qa_core.json", "w"), indent=1)
print("saved qa_core.json")

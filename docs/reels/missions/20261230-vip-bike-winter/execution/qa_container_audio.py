#!/usr/bin/env python3
"""QA part 2: stereo peak, AAC-delay/anchor alignment, faststart, bit depth, probes."""
import json, subprocess
from pathlib import Path
import numpy as np
import librosa

B = Path("/home/z/my-project/build-winter")
DL = Path("/home/z/my-project/download/winter-vipbike")
out = {}

# 1) true stereo peak of decoded master
dec = subprocess.run(["ffmpeg", "-v", "error", "-i", str(DL / "winter-vipbike-master.mp4"),
                      "-map", "0:a:0", "-ar", "48000", "-ac", "2", "-f", "f64le", "-"],
                     capture_output=True, check=True)
m = np.frombuffer(dec.stdout, dtype="<f8").reshape(-1, 2)
peak = np.abs(m).max()
out["master_stereo_peak_dbfs"] = round(20 * np.log10(peak + 1e-12), 2)
out["master_samples"] = int(len(m))
out["master_audio_dur_s"] = round(len(m) / 48000, 4)

# 2) anchor-hit alignment: strongest sub-band hits vs expected downbeat grid
y = (m[:, 0] + m[:, 1]) / 2
S = np.abs(librosa.stft(y.astype(np.float32), n_fft=1024, hop_length=64))
freqs = librosa.fft_frequencies(sr=48000, n_fft=1024)
sub = S[(freqs >= 30) & (freqs <= 90)].sum(axis=0)
sub_env = sub / sub.max()
pk = librosa.util.peak_pick(sub_env, pre_max=40, post_max=40, pre_avg=80, post_avg=80, delta=0.22, wait=30)
t_sub = librosa.frames_to_time(pk, sr=48000, hop_length=64)
strength = sub_env[pk]
# expected downbeats in master time (bar = 2.66712s from beat map)
bmap = json.loads((B / "audio" / "beat-map.json").read_text())
bar = bmap["bar_period_s"]
expected = [i * bar for i in range(0, 9)]
anchors = []
for e in expected:
    cand = [(abs(t - e), t) for t, s in zip(t_sub, strength) if abs(t - e) < 0.35]
    if cand:
        d, t = min(cand)
        anchors.append({"expected_s": round(e, 3), "hit_s": round(t, 4), "residual_ms": round(d * 1000, 1)})
out["anchor_alignment"] = anchors
res = [a["residual_ms"] for a in anchors]
if res:
    out["anchor_residual_ms"] = {"mean": round(float(np.mean(res)), 1), "max": round(float(np.max(res)), 1)}

# 3) faststart: moov atom before mdat
raw = (DL / "winter-vipbike-master.mp4").read_bytes()
moov = raw.find(b"moov"); mdat = raw.find(b"mdat")
out["faststart"] = {"moov_at": moov, "mdat_at": mdat, "pass": 0 < moov < mdat}

# 4) probes summary
qa = json.loads((B / "qa" / "qa-summary.json").read_text())
out["probes"] = qa["probes"]
out["checksums"] = qa["checksums"]

(B / "qa" / "qa-summary-2.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
print(json.dumps(out, indent=2)[:3000])

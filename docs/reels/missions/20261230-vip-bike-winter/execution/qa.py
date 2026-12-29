#!/usr/bin/env python3
"""WINTER mission — stage 5: cutdowns from the SAME muxed timeline + QA battery.

Cutdowns are pure temporal sub-windows of master.mp4 (beat-aligned frame spans,
0-360 / 0-180 / 540-720). Audio inside each window is the same continuous
master passage - no re-composition, no crossfades, no restarts.

QA battery:
  A. container/codec probe (H.264 High 8-bit yuv420p faststart, AAC stereo 48k)
  B. exact frame count + duration
  C. full decode check (ffmpeg -f null)
  D. audio audit at every declared cut (mission audio_audit.py)
  E. waveform correlation: decoded master audio vs source passage (proof of continuity/no re-scoring)
  F. beat alignment: measured onset peaks vs beat map (drift check)
  G. QR decode from final endcard frame (full-res)
  H. contact sheet (12 phone frames from FINAL master)
  I. timing plot (beat grid vs cuts)
  J. checksums
"""
import hashlib, json, subprocess, sys
from pathlib import Path
import numpy as np

B = Path("/home/z/my-project/build-winter")
DL = Path("/home/z/my-project/download/winter-vipbike")
DL.mkdir(parents=True, exist_ok=True)
MASTER = B / "out" / "1.0" / "master.mp4"

# ---- cutdowns (exact frame spans; 30fps) ----
CUTS = [
    ("winter-vipbike-cd12.mp4", 0, 360),
    ("winter-vipbike-hook-a.mp4", 0, 180),
    ("winter-vipbike-hook-b.mp4", 540, 720),
]
for name, f0, f1 in CUTS:
    ss = f0 / 30.0
    n = f1 - f0
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin",
                    "-ss", f"{ss:.6f}", "-i", str(MASTER),
                    "-map", "0:v:0", "-map", "0:a:0",
                    "-frames:v", str(n),
                    "-c:v", "libx264", "-profile:v", "high", "-preset", "medium",
                    "-crf", "18", "-pix_fmt", "yuv420p", "-r", "30",
                    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                    "-movflags", "+faststart",
                    str(DL / name)], check=True)
    print(f"cutdown {name}: {n}f from {ss:.2f}s")

# master copy to download
subprocess.run(["cp", str(MASTER), str(DL / "winter-vipbike-master.mp4")], check=True)

qa = {}

# ---- A/B: probes ----
def probe(p):
    return json.loads(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "stream=codec_name,profile,pix_fmt,width,height,avg_frame_rate,sample_rate,channels,nb_frames,bits_per_raw_sample",
         "-show_entries", "format=duration,format_name", "-of", "json", str(p)],
        capture_output=True, text=True).stdout)

qa["probes"] = {}
for p in sorted(DL.glob("*.mp4")):
    qa["probes"][p.name] = probe(p)

# ---- C: full decode check ----
for p in sorted(DL.glob("*.mp4")):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "null", "-"],
                       capture_output=True, text=True)
    qa.setdefault("decode", {})[p.name] = {"rc": r.returncode, "errors": r.stderr.strip()[:400]}

# ---- D: audio audit at every declared video cut ----
CUT_FRAMES = [80, 86, 160, 200, 280, 320, 360, 400, 440, 480, 500, 520, 540, 560, 600]
audit = subprocess.run(["python3",
                        "/home/z/my-project/cartest/docs/reels/missions/20261230-vip-bike-winter/audio_audit.py",
                        str(DL / "winter-vipbike-master.mp4"),
                        "--cuts", *[str(c) for c in CUT_FRAMES],
                        "--fps", "30", "--out", str(B / "qa" / "audio-audit.json")],
                       capture_output=True, text=True)
qa["audio_audit_rc"] = audit.returncode
print("audit:", audit.stdout.strip()[-60:])

# ---- E: waveform correlation vs source passage ----
import soundfile as sf
src_full, sr1 = sf.read(B / "audio" / "decoded_full_0_70s.wav", dtype="float64")
bmap = json.loads((B / "audio" / "beat-map.json").read_text())
s0s, s1s = bmap["source_window_s"]
seg = src_full[int(s0s * sr1):int(s1s * sr1)]
# decode master audio back to raw
dec = subprocess.run(["ffmpeg", "-v", "error", "-i", str(DL / "winter-vipbike-master.mp4"),
                      "-map", "0:a:0", "-ar", "48000", "-ac", "2", "-f", "f64le", "-"],
                     capture_output=True, check=True)
m = np.frombuffer(dec.stdout, dtype="<f8").reshape(-1, 2)
n = min(len(seg), len(m))
a = seg[:n, 0]; bb = m[:n, 0]
corr = float(np.corrcoef(a, bb)[0, 1])
rms_diff = float(np.sqrt(np.mean((a - bb) ** 2))) / (np.sqrt(np.mean(a ** 2)) + 1e-9)
qa["source_correlation"] = {
    "pearson_mono_left": round(corr, 6),
    "rel_rms_diff": round(rms_diff, 6),
    "expected_gain_db": bmap["loudness"]["static_gain_db"],
    "verdict": "IDENTICAL passage (expected rel diff = static gain)" if corr > 0.999 else "CHECK",
}

# ---- F: beat alignment (onset peaks near declared beats) ----
import librosa
y = m[:n, 0] * 0.5 + m[:n, 1] * 0.5
env = librosa.onset.onset_strength(y=y.astype(np.float32), sr=48000, hop_length=256)
pk = librosa.util.peak_pick(env, pre_max=8, post_max=8, pre_avg=24, post_avg=24, delta=0.6, wait=12)
t_on = librosa.frames_to_time(pk, sr=48000, hop_length=256)
T_BEAT = bmap["beat_interval_ms"] / 1000.0
res = []
for t in t_on:
    if t < 2.5:  # skip atmospheric build (sparse)
        continue
    p = (t) % T_BEAT
    res.append(min(p, T_BEAT - p) * 1000)
res = np.array(res)
qa["beat_alignment"] = {
    "onsets_after_2_5s": int(len(res)),
    "within_40ms_of_beat_pct": round(100 * float(np.mean(res < 40)), 1),
    "median_residual_ms": round(float(np.median(res)), 1),
    "note": "trap groove also lands on 8th/16th offbeats by design; cuts placed on grid, music unchanged",
}

# ---- G: QR decode from final master frame ----
import cv2
cap = cv2.VideoCapture(str(DL / "winter-vipbike-master.mp4"))
cap.set(cv2.CAP_PROP_POS_FRAMES, 700)
ok, frame = cap.read()
cap.release()
det = cv2.QRCodeDetector()
qr_data, _, _ = det.detectAndDecode(frame)
cv2.imwrite(str(B / "qa" / "endcard-f700.jpg"), frame)
qa["qr"] = {"decoded": qr_data, "expected": "https://t.me/oneBikePlsBot/app",
            "pass": qr_data == "https://t.me/oneBikePlsBot/app"}

# ---- H: contact sheet from FINAL master ----
qa_dir = B / "qa"
qa_dir.mkdir(exist_ok=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(DL / "winter-vipbike-master.mp4"),
                "-vf", "fps=0.5,scale=180:320,tile=6x2", "-frames:v", "1",
                str(qa_dir / "master-contact-sheet.png")], check=True)

# ---- I: timing plot ----
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.font_manager as fm
fm.fontManager.addfont('/usr/share/fonts/truetype/chinese/NotoSansSC-Regular.ttf')
plt.rcParams['font.sans-serif'] = ['Noto Sans SC', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(14, 8), constrained_layout=True,
                               gridspec_kw={"height_ratios": [2.2, 1]})
t_axis = np.arange(len(y)) / 48000.0
ax1.plot(t_axis[::64], y[::64], lw=0.4, color="#8ce5ff")
rms_curve = librosa.feature.rms(y=y.astype(np.float32), hop_length=1024, frame_length=2048)[0]
t_rms = librosa.frames_to_time(np.arange(len(rms_curve)), sr=48000, hop_length=1024)
ax1.fill_between(t_rms, -1, 1, where=np.ones_like(t_rms, dtype=bool), color="none")
ax1.plot(t_rms, rms_curve / rms_curve.max() * 2 - 1, lw=1.2, color="#e1ff01", label="RMS")
for cf in CUT_FRAMES:
    ax1.axvline(cf / 30.0, color="#ff450f", lw=0.9, alpha=0.85)
beats = np.array(bmap["beats_s"])
ax2.eventplot(beats % T_BEAT * 1000, lineoffsets=1, linelengths=0.8, colors="#8ce5ff")
ax2.set_xlim(0, T_BEAT * 1000); ax2.set_ylim(0.4, 1.6)
ax2.set_xlabel("beat phase (ms within 666.8ms beat)")
cuts_phase = [(f / 30.0) % T_BEAT * 1000 for f in CUT_FRAMES]
ax2.eventplot(cuts_phase, lineoffsets=0, linelengths=0.8, colors="#ff450f")
ax2.set_yticks([0, 1]); ax2.set_yticklabels(["CUTS", "BEATS"])
ax1.set_title("WINTER master — waveform, RMS, 15 cuts (red) vs beat grid")
ax1.set_xlabel("master time (s)")
ax1.legend(loc="upper right")
fig.savefig(qa_dir / "timing-plot.png", dpi=130)
plt.close(fig)
qa["cuts"] = CUT_FRAMES

# ---- J: checksums ----
qa["checksums"] = {}
for p in sorted(DL.glob("*.mp4")):
    qa["checksums"][p.name] = hashlib.sha256(p.read_bytes()).hexdigest()

(Path(B / "qa") / "qa-summary.json").write_text(json.dumps(qa, indent=2), encoding="utf-8")
print(json.dumps({k: qa[k] for k in ["source_correlation", "beat_alignment", "qr", "audio_audit_rc"]}, indent=2))
print("QA artifacts -> ", qa_dir)

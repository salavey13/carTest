#!/usr/bin/env python3
"""WINTER mission — stage 1: audio master prep + beat map.

ONE continuous master cut from the supplied MP3 (single decode, sample-exact trim,
static transparent gain to -14 LUFS, micro anti-click ramps at head/tail only).
No re-composition, no per-shot audio, no crossfades. Beat map derived on the
decoded PCM that becomes the mux master, so beat times == final audio timeline.
"""
import hashlib, json, subprocess
from pathlib import Path
import numpy as np
import pyloudnorm as pyln

SRC = Path("/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3")
B = Path("/home/z/my-project/build-winter")
A = B / "audio"
A.mkdir(parents=True, exist_ok=True)
SR = 48000
DUR = 24.0

# ---- 1) one full continuous decode (no seek => no mp3 frame-granularity error)
full = A / "decoded_full_0_70s.wav"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(SRC), "-t", "70",
                "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s24le", str(full)], check=True)
import soundfile as sf
x, sr = sf.read(str(full), dtype="float64")
assert sr == SR
print(f"decoded {len(x)/sr:.2f}s @ {sr}, shape={x.shape}")

# ---- 2) LSQ refine bar grid from confirmed motif-start hits (from analysis stage)
hits = np.array([14.725, 17.391, 20.059, 28.060, 30.725, 33.392, 36.059,
                 38.725, 41.391, 44.051, 46.735, 49.391, 52.069, 57.401])
ks = np.array([0, 1, 2, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16], dtype=float)
# fit t = A + B k
n = len(ks)
Bbar, Abar = np.polyfit(ks, hits, 1)
resid = hits - (Abar + Bbar * ks)
print(f"bar grid LSQ: A={Abar:.4f} B(bar)={Bbar:.5f}s beat={Bbar/4*1000:.2f}ms bpm={60/(Bbar/4):.3f}")
print(f"residuals: max={np.abs(resid).max()*1000:.1f}ms rms={np.sqrt((resid**2).mean())*1000:.1f}ms")
T_BEAT = Bbar / 4.0

# window: downbeat k=4 -> k=13 (9 bars = 24.000s)
t_start = Abar + 4 * Bbar
t_end = Abar + 13 * Bbar
print(f"window: {t_start:.4f} -> {t_end:.4f} ({t_end - t_start:.4f}s)")

s0 = int(round(t_start * SR))
n_samp = int(round(DUR * SR))
seg = x[s0:s0 + n_samp].copy()
assert len(seg) == n_samp
# beat times relative to master start
t_start_exact = s0 / SR

# ---- 3) static transparent gain to -14.0 LUFS (2-pass style: measure then gain)
meter = pyln.Meter(SR)
loud = meter.integrated_loudness(seg[:, 0] * 0.5 + seg[:, 1] * 0.5)
gain_db = -14.0 - loud
peak = np.abs(seg).max()
tp_db = 20 * np.log10(peak + 1e-12) + gain_db
if tp_db > -1.5:
    gain_db = -1.5 - 20 * np.log10(peak + 1e-12)
    print(f"TP would exceed -1.5 -> clamped gain to {gain_db:.2f} dB")
print(f"source I={loud:.2f} LUFS, TP={20*np.log10(peak+1e-12):.2f} dBFS -> static gain {gain_db:+.2f} dB")
# extra headroom: AAC encoders overshoot up to ~+1.5 dB on hot trap transients
# (measured +0.18 dBFS decoded on first pass with TP -1.5). Playability first.
gain_db -= 0.8
print(f"applying extra -0.8 dB AAC headroom -> final gain {gain_db:+.2f} dB")
seg *= 10 ** (gain_db / 20)

# anti-click micro ramps (head/tail 3ms only; not musical fades)
ramp = int(0.003 * SR)
env = np.ones(n_samp)
env[:ramp] = np.linspace(0, 1, ramp)
env[-ramp:] = np.linspace(1, 0, ramp)
seg *= env[:, None]

peak2 = np.abs(seg).max()
print(f"master peak after gain: {20*np.log10(peak2+1e-12):.2f} dBFS")
loud2 = meter.integrated_loudness(seg[:, 0] * 0.5 + seg[:, 1] * 0.5)
print(f"master I after gain: {loud2:.2f} LUFS")

master = A / "master_24s.wav"
sf.write(str(master), seg, SR, subtype="PCM_24")

# ---- 4) beat map (master-relative)
beats = [t_start_exact - t_start_exact + i * T_BEAT for i in range(37)]  # 36 beats in 24s
downs = [i * 4 * T_BEAT for i in range(10)]
bmap = {
    "mission": "20261230-vip-bike-winter",
    "source_file": SRC.name,
    "source_sha256": hashlib.sha256(SRC.read_bytes()).hexdigest(),
    "decode_sha256": hashlib.sha256(full.read_bytes()).hexdigest(),
    "master_wav_sha256": hashlib.sha256(master.read_bytes()).hexdigest(),
    "decode_path": "single full ffmpeg decode -> pcm_s24le 48k stereo, sample-exact trim (no mp3-seek)",
    "sample_rate": SR,
    "channels": 2,
    "duration_s": DUR,
    "source_window_s": [round(t_start_exact, 4), round(t_start_exact + DUR, 4)],
    "source_window_origin": "downbeat k=4..13 of LSQ-fitted bar grid; supersedes first candidate 8.03-37.68 "
                            "which contained a 5.5s energy valley (21.0-26.5s, RMS -19..-24dB vs -10..-13dB main)",
    "tempo_bpm": round(60 / T_BEAT, 3),
    "beat_interval_ms": round(T_BEAT * 1000, 3),
    "bar_period_s": round(Bbar, 5),
    "grid_lsq": {"A": round(Abar, 5), "B_bar_s": round(Bbar, 6),
                 "residual_rms_ms": round(float(np.sqrt((resid ** 2).mean())) * 1000, 2),
                 "residual_max_ms": round(float(np.abs(resid).max()) * 1000, 2),
                 "anchor_hits": hits.tolist(), "anchor_ks": ks.tolist()},
    "frame_math": {"fps": 30, "frames_per_beat": T_BEAT * 30, "frames_per_bar": Bbar * 30,
                   "note": "90.0 BPM at 30fps => 20.000 frames per beat exactly (integer beat cutting)"},
    "loudness": {"source_I_lufs": round(loud, 2), "static_gain_db": round(gain_db, 2),
                 "master_I_lufs": round(loud2, 2), "master_TP_dbfs": round(20 * np.log10(peak2 + 1e-12), 2),
                 "method": "pyloudnorm ITU-R BS.1770-4; static transparent gain only (no dynamics)"},
    "beats_s": [round(b, 5) for b in beats],
    "downbeats_s": [round(d, 5) for d in downs],
    "ramps": "3ms linear anti-click ramps at head/tail; no musical fades anywhere",
}
(A / "beat-map.json").write_text(json.dumps(bmap, indent=2), encoding="utf-8")
print(f"\nmaster -> {master}\nbeat-map -> {A/'beat-map.json'}")
print(f"beats @30fps: {[round(b*30, 3) for b in beats[:9]]} (first 9)")

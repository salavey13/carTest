#!/usr/bin/env python3
"""Final audio mix: synthesized groove + authentic VO replicas with
deterministic ducking envelope, then mux with concatenated video.

VO placement (absolute, from vo_manifest offsets refined by RMS):
  R1 invitation   @0.15   R4 come-to-us  @11.15   R7a gow       @17.15
  R2 potusit-bar  @3.15   R5 draiv       @13.65   R7b music     @23.15
  R3 clubs-gow    @7.15   R6 clubs?      @14.70
Duck: music x0.30 while VO active (+0.25s pre / +0.45s post), 0.25s ramps.
"""
import wave, json, subprocess
import numpy as np
from pathlib import Path

ROOT = Path("/home/z/my-project/cartest/docs/reels/missions/20261230-bike-city-invitation")
WK = ROOT / "work" / "bikecity"
VO = ROOT / "work" / "vo"
SR = 48000
TOTAL = 27.0
N = int(SR * TOTAL)

def read_wav(p):
    w = wave.open(str(p), "rb")
    nch, sw, sr, nf = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
    raw = w.readframes(nf); w.close()
    assert sr == SR and sw == 2, f"{p}: {sr}Hz {sw*8}bit"
    data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    return data.reshape(-1, nch) if nch > 1 else data

PLACE = [
    ("01-invitation.wav", 0.15),
    ("02-potusit-bar.wav", 3.15),
    ("03-clubs-gow.wav", 7.15),
    ("04-come-to-us.wav", 11.15),
    ("05b-draiv.wav", 13.65),
    ("05-party-energy.wav", 14.70),
    ("07a-gow.wav", 17.15),
    ("07b-play-music.wav", 23.15),
]

vo_bus = np.zeros((N, 2), np.float32)
speech_mask = np.zeros(N, np.float32)
for fname, t0 in PLACE:
    seg = read_wav(VO / fname)
    if seg.ndim == 1:
        seg = np.stack([seg, seg], -1)
    i0 = int(t0 * SR)
    i1 = min(N, i0 + len(seg))
    vo_bus[i0:i1] += seg[: i1 - i0]
    a, b = max(0, i0 - int(0.25 * SR)), min(N, i0 + len(seg) + int(0.45 * SR))
    speech_mask[a:b] = 1.0

# smooth duck envelope: 0.30 under speech, 1.0 elsewhere, 0.25s ramps
k = int(0.25 * SR)
kernel = np.hanning(2 * k + 1)[:2 * k]
kernel /= kernel.sum()
sm = np.convolve(speech_mask, kernel, mode="same")
duck = 1.0 - sm * 0.70  # 1.0 -> 0.30

# resample 44.1k -> 48k via ffmpeg (highest quality path)
src44 = ROOT / "work" / "music" / "groove_120bpm.wav"
tmp48 = ROOT / "work" / "music" / "groove_120bpm_48k.wav"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", str(src44),
                "-ar", "48000", "-c:a", "pcm_s16le", str(tmp48)], check=True)
music = read_wav(tmp48)
if music.shape[0] < N:
    pad = np.zeros((N - music.shape[0], 2), np.float32)
    music = np.vstack([music, pad])
music = music[:N] * duck[:, None]

mix = music * 0.9 + vo_bus * 2.1
# harder soft-limit (reduce crest) so loudnorm can reach -14 LUFS at TP -1.5
DRIVE = 1.75
mix = np.tanh(mix * DRIVE) / np.tanh(DRIVE)
peak = np.abs(mix).max()
mix *= (10 ** (-1.5 / 20)) / peak  # true peak headroom -1.5 dBFS

out = WK / "mix_final_48k.wav"
ww = wave.open(str(out), "wb")
ww.setnchannels(2); ww.setsampwidth(2); ww.setframerate(SR)
inter = np.empty(N * 2, dtype=np.int16)
inter[0::2] = (np.clip(mix[:, 0], -1, 1) * 32767).astype(np.int16)
inter[1::2] = (np.clip(mix[:, 1], -1, 1) * 32767).astype(np.int16)
ww.writeframes(inter.tobytes()); ww.close()
print("mix written:", out, out.stat().st_size, "bytes; duck min", round(float(duck.min()), 2))

# concat video (uniform codec params)
lst = WK / "concat.txt"
clips = sorted((WK / "clips").glob("a*.mp4"))
with open(lst, "w") as f:
    for c in clips:
        f.write(f"file '{c}'\n")
silent = WK / "video_concat.mp4"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin", "-f", "concat", "-safe", "0",
                "-i", str(lst), "-c", "copy", str(silent)], check=True)
print("video concat:", silent)

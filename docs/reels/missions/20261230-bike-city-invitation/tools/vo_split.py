#!/usr/bin/env python3
"""Extract VO from story recording and split into 6 replicas.

- full audio -> 48 kHz mono WAV
- HANDOFF offsets refined to nearest silence valley (±0.45s, 20ms RMS hop)
- 8ms fade in/out per snippet (no clicks, no cut consonants: valleys are
  inside inter-phrase pauses)
- manifest with exact source offsets + sha256
"""
import json, subprocess, hashlib
import numpy as np
from pathlib import Path

ROOT = Path("/home/z/my-project/cartest/docs/reels/missions/20261230-bike-city-invitation")
WORK = ROOT / "work" / "vo"
WORK.mkdir(parents=True, exist_ok=True)
SRC = "/home/z/my-project/upload/az_recorder_20261230_153033_edited.mp4"
SR = 48000

full = WORK / "vo_full_48k_mono.wav"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", SRC,
                "-vn", "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(full)], check=True)

import wave
w = wave.open(str(full), "rb")
data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
w.close()

# RMS envelope, 20ms hop
HOP = int(SR * 0.02)
n_hops = len(data) // HOP
rms = np.sqrt(np.mean(data[:n_hops * HOP].reshape(n_hops, HOP) ** 2, axis=1))

def refine(t, search=0.45, avoid_neighbors=()):
    """Return time of lowest-RMS valley near t, avoiding neighbors' windows."""
    lo = max(0.0, t - search)
    hi = min(len(rms) * 0.02, t + search)
    i0, i1 = int(lo / 0.02), int(hi / 0.02)
    seg = rms[i0:i1].copy()
    for a, b in avoid_neighbors:  # mask out other phrases' cores
        ai0, ai1 = max(0, int((a - 0.25) / 0.02)), min(len(seg), int((b + 0.25) / 0.02))
        seg[ai0:ai1] = 9.0
    i = i0 + int(np.argmin(seg))
    return i * 0.02

# HANDOFF phrase windows (start, end); cores used for mutual exclusion
PHRASES = [
    ("01-invitation", 1.32, 3.22, "Может, ты приедешь на Новый год к нам в Байк-Сити?"),
    ("02-potusit-bar", 4.34, 7.52, "С нами потусить? В баре оторваться? Зажечь?"),
    ("03-clubs-gow", 8.47, 11.11, "Вы потусили в других клубах… и гоу к нам, гоу!"),
    ("04-come-to-us", 12.38, 14.16, "(come to us / приезжай к нам)"),
    ("05-party-energy", 15.81, 17.78, "(party energy)"),
    ("06-play-music", 18.21, 21.05, "Я поиграю для вас отличную музыку!"),
]
cores = [(p[1], p[2]) for p in PHRASES]

manifest = []
for name, t0, t1, text in PHRASES:
    s = refine(t0, avoid_neighbors=[c for c in cores if c != (t0, t1)])
    e = refine(t1, avoid_neighbors=[c for c in cores if c != (t0, t1)])
    if e - s < 0.3:
        s, e = t0, t1
    i0, i1 = int(s * SR), int(e * SR)
    seg = data[i0:i1].copy()
    fade = int(SR * 0.008)
    seg[:fade] *= np.linspace(0, 1, fade)
    seg[-fade:] *= np.linspace(1, 0, fade)
    out = WORK / f"{name}.wav"
    pcm = (np.clip(seg, -1, 1) * 32767).astype(np.int16)
    ww = wave.open(str(out), "wb")
    ww.setnchannels(1); ww.setsampwidth(2); ww.setframerate(SR)
    ww.writeframes(pcm.tobytes()); ww.close()
    manifest.append({
        "name": name, "src": SRC, "wav": str(out),
        "offset_src": [round(s, 3), round(e, 3)],
        "handoff_offset": [t0, t1],
        "dur": round(len(seg) / SR, 3),
        "text_hint": text,
        "sha256": hashlib.sha256(out.read_bytes()).hexdigest(),
    })

man = {"source": SRC, "sr": SR, "channels": 1,
       "full_wav": str(full), "snippets": manifest,
       "method": "silence-valley refinement of HANDOFF offsets, 8ms fades"}
(ROOT / "work" / "vo_manifest.json").write_text(json.dumps(man, ensure_ascii=False, indent=1))
for m in manifest:
    print(f"{m['name']}: src {m['offset_src']}  dur {m['dur']}s  ({m['text_hint'][:40]})")

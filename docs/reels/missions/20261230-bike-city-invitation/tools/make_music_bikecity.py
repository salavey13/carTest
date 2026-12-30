#!/usr/bin/env python3
"""Bike City invitation — synthesized electro-rock groove bed.

Fresh track per HANDOFF (avoid Big Dawgs): private-test clean, generated here.
120 BPM, beat 0.5s, bar 2.0s. Single continuous groove, strong kick transient
accents, no stitched sections. Voice ducks music in mux stage.

Arrangement (26.5s):
  0.0-3.0   INTRO: downkick+crash, kick 4-floor sparse, hats, dark pad (R1/R2 speak)
  3.0-7.0   +bass saw root 8ths (R2 invitation)
  7.0-11.0  +riff stabs E-E-G / E-E-A3 (R3 date) - full groove entry
  11.0-14.0 +double-kick 16ths pickup each bar end (R4/R5 energy)
  14.0-17.0 strip: kick+hats+bass, riff muted (R6 challenge - voice leads)
  17.0-20.0 LIFT: full groove + crash accents (R7a gohw!)
  20.0-23.0 CTA groove continues, hats lighten
  23.0-26.5 OUT: pad+kick tails, mux fade handles the rest
"""
import json
import numpy as np
import wave
from pathlib import Path

SR = 44100
BPM = 120.0
BEAT = 60.0 / BPM          # 0.5s
TOTAL = 26.5
N = int(SR * TOTAL)
t_all = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(42)

def add(sig, start, pan=0.0, gain=1.0):
    i0 = int(start * SR)
    if i0 >= N: return
    seg = sig[: N - i0]
    gl = gain * min(1.0, 1.0 - pan) ** 0.5
    gr = gain * min(1.0, 1.0 + pan) ** 0.5
    L[i0:i0 + len(seg)] += seg * gl
    R[i0:i0 + len(seg)] += seg * gr

def kick(dur=0.16):
    n = int(SR * dur); t = np.arange(n) / SR
    f = 120 * np.exp(-t * 18) + 44
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 11)
    click = rng.normal(0, 0.4, n) * np.exp(-t * 200) * 0.5
    return (body + click) * 1.15

def crash(dur=1.2):
    n = int(SR * dur); t = np.arange(n) / SR
    x = rng.normal(0, 1, n)
    x = np.diff(x, prepend=0)
    env = np.exp(-t * 4.5)
    # bandpass-ish: emphasize 4-9k via simple filter stack
    b = np.convolve(x, np.ones(3) / 3, "same")
    return (x - b) * env * 0.5

def hat(open_=False):
    dur = 0.22 if open_ else 0.055
    n = int(SR * dur); t = np.arange(n) / SR
    x = rng.normal(0, 1, n); x = np.diff(x, prepend=0)
    b = np.convolve(x, np.ones(4) / 4, "same")
    h = (x - b) * np.exp(-t * (18 if open_ else 90))
    return h * (0.5 if open_ else 0.34)

def snare():
    n = int(SR * 0.18); t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * 195 * t) * np.exp(-t * 28) * 0.6
    x = rng.normal(0, 1, n); x = np.diff(x, prepend=0)
    b = np.convolve(x, np.ones(3) / 3, "same")
    noise = (x - b) * np.exp(-t * 26) * 0.8
    return tone + noise

def saw(freq, dur, detune=3, hp=0.0):
    n = int(SR * dur); t = np.arange(n) / SR
    out = np.zeros(n)
    for d in (-detune, 0, detune):
        out += np.sign(np.sin(2 * np.pi * (freq + d) * t))
    return out / 3

def powerchord(root, dur, gain=1.0):
    """Root + fifth + octave saw stack, lowpassed by averaging."""
    f0 = root
    sig = saw(f0, dur) + saw(f0 * 1.5, dur) * 0.7 + saw(f0 * 2, dur) * 0.5
    k = 6
    sig = np.convolve(sig, np.ones(k) / k, "same")
    env = np.ones_like(sig)
    a = int(SR * 0.004); r = int(SR * min(0.09, dur * 0.3))
    env[:a] = np.linspace(0, 1, a); env[-r:] *= np.linspace(1, 0, r)
    return sig * env * gain

def bass(root, dur, gain=1.0):
    sig = saw(root / 2, dur) * 0.9 + np.sin(2 * np.pi * root / 2 * np.arange(int(SR*dur))/SR) * 0.8
    k = 8
    sig = np.convolve(sig, np.ones(k) / k, "same")
    env = np.ones_like(sig)
    a = int(SR * 0.005); r = int(SR * min(0.08, dur * 0.3))
    env[:a] = np.linspace(0, 1, a); env[-r:] *= np.linspace(1, 0, r)
    return sig * env * gain

def pad(freq, dur, gain=0.3):
    n = int(SR * dur); t = np.arange(n) / SR
    sig = sum(np.sin(2 * np.pi * f * t + p) for f, p in
              [(freq, 0), (freq * 1.5, 1.3), (freq * 2.02, 2.1), (freq * 0.5, 0.7)])
    env = np.ones(n)
    a = int(SR * 0.4); r = int(SR * 0.5)
    if dur > 1.2:
        env[:a] = np.linspace(0, 1, a); env[-r:] *= np.linspace(1, 0, r)
    return sig / 4 * env * gain

# note frequencies (E minor-ish dark rock)
E2, G2, A2, B2, D3, E3 = 82.41, 98.0, 110.0, 123.47, 146.83, 164.81
E_PAD = E2 * 2

# ---------------- arrangement ----------------
# INTRO 0-3.0: downkick + crash, sparse kick, hats, pad
add(crash(1.6), 0.0, 0, 0.9)
add(kick(), 0.0)
add(pad(E_PAD, 3.6, 0.34), 0.0)
for b in range(1, 6):  # 0.5..2.5
    add(kick(), b * BEAT)
    add(hat(), b * BEAT + BEAT / 2)
for b in range(0, 12):
    add(hat(), b * BEAT * 0.5 + BEAT, pan=0.25, gain=0.5) if False else None

# 3.0-7.0: +bass 8ths on E2, snare on 2/4, open hat offbeats
add(pad(E_PAD, 4.2, 0.22), 3.0)
for i, tb in enumerate(np.arange(6.0, 14.0, 0.5)):  # beats 6..13 (3.0-7.0)
    bar_pos = (tb * BEAT) % 2.0
    add(kick(), tb * BEAT)
    if bar_pos in (0.5, 1.5):
        add(snare(), tb * BEAT)
    add(hat(open_=(bar_pos == 0.5)), tb * BEAT + BEAT / 2, pan=0.2)
    add(bass(E2, 0.42, 0.8), tb * BEAT)

# 7.0-11.0: full groove + riff stabs (E E G | E E A)
RIFF = [(E2, 0.0), (E2, 0.5), (G2, 1.0), (None, 1.5), (E2, 2.0), (E2, 2.5), (A2, 3.0), (G2, 3.5)]
for bar_start in np.arange(7.0, 11.0, 2.0):
    for root, off in RIFF:
        if root:
            add(powerchord(root, 0.42, 0.5), bar_start + off)
add(pad(E_PAD, 4.2, 0.2), 7.0)

# 11.0-14.0: energy - double kick 16th pickup at bar ends
for bar_start in np.arange(11.0, 13.0, 2.0):
    for root, off in RIFF:
        if root:
            add(powerchord(root, 0.4, 0.5), bar_start + off)
    for k16 in np.arange(1.5, 2.0, 0.125):
        add(kick(dur=0.1), bar_start + k16, gain=0.55)
for bar_start in np.arange(13.0, 14.0, 2.0):
    pass
for tb in np.arange(22.0, 28.0, 0.5):  # 11.0-14.0
    bar_pos = (tb * BEAT) % 2.0
    add(kick(), tb * BEAT)
    if bar_pos in (0.5, 1.5):
        add(snare(), tb * BEAT)
    add(hat(), tb * BEAT + BEAT / 2, pan=0.2)
    add(bass(E2 if (tb * BEAT) % 2.0 < 1.0 else G2, 0.4, 0.75), tb * BEAT)

# 14.0-17.0: strip - kick/hat/bass only (voice leads)
for tb in np.arange(28.0, 34.0, 0.5):
    bar_pos = (tb * BEAT) % 2.0
    add(kick(dur=0.12), tb * BEAT, gain=0.8)
    add(hat(), tb * BEAT + BEAT / 2, pan=0.2, gain=0.4)
    add(bass(A2 if (tb * BEAT) % 4.0 >= 2.0 else E2, 0.42, 0.65), tb * BEAT)

# 17.0-20.0: LIFT full groove + crash accents + riff octave up
add(crash(1.4), 17.0, 0, 1.0)
for bar_start in np.arange(17.0, 19.0, 2.0):
    for root, off in RIFF:
        if root:
            add(powerchord(root * 2, 0.4, 0.42), bar_start + off)
for tb in np.arange(34.0, 40.0, 0.5):
    bar_pos = (tb * BEAT) % 2.0
    add(kick(), tb * BEAT)
    if bar_pos in (0.5, 1.5):
        add(snare(), tb * BEAT)
    add(hat(open_=(bar_pos == 0.5)), tb * BEAT + BEAT / 2, pan=0.2)
    add(bass(E2, 0.4, 0.8), tb * BEAT)

# 20.0-23.0: CTA groove, hats lighten
for tb in np.arange(40.0, 46.0, 0.5):
    bar_pos = (tb * BEAT) % 2.0
    add(kick(), tb * BEAT)
    if bar_pos in (0.5, 1.5):
        add(snare(), tb * BEAT)
    add(hat(), tb * BEAT + BEAT / 2, pan=0.2, gain=0.4)
    add(bass(E2, 0.4, 0.7), tb * BEAT)

# 23.0-26.5: outro pad + sparse kick tails
add(pad(E_PAD, 3.6, 0.4), 23.0)
for tb in np.arange(46.0, 50.0, 1.0):
    add(kick(), tb * BEAT, gain=0.7)
add(crash(2.2), 23.0, 0, 0.7)

# kick sidechain pump on pad-heavy bus: subtle global dip at each kick
env = np.ones(N)
for ks in np.arange(0, TOTAL, 0.5):
    i0 = int(ks * SR); i1 = min(N, i0 + int(0.22 * SR))
    env[i0:i1] = np.minimum(env[i0:i1], np.linspace(0.72, 1.0, i1 - i0))
L *= env; R *= env

# normalize to -6 dBFS peak headroom
peak = max(np.abs(L).max(), np.abs(R).max())
g = (10 ** (-6 / 20)) / peak
L *= g; R *= g

out = ROOT = Path("/home/z/my-project/cartest/docs/reels/missions/20261230-bike-city-invitation/work/music")
out.mkdir(parents=True, exist_ok=True)
wavp = out / "groove_120bpm.wav"
ww = wave.open(str(wavp), "wb")
ww.setnchannels(2); ww.setsampwidth(2); ww.setframerate(SR)
inter = np.empty(N * 2, dtype=np.int16)
inter[0::2] = (np.clip(L, -1, 1) * 32767).astype(np.int16)
inter[1::2] = (np.clip(R, -1, 1) * 32767).astype(np.int16)
ww.writeframes(inter.tobytes()); ww.close()

beatmap = {
    "bpm": BPM, "beat_s": BEAT, "total_s": TOTAL,
    "grid": "analytic (synthesized): beats at k*0.5s, bars at k*2.0s",
    "accents": [0.0, 3.0, 7.0, 11.0, 14.0, 17.0, 20.0, 23.0],
    "structure": {"intro": [0, 3.0], "bass_in": [3.0, 7.0], "full_groove_riff": [7.0, 11.0],
                  "energy_doublekick": [11.0, 14.0], "strip_voice": [14.0, 17.0],
                  "lift": [17.0, 20.0], "cta": [20.0, 23.0], "outro": [23.0, 26.5]},
}
(out / "beatmap.json").write_text(json.dumps(beatmap, indent=1))
print("music written:", wavp, wavp.stat().st_size, "bytes")

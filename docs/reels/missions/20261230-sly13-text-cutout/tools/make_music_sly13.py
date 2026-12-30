#!/usr/bin/env python3
"""make_music_sly13.py — ORIGINAL synthesized industrial/glitch track, 26s, 120 BPM.

Rights: composed programmatically by this script (no samples, no copyrighted
material) -> clean provenance for the SLY13 reel. Beat = 0.5s; every act
boundary (3/6/10/16/20/23/26s) lands exactly ON the grid.

Arrangement map (beats, 52 total):
  0-6    (0-3s)   dark sub drone + dry ticks + grain noise bed  [intrigue]
  6-12   (3-6s)   kick 4otf starts beat 6, hats 8ths, bass pulse [partial]
  12-20  (6-10s)  clap on 2&4, glitch stabs, bass 8th pattern    [midpoint]
  20-32  (10-16s) driving groove + 16th ticks + riser 28-32     [explanation]
  32-40  (16-20s) ACCENT hit at 32 (crash+boom), full energy    [reveal]
  40-46  (20-23s) impact at 40, groove strips to kick+bass      [CTA]
  46-52  (23-26s) TONAL SHIFT: everything drops, dry kick, sparse
                  blips, tag at 50, tape-stop 51.2-52            [aftercredits]
"""
import numpy as np
import wave
import hashlib
import os

SR = 48000
BPM = 120.0
BEAT = 60.0 / BPM          # 0.5 s
TOTAL = 26.0
N = int(TOTAL * SR)
t = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)

rng = np.random.default_rng(13)   # deterministic


def b2s(b): return b * BEAT


def seg(n):  # time axis of an element
    return np.arange(n) / SR


def add(sig, at_s, gain=1.0, pan=0.0):
    i0 = int(at_s * SR)
    n = min(len(sig), N - i0)
    if n <= 0:
        return
    gl = gain * (1.0 - max(0.0, pan))
    gr = gain * (1.0 + min(0.0, pan))
    L[i0:i0 + n] += sig[:n] * gl
    R[i0:i0 + n] += sig[:n] * gr


def kick(dur=0.32, f0=150, f1=44):
    tt = seg(int(dur * SR))
    fr = f0 * np.exp(-tt * 18) + f1
    ph = 2 * np.pi * np.cumsum(fr) / SR
    body = np.sin(ph) * np.exp(-tt * 11)
    click = rng.normal(0, 0.4, len(tt)) * np.exp(-tt * 400)
    return np.tanh((body + click) * 2.2) * 0.9


def snare(dur=0.22):
    tt = seg(int(dur * SR))
    nz = rng.normal(0, 1, len(tt))
    nz_hp = np.diff(nz, prepend=0)
    tone = 0.5 * np.sin(2 * np.pi * 185 * tt) * np.exp(-tt * 30)
    return np.tanh((0.8 * nz_hp * np.exp(-tt * 26) + tone)) * 0.6


def hat(dur=0.06, open_=False):
    d = 0.28 if open_ else dur
    tt = seg(int(d * SR))
    nz = rng.normal(0, 1, len(tt))
    nz_hp = np.diff(nz, prepend=0)
    nz_hp = np.diff(nz_hp, prepend=0)  # 2nd diff ~ metallic
    env = np.exp(-tt * (14 if open_ else 90))
    return np.tanh(nz_hp * 3) * env * 0.35


def bass_note(freq, dur, decay=6.0):
    tt = seg(int(dur * SR))
    saw = 2 * ((freq * tt) % 1) - 1
    sq = np.sign(np.sin(2 * np.pi * freq * tt))
    x = 0.6 * saw + 0.4 * sq
    x = np.tanh(x * 2.5)                       # distortion
    env = (1 - np.exp(-tt * 200)) * np.exp(-tt * decay)
    a = 0.12
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y * env


def drone(freq=55.0, dur=TOTAL):
    tt = seg(int(dur * SR))
    x = (np.sin(2 * np.pi * freq * tt) * 0.5
         + np.sin(2 * np.pi * freq * 1.007 * tt) * 0.35
         + np.sin(2 * np.pi * freq * 0.5 * tt) * 0.3)
    slow = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * tt + 1.2)
    return np.tanh(x * 1.6) * slow


def blip(freq=880, dur=0.09):
    tt = seg(int(dur * SR))
    x = np.sign(np.sin(2 * np.pi * freq * tt)) * np.exp(-tt * 40)
    return x * 0.4


def crash(dur=1.6):
    tt = seg(int(dur * SR))
    nz = rng.normal(0, 1, len(tt))
    nz = np.diff(nz, prepend=0)
    return np.tanh(nz * 2) * np.exp(-tt * 3.2) * 0.5


def riser(dur):
    tt = seg(int(dur * SR))
    nz = rng.normal(0, 1, len(tt))
    nz = np.diff(nz, prepend=0)
    env = (tt / dur) ** 2.2
    tone = np.sin(2 * np.pi * (200 + 900 * tt / dur) * tt)
    return (np.tanh(nz * 1.5) * 0.5 + tone * 0.25) * env * 0.5


def boom(dur=1.2, f=46):
    tt = seg(int(dur * SR))
    fr = f * np.exp(-tt * 4) + 30
    ph = 2 * np.pi * np.cumsum(fr) / SR
    return np.sin(ph) * np.exp(-tt * 2.6) * 0.95


def tapstop(dur=0.8):
    """tape-stop tail: pitch-dropping boom"""
    tt = seg(int(dur * SR))
    fr = 220 * np.exp(-tt * 5)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    return np.sin(ph) * (1 - tt / dur) * 0.5


# ── arrangement ────────────────────────────────────────────────────
add(drone(55, TOTAL), 0, gain=0.16)                    # bed drone all along
add(riser(2.0), b2s(0), gain=0.25)                     # opening hiss rise

for b in range(6, 46):                                 # kick 4otf 3s..22.5s
    add(kick(), b2s(b), gain=0.9 if b >= 32 else 0.8)
# aftercredits dry kicks
add(kick(f0=120, f1=40), b2s(46), gain=0.85)
add(kick(f0=120, f1=40), b2s(48.5), gain=0.5)

# bass pulse pattern (8ths) from beat 6
pat = [1, 0, 0.7, 0, 1, 0, 0.7, 0.5]
for b in range(6, 40):
    g = pat[b % 8]
    if g:
        duck = 0.45 if (b % 2 == 0) else 1.0           # sidechain-ish
        add(bass_note(55 if (b // 8) % 2 == 0 else 61.74, 0.42, decay=5),
            b2s(b), gain=0.30 * g * duck)

# hats: 8ths from beat 12; open hat on offbeat from 32; 16th ticks from 24
for b in range(12, 46):
    add(hat(open_=(b % 2 == 1 and b >= 32)), b2s(b), gain=0.5)
for b in range(24, 40):
    add(hat(0.035), b2s(b + 0.5), gain=0.3)

# clap on beats 2&4 of each bar from beat 12 to 45
for b in range(12, 45):
    if b % 4 in (1, 3):
        add(snare(), b2s(b), gain=0.55)

# glitch blips deterministic pseudo-pattern from 12
for b in range(12, 40):
    r = rng.random()
    if r < 0.22:
        add(blip(660 + 220 * int(r * 30) % 3, 0.07), b2s(b + 0.25), gain=0.28, pan=(r - 0.5))

# snare roll into reveal (beats 30.5..32) and into CTA (38.5..40)
for start in (30.5, 38.5):
    k = 0
    b = start
    while b < (32 if start == 30.5 else 40):
        add(snare(0.1), b2s(b), gain=0.2 + 0.03 * k)
        b += 0.25; k += 1

# risers into accents
add(riser(2.0), b2s(30), gain=0.5)
add(riser(1.5), b2s(38.5), gain=0.4)

# accents
add(crash(), b2s(32), gain=0.9); add(boom(), b2s(32), gain=1.0)
add(boom(0.9, 52), b2s(40), gain=0.9); add(crash(1.0), b2s(40), gain=0.5)
# aftercredits tonal shift
add(boom(1.1, 42), b2s(46), gain=0.9)
add(blip(520, 0.1), b2s(47.5), gain=0.3)               # «А ЭТОТ РИЛС?»
add(blip(390, 0.14), b2s(48.5), gain=0.3)
add(boom(1.4, 50), b2s(50), gain=1.0)                  # «СОБРАН НАШИМ AI-ПАЙПЛАЙНОМ.»
add(crash(0.8), b2s(50), gain=0.4)
add(blip(880, 0.07), b2s(51), gain=0.25)
add(tapstop(0.8), b2s(51.2), gain=0.6)

# grain noise bed (subtle, lo-fi industrial)
bed = rng.normal(0, 1, N)
bed = np.convolve(bed, np.ones(6) / 6, mode="same")
bed *= 0.012 * (1 + 0.5 * np.sin(2 * np.pi * 0.07 * t))
L += bed; R += np.roll(bed, 377)

# ── master: soft clip + normalize ──────────────────────────────
mix = np.stack([L, R])
mix = np.tanh(mix * 1.25)
peak = np.abs(mix).max()
mix = mix / peak * 0.92
pcm = (mix.T * 32767).astype(np.int16)

os.makedirs("work/sly13", exist_ok=True)
out = "work/sly13/music_sly13.wav"
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())

h = hashlib.sha256(open(out, "rb").read()).hexdigest()
rms = float(np.sqrt((mix ** 2).mean()))
print(f"music: {out}  {TOTAL}s  peak={peak:.3f}  rms_post={rms:.3f}")
print(f"sha256={h}")
print(f"beat_grid: BPM={BPM} beat={BEAT}s act_bounds_s={[3,6,10,16,20,23,26]} all_on_beats=True")

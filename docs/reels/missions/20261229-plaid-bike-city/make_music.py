#!/usr/bin/env python3
"""make_music.py — PLAID original soundtrack composer (mission 20261229-plaid-bike-city).

Contract point 5 (EXECUTION.md): new licensed music, one primary + one backup,
record source/license/track ID/BPM/onsets/climax/rationale. No recycled track.

Decision: ORIGINAL composition synthesized in-repo. We hold all rights
(cleanest possible license), it is deterministic, reproducible from this file,
and beat-locked to the mission shot grid by construction:

  BPM 120 -> beat = 0.5 s = 15 frames @30fps.
  Shot boundaries (frames): 0,90,210,330,480,540,600,660,780
                     (beats): 0, 6,14,22,32,36,40,44,52  — every cut on a beat.

Tracks:
  A26  primary master  (26.0 s, 780 f)  — hook/city/poster/portal/climax/end
  A15  primary 15s cutdown variant (15.0 s, 450 f) — hook/city/poster/climax/outro
  A6a  primary 6s hook-A  (6.0 s, 180 f) — hook+city+resolve
  A6b  primary 6s hook-B  (6.0 s, 180 f) — build+climax+riff
  B26  BACKUP arrangement (26.0 s, 780 f) — stripped "rehearsal" alternate

All renders: 48 kHz stereo WAV -> ffmpeg loudnorm I=-14 TP=-1.5 LRA=11 -> aac-ready.
Measured (not just designed) onsets/climax recorded in music-report.json
via the rock-poster beat_map method (spectral flux + autocorr BPM, numpy only).
"""
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy import signal as sps

HERE = Path(__file__).resolve().parent
OUT = HERE / "build" / "music"
SR = 48000
BPM = 120.0
BEAT = 60.0 / BPM          # 0.5 s
FPS = 30


# --------------------------------------------------------------- primitives
def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def env_ar(n, a, r, hold=1.0):
    """attack/release envelope, length n samples, hold level 0..1."""
    e = np.full(n, hold, dtype=np.float64)
    na = max(1, int(a * SR))
    nr = max(1, int(r * SR))
    na = min(na, n)
    nr = min(nr, n)
    e[:na] = np.linspace(0, hold, na)
    e[n - nr:] *= np.linspace(1, 0, nr)
    return e


def saw(f, dur, detune=0.0):
    t = t_axis(dur)
    ph = 2 * np.pi * (f + detune) * t
    return 2 * (ph / (2 * np.pi) % 1.0) - 1.0


def sqr(f, dur, duty=0.5):
    t = t_axis(dur)
    return np.where((f * t) % 1.0 < duty, 1.0, -1.0)


def sine(f, dur):
    return np.sin(2 * np.pi * f * t_axis(dur))


def drive(x, amount):
    return np.tanh(x * amount) / np.tanh(amount)


def lowpass(x, fc, order=2):
    b, a = sps.butter(order, fc / (SR / 2), "low")
    return sps.lfilter(b, a, x)


def highpass(x, fc, order=2):
    b, a = sps.butter(order, fc / (SR / 2), "high")
    return sps.lfilter(b, a, x)


def bandpass(x, lo, hi):
    return highpass(lowpass(x, hi), lo)


def delay_taps(x, time_s, taps, gain):
    """simple multi-tap feedback delay, offline."""
    out = x.copy()
    d = int(time_s * SR)
    for i in range(1, taps + 1):
        g = gain ** i
        shift = d * i
        if shift >= len(out):
            break
        out[shift:] += x[: len(out) - shift] * g
    return out


class Song:
    """stereo track bus with beat-positioned events"""

    def __init__(self, total_s):
        self.n = int(total_s * SR)
        self.bus = {k: np.zeros(self.n) for k in
                    ("kick", "snare", "hat", "crash", "bass",
                     "gtr_l", "gtr_r", "lead", "fx", "sub")}

    def put(self, name, start_s, wav, gain=1.0):
        i0 = int(start_s * SR)
        if i0 >= self.n:
            return
        seg = wav[: self.n - i0] * gain
        self.bus[name][i0: i0 + len(seg)] += seg

    def render(self, seed_tag=""):
        rng = np.random.default_rng(20261229)
        noise = lambda dur: rng.standard_normal(int(dur * SR))
        # --- drum synthesis -------------------------------------------------
        def kick(dur=0.30):
            t = t_axis(dur)
            f = 130 * np.exp(-t * 18) + 44
            x = np.sin(2 * np.pi * np.cumsum(f) / SR)
            x += 0.4 * highpass(noise(dur), 2000) * np.exp(-t * 90)
            return lowpass(drive(x, 2.5), 3800) * env_ar(len(x), 0.001, 0.10)

        def snare(dur=0.22, tone=185):
            t = t_axis(dur)
            n = bandpass(noise(dur), 900, 9500) * np.exp(-t * 26)
            b = sine(tone, dur) * np.exp(-t * 34) * 0.7
            return (n + b) * env_ar(len(n), 0.001, 0.06)

        def hat(dur=0.055, open_=False):
            t = t_axis(dur)
            x = highpass(noise(dur), 7500) * np.exp(-t * (28 if open_ else 95))
            return x * env_ar(len(x), 0.0005, 0.01)

        def crash(dur=1.6, bright=1.0):
            t = t_axis(dur)
            x = bandpass(noise(dur), 2500, 15000) * np.exp(-t * (1.6 / bright))
            return x * env_ar(len(x), 0.002, 0.6)

        def rev_swell(dur=0.9):
            """reverse-swell crash into a downbeat."""
            t = t_axis(dur)
            x = bandpass(noise(dur), 1200, 12000) * (t / dur) ** 2.4
            return lowpass(x, 9000) * env_ar(len(x), 0.2, 0.01)

        # --- tonal synthesis ------------------------------------------------
        GTR_DRIVE = 5.0
        root_freq = {"E": 41.20, "G": 49.00, "A": 55.00, "C": 65.41, "D": 73.42, "B": 61.74}

        def power_chord(root, dur, oct_up=1.0):
            """root+5th power chord through distortion -> rock guitar."""
            f = root_freq[root] * 2 * oct_up          # E2 register
            x = (saw(f, dur, +0.4) + saw(f, dur, -0.4)
                 + 0.8 * saw(f * 1.5, dur) + 0.3 * sqr(f * 2, dur, 0.3))
            x = lowpass(drive(x, GTR_DRIVE), 2800)
            x = highpass(x, 70)
            return x * env_ar(len(x), 0.004, min(0.12, dur * 0.3), 0.85)

        def chug(root, dur):
            """palm-mute style short chug."""
            f = root_freq[root] * 2
            x = saw(f, dur) + 0.5 * sqr(f, dur, 0.35)
            x = lowpass(drive(x, GTR_DRIVE * 1.2), 1600)
            return x * env_ar(len(x), 0.002, 0.05)

        def bass_note(root, dur, oct_down=True):
            f = root_freq[root] * (1 if oct_down else 2)
            x = saw(f, dur) + 0.6 * sqr(f, dur, 0.4)
            x = lowpass(drive(x, 1.6), 330)
            return x * env_ar(len(x), 0.003, 0.06, 0.9)

        def lead_note(root, dur, oct_up=4.0):
            f = root_freq[root] * oct_up / 2
            vib = 1 + 0.006 * np.sin(2 * np.pi * 5.5 * t_axis(dur))
            x = saw(f, dur) * vib + 0.4 * sqr(f * 1.005, dur, 0.4)
            x = lowpass(drive(x, 1.8), 3600)
            return x * env_ar(len(x), 0.01, 0.10, 0.8)

        def pluck(freq, dur=0.9):
            x = (saw(freq, dur) + 0.5 * sine(freq * 2, dur)) * np.exp(-t_axis(dur) * 3.2)
            return lowpass(x, 2400) * env_ar(len(x), 0.002, 0.4, 0.7)

        def riser(dur):
            t = t_axis(dur)
            f = 80 * 2 ** (t / dur * 2.6)             # 80 -> ~480 Hz sweep
            x = saw(np.mean(f), dur)                  # placeholder replaced below
            ph = 2 * np.pi * np.cumsum(f) / SR
            x = 1.6 * (ph / (2 * np.pi) % 1.0) - 0.8
            n = highpass(noise(dur), 900) * (t / dur) ** 1.8
            return (0.5 * lowpass(drive(x, 3), 2400) + 0.9 * n) * (t / dur) ** 1.4

        def drone(root, dur):
            f = root_freq[root]
            x = saw(f, dur) + saw(f * 1.008, dur)
            x = lowpass(drive(x, 2.2), 500)
            return x * env_ar(len(x), 0.4, 0.5, 0.8)

        def sub(root, dur):
            x = sine(root_freq[root] / 2, dur) * env_ar(len(x := t_axis(dur)), 0.3, 0.9, 0.85)
            return x

        return dict(kick=kick, snare=snare, hat=hat, crash=crash,
                    rev_swell=rev_swell, power_chord=power_chord, chug=chug,
                    bass_note=bass_note, lead_note=lead_note, pluck=pluck,
                    riser=riser, drone=drone, sub=sub, noise=noise)


# --------------------------------------------------------------- arrangers
def b2s(beat):
    return beat * BEAT


def add_section(song, ins, plan, backup=False):
    """plan = list of (beat, kind, args...) events; kind maps to bus+synth."""
    noise = ins["noise"]
    for ev in plan:
        beat = ev[0]
        kind = ev[1]
        s = b2s(beat)
        if kind == "k":
            song.put("kick", s, ins["kick"]())
        elif kind == "ks":
            song.put("kick", s, ins["kick"](0.22) * 0.8)
        elif kind == "sn":
            song.put("snare", s, ins["snare"]())
        elif kind == "snq":
            song.put("snare", s, ins["snare"](0.12, 200) * 0.45)
        elif kind == "fill":
            for j, dt in enumerate((0.0, 0.08, 0.16, 0.22, 0.28)):
                song.put("snare", s + dt, ins["snare"](0.10, 200) * (0.5 + 0.12 * j))
        elif kind == "h":
            song.put("hat", s, ins["hat"]() * 0.5)
        elif kind == "ho":
            song.put("hat", s, ins["hat"](0.28, True) * 0.7)
        elif kind == "cr":
            song.put("crash", s, ins["crash"](1.6, 1.0) * (0.5 if backup else 0.75))
        elif kind == "crq":
            song.put("crash", s, ins["crash"](0.8, 0.7) * 0.35)
        elif kind == "swell":
            dur = ev[2]
            song.put("fx", s, ins["rev_swell"](dur) * (0.4 if backup else 0.6))
        elif kind == "chord":
            beat2, root, dur = ev[2], ev[3], ev[4]
            w = ins["power_chord"](root, b2s(dur) + 0.15,
                                   0.5 if backup else 1.0)
            song.put("gtr_l", s, w * 0.62)
            song.put("gtr_r", s, w * 0.55)
        elif kind == "chug":
            root, dur = ev[2], ev[3]
            w = ins["chug"](root, b2s(dur))
            song.put("gtr_l", s, w * 0.6)
            song.put("gtr_r", s, w * 0.5)
        elif kind == "bass":
            root, dur = ev[2], ev[3]
            song.put("bass", s, ins["bass_note"](root, b2s(dur)) * 0.9)
        elif kind == "lead":
            root, dur = ev[2], ev[3]
            w = ins["lead_note"](root, b2s(dur))
            song.put("lead", s, w * (0.0 if backup else 0.5))
        elif kind == "riser":
            dur = ev[2]
            song.put("fx", s, ins["riser"](b2s(dur)) * (0.35 if backup else 0.55))
        elif kind == "drone":
            root, dur = ev[2], ev[3]
            song.put("fx", s, ins["drone"](root, b2s(dur)) * 0.5)
        elif kind == "sub":
            root, dur = ev[2], ev[3]
            song.put("sub", s, ins["sub"](root, b2s(dur)) * 0.8)
        elif kind == "pluck":
            freq_name, = ev[2],
            freq = {"E": 82.41, "B": 123.47, "G": 98.0, "D": 146.83}[freq_name]
            w = delay_taps(ins["pluck"](freq), 0.25, 3, 0.35)
            song.put("gtr_l", s, w * 0.5)
            song.put("gtr_r", s, w * 0.42)


def hats_8ths(song, ins, b0, b1, gain=0.5, backup=False):
    step = 1.0 if backup else 0.5
    b = b0
    while b < b1 - 1e-6:
        song.put("hat", b2s(b), ins["hat"]() * gain)
        b += step


# --------------------------------------------------------------- songs
def song_A26(ins, backup=False):
    s = Song(26.0)
    plan = []
    # ---- HOOK 0-6 : instant attitude, sparse tension ----------------------
    plan += [(0, "cr"), (0, "k"), (2, "k"), (4, "k")]
    plan += [(0, "chug", "E", 0.4), (0.5, "chug", "E", 0.2),
             (2, "chug", "E", 0.4), (3, "chug", "E", 0.2),
             (4, "chug", "E", 0.4), (4.5, "chug", "E", 0.2)]
    plan += [(2, "bass", "E", 2.0), (4, "lead", "E", 1.0), (4.5, "lead", "G", 0.5)]
    # ---- CITY 6-14 : groove, lateral drive --------------------------------
    for b in range(6, 14):
        plan += [(b, "k")]
    for b in (7, 9, 11, 13):
        plan += [(b, "sn")]
    plan += [(6, "chord", 6, "E", 2), (8, "chord", 8, "G", 2),
             (10, "chord", 10, "A", 2), (12, "chord", 12, "E", 2)]
    for b in range(6, 14, 2):
        plan += [(b, "bass", "E", 0.9), (b + 1, "bass", "E", 0.9)]
    plan += [(12.5, "bass", "G", 0.5), (13.5, "bass", "A", 0.5)]
    plan += [(10, "lead", "G", 1.0), (11, "lead", "A", 1.0),
             (12, "lead", "G", 1.0), (13, "lead", "E", 1.0)]
    # ---- POSTER 14-22 : STOP (rupture @ 7.0s) -> cold drone -> build ------
    plan += [(14, "snq"), (14.35, "ho")]          # hard stop texture, near-gap
    plan += [(14.7, "sn"), (14.7, "drone", "E", 6.3)]
    plan += [(16, "ks"), (18, "ks"), (20, "ks")]
    plan += [(20, "fill")]
    plan += [(21.6, "riser", 0.4)]
    # ---- PORTAL 22-32 : riser section 11->16s, climax @ 16.0s -------------
    for b in range(23, 32, 2):
        plan += [(b, "ks")]
    for b in range(22, 32):
        plan += [(b, "bass", "E", 0.45)]
    plan += [(22, "chord", 22, "E", 3.5), (26, "chord", 26, "G", 3.5)]
    plan += [(22, "riser", 3.6), (29.4, "swell", 0.6)]
    for b in (28, 28.5, 29, 29.5, 30, 30.25, 30.5, 30.75, 31, 31.125, 31.25, 31.375):
        plan += [(b, "snq")]
    plan += [(29, "lead", "B", 1.5), (30.5, "lead", "A", 1.5)]
    # ---- CLIMAX RIFF 32-44 : one slam per word (16/18/20 s) ---------------
    for w in (32, 36, 40):
        plan += [(w, "cr"), (w, "k"), (w, "chord", w, "E" if w == 32 else ("G" if w == 36 else "A"), 1.6),
                 (w, "bass", "E" if w == 32 else ("G" if w == 36 else "A"), 1.8),
                 (w, "lead", "E" if w == 32 else ("G" if w == 36 else "A"), 1.6)]
    for b in range(32, 44):
        plan += [(b, "k")]
    for b in (33, 35, 37, 39, 41, 43):
        plan += [(b, "sn")]
    for b in (34, 38, 42):
        plan += [(b, "fill")]
    plan += [(34, "chord", 34, "E", 1.5), (38, "chord", 38, "G", 1.5),
             (42, "chord", 42, "C", 1.2)]
    for b in range(32, 44):
        plan += [(b, "bass", "E" if b < 36 else ("G" if b < 40 else "A"), 0.45)]
    # ---- END 44-52 : quiet resolve ----------------------------------------
    plan += [(44, "crq"), (44, "sub", "E", 4.0)]
    arp = ["E", "B", "E", "G", "B", "G", "E", "B"]
    for i, note in enumerate(arp[:7]):
        plan += [(44 + i, "pluck", note)]
    plan += [(50, "pluck", "E")]
    plan += [(46, "ks"), (48, "ks")]
    add_section(s, ins, plan, backup)
    hats_8ths(s, ins, 6, 14, 0.5, backup)
    hats_8ths(s, ins, 32, 44, 0.65, backup)
    for b in range(23, 32):
        s.put("hat", b2s(b), ins["hat"]() * (0.25 + 0.05 * (b - 22) / 2))
    return s


def song_A15(ins, backup=False):
    """15s cutdown: hook + city + poster(stop) + CLIMAX@11.0 + riff + outro."""
    s = Song(15.0)
    a = song_A26_events_prefix()   # 0-22 beats reused (hook/city/poster)
    add_section(s, ins, a, backup)
    plan = []
    for w in (22, 26):
        plan += [(w, "cr"), (w, "k"), (w, "chord", w, "E" if w == 22 else "G", 1.4),
                 (w, "bass", "E" if w == 22 else "G", 1.6),
                 (w, "lead", "E" if w == 22 else "G", 1.4)]
    for b in range(22, 26):
        plan += [(b, "k")]
    for b in (23, 25):
        plan += [(b, "sn")]
    plan += [(24, "fill"), (26, "chord", 26, "A", 1.0), (26, "sub", "E", 4.0)]
    for b in range(22, 26):
        plan += [(b, "bass", "E" if b < 24 else "G", 0.45)]
    plan += [(23, "crq"), (25, "chug", "G", 0.4), (23.5, "chug", "E", 0.4)]
    arp = ["E", "B", "G", "B", "E"]
    for i, note in enumerate(arp):
        plan += [(26.5 + i * 0.7, "pluck", note)]
    add_section(s, ins, plan, backup)
    hats_8ths(s, ins, 6, 14, 0.5, backup)
    hats_8ths(s, ins, 22, 26, 0.65, backup)
    return s


def song_A26_events_prefix():
    """hook+city+poster events (beats 0..22) extracted verbatim from A26."""
    plan = []
    plan += [(0, "cr"), (0, "k"), (2, "k"), (4, "k")]
    plan += [(0, "chug", "E", 0.4), (0.5, "chug", "E", 0.2),
             (2, "chug", "E", 0.4), (3, "chug", "E", 0.2),
             (4, "chug", "E", 0.4), (4.5, "chug", "E", 0.2)]
    plan += [(2, "bass", "E", 2.0), (4, "lead", "E", 1.0), (4.5, "lead", "G", 0.5)]
    for b in range(6, 14):
        plan += [(b, "k")]
    for b in (7, 9, 11, 13):
        plan += [(b, "sn")]
    plan += [(6, "chord", 6, "E", 2), (8, "chord", 8, "G", 2),
             (10, "chord", 10, "A", 2), (12, "chord", 12, "E", 2)]
    for b in range(6, 14, 2):
        plan += [(b, "bass", "E", 0.9), (b + 1, "bass", "E", 0.9)]
    plan += [(12.5, "bass", "G", 0.5), (13.5, "bass", "A", 0.5)]
    plan += [(10, "lead", "G", 1.0), (11, "lead", "A", 1.0),
             (12, "lead", "G", 1.0), (13, "lead", "E", 1.0)]
    plan += [(14, "snq"), (14.35, "ho")]
    plan += [(14.7, "sn"), (14.7, "drone", "E", 6.3)]
    plan += [(16, "ks"), (18, "ks"), (20, "ks")]
    plan += [(20, "fill")]
    plan += [(21.6, "riser", 0.4)]
    return plan


def song_A6a(ins, backup=False):
    """6s hook-A: hook (0-3) + city condensed (3-6) + resolve."""
    s = Song(6.0)
    plan = [(0, "cr"), (0, "k"), (2, "k"), (4, "k"), (4, "chord", 4, "E", 1.4)]
    plan += [(0, "chug", "E", 0.4), (0.5, "chug", "E", 0.2), (2, "chug", "E", 0.4)]
    plan += [(1, "bass", "E", 1.8), (3, "bass", "E", 0.9), (4, "bass", "A", 0.9)]
    for b in range(3, 6):
        plan += [(b, "k")]
    plan += [(4, "sn")]
    plan += [(4.5, "lead", "A", 1.2), (5.5, "chord", 5.5, "E", 0.8),
             (5.5, "sub", "E", 0.6), (5.5, "crq"), (5.5, "k")]
    add_section(s, ins, plan, backup)
    hats_8ths(s, ins, 3, 6, 0.5, backup)
    return s


def song_A6b(ins, backup=False):
    """6s hook-B: fast build (0-4) + CLIMAX @4.0 + riff + tail."""
    s = Song(6.0)
    plan = [(0, "drone", "E", 3.8), (0.5, "ks"), (1.5, "ks"), (2.5, "ks"),
            (0.2, "riser", 3.6), (3.2, "swell", 0.7)]
    for b in (2.5, 3, 3.25, 3.5, 3.75):
        plan += [(b, "snq")]
    plan += [(4, "cr"), (4, "k"), (4, "chord", 4, "E", 1.6),
             (4, "bass", "E", 1.8), (4, "lead", "E", 1.6)]
    plan += [(5, "sn"), (5, "fill"), (5.5, "chord", 5.5, "G", 0.6),
             (5.5, "sub", "E", 0.5)]
    plan += [(4.5, "bass", "E", 0.45), (5, "bass", "G", 0.45), (4.5, "crq")]
    add_section(s, ins, plan, backup)
    return s


def song_B26(ins):
    """BACKUP arrangement: stripped 'rehearsal room' alternate, same grid."""
    s = Song(26.0)
    plan = [(0, "k"), (0, "chug", "E", 0.5), (2, "k"), (2, "chug", "E", 0.5),
            (4, "k"), (4, "chug", "E", 0.5), (4.5, "chug", "E", 0.25)]
    for b in range(6, 14):
        plan += [(b, "k")]
    for b in (7, 9, 11, 13):
        plan += [(b, "sn")]
    for b in range(6, 14, 2):
        plan += [(b, "chug", "E" if b < 10 else "A", 0.9)]
    for b in range(6, 14, 2):
        plan += [(b, "bass", "E", 0.9), (b + 1, "bass", "E", 0.9)]
    plan += [(14, "snq"), (14.7, "sn"), (14.7, "drone", "E", 6.3)]
    plan += [(16, "ks"), (18, "ks"), (20, "ks"), (20, "fill")]
    plan += [(22, "riser", 3.6)]
    for b in range(23, 32, 2):
        plan += [(b, "ks")]
    for b in range(22, 32):
        plan += [(b, "bass", "E", 0.45)]
    for w in (32, 36, 40):
        plan += [(w, "cr"), (w, "k"), (w, "chug", "E" if w == 32 else ("G" if w == 36 else "A"), 0.8),
                 (w, "bass", "E" if w == 32 else ("G" if w == 36 else "A"), 1.8)]
    for b in range(32, 44):
        plan += [(b, "k")]
    for b in (33, 35, 37, 39, 41, 43):
        plan += [(b, "sn")]
    plan += [(44, "sub", "E", 4.0), (44, "crq")]
    for i, note in enumerate(["E", "G", "B", "E"]):
        plan += [(44 + i, "pluck", note)]
    add_section(s, ins, plan, backup=True)
    hats_8ths(s, ins, 6, 14, 0.35, backup=True)
    hats_8ths(s, ins, 32, 44, 0.4, backup=True)
    return s


# --------------------------------------------------------------- mixdown
PAN = {"kick": 0.0, "snare": 0.06, "hat": -0.12, "crash": 0.10,
       "bass": 0.0, "gtr_l": -0.30, "gtr_r": 0.30, "lead": 0.0,
       "fx": 0.0, "sub": 0.0}
GAIN = {"kick": 1.0, "snare": 0.62, "hat": 0.30, "crash": 0.42,
        "bass": 0.72, "gtr_l": 0.62, "gtr_r": 0.62, "lead": 0.42,
        "fx": 0.5, "sub": 0.5}


def mixdown(song, out_wav, total_s):
    n = song.n
    L = np.zeros(n)
    R = np.zeros(n)
    for name, buf in song.bus.items():
        g = GAIN[name]
        p = PAN[name]
        gl = g * (1 - max(0, p))
        gr = g * (1 - max(0, -p))
        L += buf * gl
        R += buf * gr
    st = np.stack([L, R], axis=1)
    # gentle master glue + TP guard
    st = lowpass_stereo(st, 16500)
    peak = np.max(np.abs(st)) or 1.0
    if peak > 0.9:
        st *= 0.9 / peak
    write_wav(out_wav, st, SR)
    return peak


def lowpass_stereo(st, fc):
    b, a = sps.butter(2, fc / (SR / 2), "low")
    return np.stack([sps.lfilter(b, a, st[:, 0]), sps.lfilter(b, a, st[:, 1])], axis=1)


def write_wav(path, st, sr):
    import wave
    data = (np.clip(st, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(data.tobytes())


def loudnorm(src, dst, total_s):
    """two-pass loudnorm to I=-14 TP=-1.5 LRA=11, 48k stereo wav."""
    cmd1 = ["ffmpeg", "-nostdin", "-v", "info", "-i", str(src), "-t", f"{total_s:.3f}",
            "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"]
    r = subprocess.run(cmd1, capture_output=True, text=True)
    err = r.stderr
    js = err[err.rfind("{"): err.rfind("}") + 1]
    meta = json.loads(js)
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:"
          f"measured_I={meta['input_i']}:measured_TP={meta['input_tp']}:"
          f"measured_LRA={meta['input_lra']}:measured_thresh={meta['input_thresh']}:"
          f"offset={meta['target_offset']}:linear=true")
    cmd2 = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(src),
            "-af", af, "-ar", "48000", "-ac", "2", str(dst)]
    subprocess.run(cmd2, check=True)
    # true-peak guard after linear gain
    cmd3 = ["ffmpeg", "-nostdin", "-v", "error", "-i", str(dst),
            "-af", "alimiter=limit=0.8414:level=false", "-y", "-c:a", "pcm_s16le",
            str(dst) + ".lim.wav"]
    subprocess.run(cmd3, check=True)
    Path(str(dst) + ".lim.wav").replace(dst)
    return meta


# --------------------------------------------------------------- measurement
def measure(path):
    """rock-poster beat_map method: spectral flux onsets + autocorr BPM + climax."""
    SRm = 22050
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(path),
                          "-ac", "1", "-ar", str(SRm), "-f", "f32le", "-"],
                         capture_output=True).stdout
    x = np.frombuffer(raw, np.float32)
    n, hop = 1024, 256
    w = np.hanning(n).astype(np.float32)
    frames = 1 + (len(x) - n) // hop
    mag = np.empty((frames, n // 2 + 1), dtype=np.float32)
    for i in range(frames):
        mag[i] = np.abs(np.fft.rfft(x[i * hop: i * hop + n] * w))
    flux = np.maximum(0, np.diff(mag, axis=0)).sum(axis=1)
    flux = np.concatenate([[0], flux])
    bass = mag[:, : int(120 / (SRm / n)) + 1].sum(axis=1)
    # onset picking (greedy, min distance 0.12 s)
    thr = flux.mean() + 1.1 * flux.std()
    cand = [i for i in range(1, len(flux) - 1)
            if flux[i] > thr and flux[i] >= flux[i - 1] and flux[i] >= flux[i + 1]]
    onsets, last = [], -10
    for i in cand:
        if i - last >= 0.12 * SRm / hop:
            onsets.append(round(i * hop / SRm, 3))
            last = i
    # BPM by autocorrelation of onset envelope
    f = flux - flux.mean()
    ac = np.correlate(f, f, "full")[len(f):]
    lag_bpm = int(60 / BPM * SRm / hop)
    win = ac[lag_bpm - 6: lag_bpm + 7]
    measured_bpm = round(60.0 / ((lag_bpm - 6 + int(np.argmax(win))) * hop / SRm), 2)
    # climax = max 2s sliding energy, full-spectrum AND bass-weighted
    e = np.convolve(flux, np.ones(int(2 * SRm / hop)), "same")
    eb = np.convolve(bass, np.ones(int(2 * SRm / hop)), "same")
    climax_s = round(float(np.argmax(e)) * hop / SRm, 3)
    climax_bass_s = round(float(np.argmax(eb)) * hop / SRm, 3)
    return {"measured_bpm": measured_bpm, "onsets": onsets,
            "climax_s": climax_s,
            "climax_frame": int(round(climax_s * FPS)),
            "climax_bassweighted_s": climax_bass_s,
            "bass_peak_s": round(float(np.argmax(bass)) * hop / SRm, 3)}


TRACKS = [
    ("plaid-rock-A26", "A26 primary master", song_A26, 26.0),
    ("plaid-rock-A15", "A15 primary 15s cutdown", song_A15, 15.0),
    ("plaid-rock-A6a", "A6a primary 6s hook-A", song_A6a, 6.0),
    ("plaid-rock-A6b", "A6b primary 6s hook-B", song_A6b, 6.0),
    ("plaid-rock-B26", "B26 BACKUP arrangement", song_B26, 26.0),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    report = {
        "mission": "20261229-plaid-bike-city",
        "decision": ("original in-repo composition (this file) — no third-party "
                     "rights, no recycled track; deterministic and beat-locked "
                     "to the shot grid by construction"),
        "license": ("Original work authored for this mission by the VIP BIKE "
                    "build system (make_music.py). All rights held by the "
                    "project. No attribution required. No external URL."),
        "bpm_design": BPM,
        "beat_s": BEAT,
        "shot_beats": {"hook": 0, "city": 6, "poster": 14, "portal": 22,
                       "people": 32, "wheels": 36, "rock": 40, "end": 44},
        "designed_climax_beat": 32,
        "designed_climax_s": b2s(32),
        "designed_climax_frame": int(b2s(32) * FPS),
        "tracks": {},
        "rationale": ("original synth composition chosen over external download: "
                      "incompetech/FMA direct MP3 endpoints unreachable from the "
                      "build environment (catalog pages are JS-driven), and an "
                      "unverifiable download would be a worse license risk than "
                      "an original work we licensor ourselves. Rupture STOP "
                      "designed at 7.0s, one crash per word at 16/18/20s, "
                      "quiet resolve 22-26s.")
    }
    inst_bank = Song(1).render()
    for tid, label, fn, total in TRACKS:
        raw = OUT / f"{tid}-raw.wav"
        fin = OUT / f"{tid}.wav"
        song = fn(inst_bank, backup=(tid == "plaid-rock-B26")) if tid != "plaid-rock-B26" else song_B26(inst_bank)
        peak = mixdown(song, raw, total)
        meta = loudnorm(raw, fin, total)
        m = measure(fin)
        # ebur128 verification
        r = subprocess.run(["ffmpeg", "-nostdin", "-v", "info", "-i", str(fin),
                            "-af", "ebur128=framelog=verbose:peak=true",
                            "-f", "null", "-"],
                           capture_output=True, text=True).stderr
        il = tp = None
        in_tp = False
        for ln in r.splitlines():
            if "True peak" in ln:
                in_tp = True
            if in_tp and "Peak:" in ln:
                tp = ln.split("Peak:")[1].split("dBFS")[0].strip()
                in_tp = False
            if ln.strip().startswith("I:") and "LUFS" in ln:
                il = ln.split("I:")[1].split("LUFS")[0].strip()
        report["tracks"][tid] = {
            "label": label, "wav": f"build/music/{tid}.wav", "duration_s": total,
            "frames": int(total * FPS), "raw_peak": round(peak, 4),
            "loudnorm_input_i": meta["input_i"],
            "measured_I_LUFS": il, "measured_truepeak_dBFS": tp,
            **m}
        raw.unlink()
        print(f"[music] {tid}: I={il} LUFS TP={tp} dBFS bpm~{m['measured_bpm']} "
              f"climax={m['climax_s']}s onsets={len(m['onsets'])}")
    (HERE / "music-report.json").write_text(json.dumps(report, indent=2))
    print("[music] report -> music-report.json")


if __name__ == "__main__":
    main()

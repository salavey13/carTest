#!/usr/bin/env python3
"""reel-from-scrolls: синт epic-trailer BGM («BUM BUM BUM tra ta ta TA TA shigy shigy LA LA»).

Использование:
  python3 -I epic_music.py --out music.wav --total 41.3 \
      --hook 10.4 --drive 12.0 --final 36.3

Структура привязана к «4-й стене» (см. docs/reels-cookbook.md):
  0        → intro : три саб-бума (BUM BUM BUM) + тёмный дрон + райзер
  hook-0.6 → хук   : БОЛЬШОЙ импакт + суб-дроп
  drive    → шоу-офф: драйв 132 BPM — кик 4/4, клэп, «shigy»-хэты,
             стаккато-стабы «ta-ta TA TA», арпеджио «LA LA»
  final    → финал : последний импакт + мажорный свелл, затухание

Только numpy + wave, без зависимостей. 44.1kHz stereo 16-bit.
"""
import argparse, wave
import numpy as np

SR = 44100

def env(n, a=0.005, d=0.3, curve=5.0):
    """Attack-decay огибающая длиной n сэмплов."""
    t = np.linspace(0, 1, n)
    e = np.minimum(t / max(a, 1e-4), 1.0)
    e *= np.exp(-curve * np.clip((t - a) / max(1 - a, 1e-4), 0, 1))
    return e

def kick(buf, t, amp=0.9, f0=130.0, f1=38.0, dur=0.5):
    n = int(dur * SR)
    i0 = int(t * SR)
    if i0 + n > len(buf): n = len(buf) - i0
    if n <= 0: return
    tt = np.arange(n) / SR
    f = f0 * np.power(f1 / f0, np.clip(tt / dur, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    buf[i0:i0+n] += amp * env(n, 0.002, dur, 6.0) * np.sin(ph)

def boom(buf, t, amp=0.7, f=52.0, dur=1.4):
    """Саб-бум вступления — низкий и длинный."""
    n = int(dur * SR); i0 = int(t * SR)
    if i0 + n > len(buf): n = len(buf) - i0
    if n <= 0: return
    tt = np.arange(n) / SR
    buf[i0:i0+n] += amp * env(n, 0.01, dur, 3.5) * np.sin(2*np.pi*f*tt)

def impact(buf, t, amp=1.0):
    """Большой трейлерный удар: кик + шумовой краш + низкий панч."""
    kick(buf, t, amp=amp, f0=180, f1=34, dur=0.9)
    n = int(1.1 * SR); i0 = int(t * SR)
    if i0 + n > len(buf): n = len(buf) - i0
    if n <= 0: return
    noise = np.random.default_rng(int(t*1000) % 2**31).standard_normal(n)
    e = env(n, 0.001, 1.0, 7.0)
    buf[i0:i0+n] += amp * 0.45 * e * noise * (0.5 + 0.5*np.sin(2*np.pi*3000*np.arange(n)/SR))

def hat(buf, t, amp=0.16, dur=0.05):
    n = int(dur * SR); i0 = int(t * SR)
    if i0 + n > len(buf): n = len(buf) - i0
    if n <= 0: return
    noise = np.random.default_rng(int(t*7919) % 2**31).standard_normal(n)
    hp = noise - np.concatenate([[0], noise[:-1]])
    buf[i0:i0+n] += amp * env(n, 0.001, dur, 9.0) * hp

def clap(buf, t, amp=0.4):
    for k in range(3):
        n = int(0.09 * SR); i0 = int((t + k*0.012) * SR)
        if i0 + n > len(buf): break
        noise = np.random.default_rng(int(t*104729 + k) % 2**31).standard_normal(n)
        buf[i0:i0+n] += amp * (0.6**k) * env(n, 0.001, 0.09, 8.0) * noise

def stab(buf, t, freqs, amp=0.3, dur=0.16):
    """Стаккато-аккорд «ta» — пила + саб, резкий спад."""
    n = int(dur * SR); i0 = int(t * SR)
    if i0 + n > len(buf): n = len(buf) - i0
    if n <= 0: return
    tt = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        s += np.sign(np.sin(2*np.pi*f*tt)) * 0.5 + 0.5*np.sin(2*np.pi*f*tt*0.5)
    buf[i0:i0+n] += amp * env(n, 0.002, dur, 7.0) * s / max(len(freqs), 1)

def note(buf, t, f, amp=0.25, dur=0.30):
    """Арпеджио-нота «LA» — мягкий треугольник."""
    n = int(dur * SR); i0 = int(t * SR)
    if i0 + n > len(buf): n = len(buf) - i0
    if n <= 0: return
    tt = np.arange(n) / SR
    s = (np.sin(2*np.pi*f*tt) + 0.35*np.sin(2*np.pi*2*f*tt)) * env(n, 0.004, dur, 4.0)
    buf[i0:i0+n] += amp * s

def pad(buf, t, freqs, amp=0.16, dur=2.0):
    n = int(dur * SR); i0 = int(t * SR)
    if i0 + n > len(buf): n = len(buf) - i0
    if n <= 0: return
    tt = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        s += np.sin(2*np.pi*f*tt + 0.3*f) + 0.4*np.sin(2*np.pi*f*1.005*tt)
    buf[i0:i0+n] += amp * env(n, 0.3, dur, 2.0) * s / max(len(freqs), 1)

def riser(buf, t0, t1, amp=0.3):
    n = int((t1-t0) * SR); i0 = int(t0 * SR)
    if i0 + n > len(buf): n = len(buf) - i0
    if n <= 0: return
    tt = np.arange(n) / SR
    f = 200 * np.power(4.0, tt / (t1-t0))          # 200→800 Гц
    ph = 2*np.pi*np.cumsum(f)/SR
    noise = np.random.default_rng(42).standard_normal(n)
    e = (tt/(t1-t0))**2
    buf[i0:i0+n] += amp * e * (0.6*np.sin(ph) + 0.25*noise*e)

A3, C4, E4, A4, C5, E5, A5 = 220.0, 261.63, 329.63, 440.0, 523.25, 659.25, 880.0
E3, F4, G4 = 164.81, 349.23, 392.0
AM = [A3, C4, E4]; FM = [F4-120, A3, C4]; CMAJ = [C4, E4, G4]; GMAJ = [G4-110, C4, E4]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--total", type=float, required=True)
    ap.add_argument("--hook", type=float, required=True, help="момент хука (импакт)")
    ap.add_argument("--drive", type=float, default=None, help="старт драйва (шоу-офф)")
    ap.add_argument("--final", type=float, required=True, help="финальный импакт (эндкард)")
    ap.add_argument("--bpm", type=float, default=132.0)
    ap.add_argument("--gain", type=float, default=0.85)
    a = ap.parse_args()

    N = int(a.total * SR)
    buf = np.zeros(N)
    beat = 60.0 / a.bpm
    drive = a.drive if a.drive is not None else a.hook + 1.6

    # ── интро: BUM BUM BUM + дрон + райзер ────────────────────────────────
    boom(buf, 0.55, 0.62); boom(buf, 1.55, 0.55); boom(buf, 2.55, 0.6, f=48)
    pad(buf, 0.0, [A3/2, E3], 0.10, 4.0)
    riser(buf, a.hook - 1.2, a.hook + 0.05, 0.26)

    # ── лендинг: тихие тики + пульс + «LA LA», снейр-ролл перед хуком ────
    t = 4.3
    while t < a.hook - 0.2:
        hat(buf, t, 0.10); hat(buf, t + beat/2, 0.07)
        if (int((t-4.3)/beat) % 4) == 0:
            note(buf, t, A4, 0.14, 0.5); note(buf, t + beat, C5, 0.12, 0.5)
        t += beat
    tr = a.hook - 0.8
    k = 0
    while tr < a.hook - 0.03:
        hat(buf, tr, 0.10 + 0.02*k, 0.04); tr += max(beat/4 - k*0.002, 0.05); k += 1

    # ── ХУК: импакт ────────────────────────────────────────────────────────
    impact(buf, a.hook, 1.0)
    boom(buf, a.hook + 0.1, 0.5, f=40)

    # ── драйв (шоу-офф): кик 4/4, клэп 2/4, хэты, стабы, арпеджио ─────────
    bars = 0
    t = drive
    while t < a.final - 0.4:
        bar_t = t
        for b in range(4):
            bt = bar_t + b*beat
            if bt >= a.final - 0.3: break
            kick(buf, bt, 0.85)
            if b in (1, 3): clap(buf, bt, 0.34)
            hat(buf, bt + beat/2, 0.15)
            hat(buf, bt + beat/4, 0.08)
        stab(buf, bar_t + beat*0.5,  AM,  0.26)             # ta-ta TA TA
        stab(buf, bar_t + beat*0.75, AM,  0.20)
        stab(buf, bar_t + beat*2.5,  AM,  0.26)
        stab(buf, bar_t + beat*3.0,  [E4, A4], 0.20)
        prog = [AM, FM, CMAJ, GMAJ][bars % 4]
        if bars >= 2:
            note(buf, bar_t,        A4, 0.16, beat*0.9)     # LA LA
            note(buf, bar_t + beat, C5, 0.14, beat*0.9)
            note(buf, bar_t + beat*2, E5, 0.16, beat*0.9)
            note(buf, bar_t + beat*3, A5 if bars % 2 else A4, 0.14, beat*0.9)
        if bars >= 4:
            pad(buf, bar_t, prog, 0.10, beat*4)
        bars += 1
        t = bar_t + 4*beat

    # ── финал: импакт + свелл + затухание ─────────────────────────────────
    impact(buf, a.final, 0.95)
    pad(buf, a.final + 0.05, [A3, C4, E4, A4], 0.22, a.total - a.final - 0.2)
    boom(buf, a.final + 0.1, 0.5, f=44)
    note(buf, a.final + 0.4, A5, 0.18, 1.2)

    # ── мастер: мягкий лимит, фейд-аут, стерео ────────────────────────────
    buf = np.tanh(buf * a.gain * 1.4)
    fade = int(1.3 * SR)
    buf[-fade:] *= np.linspace(1, 0, fade)
    fade_in = int(0.05 * SR)
    buf[:fade_in] *= np.linspace(0, 1, fade_in)

    right = np.roll(buf, int(0.0006 * SR))                # лёгкий хаас
    st = np.stack([buf, right], axis=1)
    st = (st * 32767 * 0.92).astype(np.int16)
    with wave.open(a.out, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(st.tobytes())
    print(f"music ok: {a.out} {a.total}s bpm={a.bpm} hook={a.hook} drive={drive} final={a.final}")

if __name__ == "__main__":
    main()

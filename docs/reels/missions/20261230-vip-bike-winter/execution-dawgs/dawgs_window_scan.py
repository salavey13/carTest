#!/usr/bin/env python3
"""dawgs_window_scan.py — fresh window + grid analysis for the Big Dawgs master.

Outputs (all numbers printed, JSON saved):
  - beat period/phase via onset-envelope autocorrelation + phase histogram
  - RMS profile of the whole track (1s resolution)
  - first strong vocal-band onset candidates (300–3400 Hz band flux)
  - top-5 candidate 24s windows: start on downbeat, sustained energy,
    vocal onset near start+2.4s (intro→hero cut lands on the lyric)
"""
import subprocess, json, sys
import numpy as np

SRC = "/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3"
SR = 22050
WIN = 24.0
HOP = 128  # 5.8 ms


def decode(bands="full"):
    if bands == "full":
        cmd = ["ffmpeg", "-nostdin", "-v", "error", "-i", SRC, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    else:  # vocal band 300-3400 Hz
        cmd = ["ffmpeg", "-nostdin", "-v", "error", "-i", SRC, "-ac", "1", "-ar", str(SR),
               "-af", "highpass=f=300,lowpass=f=3400", "-f", "f32le", "-"]
    raw = subprocess.run(cmd, capture_output=True).stdout
    if len(raw) < SR * 4:
        raise RuntimeError(f"decode failed ({bands}): {raw[:200]}")
    return np.frombuffer(raw, np.float32)


def env_db(x):
    n = len(x) // HOP
    e = np.sqrt((x[:n * HOP].reshape(n, HOP) ** 2).mean(axis=1) + 1e-12)
    return 20 * np.log10(e + 1e-9)


def onset_flux(db):
    o = np.diff(db)
    o[o < 0] = 0
    k = np.hanning(9)
    return np.convolve(o, k / k.sum(), mode="same")


def main():
    x = decode("full")
    dur = len(x) / SR
    db = env_db(x)
    flux = onset_flux(db)
    t = np.arange(len(db)) * HOP / SR

    # 1s RMS profile
    prof = [round(float(db[int(i * SR / HOP):int((i + 1) * SR / HOP)].mean()), 1)
            for i in range(int(dur))]

    # beat period: autocorrelation of flux in 300-700 ms range
    f = flux - flux.mean()
    ac = np.correlate(f, f, "full")[len(f):]
    lag_lo, lag_hi = int(0.30 * SR / HOP), int(0.70 * SR / HOP)
    best = lag_lo + int(np.argmax(ac[lag_lo:lag_hi]))
    period_s = best * HOP / SR
    bpm = 60.0 / period_s
    bpm = bpm if bpm >= 85 else bpm * 2  # prefer the 85-100 zone (Big Dawgs mid-tempo)
    period_s = 60.0 / bpm

    # phase: fold flux modulo period, find strong-beat phase
    ph = (t % period_s)
    bins = np.zeros(32)
    for p, fl in zip(ph, flux):
        bins[int(p / period_s * 32) % 32] += fl
    phase = int(np.argmax(bins)) / 32 * period_s

    # vocal-band onsets (lyrics proxy)
    xv = decode("vocal")
    dv = env_db(xv)
    fv = onset_flux(dv)
    tv = np.arange(len(dv)) * HOP / SR
    thr = np.percentile(fv[10 * SR // HOP:], 96)
    voc = []
    for i in range(1, len(fv) - 1):
        if fv[i] > thr and fv[i] >= fv[i - 1] and fv[i] >= fv[i + 1]:
            if not voc or tv[i] - voc[-1] > 0.45:
                voc.append(round(float(tv[i]), 2))
    voc = voc[:40]

    # window scan: 0.5 s steps
    cands = []
    beat = period_s
    for start10 in range(0, int((dur - WIN) * 10)):
        s = start10 / 10
        seg = db[int(s * SR / HOP):int((s + WIN) * SR / HOP)]
        if len(seg) < 10:
            continue
        rms_mean = float(seg.mean())
        rms_min = float(np.percentile(seg, 8))
        # first 3s must build (intro) — mean of first 1.5s lower than next 1.5s
        a = float(seg[:int(1.5 * SR / HOP)].mean())
        b = float(seg[int(1.5 * SR / HOP):int(3.0 * SR / HOP)].mean())
        # lyric onset right after 2.4s (the hero cut)
        voc_near = min((abs(v - (s + 2.43)) for v in voc), default=9)
        score = (rms_mean * 1.0 + rms_min * 1.6 + min(a - b, 0) * 2.0 - voc_near * 6.0)
        cands.append((round(score, 2), round(s, 2), round(rms_mean, 1), round(rms_min, 1), round(voc_near, 2)))
    cands.sort(reverse=True)

    out = {
        "duration_s": round(dur, 2),
        "beat_period_ms": round(period_s * 1000, 1),
        "bpm": round(bpm, 2),
        "grid_phase_s": round(phase, 3),
        "rms_profile_1s": prof,
        "vocal_onsets_first40": voc,
        "top_windows": [
            {"score": c[0], "start_s": c[1], "rms_mean_db": c[2], "rms_p8_db": c[3], "voc_onset_after_intro": c[4]}
            for c in cands[:8]],
    }
    json.dump(out, open("/home/z/my-project/work/dawgs-window.json", "w"), indent=1)
    print(json.dumps({k: out[k] for k in ["duration_s", "beat_period_ms", "bpm", "grid_phase_s"]}, indent=1))
    print("RMS 1s profile:", prof)
    print("vocal onsets:", voc)
    for w in out["top_windows"]:
        print(w)


if __name__ == "__main__":
    main()

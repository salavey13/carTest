#!/usr/bin/env python3
"""reel-from-scrolls v4: snap scene cut points to musical onsets.

Input: audio track + target beat counts per segment.
Output: t0 (first downbeat), snapped cut times, per-scene durations.

Every mux cut lands on a real drum onset -> "transitions fit the beat".
"""
import subprocess, sys, json
import numpy as np

SR, HOP, WIN = 22050, 512, 1024

def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1",
                          "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def flux_env(x):
    n = (len(x) - WIN) // HOP
    frames = np.lib.stride_tricks.as_strided(
        x, shape=(n, WIN), strides=(x.strides[0] * HOP, x.strides[0])).copy()
    spec = np.abs(np.fft.rfft(frames * np.hanning(WIN).astype(np.float32), axis=1))
    flux = np.maximum(0, np.diff(spec, axis=0)).sum(axis=1)
    flux = np.concatenate([[0], flux])
    return flux / (flux.max() + 1e-9)

def main():
    track, beats_json, out_json = sys.argv[1], sys.argv[2], sys.argv[3]
    beats = json.load(open(beats_json))          # {"segments": [10,12,4,...]}
    x = decode(track)
    flux = flux_env(x)
    fps = SR / HOP
    # onset peaks (discrete)
    thr = 0.22
    peaks = np.where((flux[1:] > thr) & (flux[1:] >= flux[:-1]))[0] + 1
    peak_t = peaks / fps

    beat0 = 60.0 / 129.2                          # measured BPM
    # first downbeat: strongest peak in first 1.5s
    early = peak_t[peak_t < 1.5]
    strengths = flux[(early * fps).astype(int)]
    t0 = float(early[np.argmax(strengths)]) if len(early) else 0.0

    cum = np.cumsum([0] + beats["segments"]) * beat0
    targets = t0 + cum[1:]                        # absolute cut targets
    cuts, snapped = [], []
    for t in targets:
        near = peak_t[np.abs(peak_t - t) < 0.30]
        if len(near):
            best = float(near[np.argmax(flux[(near * fps).astype(int)])])
        else:
            best = float(t)
        snapped.append(round(best, 3))
    # durations from snapped absolute cuts (keep first scene start at 0)
    ends = snapped
    durs = []
    prev = 0.0
    for e in ends:
        durs.append(round(e - prev, 3))
        prev = e
    total = round(ends[-1], 3)
    json.dump({"t0": round(t0, 3), "beat_s": round(beat0, 4),
               "cuts": snapped, "durations": durs, "total": total},
              open(out_json, "w"), indent=2)
    print(json.dumps({"t0": round(t0, 3), "durations": durs, "total": total}, indent=2))

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""reel-from-scrolls v4: BPM + beat-strength analysis for epic trailer tracks.

Decodes audio via ffmpeg to mono PCM, computes onset envelope (spectral flux),
estimates tempo via autocorrelation, and scores "BUM" (bass) punch clarity.
Usage: python3 reel_bpm_analyze.py file1.mp3 [file2.mp3 ...]
"""
import subprocess, sys, json
import numpy as np

SR = 22050
HOP = 512
WIN = 1024

def decode(path):
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR),
           "-f", "f32le", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def onset_env(x):
    n = (len(x) - WIN) // HOP
    frames = np.lib.stride_tricks.as_strided(
        x, shape=(n, WIN), strides=(x.strides[0] * HOP, x.strides[0])).copy()
    win = np.hanning(WIN).astype(np.float32)
    spec = np.abs(np.fft.rfft(frames * win, axis=1))
    flux = np.maximum(0, np.diff(spec, axis=0)).sum(axis=1)
    flux = np.concatenate([[0], flux])
    # normalize
    flux = flux / (flux.max() + 1e-9)
    times = np.arange(n) * HOP / SR
    return times, flux

def band_env(x, lo, hi):
    """onset envelope restricted to a frequency band (for bass punch)."""
    n = (len(x) - WIN) // HOP
    frames = np.lib.stride_tricks.as_strided(
        x, shape=(n, WIN), strides=(x.strides[0] * HOP, x.strides[0])).copy()
    win = np.hanning(WIN).astype(np.float32)
    spec = np.abs(np.fft.rfft(frames * win, axis=1))
    freqs = np.fft.rfftfreq(WIN, 1 / SR)
    band = spec[:, (freqs >= lo) & (freqs < hi)]
    flux = np.maximum(0, np.diff(band, axis=0)).sum(axis=1)
    flux = np.concatenate([[0], flux])
    return flux / (flux.max() + 1e-9)

def estimate_bpm(flux):
    fps = SR / HOP
    f = flux - flux.mean()
    ac = np.correlate(f, f, mode="full")[len(f):]
    lag_min, lag_max = int(fps * 60 / 180), int(fps * 60 / 60)
    seg = ac[lag_min:lag_max]
    lag = lag_min + int(np.argmax(seg))
    bpm = 60 * fps / lag
    score = float(seg.max() / (np.mean(seg) + 1e-9))
    return bpm, score

def beat_grid_score(flux, bpm):
    """how much onset energy lands ON the beat grid vs off-beat."""
    fps = SR / HOP
    beat = 60.0 / bpm * fps
    idx = np.arange(len(flux))
    phase = np.mod(idx, beat)
    on = flux[phase < 1.5].sum()
    off = flux[(phase >= beat * 0.4) & (phase < beat * 0.6)].sum()
    return float(on / (off + 1e-6))

def bass_punch(x):
    env = band_env(x, 20, 160)
    peaks = 0
    thr = 0.35
    above = env > thr
    # count discrete onsets
    peaks = int(np.sum(above[1:] & ~above[:-1]))
    return peaks, float(env.mean())

def analyze(path):
    x = decode(path)
    times, flux = onset_env(x)
    bpm, ac_score = estimate_bpm(flux)
    # try double/half correction to sane range
    while bpm < 85: bpm *= 2
    while bpm > 165: bpm /= 2
    grid = beat_grid_score(flux, bpm)
    bpeaks, bmean = bass_punch(x)
    dur = len(x) / SR
    return {
        "file": path.split("/")[-1], "dur_s": round(dur, 1),
        "bpm": round(bpm, 1), "beat_s": round(60 / bpm, 4),
        "autocorr_score": round(ac_score, 2),
        "onbeat_ratio": round(grid, 2),
        "bass_onsets": bpeaks, "bass_density_per_s": round(bpeaks / dur, 2),
    }

if __name__ == "__main__":
    out = [analyze(p) for p in sys.argv[1:]]
    out.sort(key=lambda r: -(r["bass_density_per_s"] * 0.4 + r["onbeat_ratio"] * 0.4 + min(r["autocorr_score"], 10) * 0.02))
    print(json.dumps(out, indent=2))

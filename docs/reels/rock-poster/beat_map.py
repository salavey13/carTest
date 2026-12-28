#!/usr/bin/env python3
"""beat_map.py — музыкальная карта трека для rock-poster рилса (ULTRACOOK §7).

Вход:  music.wav (41s trim, Volatile Reaction, Kevin MacLeod, CC-BY 4.0)
Выход: beat-map.json + beat-analysis.png

Метод (без librosa, чистый numpy):
  1. декод в mono f32 (SR),
  2. STFT-энергия: полный спектр (spectral flux) + низ (30-120 Гц, bass impacts),
  3. onset-пикинг (жадный, min-дистанция),
  4. оценка BPM по автокорреляции onset-функции,
  5. energy_peaks / candidate_climaxes: доля энергии в скользящем окне 2с,
  6. выбор окна 28.0с так, чтобы сильнейший кандидат встал на ~17.4с рилса
     (стадия CLIMAX сториборда) и окно начиналось в тихой зоне (hook).
"""
import json, subprocess, sys
import numpy as np

SR = 22050
WIN_S = 28.0
CLIMAX_AT = 17.42          # желаемое время климакса в рилсе (сториборд)
MUSIC = sys.argv[1] if len(sys.argv) > 1 else \
    "/home/z/my-project/download/bike-city-reel-v5/music.wav"
OUT = sys.argv[2] if len(sys.argv) > 2 else \
    "/home/z/my-project/download/bike-city-rock-poster"


def decode(path):
    raw = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-ac", "1",
         "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32)


def stft_mag(x, n=1024, hop=256):
    w = np.hanning(n).astype(np.float32)
    frames = 1 + (len(x) - n) // hop
    out = np.empty((frames, n // 2 + 1), dtype=np.float32)
    for i in range(frames):
        out[i] = np.abs(np.fft.rfft(x[i * hop:i * hop + n] * w))
    return out, hop


def main():
    x = decode(MUSIC)
    dur = len(x) / SR
    mag, hop = stft_mag(x)
    t = np.arange(mag.shape[0]) * hop / SR

    # 1) spectral flux (полный спектр, лог-магнитуда)
    logmag = np.log10(1 + 100 * mag)
    flux = np.diff(logmag, axis=0)
    flux[flux < 0] = 0
    flux_t = t[1:]

    # 2) низ 30-120 Гц
    freqs = np.fft.rfftfreq(1024, 1 / SR)
    lowband = (freqs >= 30) & (freqs <= 120)
    low_e = mag[:, lowband].mean(axis=1)

    # 3) RMS-энергия в дБ
    rms = np.sqrt((mag ** 2).sum(axis=1) + 1e-12)
    db = 20 * np.log10(rms + 1e-9)

    # 4) onset-пикинг: сглаженный flux, жадный пик-пикинг
    k = np.hanning(9).astype(np.float32)
    fs = np.convolve(flux.mean(axis=1), k / k.sum(), mode="same")
    thr = np.percentile(fs, 96)
    order = np.argsort(fs)[::-1]
    onsets = []
    for idx in order:
        if fs[idx] < thr:
            break
        tt = flux_t[idx]
        if all(abs(tt - c) > 0.18 for c in onsets):
            onsets.append(round(float(tt), 3))
        if len(onsets) >= 60:
            break
    onsets.sort()

    # bass impacts: топ онсетов с высоким отношением low/high энергии
    lo_smooth = np.convolve(low_e, k / k.sum(), mode="same")
    hi_band = (freqs > 2000)
    hi_e = mag[:, hi_band].mean(axis=1)
    hi_smooth = np.convolve(hi_e, k / k.sum(), mode="same")
    ratio = lo_smooth / (hi_smooth + 1e-9)
    ri = np.array([int(round(o * SR / hop)) for o in onsets])
    ri = np.clip(ri, 0, len(ratio) - 1)
    bass = [o for o, r in zip(onsets, ratio[ri]) if r > np.percentile(ratio, 70)]

    # 5) BPM: автокорреляция onset-функции в диапазоне 110-200 BPM
    lam = fs - fs.mean()
    ac = np.correlate(lam, lam, mode="full")[len(lam):]
    lag_s = np.arange(len(ac)) * hop / SR
    bpm_ok = (lag_s >= 60 / 200) & (lag_s <= 60 / 110)
    best_lag = lag_s[bpm_ok][np.argmax(ac[bpm_ok])]
    bpm = 60.0 / best_lag

    # 6) candidate climaxes: энергия окна 2с, топ-3 непересекающихся
    w = int(2.0 / (hop / SR))
    kern = np.hanning(w).astype(np.float64)
    kern /= kern.sum()
    e_smooth = np.convolve(db, kern, mode="same")
    cand = []
    order = np.argsort(e_smooth)[::-1]
    for idx in order:
        tt = t[idx]
        if any(abs(tt - c) < 4.0 for c, _ in cand):
            continue
        if tt < 3 or tt > dur - 2:
            continue
        cand.append((round(float(tt), 2), round(float(e_smooth[idx]), 1)))
        if len(cand) == 3:
            break

    # 7) выбор окна 28с: центр = climax_top - CLIMAX_AT
    top = cand[0][0]
    t0 = round(max(0.0, min(dur - WIN_S, top - CLIMAX_AT)), 3)
    # выравнивание t0 на сетку битов (v6 grid: t0=1.882, beat=60/161.5)
    grid0 = 1.882
    beat = 60 / 161.5
    k0 = round((t0 - grid0) / beat)
    t0_aligned = round(grid0 + k0 * beat, 3)

    beatmap = {
        "track": "Volatile Reaction — Kevin MacLeod (incompetech), CC-BY 4.0",
        "duration_s": round(float(dur), 3),
        "bpm_estimate": round(float(bpm), 1),
        "beat_s": round(60 / 161.5, 4),
        "grid_t0": t0_aligned,
        "beats_in_window": [],
        "onsets": onsets,
        "bass_impacts": bass[:24],
        "energy_peaks_db": [c[0] for c in cand],
        "candidate_climaxes": [
            {"t_track": c[0], "score": c[1]} for c in cand],
        "chosen_window": {"t0": t0_aligned, "dur": WIN_S},
        "climax_reel_s": round(top - t0_aligned, 3),
        "climax_track_s": top,
        "method": "numpy STFT-1024/hop256 spectral flux + lowband 30-120Hz + "
                  "autocorr BPM + greedy onset picking (min dist 0.18s)",
    }
    b = t0_aligned
    while b < t0_aligned + WIN_S:
        beatmap["beats_in_window"].append(round(float(b - t0_aligned), 3))
        b += 60 / 161.5

    json.dump(beatmap, open(f"{OUT}/beat-map.json", "w"), indent=2,
              ensure_ascii=False)

    # PNG: энергия + flux-онсеты + bass + выбранное окно/климакс
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    fmgr = plt.matplotlib.font_manager
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",):
        try:
            fmgr.fontManager.addfont(f)
        except Exception:
            pass
    plt.rcParams["font.sans-serif"] = ["DejaVu Sans"]
    plt.rcParams["axes.unicode_minus"] = False

    fig, ax = plt.subplots(3, 1, figsize=(12, 7), sharex=True,
                           constrained_layout=True)
    ax[0].plot(t, db, lw=0.7, color="#cccccc")
    ax[0].set_ylabel("RMS, dB")
    ax[0].set_title("Volatile Reaction — energy / onsets / bass / chosen 28s window")
    for c in cand:
        ax[0].axvline(c[0], color="#ff9a3c", lw=1)
    ax[0].text(cand[0][0], db.max() - 4, " climax#1", color="#ff9a3c")
    ax[1].plot(flux_t, fs, lw=0.6, color="#8ab4ff")
    for o in onsets[:40]:
        ax[1].axvline(o, color="#4caf50", lw=0.4, alpha=0.5)
    ax[1].set_ylabel("spectral flux")
    ax[2].plot(t, 20 * np.log10(lo_smooth + 1e-9), lw=0.7, color="#f04438",
               label="low 30-120 Hz")
    for o in bass[:20]:
        ax[2].axvline(o, color="#f04438", lw=0.4, alpha=0.4)
    ax[2].set_ylabel("low band, dB")
    ax[2].set_xlabel("track time, s")
    for a in ax:
        a.axvspan(t0_aligned, t0_aligned + WIN_S, color="#f04438", alpha=0.10)
        a.axvline(top, color="#ffffff", lw=1, ls="--", alpha=0.8)
    ax[2].legend(loc="upper left", fontsize=8)
    fig.savefig(f"{OUT}/beat-analysis.png", dpi=110)
    print("climax track", top, "-> reel", beatmap["climax_reel_s"],
          "| window t0", t0_aligned, "| bpm", round(bpm, 1))


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""beat_analysis.py — аналитика бита: онсеты трека vs фактические склейки рилса.

1. Декодирует музыку (mono 22.05к), строит RMS-огибающую (hop 5.8мс) и
   onset-функцию (позитивная производная в дБ, сглаженная).
2. Детектирует фактические склейки в mp4: покадровая разность на 96x170,
   спайки > порога = cut (реальный таймлайн, не план).
3. Для каждой склейки: расстояние до ближайшего сильного онсета.
4. PNG-отчёт: энергия + онсеты + маркеры склеек (deliverable).

Usage: python3 beat_analysis.py <music.wav> <reel.mp4> <out_png> <label>
"""
import subprocess, sys
import numpy as np

SR = 22050


def audio_env(path):
    raw = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR),
         "-f", "f32le", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32)
    hop = 128  # 5.8 ms
    n = len(x) // hop
    e = np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(axis=1) + 1e-12)
    db = 20 * np.log10(e + 1e-9)
    return db


def onsets(db, top=30):
    o = np.diff(db)
    o[o < 0] = 0
    k = np.hanning(9)
    o = np.convolve(o, k / k.sum(), mode="same")
    times = np.arange(len(o)) * 128 / SR
    # жадный пик-пикинг с min-дистанцией 0.18с
    order = np.argsort(o)[::-1]
    chosen = []
    for idx in order:
        t = times[idx]
        if o[idx] < np.percentile(o, 97):
            break
        if all(abs(t - c) > 0.18 for c in chosen):
            chosen.append(t)
        if len(chosen) >= top:
            break
    return sorted(chosen), o, times


def cuts_of(path, thr_mult=2.2):
    raw = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", path,
         "-vf", "scale=96:170,format=gray", "-f", "rawvideo", "-"],
        capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8)
    n = len(fr) // (96 * 170)
    f = fr[:n * 96 * 170].reshape(n, 96 * 170).astype(np.float32)
    d = np.abs(np.diff(f, axis=0)).mean(axis=1)
    thr = d.mean() + thr_mult * d.std()
    idx = np.where(d > thr)[0]
    merged = []
    for i in idx:
        if not merged or i - merged[-1][-1] > 7:
            merged.append([i])
        else:
            merged[-1].append(i)
    cuts = [float(np.mean(g)) / 30.0 + 1 / 30.0 for g in merged]
    # держим самые сильные, максимум 16
    if len(cuts) > 16:
        strengths = sorted(((float(d[int(c * 30) - 1]), c) for c in cuts), reverse=True)
        cuts = sorted(c for _, c in strengths[:16])
    return cuts, d


def main():
    music, reel, out_png, label = sys.argv[1:5]
    db = audio_env(music)
    ons, o, times = onsets(db)
    cuts, d = cuts_of(reel)
    print(f"== {label} ==")
    print(f"онсетов найдено: {len(ons)}, склеек детектировано: {len(cuts)}")
    rows = []
    for c in cuts:
        near = min(ons, key=lambda t: abs(t - c)) if ons else None
        delta = c - near if near is not None else 999
        rows.append((c, near, delta))
        mark = "OK" if abs(delta) <= 0.12 else "~" if abs(delta) <= 0.25 else "MISS"
        print(f"  cut {c:6.2f}s  onset {near:6.2f}s  Δ={delta:+.2f}s  {mark}")
    deltas = np.array([abs(r[2]) for r in rows])
    print(f"медиана |Δ| = {np.median(deltas):.2f}s, в пределах 120мс: "
          f"{np.mean(deltas <= 0.12):.0%}")

    # PNG
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    fm = matplotlib.font_manager
    try:
        fm.fontManager.addfont("/usr/share/fonts/truetype/chinese/NotoSansSC-Regular.ttf")
    except Exception:
        pass
    plt.rcParams["font.sans-serif"] = ["Noto Sans SC", "DejaVu Sans"]
    plt.rcParams["axes.unicode_minus"] = False
    fig, ax = plt.subplots(figsize=(14, 5), constrained_layout=True)
    ax.plot(np.arange(len(db)) * 128 / SR, db, lw=0.7, color="#7dd3fc",
            label="RMS energy, dB")
    ax.vlines(ons, db.min() - 5, db.max() + 5, color="#34d399", alpha=0.35,
              lw=1.2, label="onset candidates")
    for c, near, delta in rows:
        ok = abs(delta) <= 0.12
        ax.axvline(c, color="#fbbf24" if ok else "#f87171", alpha=0.8, lw=1.4)
    ax.set_xlim(0, min(times[-1], 45))
    ax.set_xlabel("t, s")
    ax.set_ylabel("dB")
    ax.set_title(f"{label}: waveform onsets (green) vs detected cuts (yellow=aligned, red=off)")
    ax.legend(loc="lower right", fontsize=9)
    fig.savefig(out_png, dpi=110)
    print("png:", out_png)


if __name__ == "__main__":
    main()

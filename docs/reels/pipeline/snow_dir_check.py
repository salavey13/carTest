#!/usr/bin/env python3
"""snow_dir_check.py — проверка направления снега на ГОТОВОМ mp4 (гейт).

Метод: декодирует 9 ПОСЛЕДОВАТЕЛЬНЫХ кадров (select по номерам кадров,
никаких -ss) из середины файла, блоб-трекинг соседних кадров при 33 мс
(смещение < 15 px — надёжное сопоставление), медиана Δy.
Y растёт ВНИЗ → падение = median(dy) > 0.25 px/кадр. Иначе exit 2.

Usage: python3 snow_dir_check.py video.mp4 [frame_start]
"""
import subprocess, sys
import numpy as np
from scipy import ndimage

W, H = 540, 960


def grab_frames(path, n0, count=9):
    r = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", path,
         "-vf", f"select='between(n,{n0},{n0 + count - 1})',scale={W}:{H},format=gray",
         "-vsync", "0", "-f", "rawvideo", "-"],
        capture_output=True)
    buf = r.stdout
    n = len(buf) // (W * H)
    return [np.frombuffer(buf[i * W * H:(i + 1) * W * H], np.uint8)
            .reshape(H, W).astype(np.float32) for i in range(n)]


def blobs(f):
    m = f > max(60, np.percentile(f, 99.2))
    lab, k = ndimage.label(m)
    if k == 0:
        return np.empty((0, 2))
    com = ndimage.center_of_mass(m, lab, range(1, k + 1))
    sz = ndimage.sum(m, lab, range(1, k + 1))
    return np.array([(y, x) for (y, x), s in zip(com, sz) if s >= 4])


def main():
    path = sys.argv[1]
    n0 = int(sys.argv[2]) if len(sys.argv) > 2 else 240
    fr = grab_frames(path, n0)
    if len(fr) < 4:
        sys.exit(f"FAIL: не декодировано достаточно кадров ({len(fr)})")
    dys = []
    for k in range(len(fr) - 1):
        a, b = blobs(fr[k]), blobs(fr[k + 1])
        for y1, x1 in a:
            d2 = (b[:, 0] - y1) ** 2 + (b[:, 1] - x1) ** 2
            j = int(np.argmin(d2))
            if 0.3 < d2[j] < 15 ** 2:
                dys.append(b[j, 0] - y1)
    if len(dys) < 20:
        sys.exit(f"FAIL: слишком мало сопоставлений ({len(dys)}) — проверь кадры")
    dys = np.array(dys)
    med = float(np.median(dys))
    share = float(np.mean(dys > 0.2))
    verdict = "PASS ВНИЗ (падает)" if med > 0.25 else "FAIL ВВЕРХ (баг!)"
    print(f"snow_dir {path.split('/')[-1]}: n={len(dys)} "
          f"медиана dy={med:+.2f}px/33ms ({med*30:+.0f}px/с), "
          f"вниз {share:.0%} → {verdict}")
    if med <= 0.25:
        sys.exit(2)


if __name__ == "__main__":
    main()

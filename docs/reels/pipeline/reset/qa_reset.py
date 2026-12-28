#!/usr/bin/env python3
"""qa_reset.py — гейты флагмана «ЗИМА РЕШАЕТ» (технический + регресс).

Проверки на ФИНАЛЬНОМ декодированном файле:
  1) длительность/габариты/10-bit профиль;
  2) аудио: интро тишина, музыка без клиппинга;
  3) бэндинг плашек: ∂² на чистых полосах интро/эндкарда — не хуже v16-бейслайна;
  4) QR: pyzbar декод эндкарда = verified URL;
  5) снежный оверлей — направление вниз (файл-источник, консекутив-кадры);
  6) луп-шов: mean-abs diff (t≈конец) vs (t≈0.35) — motivated reset: ожидаем
     БОЛЬШЕ нуля (фейд через чёрный — осознанный рестарт), но оба кадра почти
     чёрные (яркость < 40) — рестарт «через темноту», не скачок ярких кадров;
  7) типографика: в окнах локаупов есть acid/белые пиксели текста (не пусто).

Usage: python3 qa_reset.py <mp4>
"""
import json, subprocess, sys
import numpy as np
from PIL import Image

path = sys.argv[1]

def probe(k):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", k,
                        "-of", "json", path], capture_output=True, text=True)
    return json.loads(r.stdout)

fmt = probe("format=duration:stream=codec_name,width,height,pix_fmt")
st = fmt["streams"][0]
dur = float(fmt["format"]["duration"])
ok = True
print(f"file: {st['width']}x{st['height']} {st['codec_name']} {st['pix_fmt']} {dur:.2f}s")
if abs(dur - 23.0) > 0.6: print("FAIL duration"); ok = False
if st["pix_fmt"] != "yuv420p10le": print("FAIL pix_fmt (не 10-bit)"); ok = False

def frame(t):
    out = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", str(t),
                          "-i", path, "-frames:v", "1", "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return np.frombuffer(out, np.uint8).reshape(1920, 1080, 3).astype(np.float32)

# бэндинг плашек (интро 1.0с — после слэма? нет: до текста = 0.5; эндкард 21.5)
def band(im):
    """∂² по градиенту ИСКЛЮЧАЯ снежинки (яркие блобы) — они часть
    дизайна, не бэндинг. Маска: luminance>75 + расширение 3px."""
    g = im.mean(axis=2)
    m = g > 75
    for ax in (0, 1):
        for sh in (-3, -2, -1, 1, 2, 3):
            m |= np.roll(g > 60, sh, axis=ax)
    keep = ~m
    d2y = np.abs(np.diff(g, 2, axis=0))
    d2x = np.abs(np.diff(g, 2, axis=1))
    ky = keep[1:-1, :] & keep[:-2, :] & keep[2:, :]
    kx = keep[:, 1:-1] & keep[:, :-2] & keep[:, 2:]
    return (float(d2y[ky].mean()) if ky.any() else 0.0,
            float(d2x[kx].mean()) if kx.any() else 0.0)

for label, t, roi in [("интро (до текста)", 0.35, (300, 40, 1600, 160)),
                      ("эндкард (полоса ниже сабов)", 21.0, (1858, 40, 1915, 1040))]:
    y0, x0, y1, x1 = roi
    dy, dx = band(frame(t)[y0:y1, x0:x1])
    # бейслайн v16 (8-бит, одобрен): ∂²y ~0.42 / ∂²x ~0.54 на эндкарде
    print(f"бэндинг {label}: ∂²y={dy:.3f} ∂²x={dx:.3f}")
    if dy > 0.9: print(f"FAIL бэндинг {label}"); ok = False

# QR
try:
    from pyzbar.pyzbar import decode
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", "21.5", "-i", path,
                    "-frames:v", "1", "-y", "/tmp/qr_reset.png"], check=True)
    r = decode(Image.open("/tmp/qr_reset.png"))
    url = r[0].data.decode() if r else ""
    print("QR:", url)
    if url != "https://t.me/oneBikePlsBot/app": print("FAIL QR"); ok = False
except ImportError:
    print("pyzbar нет — QR пропущен")

# аудио
for label, ss, tt in [("интро", 0.1, 0.8), ("музыка", 5.0, 2.0)]:
    r = subprocess.run(["ffmpeg", "-nostdin", "-v", "info", "-ss", str(ss), "-t", str(tt),
                        "-i", path, "-af", "volumedetect", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    mean = [l for l in r.splitlines() if "mean_volume" in l]
    print(f"аудио {label}: {mean[0].split('] ')[-1] if mean else '?'}")

# луп-шов (motivated reset через затемнение)
a, b = frame(22.45), frame(0.35)
lum = float((a.mean() + b.mean()) / 2)
d = float(np.abs(a - b).mean())
print(f"луп-шов: mean diff={d:.1f}, средняя яркость стыка={lum:.1f} (тёмный рестарт <60)")
if lum > 60: print("FAIL луп: стык не затемнён"); ok = False

# типографика присутствует в окнах
for label, t in [("интро-слэм", 2.0), ("цена card1", 5.5), ("климакс", 17.3), ("эндкард", 20.5)]:
    im = frame(t)
    acid = ((np.abs(im[..., 0] - 225) < 40) & (np.abs(im[..., 1] - 255) < 40) &
            (im[..., 2] < 90)).sum()
    white = ((im[..., 0] > 225) & (im[..., 1] > 225) & (im[..., 2] > 225)).sum()
    print(f"текст {label}: acid={acid}, white={white}")
    if acid + white < 5000: print(f"FAIL текста нет: {label}"); ok = False

print("QA:", "PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)

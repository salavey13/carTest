#!/usr/bin/env python3
"""QA for the intro-card reels (v12 / v6).

Checks: streams, ASS alignment (must be 2 = bottom), audio RMS under the
silent intro card vs after music enters, and builds one contact sheet of
check frames for eyeball review.
"""
import subprocess, sys, os

REELS = {
    "irbis-v12": "/home/z/my-project/download/winter-irbis-reel/vipbike-winter-irbis-v12.mp4",
    "electro-v6": "/home/z/my-project/download/winter-electro-reel/vipbike-winter-electro-v6.mp4",
}
ASS = {
    "irbis-v12": "/home/z/my-project/download/winter-irbis-reel/vipbike-winter-irbis-v12-subs.ass",
    "electro-v6": "/home/z/my-project/download/winter-electro-reel/vipbike-winter-electro-v6-subs.ass",
}
FRAMES = {
    "irbis-v12": [0.7, 1.6, 4.0, 21.0, 34.5, 41.2],
    "electro-v6": [0.7, 1.6, 4.0, 21.0, 34.5, 41.2],
}


def rms(path, start, dur):
    out = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "info", "-ss", str(start), "-t", str(dur),
         "-i", path, "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True).stderr
    for line in out.splitlines():
        if "mean_volume" in line:
            return line.split("mean_volume:")[1].strip()
    return "?"


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "stream=codec_type,codec_name:format=duration",
         "-of", "csv=p=0", path], capture_output=True, text=True).stdout.strip()
    return out.replace("\n", " | ")


ok = True
for name, path in REELS.items():
    print(f"== {name} ==")
    print("  probe:", probe(path))
    style = [l for l in open(ASS[name]) if l.startswith("Style:")][0]
    align = style.split(",")[18]  # 0-based: Style:,font,size,...,shadow,ALIGN
    margin_v = style.split(",")[21]
    print(f"  ass alignment: {align!r} margin_v: {margin_v!r} (expect '2', '60')")
    if align.strip() != "2":
        ok = False
        print("  FAIL: subs not bottom-aligned")
    card_rms = rms(path, 0.0, 1.3)
    music_rms = rms(path, 2.0, 3.0)
    print(f"  RMS card[0..1.3]: {card_rms} (expect ~ -91 dB)")
    print(f"  RMS music[2..5]:  {music_rms} (expect ~ -10..-20 dB)")

# contact sheet: 2 rows x 6 cols
import tempfile
from PIL import Image
cols = 6
thumbs = []
with tempfile.TemporaryDirectory() as td:
    for name, path in REELS.items():
        for i, t in enumerate(FRAMES[name]):
            fp = os.path.join(td, f"{name}_{i}.png")
            subprocess.run(
                ["ffmpeg", "-nostdin", "-y", "-v", "error", "-ss", str(t),
                 "-i", path, "-frames:v", "1",
                 "-vf", "scale=180:320,format=yuvj420p", fp], check=True)
            thumbs.append((name, t, fp))
    sheet = Image.new("RGB", (cols * 180 + (cols - 1) * 4,
                              2 * 320 + 4), (20, 20, 20))
    for idx, (name, t, fp) in enumerate(thumbs):
        row, col = divmod(idx, cols)
        sheet.paste(Image.open(fp), (col * (180 + 4), row * (320 + 4)))
    out = "/tmp/intro_qa_sheet.jpg"
    sheet.save(out, quality=72)
    print("sheet:", out)
print("QA", "PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)

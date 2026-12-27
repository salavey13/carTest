#!/usr/bin/env python3
"""Intro card «VIP BIKE ПРЕДСТАВЛЯЕТ» — beautiful opening picture (djorudjov).

Same visual language as the approved mid-video logo card (winter v11/v5):
zinc-950 bg + soft cyan glow + white wordmark + cyan letterspaced line.
Rendered as a short drift-zoom clip (card_clip.py mechanics: ONE flattened
PNG under zoompan — the glow gradient is so low-frequency that quantization
hides resampling shimmer; the flickering-scrim bug does not apply here).

Usage:
  python3 make_intro_card.py <outdir>            # intro_card.png + intro_card.mp4
  python3 make_intro_card.py <outdir> --dur 1.8 --zoom 0.03
"""
import argparse, os, subprocess

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS = 1080, 1920, 30
BG = (9, 9, 11)
CYAN = (34, 211, 238)
ZINC = (161, 161, 170)
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

ap = argparse.ArgumentParser()
ap.add_argument("outdir")
ap.add_argument("--dur", type=float, default=1.8,
                help="clip length; recipe uses 1.4 — extra is gate headroom")
ap.add_argument("--zoom", type=float, default=0.03)
a = ap.parse_args()
os.makedirs(a.outdir, exist_ok=True)


def centered(d, y, text, size, fill, tracking=8):
    f = ImageFont.truetype(FONT_BOLD, size)
    widths = [d.textlength(ch, font=f) + tracking for ch in text]
    total = sum(widths) - tracking
    x = (W - total) / 2
    for ch, w in zip(text, widths):
        d.text((x, y), ch, font=f, fill=fill)
        x += w


img = Image.new("RGB", (W, H), BG)
glow = Image.new("RGB", (W, H), BG)
gd = ImageDraw.Draw(glow)
cx, cy, r = W // 2, int(H * 0.36), 560
for i in range(r, 0, -8):
    ad = int(26 * (1 - i / r))
    gd.ellipse([cx - i, cy - i, cx + i, cy + i],
               fill=(8 + ad, 52 + ad, 64 + ad))
glow = glow.filter(ImageFilter.GaussianBlur(120))
img = Image.blend(img, glow, 0.85)
d = ImageDraw.Draw(img)

# wordmark: VIP BIKE big white, auto-shrink to fit
size = 190
while size > 60:
    f = ImageFont.truetype(FONT_BOLD, size)
    if f.getlength("VIP BIKE") + 16 * len("VIP BIKE") <= 940:
        break
    size -= 8
centered(d, int(H * 0.36), "VIP BIKE", size, (250, 250, 250), tracking=16)

dy = int(H * 0.36) + size // 2 + 70
d.line([(W // 2 - 90, dy), (W // 2 + 90, dy)], fill=CYAN, width=6)

centered(d, dy + 46, "ПРЕДСТАВЛЯЕТ", 64, CYAN, tracking=26)

png = os.path.join(a.outdir, "intro_card.png")
img.save(png)

# clip: gentle drift zoom, no audio (music enters after the card)
frames = int(round(a.dur * FPS))
z = f"1+{a.zoom}*on/{frames}"
vf = (f"zoompan=z='{z}':x='iw/2-(iw/zoom)/2':y='ih/2-(ih/zoom)/2'"
      f":d=1:s={W}x{H}:fps={FPS}")
mp4 = os.path.join(a.outdir, "intro_card.mp4")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin",
                "-loop", "1", "-framerate", str(FPS), "-i", png,
                "-vf", vf, "-t", f"{a.dur:.3f}",
                "-c:v", "libx264", "-preset", "ultrafast", "-crf", "20",
                "-pix_fmt", "yuv420p", mp4], check=True)

probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                        "format=duration", "-of", "csv=p=0", mp4],
                       capture_output=True, text=True).stdout.strip()
print(f"intro card ok: {png} + {mp4} ({probe}s, drift {a.zoom})")

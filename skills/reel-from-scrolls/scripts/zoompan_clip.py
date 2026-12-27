#!/usr/bin/env python3
"""reel-from-scrolls v4: PNG card -> Ken Burns mp4 scene (libx264 ultrafast).

Modes:
  drift        slow zoom 1.00 -> 1.08 over full duration (intro cards)
  punch_hold   fast 1.14 -> 1.00 settle in 0.35s, then static (hook punch)
  punch_drift  fast settle, then slow drift to 1.06 (github still highlight)

--still flag: input is a raw 390x844 (or any AR) screenshot -> blur-fill
compose onto 1080x1920 first (matches mux blur-fill look).

Known bug #13: render libx264 ultrafast (mp4), NEVER vp9 — zoompan at
1080x1920 would take a minute per clip.
"""
import argparse, subprocess, sys, os
from PIL import Image, ImageFilter

W, H, FPS = 1080, 1920, 30

def blur_fill(src):
    im = Image.open(src).convert("RGB")
    bg = im.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(18))
    fg_h = H
    fg_w = int(im.width * fg_h / im.height)
    fg = im.resize((fg_w, fg_h), Image.LANCZOS)
    if fg_w > W:
        fg = fg.resize((W, int(im.height * W / im.width)), Image.LANCZOS)
    canvas = bg.copy()
    canvas.paste(fg, ((W - fg.width) // 2, (H - fg.height) // 2))
    out = src.rsplit(".", 1)[0] + "_fill.png"
    canvas.save(out)
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("png")
    ap.add_argument("mp4")
    ap.add_argument("--dur", type=float, required=True)
    ap.add_argument("--mode", default="drift",
                    choices=["drift", "punch_hold", "punch_drift"])
    ap.add_argument("--still", action="store_true",
                    help="raw screenshot: blur-fill compose first")
    ap.add_argument("--zoom-max", type=float, default=0.08,
                    help="drift zoom amplitude (0.03 = gentle, boss order)")
    a = ap.parse_args()

    src = blur_fill(a.png) if a.still else a.png
    im = Image.open(src)
    if im.size != (W, H):
        im.resize((W, H), Image.LANCZOS).save(src)
    frames = int(a.dur * FPS)
    if a.mode == "drift":
        z = f"1+{a.zoom_max}*on/{frames}"
    elif a.mode == "punch_hold":
        z = "max(1.14-0.14*on/10.5,1.0)"
    else:
        z = f"max(1.14-0.14*on/10.5,1.0)+0.06*max(on-10.5,0)/{frames}"
    vf = (f"zoompan=z='{z}':x='iw/2-(iw/zoom)/2':y='ih/2-(ih/zoom)/2'"
          f":d=1:s={W}x{H}:fps={FPS}")
    subprocess.run(["ffmpeg", "-y", "-v", "error",
                    "-loop", "1", "-framerate", str(FPS), "-i", src,
                    "-vf", vf, "-t", f"{a.dur:.3f}",
                    "-c:v", "libx264", "-preset", "ultrafast", "-crf", "20",
                    "-pix_fmt", "yuv420p", a.mp4], check=True)
    probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                            "format=duration", "-of", "csv=p=0", a.mp4],
                           capture_output=True, text=True).stdout.strip()
    print(f"{os.path.basename(a.mp4)}: {probe}s ({a.mode})")

if __name__ == "__main__":
    main()

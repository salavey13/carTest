#!/usr/bin/env python3
"""WINTER mission — stage 4: mux (concat -> card overlays -> continuous master audio -> encode).

The audio is ONE continuous master_24s.wav for the whole timeline - never touched
per shot, no restarts, no crossfades, no stitching. Cutdowns are straight temporal
sub-windows of the same muxed timeline (same continuous audio).
"""
import json, subprocess, sys
from pathlib import Path

B = Path("/home/z/my-project/build-winter")
SC = float(sys.argv[sys.argv.index("--scale") + 1]) if "--scale" in sys.argv else 1.0
SHOTS = B / "shots" / f"{SC}"
VIS = B / "vis"
OUTDIR = B / "out" / f"{SC}"
OUTDIR.mkdir(parents=True, exist_ok=True)

manifest = json.loads((SHOTS / "shot-manifest.json").read_text())
order = ["hook", "rupture", "reveal", "hero", "cat_a", "cat_b", "cat_c", "stamp",
         "motion", "climax1", "climax2", "climax3", "climax4", "offer", "endcard"]

# 1) concat (uniform intermediates -> stream copy)
lst = SHOTS / "concat.txt"
lst.write_text("".join(f"file '{m['file']}'\n" for m in (manifest["shots"][s] for s in order)))
base = OUTDIR / "base.mp4"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
                "-c", "copy", str(base)], check=True)

# 2) overlays + audio + final encode
CARDS = [  # (name, start_frame, end_frame inclusive)
    ("zima", 0, 79), ("nepauza", 80, 159), ("hero", 200, 279),
    ("price_a", 280, 319), ("price_b", 320, 359), ("price_c", 360, 399),
    ("offer", 560, 599),
]
W, H = manifest["size"]
preview = SC < 1.0

# 1.5) card sequences -> alpha MOV intermediates (image2 inputs hang overlay graphs;
# video inputs EOF cleanly and eof_action=repeat holds the settled frame)
card_movs = []
for name, a, b in CARDS:
    mov = VIS / "cards" / f"{name}.mov"
    if not mov.exists():
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-nostdin",
                        "-framerate", "30", "-start_number", "0",
                        "-i", str(VIS / "cards" / name / "%04d.png"),
                        "-frames:v", "11", "-c:v", "png", "-pix_fmt", "rgba", str(mov)], check=True)
    card_movs.append(mov)

cmd = ["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", str(base)]
for mov in card_movs:
    cmd += ["-i", str(mov)]
cmd += ["-i", str(B / "audio" / "master_24s.wav")]

parts = []
prev = "0:v"
for i, (name, a, b) in enumerate(CARDS, start=1):
    vid = f"{i}:v"
    if preview:
        parts.append(f"[{vid}]scale={W}:{H}[c{i}]")
        vid = f"c{i}"
    label = f"v{i}"
    parts.append(f"[{prev}][{vid}]overlay=eof_action=repeat:enable='between(n,{a},{b})'[{label}]")
    prev = label
fc = ";".join(parts)
vcodec = ["-c:v", "libx264", "-profile:v", "high", "-preset", "medium" if not preview else "fast",
          "-crf", "18" if not preview else "20", "-pix_fmt", "yuv420p", "-r", "30",
          "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709"]
acodec = ["-c:a", "aac", "-b:a", "192k" if not preview else "128k", "-ar", "48000"]
cmd += ["-filter_complex", fc, "-map", f"[{prev}]", "-map", f"{len(CARDS) + 1}:a",
        *vcodec, *acodec, "-movflags", "+faststart", "-t", "24",
        str(OUTDIR / ("preview.mp4" if preview else "master.mp4"))]
subprocess.run(cmd, check=True)

out_name = "preview.mp4" if preview else "master.mp4"
out = OUTDIR / out_name
probe = json.loads(subprocess.run(
    ["ffprobe", "-v", "error", "-show_entries",
     "stream=codec_name,width,height,avg_frame_rate,pix_fmt,profile,nb_frames",
     "-show_entries", "format=duration", "-of", "json", str(out)],
    capture_output=True, text=True).stdout)
print(json.dumps(probe, indent=2))
print(f"OK -> {out}")

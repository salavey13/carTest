#!/usr/bin/env python3
"""qa_dawgs_fixed.py — ESSENTIAL QA only (retired gates documented in SKILL.md).
1 container probe  2 full decode  3 QR decode  4 contact sheet
5 cut-vs-onset plot 6 LUFS  7 source-window correlation (audio continuity)
"""
import json, subprocess, sys
import numpy as np

OUT = "/home/z/my-project/work/dawgs-fixed"
MP4 = f"{OUT}/vipbike-bigdawgs-focus.mp4"
PIPE = "/home/z/my-project/cartest/docs/reels/pipeline"
SRC = "/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3"
S, TOTAL = 29.97, 24.37
res = {}

# 1 container
pr = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                     "stream=codec_name,profile,pix_fmt,width,height,r_frame_rate:format=duration,format_name",
                     "-of", "json", MP4], capture_output=True, text=True)
j = json.loads(pr.stdout)
v = j["streams"][0]; a = j["streams"][1]
res["container"] = dict(video=f"{v['codec_name']} {v['profile']} {v['pix_fmt']} {v['width']}x{v['height']}@{v['r_frame_rate']}",
                        audio=f"{a['codec_name']} {a.get('sample_rate', '?')}",
                        fmt=j["format"]["format_name"], dur=j["format"]["duration"])
ok = v["profile"] == "High" and v["pix_fmt"] == "yuv420p"
res["container_ok"] = ok

# 2 full decode
dec = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", MP4,
                      "-f", "null", "-"], capture_output=True, text=True)
res["decode_ok"] = dec.returncode == 0 and "Error" not in dec.stderr
res["decode_err"] = dec.stderr[-200:] if dec.stderr else ""

# 3 QR decode from endcard (probe 3 frames; snow is faded out by endcard entry)
qr_seen = "NO-QR"
for t_probe in ("21.2", "22.6", "23.8"):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", t_probe, "-i", MP4,
                    "-frames:v", "1", f"{OUT}/qa-qr-frame.png"], check=True)
    qr = subprocess.run(["python3", "-c", f"""
from pyzbar.pyzbar import decode
from PIL import Image
r = decode(Image.open('{OUT}/qa-qr-frame.png'))
print(r[0].data.decode() if r else 'NO-QR')
"""], capture_output=True, text=True)
    got = qr.stdout.strip()
    if got and got != "NO-QR":
        qr_seen = f"{got}@{t_probe}s"
        break
res["qr"] = qr_seen

# 4 contact sheet 8 frames
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", MP4,
                "-vf", "select='eq(n,20)+eq(n,80)+eq(n,200)+eq(n,300)+eq(n,420)+eq(n,480)+eq(n,540)+eq(n,700)',"
                       "scale=270:480,tile=8x1", "-frames:v", "1", f"{OUT}/qa-contact.png"],
               check=False)

# 5 cut-vs-onset plot
subprocess.run(["python3", f"{PIPE}/beat_analysis.py", f"{OUT}/music_dawgs.wav", MP4,
                f"{OUT}/qa-beat-plot.png", "bigdawgs-fixed"], capture_output=True, text=True)

# 6 LUFS
luf = subprocess.run(["ffmpeg", "-nostdin", "-i", MP4, "-af", "loudnorm=print_format=json",
                      "-f", "null", "-"], capture_output=True, text=True)
try:
    line = luf.stderr[luf.stderr.rfind("{"):luf.stderr.rfind("}") + 1]
    res["lufs"] = json.loads(line)["input_i"]
except Exception:
    res["lufs"] = "parse-fail"

# 7 source-window correlation: 3 probes of 2s each
x = []
for t0 in (0.5, 10.0, 20.0):
    r1 = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", str(t0), "-i", MP4,
                         "-t", "2", "-ac", "1", "-ar", "22050", "-f", "f32le", "-"],
                        capture_output=True).stdout
    r2 = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", str(S + t0), "-i", SRC,
                         "-t", "2", "-ac", "1", "-ar", "22050", "-f", "f32le", "-"],
                        capture_output=True).stdout
    u = np.frombuffer(r1, np.float32); v2 = np.frombuffer(r2, np.float32)
    n = min(len(u), len(v2))
    u, v2 = u[:n], v2[:n]
    c = float(np.corrcoef(u, v2)[0, 1])
    x.append(round(c, 4))
res["source_corr_3probes"] = x
res["single_audio_stream"] = len(j["streams"]) == 2

json.dump(res, open(f"{OUT}/qa-summary.json", "w"), indent=1, ensure_ascii=False)
print(json.dumps(res, indent=1, ensure_ascii=False))
sys.exit(0 if (res["container_ok"] and res["decode_ok"] and res["single_audio_stream"]) else 1)

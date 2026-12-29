#!/usr/bin/env python3
"""qa_reel_b.py — ESSENTIAL QA (Gate B) for winter-irbis-reel-b.
1 container  2 full decode  3 QR decode  4 contact sheet  5 beat plot
6 LUFS  7 source-window correlation  8 single audio stream
"""
import json, subprocess, sys
import numpy as np

OUT = "/home/z/my-project/work/reel-b"
MP4 = f"{OUT}/vipbike-winter-irbis-reel-b.mp4"
PIPE = "/home/z/my-project/cartest/docs/reels/pipeline"
SRC = "/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3"
S = 24.5
res = {}

# 1 container
pr = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                     "stream=codec_name,profile,pix_fmt,width,height,r_frame_rate,color_range,color_space:format=duration,format_name",
                     "-of", "json", MP4], capture_output=True, text=True)
j = json.loads(pr.stdout)
v = j["streams"][0]; a = j["streams"][1]
res["container"] = dict(video=f"{v['codec_name']} {v['profile']} {v['pix_fmt']} {v['width']}x{v['height']}@{v['r_frame_rate']} range={v.get('color_range')} space={v.get('color_space')}",
                        audio=f"{a['codec_name']} {a.get('sample_rate', '?')}",
                        fmt=j["format"]["format_name"], dur=j["format"]["duration"])
ok = v["profile"] == "High" and v["pix_fmt"] == "yuv420p" and v.get("color_range") == "tv"
res["container_ok"] = ok

# 2 full decode
dec = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", MP4,
                      "-f", "null", "-"], capture_output=True, text=True)
res["decode_ok"] = dec.returncode == 0 and "Error" not in dec.stderr
res["decode_err"] = dec.stderr[-200:] if dec.stderr else ""

# 3 QR decode from endcard (entry at 18.5s; snow faded before)
qr_seen = "NO-QR"
for t_probe in ("19.5", "21.0", "21.9"):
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

# 4 contact sheet: 10 frames across the four acts + endcard
picks = [20, 90, 175, 230, 290, 350, 400, 445, 530, 610]
sel = "+".join(f"eq(n,{n})" for n in picks)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", MP4,
                "-vf", f"select='{sel}',scale=216:384,tile=5x2", "-frames:v", "1",
                f"{OUT}/qa-contact.png"], check=False)

# 5 beat plot
subprocess.run(["python3", f"{PIPE}/beat_analysis.py", f"{OUT}/music_reelb.wav", MP4,
                f"{OUT}/qa-beat-plot.png", "winter-irbis-reel-b"], capture_output=True, text=True)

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

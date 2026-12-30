#!/usr/bin/env python3
"""qa_bikecity_ny.py — ESSENTIAL QA (Gate B) for bike-city-new-year.
Contract requiredEvidence: final_decode, audio_continuity, qr_decode,
mobile_contact_sheet, source_compliance (+ beat plot, LUFS, contrast solver).
No claimed check is left unperformed: every PASS below is measured here.
"""
import json, os, subprocess, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bikecity_facts import (S, QR_URL, OUT, EXEC, MISSION, TOTAL, r30)

MP4 = f"{OUT}/bikecity-new-year-rock.mp4"
PIPE = "/home/z/my-project/cartest/docs/reels/pipeline"
SRC = "/home/z/my-project/upload/Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3"
res = {"mp4": MP4}

# 1 container
pr = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                     "stream=codec_name,profile,pix_fmt,width,height,r_frame_rate,color_range,color_space:format=duration",
                     "-of", "json", MP4], capture_output=True, text=True)
j = json.loads(pr.stdout)
v, a = j["streams"][0], j["streams"][1]
dur = float(j["format"]["duration"])
res["container"] = dict(video=f"{v['codec_name']} {v['profile']} {v['pix_fmt']} "
                             f"{v['width']}x{v['height']}@{v['r_frame_rate']} "
                             f"range={v.get('color_range')} space={v.get('color_space')}",
                        audio=f"{a['codec_name']} @{a.get('sample_rate','?')}",
                        dur=dur)
res["container_ok"] = (v["profile"] == "High" and v["pix_fmt"] == "yuv420p"
                       and v.get("color_range") == "tv")
res["duration_in_target"] = 22 <= dur <= 25

# 2 full decode
dec = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", MP4,
                      "-f", "null", "-"], capture_output=True, text=True)
res["decode_ok"] = dec.returncode == 0 and "Error" not in dec.stderr
res["decode_err"] = dec.stderr[-200:] if dec.stderr else ""

# 3 QR decode from endcard (entry 18.467; fade-out last 0.7s)
# v2: QR must decode to EXACTLY the web app deep link (boss note #1)
qr_seen = "NO-QR"
for t_probe in ("19.2", "20.5", "21.8"):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", t_probe, "-i", MP4,
                    "-frames:v", "1", f"{OUT}/qa-qr-frame.png"], check=True)
    qr = subprocess.run(["python3", "-c", f"""
from pyzbar.pyzbar import decode
from PIL import Image
r = decode(Image.open('{OUT}/qa-qr-frame.png'))
print(r[0].data.decode() if r else 'NO-QR')"""], capture_output=True, text=True)
    got = qr.stdout.strip()
    if got and got != "NO-QR":
        qr_seen = f"{got}@{t_probe}s"
        break
res["qr"] = qr_seen
res["qr_matches_destination"] = qr_seen.split("@")[0] == QR_URL

# endcard hold >= 120 frames (visual hold from full-swap at 18.467)
ec_entry = 18.467
res["endcard_hold_s"] = round(dur - ec_entry, 3)
res["endcard_hold_frames"] = round((dur - ec_entry) * 30)
res["endcard_hold_ok"] = (dur - ec_entry) * 30 >= 120

# 4 mobile contact sheet: 10 frames across acts + endcard (v2 timeline)
picks = [20, 80, 160, 230, 290, 345, 400, 470, 520, 650]
sel = "+".join(f"eq(n,{n})" for n in picks)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", MP4,
                "-vf", f"select='{sel}',scale=216:384,tile=5x2",
                "-frames:v", "1", "-update", "1", f"{OUT}/qa-contact.png"],
               check=False)

# 5 beat plot
subprocess.run(["python3", f"{PIPE}/beat_analysis.py", f"{OUT}/music_bikecity.wav",
                MP4, f"{OUT}/qa-beat-plot.png", "bikecity-new-year-rock"],
               capture_output=True, text=True)
res["beat_plot"] = os.path.exists(f"{OUT}/qa-beat-plot.png")

# 6 LUFS
luf = subprocess.run(["ffmpeg", "-nostdin", "-i", MP4, "-af",
                      "loudnorm=print_format=json", "-f", "null", "-"],
                     capture_output=True, text=True)
try:
    line = luf.stderr[luf.stderr.rfind("{"):luf.stderr.rfind("}") + 1]
    res["lufs"] = float(json.loads(line)["input_i"])
except Exception:
    res["lufs"] = "parse-fail"
res["lufs_ok"] = isinstance(res["lufs"], float) and -15.5 <= res["lufs"] <= -12.5

# 7 source-window correlation: 3 probes of 2s each (audio continuity)
# Methodology fix vs reel-b qa: the SRC reference side must use OUTPUT seek
# (-i then -ss). Input seek on a VBR MP3 is a byte-position estimate and can
# land tens of ms off, which decorrelates transient-dense windows and fakes
# a continuity drop (measured: 0.970 in-seek vs 0.996 out-seek for the same
# window; the render itself was transparent at 0.9995+ vs the master wav).
fade_start = round(dur - 0.9, 3)
res["audio_tail_fade_window"] = [fade_start, round(dur, 3)]
x = []
for t0 in (0.5, 10.0, 20.0):
    r1 = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", str(t0),
                         "-i", MP4, "-t", "2", "-ac", "1", "-ar", "22050",
                         "-f", "f32le", "-"], capture_output=True).stdout
    r2 = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", SRC,
                         "-ss", str(S + t0), "-t", "2", "-ac", "1", "-ar", "22050",
                         "-f", "f32le", "-"], capture_output=True).stdout
    u = np.frombuffer(r1, np.float32); w = np.frombuffer(r2, np.float32)
    n = min(len(u), len(w))
    x.append(round(float(np.corrcoef(u[:n], w[:n])[0, 1]), 4))
res["source_corr_3probes"] = x
res["source_corr_ok"] = all(c >= 0.99 for c in x)
res["single_audio_stream"] = len(j["streams"]) == 2

# 8 contrast solver on text zones (v2 zones: center band / top teaser / chip)
regions = [
    dict(id="intro_title", t=1.5, box=[80, 1120, 1000, 1330]),
    dict(id="intro_kicker", t=1.5, box=[80, 1450, 700, 1540]),
    dict(id="center_sub", t=5.0, box=[100, 830, 980, 1040]),
    dict(id="top_teaser", t=5.0, box=[100, 270, 980, 370]),
    dict(id="fact_chip", t=5.0, box=[100, 1540, 980, 1650]),
    dict(id="mid_title", t=11.7, box=[80, 1020, 1000, 1360]),
    dict(id="date_card", t=17.3, box=[80, 940, 1000, 1470]),
    dict(id="end_cta", t=20.5, box=[80, 960, 1000, 1090]),
    dict(id="end_qr_zone", t=20.5, box=[280, 1100, 800, 1590]),
]
json.dump({"text_regions": regions}, open(f"{OUT}/contrast-regions.json", "w"))
cs = subprocess.run(["python3", "/home/z/my-project/cartest/docs/reels/rock-poster/contrast_solver.py",
                     MP4, f"{OUT}/contrast-regions.json", OUT],
                    capture_output=True, text=True)
res["contrast"] = cs.stdout.strip()[-400:] if cs.stdout else cs.stderr[-200:]

# 9 typography zones (v2, boss pro-trick layout):
#   top teasers \an8 y<=430 · center subs \an5 820<=y<=1080 · chips \an2 y>=1480
#   designed cards \an7 x=90 exempt (their plate layout is contract-defined)
import re
ass = open(f"{OUT}/bikecity-new-year-rock-subs.ass", encoding="utf-8").read()
events = []
for ln in ass.splitlines():
    if not ln.startswith("Dialogue:"):
        continue
    an = re.search(r"\\an(\d)", ln)
    pm = re.search(r"\\(?:pos|move)\((\d+),(\d+)", ln)
    events.append(dict(an=an.group(1) if an else "",
                       x=int(pm.group(1)) if pm else None,
                       y=int(pm.group(2)) if pm else None))
bad = []
for e in events:
    if e["an"] == "7" and e["x"] == 90:
        continue                      # designed card (plate layout)
    y = e["y"]
    if e["an"] == "8":
        ok = y is not None and y <= 430
    elif e["an"] == "5":
        ok = y is not None and 820 <= y <= 1080
    elif e["an"] == "2":
        ok = y is None or y >= 1480
    else:
        ok = y is not None and y >= 1020   # legacy bottom subs
    if not ok:
        bad.append(e)
res["typography_zones"] = "ok" if not bad else bad
res["typography_clear_of_subject"] = not bad

# 10 v2 dedupe gate: every narrative scene background must be UNIQUE
# (boss: same pictures appeared several times in v1)
import hashlib
scene_bgs = sorted(g for g in os.listdir(OUT) if g.endswith("_bg.jpg"))
h = [hashlib.md5(open(os.path.join(OUT, g), "rb").read()).hexdigest()
     for g in scene_bgs]
res["scene_bg_files"] = len(scene_bgs)
res["scene_bg_unique"] = len(set(h))
res["no_duplicate_scenes"] = len(scene_bgs) == len(set(h))

ok = (res["container_ok"] and res["decode_ok"] and res["qr_matches_destination"]
      and res["endcard_hold_ok"] and res["source_corr_ok"] and res["lufs_ok"]
      and res["single_audio_stream"] and res["duration_in_target"]
      and res["typography_clear_of_subject"] and res["beat_plot"]
      and res["no_duplicate_scenes"])
res["GATE_B"] = "PASS" if ok else "FAIL"
json.dump(res, open(f"{OUT}/qa-summary.json", "w"), indent=1, ensure_ascii=False)
print(json.dumps(res, indent=1, ensure_ascii=False))
sys.exit(0 if ok else 1)

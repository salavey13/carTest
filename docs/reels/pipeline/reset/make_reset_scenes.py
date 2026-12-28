#!/usr/bin/env python3
"""make_reset_scenes.py — сцены флагмана «ЗИМА РЕШАЕТ» (10-bit промежуточники).

Грамматика движения (issue: не одинаковый Ken Burns на каждом кадре):
  card1 slow drift R (0.06) · card2 near-still (0.03, движется только текст)
  card3 punch-in (0.11) · card4 upward-feel drift (0.07) · climax hero 0.05
"""
import json, subprocess, os

A = "/home/z/my-project/work/creative-reset"
S = f"{A}/scenes"
os.makedirs(S, exist_ok=True)
CC = "/home/z/my-project/cartest/docs/reels/pipeline/card_clip.py"
FPS = 30
TB = ["--tenbit"]

def static_clip(png, mp4, dur):
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-v", "error",
                    "-loop", "1", "-framerate", str(FPS), "-i", png,
                    "-t", f"{dur:.3f}", "-c:v", "libx264", "-preset", "ultrafast",
                    "-crf", "18", "-pix_fmt", "yuv420p10le", mp4], check=True)
    print("static:", mp4)

# план по биту (scripts/beat_plan_reset.py)
plan = json.load(open(f"{A}/beat_plan.json"))
starts = [0.0, plan["mask_start"], *plan["card_starts"], plan["climax_start"], plan["end_start"]]
TOTAL = 23.0
SLACK = 0.6  # mux gate 1: duration+0.3 в клипе; трим делает сам mux
xfades = [0.24, 0.0, 0.0, 0.0, 0.0, 0.0, 0.30]  # интро→маск soft, карточки hard, климакс→энд soft
durs = []
for i in range(len(starts)):
    nxt = starts[i + 1] if i + 1 < len(starts) else TOTAL
    xf = xfades[i] if i < len(xfades) else 0.0  # последний сцене переход не нужен
    durs.append(round(nxt - starts[i] + xf, 3))
print("scene durations:", durs)

static_clip(f"{A}/assets/plate_intro.png", f"{S}/s0_intro.mp4", durs[0] + SLACK)
static_clip(f"{A}/assets/plate_end.png", f"{S}/s1_mask.mp4", durs[1] + SLACK)  # тёмная плашка под маск-wipe
static_clip(f"{A}/assets/plate_end.png", f"{S}/s7_end.mp4", durs[7] + SLACK)

zoom = [0.06, 0.03, 0.11, 0.07]
for i in range(4):
    subprocess.run(["python3", CC, f"{A}/assets/photo_{i}.jpg",
                    f"{A}/assets/layer_{i}.png", f"{S}/s{i+2}_card.mp4",
                    "--dur", str(durs[i + 2] + SLACK), "--zoom-max", str(zoom[i]), *TB],
                   check=True)
subprocess.run(["python3", CC, f"{A}/assets/photo_climax.jpg",
                f"{A}/assets/layer_climax.png", f"{S}/s6_climax.mp4",
                "--dur", str(durs[6] + SLACK), "--zoom-max", "0.05", *TB], check=True)
print("scenes ok")

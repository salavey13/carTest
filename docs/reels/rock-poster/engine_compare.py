#!/usr/bin/env python3
"""engine_compare.py — T0 (ASS-сабы, классика pipeline) vs T1 (overlay-
типографика, shipped) на идентичном сегменте + T2 (HTML/CSS renderer)
прототип-проба через headless-браузер. Честные замеры, без самопохвалы."""
import json, os, subprocess, sys, time
import numpy as np
from PIL import Image

REPO = "/home/z/my-project/cartest/docs/reels/rock-poster"
WORK = "/home/z/my-project/work/rock-poster"
OUTD = "/home/z/my-project/download/bike-city-rock-poster"
STAGE1 = f"{WORK}/stage1/base.mp4"
V1 = "/home/z/my-project/download/bike-city-rock-poster/bike-city-rock-poster-v1.mp4"


def run(cmd, tag):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"[{tag}] FAIL {r.stderr[-600:]}")
        return None
    return r


def contrast_metric(img_pil, box):
    """Мин. локальный контраст типографики: |L(text)| vs |L(фон в кольце)|."""
    a = np.asarray(img_pil.convert("L"), dtype=np.float32)
    x0, y0, x1, y1 = box
    crop = a[y0:y1, x0:x1]
    p_hi = np.percentile(crop, 92)      # текст (светлый)
    p_lo = np.percentile(crop, 45)      # фон
    return float(p_hi - p_lo)


def main():
    res = {}
    # --- T0: ASS-сабы (классический рендер сабов поверх того же сегмента)
    ass = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Interphases,56,&H00F2F8FF,&H00F2F8FF,&H0008090B,&H0008090B,-1,0,0,0,100,100,0,0,1,3,1,8,60,60,320,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.35,0:00:01.00,Sub,,0,0,0,,НОВЫЙ ГОД. БЕЗ ТИШИНЫ.
"""
    open(f"{WORK}/t0.ass", "w").write(ass)
    t0 = time.time()
    run(["ffmpeg", "-y", "-v", "error", "-i", STAGE1,
         "-filter_complex",
         "[0:v]trim=duration=2.229,setpts=PTS-STARTPTS,fps=30,setsar=1,"
         "subtitles=" + f"{WORK}/t0.ass".replace(":", r"\:") + ","
         "format=yuv420p[vout]",
         "-map", "[vout]", "-c:v", "libx264", "-preset", "medium",
         "-crf", "18", "-pix_fmt", "yuv420p", "-profile:v", "high",
         f"{WORK}/engine_t0.mp4"], "T0")
    res["T0_ass_render_s"] = round(time.time() - t0, 2)
    res["T0_size_kb"] = os.path.getsize(f"{WORK}/engine_t0.mp4") // 1024

    # --- T1: overlay-типографика (то, что в v1)
    t1 = time.time()
    run(["ffmpeg", "-y", "-v", "error", "-i", STAGE1, "-framerate", "30",
         "-start_number", "0", "-i", f"{WORK}/overlays/g_hook/frame_%04d.png",
         "-filter_complex",
         "[0:v]trim=duration=2.229,setpts=PTS-STARTPTS,fps=30,setsar=1,"
         "format=yuv420p[b];[1:v]format=rgba,setpts=PTS-STARTPTS[ov];"
         "[b][ov]overlay=0:0:eof_action=pass,settb=AVTB[vout]",
         "-map", "[vout]", "-c:v", "libx264", "-preset", "medium",
         "-crf", "18", "-pix_fmt", "yuv420p", "-profile:v", "high",
         f"{WORK}/engine_t1.mp4"], "T1")
    res["T1_overlay_render_s"] = round(time.time() - t1, 2)
    res["T1_size_kb"] = os.path.getsize(f"{WORK}/engine_t1.mp4") // 1024

    # --- контраст типографики на кадре 1.2s
    for tag, src in (("T0", f"{WORK}/engine_t0.mp4"), ("T1", V1)):
        run(["ffmpeg", "-y", "-v", "error", "-ss", "1.2", "-i", src,
             "-frames:v", "1", "-vf", "format=yuvj420p",
             "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], tag + "frame")
        r = subprocess.run(["ffmpeg", "-v", "error", "-ss", "1.2", "-i", src,
                            "-frames:v", "1", "-f", "rawvideo",
                            "-pix_fmt", "rgb24", "-"], capture_output=True)
        im = Image.frombuffer("RGB", (1080, 1920), r.stdout)
        res[f"{tag}_contrast_hook"] = round(contrast_metric(im, (84, 700, 996, 1420)), 1)

    # --- детерминизм T1: два рендера -> одинаковый sha256?
    run(["ffmpeg", "-y", "-v", "error", "-i", STAGE1, "-framerate", "30",
         "-start_number", "0", "-i", f"{WORK}/overlays/g_hook/frame_%04d.png",
         "-filter_complex",
         "[0:v]trim=duration=2.229,setpts=PTS-STARTPTS,fps=30,setsar=1,"
         "format=yuv420p[b];[1:v]format=rgba,setpts=PTS-STARTPTS[ov];"
         "[b][ov]overlay=0:0:eof_action=pass,settb=AVTB[vout]",
         "-map", "[vout]", "-c:v", "libx264", "-preset", "medium",
         "-crf", "18", "-pix_fmt", "yuv420p", "-profile:v", "high",
         "-fflags", "+bitexact", "-flags:v", "+bitexact",
         f"{WORK}/engine_t1b.mp4"], "T1b")
    import hashlib
    h1 = hashlib.sha256(open(f"{WORK}/engine_t1.mp4", "rb").read()).hexdigest()[:16]
    h2 = hashlib.sha256(open(f"{WORK}/engine_t1b.mp4", "rb").read()).hexdigest()[:16]
    res["T1_deterministic_sha_match"] = (h1 == h2)

    # --- T2: HTML/CSS прототип через headless-браузер (проба пути)
    t2_png = f"{WORK}/engine_t2.png"
    ok2 = False
    try:
        run(["agent-browser", "close"], "T2-close")
        run(["agent-browser", "open", "file:///tmp/handoff/typography-starter.html"],
            "T2-open")
        r = run(["agent-browser", "screenshot", t2_png], "T2-shot")
        ok2 = os.path.exists(t2_png) and os.path.getsize(t2_png) > 10000
    except Exception as e:
        print("T2 err:", e)
    res["T2_html_snapshot_ok"] = ok2
    res["T2_note"] = ("upstream HyperFrames renderer не установлен "
                      "(нет node_modules/upstream skill в песочнице); "
                      "HTML-путь проверен статик-скриншотом starter-файла")

    json.dump(res, open(f"{OUTD}/engine-comparison.json", "w"), indent=2,
              ensure_ascii=False)
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()

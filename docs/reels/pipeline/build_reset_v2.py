#!/usr/bin/env python3
"""build_reset_v2.py — PLAYABLE delivery round.

Phase 1 (mumbles P0): v1-compatible derivative из 10-bit master
  (H.264 High10/yuv420p10le не играет в браузерах/Android) -> 8-bit.
Phase 2: v2 = та же бит-синхронная таймлайн-база (reset-base-B, climax
  candidate B 16.68) + регенерированные price_seq/price_yvolt + БЕЗ
  дублирующих нижних сабов («your text text» fix: каждое сообщение теперь
  живёт ровно один раз — в типографик-оверлеях).
Гейты после рендера (не зелёные галочки, а проверенные):
  D1 duration ~22.6  D2 ffprobe: h264 High yuv420p 1080x1920@30 aac48k
  D3 faststart: moov раньше mdat  D4 полный decode -xerror
  D5 sha256 в манифесте.
"""
import hashlib, json, os, subprocess, sys

DL = "/home/z/my-project/download/winter-reset-reel"
OV = "/home/z/my-project/work/creative-reset/overlays"
BASE = f"{DL}/reset-base-B_after.mp4"
V1 = f"{DL}/vipbike-winter-reset-v1.mp4"
V1C = f"{DL}/vipbike-winter-reset-v1-compatible.mp4"
V2 = f"{DL}/vipbike-winter-reset-v2.mp4"
TOTAL = 22.6
FPS = 30

TYPO = [  # (dir, start_s) — из recipe_FINAL_s2
    ("intro_slam", 1.39), ("mask", 3.05), ("price_seq", 4.40),
    ("price_yvolt", 7.53), ("price_gt", 10.75), ("price_sf", 13.44),
    ("climax_slam", 16.50), ("climax_price", 16.68), ("endcard", 19.65),
]


def run(cmd, tag):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"[{tag}] FAIL rc={r.returncode}\n{r.stderr[-600:]}")
        raise SystemExit(1)
    return r


def encode_8bit(src, dst, audio_src=None, total=None):
    """Универсальный 8-bit delivery encoder.
    src+typography -> v2; src alone -> v1-compatible."""
    inputs = ["-i", src]
    maps = ["-map", "[vout]"]   # ТОЛЬКО обработанный поток (не raw 0:v:0!)
    fc = []
    cur = "[b8]"
    # 8-bit СРАЗУ (P0 fix) + pc->tv range (иначе x264 тегирует yuvj420p)
    fc.append(f"[0:v]trim=duration={TOTAL},setpts=PTS-STARTPTS,"
              f"fps={FPS},format=yuv420p,"
              f"scale=in_range=pc:out_range=tv,format=yuv420p[b8]")
    for i, (d, s) in enumerate(TYPO, start=1):
        n = len([f for f in os.listdir(f"{OV}/{d}") if f.endswith(".png")])
        inputs += ["-framerate", str(FPS), "-start_number", "0",
                   "-i", f"{OV}/{d}/frame_%04d.png"]
        end = round(s + n / FPS, 3)
        nxt = f"[c{i}]"
        # PNG-последовательность СДВИГАЕТСЯ на таймлайн (pts += start)
        fc.append(f"[{i}:v]format=rgba,setpts=PTS-STARTPTS+{s}/TB[ov{i}]")
        fc.append(f"{cur}[ov{i}]overlay=0:0:eof_action=pass:"
                  f"enable='between(t,{s},{end})'{nxt}")
        cur = nxt
    fc.append(f"{cur}fade=t=in:st=0:d=0.4,"
              f"fade=t=out:st={TOTAL-0.7:.2f}:d=0.7,"
              f"settb=AVTB[vout]")
    if audio_src:
        inputs += ["-i", audio_src]
        fc.append(f"[{len(TYPO)+1}:a]atrim=duration={TOTAL+0.5},"
                  f"loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,"
                  f"afade=t=out:st={TOTAL-0.9:.2f}:d=0.9,"
                  f"atrim=duration={TOTAL}[aout]")
        maps += ["-map", "[aout]"]   # только нормализованный, не raw wav
    cmd = ["ffmpeg", "-y", "-v", "error", "-nostdin", *inputs,
           "-filter_complex", ";".join(fc), *maps,
           "-c:v", "libx264", "-preset", "medium", "-crf", "18",
           "-profile:v", "high", "-pix_fmt", "yuv420p",
           "-color_range", "tv", "-colorspace", "bt709",
           "-color_primaries", "bt709", "-color_trc", "bt709",
           "-video_track_timescale", "15360",
           "-movflags", "+faststart"]
    if audio_src:
        cmd += ["-c:a", "aac", "-b:a", "192k", "-ar", "48000"]
    cmd += [dst]
    run(cmd, os.path.basename(dst))


def gates(dst, expect_audio=True, tag=""):
    ok = {}
    # D1 duration
    out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
               "-of", "csv=p=0", dst], "D1").stdout.strip()
    ok["D1_duration_22.6"] = abs(float(out) - TOTAL) < 0.5
    # D2 streams
    out = run(["ffprobe", "-v", "error", "-select_streams", "v:0",
               "-show_entries", "stream=codec_name,profile,pix_fmt,width,height,r_frame_rate",
               "-of", "csv=p=0", dst], "D2").stdout.strip()
    ok["D2_h264_high_yuv420p_1080x1920_30"] = (
        out == "h264,High,1080,1920,yuv420p,30/1")  # ffprobe csv сам reorderит
    if expect_audio:
        out = run(["ffprobe", "-v", "error", "-select_streams", "a:0",
                   "-show_entries", "stream=codec_name,sample_rate,channels",
                   "-of", "csv=p=0", dst], "D2a").stdout.strip()
        ok["D2a_aac_48k_stereo"] = (out == "aac,48000,2")
    # D3 faststart: moov до mdat
    with open(dst, "rb") as f:
        blob = f.read()
    ok["D3_faststart_moov_first"] = (0 < blob.find(b"moov") < blob.find(b"mdat"))
    # D4 полный decode
    r = subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-threads", "2",
                        "-i", dst, "-f", "null", "-"],
                       capture_output=True, text=True)
    ok["D4_full_decode_clean"] = (r.returncode == 0 and not r.stderr.strip())
    # D5 sha256
    sha = hashlib.sha256(blob).hexdigest()
    print(f"[{tag}] gates:", json.dumps(ok))
    return ok, sha


def main():
    report = {}
    os.makedirs(f"{DL}/diagnostics", exist_ok=True)

    print("== phase 1: v1-compatible derivative")
    encode_8bit(V1, V1C, audio_src=V1)
    ok1, sha1 = gates(V1, tag="v1c")
    report["v1-compatible"] = {"gates": ok1, "sha256": sha1,
                               "bytes": os.path.getsize(V1C)}

    print("== phase 2: v2 render (no dup subs)")
    encode_8bit(BASE, V2, audio_src=f"{DL}/music_intro.wav")
    ok2, sha2 = gates(V2, tag="v2")
    report["v2"] = {"gates": ok2, "sha256": sha2, "bytes": os.path.getsize(V2)}

    json.dump(report, open(f"{DL}/diagnostics/delivery-report.json", "w"),
              indent=2)
    # визуальные QA-кадры (phone size) по окнам оверлеев
    qa = [(0.7, "intro"), (3.6, "mask"), (5.4, "seq"), (8.5, "yvolt"),
          (12.0, "gt"), (15.0, "sf"), (17.4, "climax"), (21.0, "endcard")]
    for t, name in qa:
        run(["ffmpeg", "-y", "-v", "error", "-ss", str(t), "-i", V2,
             "-frames:v", "1", "-vf", "scale=270:480",
             f"{DL}/diagnostics/qa-frame-{name}.png"], f"qa-{name}")
    run(["ffmpeg", "-y", "-v", "error",
         *sum([["-i", f"{DL}/diagnostics/qa-frame-{n}.png"] for _, n in qa], []),
         "-filter_complex",
         "".join(f"[{i}:v]pad=278:488:4:4[p{i}];" for i in range(len(qa)))
         + "".join(f"[p{i}]" for i in range(len(qa)))
         + f"xstack=inputs={len(qa)}:layout=" + "|".join(
             f"{i*278}_0" for i in range(len(qa))),
         "-frames:v", "1", "-y", f"{DL}/diagnostics/qa-sheet.png"], "qa-sheet")
    print("REPORT", json.dumps(report, indent=1))
    good = all(all(v["gates"].values()) for v in report.values())
    print("ALL GATES:", "PASS" if good else "FAIL")
    raise SystemExit(0 if good else 1)


if __name__ == "__main__":
    main()

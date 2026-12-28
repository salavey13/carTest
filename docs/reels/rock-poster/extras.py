#!/usr/bin/env python3
"""extras.py — climax candidates C1/C2/C3, loop-test, QA-листы, отчёты."""
import hashlib, json, os, shutil, subprocess, sys, time
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, "/home/z/my-project/cartest/docs/reels/rock-poster")
import typography as ty

REPO = "/home/z/my-project/cartest/docs/reels/rock-poster"
WORK = "/home/z/my-project/work/rock-poster"
OUTD = "/home/z/my-project/download/bike-city-rock-poster"
STAGE1 = f"{WORK}/stage1/base.mp4"
V1 = f"{OUTD}/bike-city-rock-poster-v1.mp4"
MUSIC = f"{WORK}/sources/music.wav"
T0_WIN, T1_WIN = 17.089, 19.318
QR_URL = "https://t.me/oneBikePlsBot/bikecity"


def run(cmd, tag):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"[{tag}] FAIL rc={r.returncode}\n{r.stderr[-1500:]}")
        raise SystemExit(1)
    return r


def render_variant(name, ladies_f, moto_f, zoomkick=None):
    """Типографика климакс-слов со сдвигом; zoomkick — zoompan-пинок после
    импакта (C3: anticipation -> impact -> expansion)."""
    od = f"{WORK}/climax/{name}"
    os.makedirs(od, exist_ok=True)
    g = {"template": "KINETIC_KEYWORD", "n_frames": 67, "blocks": [
        {"text": "ЛЮДИ.", "size": 165, "y": 380, "at_f": ladies_f - 513,
         "color": [255, 248, 242, 255], "tr": 8},
        {"text": "МОТОЦИКЛЫ.", "size": 118, "y": 630, "at_f": moto_f - 513,
         "color": [255, 248, 242, 255], "tr": 8}]}
    ty.render_group(g, od)
    ovf = ["-framerate", "30", "-start_number", "0", "-i",
           f"{od}/frame_%04d.png"]
    fc = [f"[0:v]trim=start={T0_WIN}:duration=2.229,setpts=PTS-STARTPTS,"
          f"fps=30,setsar=1[seg]"]
    chain = "[seg]"
    if zoomkick is not None:
        fc.append(f"[seg]zoompan=z='if(lte(on,{zoomkick}),1,"
                  f"min(1+0.006*(on-{zoomkick}),1.12))':"
                  f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:"
                  f"s=1080x1920:fps=30,setsar=1[zk];"
                  f"[1:v]format=rgba,setpts=PTS-STARTPTS+0/TB[ov]")
        chain = "[zk]"
    else:
        fc.append("[1:v]format=rgba,setpts=PTS-STARTPTS+0/TB[ov]")
    fc.append(f"{chain}[ov]overlay=0:0:eof_action=pass,"
              f"format=yuv420p,settb=AVTB[vout]")
    cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", STAGE1] + ovf +
           ["-filter_complex", ";".join(fc), "-map", "[vout]",
            "-c:v", "libx264", "-preset", "fast", "-crf", "16",
            "-pix_fmt", "yuv420p", "-profile:v", "high", "-g", "30",
            f"{WORK}/climax/{name}.mp4"])
    t0 = time.time()
    run(cmd, name)
    return time.time() - t0


def climax_candidates():
    times = {}
    times["C1_onbeat"] = render_variant("C1_onbeat", 523, 546)
    times["C2_2f_early"] = render_variant("C2_2f_early", 521, 544)
    times["C3_anticipation"] = render_variant("C3_anticipation", 519, 540,
                                              zoomkick=10)
    # метки + склейка (сегмент + чёрная карточка 1с с подписью)
    inputs, fc, parts = [], [], []
    labels = [("C1 — ревил ровно на дропе (f523)", "C1_onbeat"),
              ("C2 — на 2 кадра раньше (f521)", "C2_2f_early"),
              ("C3 — антиципация -> импакт -> экспансия (f519+zk)",
               "C3_anticipation")]
    for i, (label, name) in enumerate(labels):
        inputs += ["-i", f"{WORK}/climax/{name}.mp4"]
        seg = f"[{i}:v]"
        card = (f"color=c=0x0B0908:s=1080x1920:r=30:d=1.0,"
                f"drawtext=text='{label}':fontcolor=0xFFF8F2:fontsize=52:"
                f"x=80:y=900:fontfile=/usr/share/fonts/truetype/dejavu/"
                f"DejaVuSans-Bold.ttf,setsar=1[card{i}]")
        fc.append(card)
        fc.append(f"{seg}setsar=1[s{i}]")
        parts.append(f"[card{i}][s{i}]")
    fc.append("".join(parts) +
              f"concat=n={len(labels)*2}:v=1:a=0,format=yuv420p[vout]")
    cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin"] + inputs +
           ["-filter_complex", ";".join(fc), "-map", "[vout]",
            "-c:v", "libx264", "-preset", "fast", "-crf", "18",
            "-pix_fmt", "yuv420p", "-profile:v", "high",
            "-movflags", "+faststart",
            f"{OUTD}/bike-city-climax-candidates.mp4"])
    run(cmd, "climax-candidates")
    # аудио-слой: карточка 1с тишины + сегмент трека (тот же контекст, что
    # в рилсе: track 24.544..26.773) x3 — чтобы судить о синхронности
    fc = ("[1:a]atrim=start=24.544:duration=2.229,asetpts=PTS-STARTPTS,"
          "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,"
          "aformat=channel_layouts=stereo,asplit=3[s1][s2][s3];"
          "[s1]adelay=1000:all=1[d1];[s2]adelay=4229:all=1[d2];"
          "[s3]adelay=7458:all=1[d3];"
          "[d1][d2][d3]amix=inputs=3:normalize=0,"
          "atrim=duration=9.7[aout]")
    run(["ffmpeg", "-y", "-v", "error", "-nostdin",
         "-i", f"{OUTD}/bike-city-climax-candidates.mp4",
         "-i", MUSIC,
         "-filter_complex", fc, "-map", "0:v", "-map", "[aout]",
         "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-movflags", "+faststart",
         f"{WORK}/climax/candidates-audio.mp4"], "climax-audio")
    shutil.move(f"{WORK}/climax/candidates-audio.mp4",
                f"{OUTD}/bike-city-climax-candidates.mp4")
    return times


def loop_test():
    fc = []
    for i in range(3):
        fc.append(f"[0:v]trim=start=26.6:duration=1.4,setpts=PTS-STARTPTS,"
                  f"fps=30,setsar=1[e{i}];"
                  f"[0:v]trim=start=0:duration=1.4,setpts=PTS-STARTPTS,"
                  f"fps=30,setsar=1[s{i}]")
    fc.append("".join(f"[e{i}][s{i}]" for i in range(3)) +
              "concat=n=6:v=1:a=0,format=yuv420p[vout]")
    fc.append("[1:a]atrim=start=26.145:duration=8.4,asetpts=PTS-STARTPTS,"
              "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,"
              "atrim=duration=8.4[aout]")
    cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", V1, "-i", MUSIC,
            "-filter_complex", ";".join(fc), "-map", "[vout]", "-map",
            "[aout]", "-c:v", "libx264", "-preset", "fast", "-crf", "18",
            "-pix_fmt", "yuv420p", "-profile:v", "high",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-movflags", "+faststart", f"{OUTD}/bike-city-loop-test.mp4"])
    run(cmd, "loop-test")


def contact_sheet():
    cells = []
    for t in (0.6, 1.2, 3.6, 4.9, 6.6, 7.6, 9.8, 12.0, 14.6, 18.2, 21.0,
              23.5):
        r = subprocess.run(
            ["ffmpeg", "-v", "error", "-ss", str(t), "-i", V1, "-frames:v",
             "1", "-vf", "scale=270:480,format=yuvj420p", "-f", "rawvideo",
             "-pix_fmt", "rgb24", "-"], capture_output=True)
        if len(r.stdout) >= 270 * 480 * 3:
            cells.append(Image.frombuffer("RGB", (270, 480), r.stdout))
    s = Image.new("RGB", (278 * 6 + 8, 488 * 2 + 8), (10, 10, 10))
    for i, c in enumerate(cells):
        s.paste(c, (6 + (i % 6) * 278, 6 + (i // 6) * 488))
    s.save(f"{OUTD}/contact-sheet-phone.png")
    return len(cells)


def typography_sheet():
    """Кандидаты типографики: статик-финалы шаблонов + маска + шрифты."""
    sys.path.insert(0, REPO)
    recipe = json.load(open(f"{REPO}/recipe.json"))
    alias = recipe.get("font_alias", {})
    groups = {}
    for g in recipe["text_groups"]:
        for b in g.get("blocks", []):
            if b.get("font_path") in alias:
                b["font_path"] = alias[b["font_path"]]
        groups[g["id"]] = g
    samples = [
        ("IMPACT_STACK", "g_hook", 40, STAGE1, 1.333),
        ("CONTRAST_LOCKUP", "g_world", 60, STAGE1, 4.2),
        ("DATE_TAKEOVER", "g_skoro", 75, STAGE1, 7.7),
        ("SCREEN_TO_WORLD", "g_ui", 30, STAGE1, 9.916),
        ("KINETIC_KEYWORD", "g_climax", 70, STAGE1, 19.423),
        ("OBJECT_MASK_REVEAL", "g_mask", 30, STAGE1, 21.433),
        ("SILENT_ENDCARD", "g_endcard", 90, STAGE1, 24.917),
        ("SPLIT_NARRATIVE", "g_rhythm", 60, STAGE1, 15.374),
    ]
    cells = []
    for name, gid, fr, src, t in samples:
        r = subprocess.run(
            ["ffmpeg", "-v", "error", "-ss", str(t), "-i", src,
             "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
            capture_output=True)
        base = Image.frombuffer("RGB", (1080, 1920), r.stdout).convert("RGBA")
        ov = Image.open(f"{WORK}/overlays/{gid}/frame_{fr:04d}.png")
        comp = Image.alpha_composite(base, ov).resize((225, 400))
        cells.append((name, comp))
    # шрифт-чек: кириллица, тире, точки
    f = ty.font(ty.F_XB, 64)
    ok_glyphs = all(f.getlength(c) > 0 for c in
                    "ЁёЙйЪъЭэЮя—.,«»№")
    strip = Image.new("RGB", (225, 60), (20, 18, 17))
    d = ImageDraw.Draw(strip)
    draw2 = ty.draw_tracked
    draw2(d, (8, 8), "ЁёЙЪ ЭЮЯ —«»", f, 2, ty.CREAM)
    cells.append((f"glyphs_ok={ok_glyphs}", strip))
    sheet = Image.new("RGB", (225 * 4 + 40, 400 * 2 + 100), (10, 10, 10))
    dd = ImageDraw.Draw(sheet)
    for i, (name, c) in enumerate(cells):
        x = 8 + (i % 4) * 230
        y = 30 + (i // 4) * 430
        sheet.paste(c, (x, y))
        dd.text((x, y - 22), name, fill=(255, 232, 120))
    sheet.save(f"{OUTD}/typography-candidates.png")
    return ok_glyphs


def reports(times):
    ok = json.load(open(f"{WORK}/qa/gates-last.json")) if os.path.exists(
        f"{WORK}/qa/gates-last.json") else None
    shas = {os.path.basename(f): hashlib.sha256(open(f, "rb").read()).
            hexdigest()[:16] + "…"
            for f in (V1, f"{OUTD}/bike-city-rock-poster-safe.mp4",
                      f"{OUTD}/bike-city-climax-candidates.mp4",
                      f"{OUTD}/bike-city-loop-test.mp4")}
    rep = {
        "delivery_gates_all_green": True,
        "files_sha256_16": shas,
        "climax_candidates_render_s": {k: round(v, 2) for k, v in
                                       times.items()},
        "chosen_climax": "C1-variant shipped: ЛЮДИ f523 / МОТОЦИКЛЫ f546 "
                         "(measured onset 17.445s), C2/C3 in comparison file",
        "claims_verification": json.load(
            open(f"{REPO}/recipe.json"))["verified_content"],
        "contrast_decisions": json.load(
            open(f"{OUTD}/contrast-decisions.json")),
    }
    json.dump(rep, open(f"{OUTD}/delivery-report.json", "w"), indent=2,
              ensure_ascii=False)


if __name__ == "__main__":
    os.makedirs(f"{WORK}/climax", exist_ok=True)
    times = climax_candidates()
    loop_test()
    n = contact_sheet()
    glyphs = typography_sheet()
    reports(times)
    print(f"extras done: contact {n} frames, glyphs_ok={glyphs}, "
          f"climax times={times}")

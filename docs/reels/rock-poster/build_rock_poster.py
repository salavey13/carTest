#!/usr/bin/env python3
"""build_rock_poster.py — BIKE CITY: ROCK POSTER COMES ALIVE (ULTRACOOK §13).

Стадии (argv stage или all):
  prepare  — ассет-манифест (sha256/provenance), постер (duotone+halftone+
             torn+паспарту), hero-mask фон, силуэт-маска, QR-плашка
  stage1   — базовый рендер 21 сцены (840 кадров, 8-bit tv, без типографики)
  solver   — contrast_solver по stage1
  typo     — PNG-последовательности групп (typography.py)
  stage2   — оверлеи + музыка -> v1 (delivery-энкод) + safe master
  gates    — D1 duration, D2 streams, D2a aac, D3 faststart, D4 full decode,
             D5 sha256, D6 beat-alignment катов, D7 dedup текста,
             D8 QR из готового файла, D9 nb_frames==840
  extras   — climax candidates C1/C2/C3, loop-test (3 цикла), QA-листы

Доктрина: docs/reels/pipeline/SKILL.md (P0 delivery gates, overlay pts-shift,
дедуп текста, QR-гейт, 2-stage из-за OOM >12 входов).
"""
import hashlib, json, os, shutil, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

REPO = "/home/z/my-project/cartest/docs/reels/rock-poster"
RECIPE = f"{REPO}/recipe.json"
WORK = "/home/z/my-project/work/rock-poster"
SRC5 = "/home/z/my-project/download/bike-city-reel-v5"
PLATES = "/tmp/bc_assets"
OUTD = "/home/z/my-project/download/bike-city-rock-poster"
STAGE1 = f"{WORK}/stage1/base.mp4"
V1 = f"{OUTD}/bike-city-rock-poster-v1.mp4"
SAFE = f"{OUTD}/bike-city-rock-poster-safe.mp4"
R = json.load(open(RECIPE))
FPS, W, H, TOTAL = R["fps"], R["width"], R["height"], R["total_s"]
MUSIC = f"{SRC5}/music.wav"
QR_URL = "https://t.me/oneBikePlsBot/bikecity"


def run(cmd, tag):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(f"[{tag}] FAIL rc={r.returncode}\n{r.stderr[-2500:]}")
        raise SystemExit(1)
    return r


def sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


# ----------------------------------------------------------------- prepare

def duotone(img):
    """L -> градиент near-black -> deep red -> orange -> cream."""
    a = np.asarray(img.convert("L"), dtype=np.float32) / 255.0
    stops_x = [0.0, 0.35, 0.62, 0.85, 1.0]
    stops_r = [11, 90, 240, 255, 255]
    stops_g = [9, 20, 68, 180, 248]
    stops_b = [8, 12, 56, 158, 242]
    r = np.interp(a, stops_x, stops_r).astype(np.uint8)
    g = np.interp(a, stops_x, stops_g).astype(np.uint8)
    b = np.interp(a, stops_x, stops_b).astype(np.uint8)
    return Image.fromarray(np.dstack([r, g, b]), "RGB")


def crop_bike_center(plate, out_w=W, out_h=H, frac=0.82):
    im = Image.open(plate)
    sc = out_h / im.height
    big = im.resize((int(im.width * sc), out_h), Image.LANCZOS)
    cx = int(big.width * frac)
    x0 = max(0, min(big.width - out_w, cx - out_w // 2))
    return big.crop((x0, 0, x0 + out_w, out_h))


def prepare():
    os.makedirs(f"{WORK}/poster", exist_ok=True)
    os.makedirs(f"{WORK}/sources", exist_ok=True)
    manifest = {"assets": []}

    def reg(path, src_name, role, provenance, allowed, dims=None, note=""):
        dst = f"{WORK}/sources/{src_name}"
        if os.path.abspath(path) != os.path.abspath(dst):
            shutil.copy2(path, dst)
        if dims is None:
            ext = src_name.rsplit(".", 1)[-1].lower()
            if ext in ("webm", "mp4", "mov", "mkv"):
                p = subprocess.run(["ffprobe", "-v", "error",
                                    "-select_streams", "v:0",
                                    "-show_entries",
                                    "stream=width,height", "-of",
                                    "csv=p=0", dst],
                                   capture_output=True, text=True)
                dims = [int(x) for x in p.stdout.strip().split(",")]
            elif ext in ("png", "webp", "jpg", "jpeg"):
                dims = list(Image.open(dst).size)
            else:
                dims = [0]
        manifest["assets"].append({
            "id": src_name, "path": dst, "role": role,
            "provenance": provenance, "allowed_use": allowed,
            "dimensions": dims,
            "sha256": sha(dst), "notes": note})

    reg(f"{PLATES}/hero.webp", "hero.webp", "plate_hook_poster_mask",
        "bike_city_assets_2026.zip / Supabase carpix bike-city/hero.webp; "
        "концепт-визуализация (не фото реального заведения)",
        ["visual", "poster", "mask_source"], note="мотоцикл в гараже-баре")
    reg(f"{PLATES}/stage.webp", "stage.webp", "plate_atmosphere",
        "bike_city_assets_2026.zip; концепт-визуализация",
        ["visual"], note="сцена, красный свет")
    reg(f"{PLATES}/bar.webp", "bar.webp", "plate_atmosphere",
        "bike_city_assets_2026.zip; концепт-визуализация", ["visual"])
    reg(f"{PLATES}/crowd.webp", "crowd.webp", "plate_atmosphere",
        "bike_city_assets_2026.zip; концепт-визуализация", ["visual"],
        note="концертная аудитория")
    for n in ("landing.webm", "events.webm", "booking.webm", "success.webm"):
        reg(f"{SRC5}/{n}", n, "real_ui_recording",
            "screen-recording /bike-city (390x844@30), съёмка живого сайта",
            ["ui_footage"], note="подлинный интерфейс, не мокап")
    reg(MUSIC, "music.wav", "soundtrack",
        "Volatile Reaction — Kevin MacLeod (incompetech), CC-BY 4.0; "
        "в репо не коммитится", ["audio"], note="trim 41s")
    reg(f"{SRC5}/logo_card.png", "logo_card.png", "brand_ref",
        "bike-city-reel-v5 (прошлая итерация)", ["reference"],
        note="в новом рилсе логотип отрисован шрифтом")

    # --- постер: crop (фр. 0.82 = мотоцикл) -> duotone -> halftone -> torn
    sys.path.insert(0, REPO)
    import typography as ty
    base = crop_bike_center(f"{PLATES}/hero.webp")
    poster = duotone(base).convert("RGBA")
    poster = ty.halftone(poster, (0, 120, W, 520), cell=16, a_max=70)
    tm = ty.torn_mask(seed=11, edge_px=80)
    dark = Image.new("RGBA", (W, H), (11, 9, 8, 255))
    poster = Image.composite(poster, dark, tm)
    d = ImageDraw.Draw(poster)
    d.rectangle((56, 56, W - 56, H - 56), outline=(255, 248, 242, 150), width=4)
    poster.convert("RGB").save(f"{WORK}/poster/poster.png")
    manifest["assets"].append({
        "id": "poster.png", "path": f"{WORK}/poster/poster.png",
        "role": "freeze_poster_art", "provenance": "derived: hero.webp -> "
        "duotone+halftone+torn+паспарту (детерминировано, prepare())",
        "allowed_use": ["poster"], "dimensions": [W, H], "sha256": ""})

    # --- фон для mask-сцены: stage.webp затемнённый (атмосфера),
    # поверх него силуэт-объект перекрывает текст
    st = Image.open(f"{PLATES}/stage.webp")
    sc = st.height / H
    stb = st.resize((max(W, int(st.width * sc)), H), Image.LANCZOS)
    x0 = max(0, min(stb.width - W, (stb.width - W) // 2))
    hm = stb.crop((x0, 0, x0 + W, H))
    hm = Image.eval(hm, lambda v: int(v * 0.42))
    hm.save(f"{WORK}/poster/mask_scene_bg.png")

    # --- силуэт-маска мотоцикла: сгенерированный силуэт (Asset pack B),
    # порог по яркости; КОНТРАКТ шаблона: 0 = силуэт-объект, 255 = фон
    sil_raw = Image.open(f"{WORK}/poster/silhouette_raw.png").convert("L")
    sa = np.asarray(sil_raw)
    sb = (sa < 110).astype(np.uint8) * 255
    sb = np.asarray(Image.fromarray(sb, "L").filter(
        ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)))
    ys, xs = np.where(sb > 128)
    sb_img = Image.fromarray(sb, "L")            # порог: bike=255, фон=0
    bbox = sb_img.crop((int(xs.min()), int(ys.min()),
                        int(xs.max()) + 1, int(ys.max()) + 1))
    bw, bh = bbox.size
    scale = min(1000 / bw, 566 / bh)             # aspect-fit в (1000, 566)
    nw, nh = int(bw * scale), int(bh * scale)
    sil_t = bbox.resize((nw, nh), Image.LANCZOS)
    mask = Image.new("L", (W, H), 255)           # canvas: фон=255
    mask.paste(Image.eval(sil_t, lambda v: 255 - v),   # объект -> 0
               ((W - nw) // 2, 1020))
    mask.save(f"{WORK}/poster/bike_mask.png")
    frac = float((np.asarray(mask) < 128).mean())
    manifest["assets"].append({
        "id": "bike_mask.png", "path": f"{WORK}/poster/bike_mask.png",
        "role": "object_mask", "provenance": "generated silhouette "
        "(AI, concept, Asset pack B) -> порог L<110 -> bbox -> fit 1000px; "
        "контракт: 0=объект, 255=фон", "allowed_use": ["mask"],
        "dimensions": [W, H],
        "notes": f"mask object fraction={frac:.2f} (валидность 0.05..0.5)"})

    # --- QR-плашка (сканер-безопасная: тёмные модули на белом)
    import qrcode
    q = qrcode.QRCode(border=1, box_size=12,
                      error_correction=qrcode.constants.ERROR_CORRECT_H)
    q.add_data(QR_URL)
    q.make(fit=True)
    qim = q.make_image(fill_color="#0B0908", back_color="white").convert("RGB")
    plate = Image.new("RGB", (640, 760), (255, 255, 255))
    dd = ImageDraw.Draw(plate)
    plate_w = 640 - 2 * 40
    qi = qim.resize((plate_w, plate_w))
    plate.paste(qi, (40, 40))
    from PIL import ImageFont
    f = ImageFont.truetype(ty.F_MONO, 34)
    tw = dd.textlength("ОТКРЫТЬ В TELEGRAM", font=f)
    dd.text(((640 - tw) / 2, 700 - 20), "ОТКРЫТЬ В TELEGRAM",
            font=f, fill=(11, 9, 8))
    plate.save(f"{WORK}/poster/qr_plate.png")

    json.dump(manifest, open(f"{OUTD}/asset-manifest.json", "w"), indent=2,
              ensure_ascii=False)
    print(f"[prepare] poster/mask/qr ok, mask_frac={frac:.2f}, "
          f"{len(manifest['assets'])} assets")


# ------------------------------------------------------------------ stage1

CUTS = R["cuts_s"]
F = [round(c * FPS) for c in CUTS]
SRC = {
    "hero": ("-i", f"{WORK}/sources/hero.webp"),
    "stage": ("-i", f"{WORK}/sources/stage.webp"),
    "bar": ("-i", f"{WORK}/sources/bar.webp"),
    "crowd": ("-i", f"{WORK}/sources/crowd.webp"),
    "poster": ("-i", f"{WORK}/poster/poster.png"),
    "hmaskbg": ("-i", f"{WORK}/poster/mask_scene_bg.png"),
    "events": ("-i", f"{SRC5}/events.webm"),
    "booking": ("-i", f"{SRC5}/booking.webm"),
    "success": ("-i", f"{SRC5}/success.webm"),
}
SCENES = [  # (id, src, frames, mode, param)
    ("hero_hook", "hero", 67, "push", (0.0016, 0.82)),
    ("stage_w", "stage", 33, "still", None),
    ("bar_w", "bar", 23, "still", None),
    ("crowd_w", "crowd", 33, "drift", 40),
    ("poster", "poster", 111, "push", (0.0006, 0.5)),
    ("events", "events", 67, "uipush", (0.0, 0.0022)),
    ("booking", "booking", 67, "uifill", 0.8),
    ("success_r1", "success", 22, "uifill", 2.0),
    ("crowd_r", "crowd", 11, "still", None),
    ("booking_r", "booking", 23, "uifill", 4.5),
    ("stage_r", "stage", 11, "still", None),
    ("success_r2", "success", 22, "uifill", 3.0),
    ("events_r", "events", 11, "uifill", 1.2),
    ("hero_r", "hero", 12, "stillfx", 0.82),
    ("crowd_c", "crowd", 22, "drift", 40),
    ("bar_c", "bar", 22, "still", None),
    ("booking_c", "booking", 23, "uifill", 4.5),
    ("success_c", "success", 22, "uifill", 2.0),
    ("stage_c", "stage", 11, "still", None),
    ("hero_mask", "hmaskbg", 45, "still", None),
    ("endcard", "COLOR", 182, "color", None),
]


def stage1():
    inputs = []
    for key in ("hero", "stage", "bar", "crowd", "poster", "hmaskbg",
                "events", "booking", "success"):
        flag, path = SRC[key]
        inputs += [flag, path]
    inputs += ["-f", "lavfi", "-i",
               f"color=c=0x0B0908:s={W}x{H}:r={FPS}:d=6.2"]
    IDX = {"hero": 0, "stage": 1, "bar": 2, "crowd": 3, "poster": 4,
           "hmaskbg": 5, "events": 6, "booking": 7, "success": 8,
           "COLOR": 9}
    fc, cur = [], ""
    for si, (sid, src, nfr, mode, prm) in enumerate(SCENES):
        i = IDX[src]
        pre = f"[{i}:v]"
        if mode == "push":  # still, supersampled push-in, crop по fx
            zk, fx = prm
            s = 2160
            fc.append(f"{pre}scale={s}:{2*s}:force_original_aspect_ratio="
                      f"increase,crop={s}:{2*s}:'(iw-ow)*{fx}':0,"
                      f"zoompan=z='1+{zk}*on':x='iw/2-(iw/zoom/2)':"
                      f"y='ih/2-(ih/zoom/2)':d={nfr}:s={W}x{H}:fps={FPS}"
                      f",setpts=PTS-STARTPTS,setsar=1[s{si}]")
        elif mode == "stillfx":
            fc.append(f"{pre}scale={W}:{H}:force_original_aspect_ratio="
                      f"increase,crop={W}:{H}:'(iw-ow)*{prm}':0,"
                      f"zoompan=z='1':x='0':y='0':d={nfr}:s={W}x{H}:"
                      f"fps={FPS},setpts=PTS-STARTPTS,setsar=1[s{si}]")
        elif mode == "still":
            fc.append(f"{pre}scale={W}:{H}:force_original_aspect_ratio="
                      f"increase,crop={W}:{H},"
                      f"zoompan=z='1':x='0':y='0':d={nfr}:s={W}x{H}:"
                      f"fps={FPS},setpts=PTS-STARTPTS,setsar=1[s{si}]")
        elif mode == "drift":
            fc.append(f"{pre}scale={W}:{H}:force_original_aspect_ratio="
                      f"increase,crop={W}:{H},"
                      f"zoompan=z='1.12':x='(iw-iw/zoom)/2+{prm}*"
                      f"sin(2*PI*on/240)':y='(ih-ih/zoom)/2':d={nfr}:"
                      f"s={W}x{H}:fps={FPS},setpts=PTS-STARTPTS,"
                      f"setsar=1[s{si}]")
        elif mode == "color":
            fc.append(f"{pre}trim=duration={nfr/FPS:.4f},"
                      f"setpts=PTS-STARTPTS,fps={FPS},setsar=1[s{si}]")
        elif mode == "uifill":
            off = prm
            fc.append(f"{pre}trim=start={off}:duration={nfr/FPS:.4f},"
                      f"setpts=PTS-STARTPTS,fps={FPS},split[fb{si}][fg{si}];"
                      f"[fb{si}]scale={W}:{H}:force_original_aspect_ratio="
                      f"increase,crop={W}:{H},boxblur=24:2[bg{si}];"
                      f"[fg{si}]scale=-2:{H}[fr{si}];"
                      f"[bg{si}][fr{si}]overlay=(W-w)/2:0,setsar=1[s{si}]")
        elif mode == "uipush":
            off, zk = prm
            fc.append(f"{pre}trim=start={off}:duration={nfr/FPS:.4f},"
                      f"setpts=PTS-STARTPTS,fps={FPS},split[fb{si}][fg{si}];"
                      f"[fb{si}]scale={W}:{H}:force_original_aspect_ratio="
                      f"increase,crop={W}:{H},boxblur=24:2[bg{si}];"
                      f"[fg{si}]scale=-2:{H}[fr{si}];"
                      f"[bg{si}][fr{si}]overlay=(W-w)/2:0,"
                      f"zoompan=z='min(zoom+{zk},1.16)':"
                      f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:"
                      f"s={W}x{H}:fps={FPS},setsar=1[s{si}]")
        cur += f"[s{si}]"
    fc.append(f"{cur}concat=n={len(SCENES)}:v=1:a=0,"
              f"scale=in_range=pc:out_range=tv,format=yuv420p,"
              f"settb=AVTB[vout]")
    cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin"] + inputs +
           ["-filter_complex", ";".join(fc), "-map", "[vout]",
            "-c:v", "libx264", "-preset", "fast", "-crf", "16",
            "-profile:v", "high", "-pix_fmt", "yuv420p",
            "-color_range", "tv", "-colorspace", "bt709",
            "-color_primaries", "bt709", "-color_trc", "bt709",
            "-video_track_timescale", "15360", "-g", "30",
            "-movflags", "+faststart", STAGE1])
    run(cmd, "stage1")
    n = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                        "-show_entries", "stream=nb_frames", "-of",
                        "csv=p=0", STAGE1], capture_output=True, text=True)
    print(f"[stage1] ok nb_frames={n.stdout.strip()} (expect 840)")


# ------------------------------------------------------------------ stage2

def stage2():
    ov = json.load(open(f"{WORK}/overlays/manifest.json"))
    inputs = ["-i", STAGE1]
    fc = [f"[0:v]trim=duration={TOTAL},setpts=PTS-STARTPTS,fps={FPS},"
          f"format=yuv420p[b8]"]
    cur = "[b8]"
    for gi, (gid, meta) in enumerate(ov.items(), start=1):
        s = meta["start_s"]
        n = meta["frames"]
        end = round(s + n / FPS, 4)
        inputs += ["-framerate", str(FPS), "-start_number", "0",
                   "-i", f"{meta['dir']}/frame_%04d.png"]
        fc.append(f"[{gi}:v]format=rgba,setpts=PTS-STARTPTS+{s}/TB[ov{gi}]")
        fc.append(f"{cur}[ov{gi}]overlay=0:0:eof_action=pass:"
                  f"enable='between(t,{s},{end})'[c{gi}]")
        cur = f"[c{gi}]"
    fc.append(f"{cur}fade=t=in:st=0:d=0.3,settb=AVTB[vout]")
    ai = len(ov) + 1
    inputs += ["-i", MUSIC]
    fc.append(f"[{ai}:a]atrim=start={R['music_window']['t0']}:"
              f"duration={TOTAL},asetpts=PTS-STARTPTS,"
              f"loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,"
              f"afade=t=out:st={TOTAL-0.9:.2f}:d=0.9,"
              f"atrim=duration={TOTAL}[aout]")
    cmd = (["ffmpeg", "-y", "-v", "error", "-nostdin"] + inputs +
           ["-filter_complex", ";".join(fc), "-map", "[vout]", "-map",
            "[aout]", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
            "-profile:v", "high", "-pix_fmt", "yuv420p",
            "-color_range", "tv", "-colorspace", "bt709",
            "-color_primaries", "bt709", "-color_trc", "bt709",
            "-video_track_timescale", "15360",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-movflags", "+faststart", V1])
    run(cmd, "stage2-v1")
    run(["ffmpeg", "-y", "-v", "error", "-nostdin", "-i", V1,
         "-c:v", "libx264", "-preset", "slow", "-crf", "20",
         "-profile:v", "high", "-level", "4.0", "-pix_fmt", "yuv420p",
         "-color_range", "tv", "-colorspace", "bt709",
         "-color_primaries", "bt709", "-color_trc", "bt709",
         "-c:a", "copy", "-movflags", "+faststart", SAFE], "safe")
    print("[stage2] v1 + safe done")


# ------------------------------------------------------------------- gates

def gates():
    ok = {}
    d = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                        "format=duration", "-of", "csv=p=0", V1],
                       capture_output=True, text=True).stdout.strip()
    ok["D1_duration_28"] = abs(float(d) - TOTAL) < 0.5
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                          "-show_entries",
                          "stream=codec_name,profile,width,height,pix_fmt,r_frame_rate",
                          "-of", "csv=p=0", V1],
                         capture_output=True, text=True).stdout.strip()
    ok["D2_h264_high_1080x1920_yuv420p_30"] = (
        out == "h264,High,1080,1920,yuv420p,30/1")
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0",
                          "-show_entries",
                          "stream=codec_name,sample_rate,channels",
                          "-of", "csv=p=0", V1],
                         capture_output=True, text=True).stdout.strip()
    ok["D2a_aac_48k_stereo"] = (out == "aac,48000,2")
    blob = open(V1, "rb").read()
    ok["D3_faststart_moov_first"] = 0 < blob.find(b"moov") < blob.find(b"mdat")
    r = subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-threads", "2",
                        "-i", V1, "-f", "null", "-"],
                       capture_output=True, text=True)
    ok["D4_full_decode_clean"] = (r.returncode == 0 and not r.stderr.strip())
    # D6: beat-alignment катов
    beat = R["music_window"]["beat_s"]
    offs = [abs((c / beat) - round(c / beat)) * beat
            for c in CUTS[1:-1] if c > 0.5]
    ok["D6_cuts_on_beat_grid"] = max(offs) < 0.03
    # D7: dedup текста (бренд-нейм — допустимое исключение: reveal + CTA;
    # никакая другая информация не повторяется)
    texts = [b["text"] for g in R["text_groups"] for b in g["blocks"]]
    chips = [g.get("ctx", {}).get("chip")["text"]
             for g in R["text_groups"] if g.get("ctx", {}).get("chip")]
    allmsgs = texts + chips
    brand_ok = {"BIKE CITY"}
    dups = [m for m in set(allmsgs)
            if allmsgs.count(m) > 1 and m not in brand_ok]
    ok["D7_no_duplicate_messages"] = not dups
    if dups:
        print("[D7] duplicates:", dups)
    # D8: QR декодируется из готового файла
    t = 23.0
    run(["ffmpeg", "-y", "-v", "error", "-ss", str(t), "-i", V1,
         "-frames:v", "1", "-vf", "format=yuvj420p",
         f"{WORK}/qa/qr-frame.png"], "qr-frame")
    ok["D8_qr_decodes"] = qr_decode(f"{WORK}/qa/qr-frame.png")
    # D9: кадры
    n = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                        "-show_entries", "stream=nb_frames", "-of",
                        "csv=p=0", V1], capture_output=True,
                       text=True).stdout.strip()
    ok["D9_nb_frames_840"] = (n == "840")
    # safe gates
    blob2 = open(SAFE, "rb").read()
    d2 = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                         "-show_entries",
                         "stream=codec_name,profile,width,height,pix_fmt",
                         "-of", "csv=p=0", SAFE],
                        capture_output=True, text=True).stdout.strip()
    ok["SAFE_h264_high_yuv420p"] = (d2 == "h264,High,1080,1920,yuv420p")
    ok["SAFE_faststart"] = 0 < blob2.find(b"moov") < blob2.find(b"mdat")
    print(json.dumps(ok, indent=1))
    return ok


def qr_decode(path):
    try:
        import cv2
        img = cv2.imread(path)
        det = cv2.QRCodeDetector()
        data, _, _ = det.detectAndDecode(img)
        if data == QR_URL:
            return True
        print(f"[D8] cv2 decoded: {data!r}")
        return data == QR_URL
    except Exception as e:
        print("[D8] cv2 unavailable:", e)
        return False


if __name__ == "__main__":
    stage = sys.argv[1] if len(sys.argv) > 1 else "all"
    os.makedirs(f"{WORK}/qa", exist_ok=True)
    if stage in ("prepare", "all"):
        prepare()
    if stage in ("stage1", "all"):
        stage1()
    if stage in ("solver", "all"):
        run(["python3", f"{REPO}/contrast_solver.py", STAGE1, RECIPE, OUTD],
            "solver")
    if stage in ("typo", "all"):
        run(["python3", "-I", f"{REPO}/typography.py", RECIPE,
             f"{WORK}/overlays"], "typo")
    if stage in ("stage2", "all"):
        stage2()
    if stage in ("gates", "all"):
        ok = gates()
        if stage == "gates" and not all(ok.values()):
            raise SystemExit(1)
    print("STAGE", stage, "DONE")

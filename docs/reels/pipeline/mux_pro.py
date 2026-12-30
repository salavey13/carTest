#!/usr/bin/env python3
"""mux_pro.py — PRO-сборка зимних рилсов: супerset mux.py + качество.

Поверх графа mux.py (fit → trim/fps → concat/xfade/stack) добавлены
РЕЦЕПТ-управляемые стадии (все опциональны, обычный рецепт работает как раньше):

  "look": {                       # кинематографический зимний грейд
     "sharpen": 0.35,             #   unsharp luma (микро-резкость скролов)
     "contrast": 1.05, "saturation": 1.07, "brightness": 0.004,
     "cool": 0.05,                #   cold shadows: colorbalance rs/bs
     "vignette": "PI/4.8",        #   мягкое затемнение углов
     "grain": 5                   #   зерно alls=5:allf=t+u (плёночная текстура)
  },
  "snow": { "file": "snow_overlay.mp4", "opacity": 1.0 },   # blend=screen
  "audio_pro": { "file": "music_intro.wav", "lufs": -14, "fade_out": 0.9 },
  "encode": { "preset": "medium", "crf": 18 },              # vs veryfast/22
  "sub_style": { ..., "glow": 1.2, "spacing": 1.2, "outline": 3.2, "shadow": 1.6 }

Тайминги сцен/сабов НЕ трогаем — монтаж бит-синхронизирован (beats.json).
Аудио этап встроен (loudnorm → afade-out → aac), т.е. mux_pro отдаёт
ГОТОВЫЙ файл за один проход, без audio_mux.sh.

Гейты mux.py сохранены: длина клипов, пересечение сабов, длительность.
"""
import json, os, subprocess, sys

def ffprobe_duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", path], capture_output=True, text=True)
    return float(out.stdout.strip())

def ass_time(t):
    m, s = divmod(t, 60)
    return f"{int(t//3600)}:{int(m):02d}:{s:05.2f}"

def accent(text, color):
    out, parts = "", text.split("|")
    for i, p in enumerate(parts):
        out += (r"{\c&H" + color + r"&}" + p + r"{\c&HFFFFFF&}") if i % 2 == 1 else p
    return out

def main():
    recipe_path = sys.argv[1] if len(sys.argv) > 1 else "recipe.json"
    r = json.load(open(recipe_path))
    outdir = r["outdir"]
    W = r.get("width", 1080); H = r.get("height", 1920); FPS = r.get("fps", 30)
    scenes = r["scenes"]
    trans = r.get("transitions", [])
    subs = r.get("subtitles", [])
    ec = r.get("endcard") or {}
    ec_dur = float(ec.get("duration", 5.0))
    sub_style = r.get("sub_style", {})
    look = r.get("look") or {}
    snow_cfg = r.get("snow") or {}
    audio_pro = r.get("audio_pro") or {}
    enc = r.get("encode") or {}

    # ── ГЕЙТ 1: клипы достаточно длинные? (known bug #3) ──────────────────
    for s in scenes:
        p = os.path.join(outdir, s.get("file", s["id"] + ".webm"))
        if not os.path.exists(p):
            sys.exit(f"FAIL: клип не найден: {p}")
        d = ffprobe_duration(p)
        need = float(s.get("offset", 0)) + float(s.get("duration", 5)) + 0.3
        if d < need:
            sys.exit(f"FAIL: {s['id']}: клип {d:.1f}s < offset+duration+0.3 ({need:.1f}s)")
        s["_path"] = p
    snow_path = os.path.join(outdir, snow_cfg["file"]) if snow_cfg.get("file") else None
    if snow_path and not os.path.exists(snow_path):
        sys.exit(f"FAIL: снег не найден: {snow_path} — прогони snow_overlay.py")
    audio_path = os.path.join(outdir, audio_pro["file"]) if audio_pro.get("file") else None
    if audio_path and not os.path.exists(audio_path):
        sys.exit(f"FAIL: музыка не найдена: {audio_path}")

    # ── ГЕЙТ 2: сабтитры не пересекаются? (known bug #4) ──────────────────
    # Исключение 1: спроектированные карточки (\an7 top-left, раздельные
    # базлайназы по контракту) легитимно живут в одном окне.
    # Исключение 2 (v2, boss pro-trick layout): РАЗНЫЕ ТРЕТИ — center (\an5),
    # top (\an8), bottom-чипы (\an2 с явным pos) — легитимно сосуществуют;
    # пересечение В ОДНОЙ зоне по-прежнему фейл (защита от реальных багов).
    def is_card_line(s):
        return r"\an7" in (s.get("anim") or "")
    import re as _re
    def _zone(s):
        a = s.get("anim") or ""
        m = _re.search(r"\\an(\d)", a)
        an = m.group(1) if m else ""
        pm = _re.search(r"\\(?:pos|move)\((\d+),(\d+)", a)
        y = int(pm.group(2)) if pm else None
        if an == "8":
            return "top"
        if an == "5":
            return "center"
        if an == "7":
            return "card"
        if y is not None:
            return "bottom"          # \an2 with explicit y (chips)
        return "bottom-free"        # legacy \an2 margin-based subs
    def _overlap_ok(a, b):
        za, zb = _zone(a), _zone(b)
        if za != zb:
            return za == "card" or zb == "card" or ("free" not in za and "free" not in zb)
        return za == "card"           # same zone: only designed cards may share
    ordered = sorted(subs, key=lambda x: x["start"])
    for a, b in zip(ordered, ordered[1:]):
        if b["start"] < a["end"] - 0.001:
            if _overlap_ok(a, b):
                continue
            sys.exit(f"FAIL: сабы пересекаются: «{a['text']}» и «{b['text']}»")

    # ── таймлайн ──────────────────────────────────────────────────────
    n = len(scenes)
    has_ec = bool(ec.get("image"))
    durs = [float(s.get("duration", 5)) for s in scenes] + ([ec_dur] if has_ec else [])
    total_labels = len(durs)
    t_of = lambda k: (trans[k] if k < len(trans) else {"type": "cut"})
    overlap = lambda k: 0.0 if t_of(k).get("type") == "cut" else float(t_of(k).get("dur", 0.6))
    total = sum(durs) - sum(overlap(k) for k in range(total_labels - 1))
    print(f"plan: {n} сцен, total={total:.1f}s "
          f"(look={'on' if look else 'off'}, snow={'on' if snow_path else 'off'}, "
          f"audio_pro={'on' if audio_path else 'off'})")

    # ── ASS сабтитры (PRO: glow-край, трекинг, мягкая тень) ────────────
    ass_path = os.path.join(outdir, r.get("slug", "reel") + "-subs.ass")
    accent_hex = sub_style.get("accent_bgr", "81B910")
    align = sub_style.get("alignment", 8)
    margin_def = 320 if align == 8 else 60
    glow = sub_style.get("glow")
    spacing = sub_style.get("spacing", 0)
    outline = sub_style.get("outline", 5 if glow else 3)
    shadow = sub_style.get("shadow", 1.5 if glow else 0)
    pop = (r"{\fad(90,110)\fscx76\fscy76\t(0,130,\fscx108\fscy108)"
           r"\t(130,230,\fscx100\fscy100)"
           + (r"\blur" + f"{glow}" if glow else "") + "}")
    lines = [
        "[Script Info]", "ScriptType: v4.00+",
        f"PlayResX: {W}", f"PlayResY: {H}",
        "WrapStyle: 2", "ScaledBorderAndShadow: yes",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: Pop,DejaVu Sans,{sub_style.get('fontsize', 62)},&H00FFFFFF,&H000000FF,&H00101010,&H90000000,-1,0,0,0,100,100,{spacing},0,1,{outline},{shadow},{align},60,60,{sub_style.get('margin_v', margin_def)},1",
        "Style: Chip,DejaVu Sans,44,&H00FFFFFF,&H000000FF,&H001A1210&,&H00000000,-1,0,0,0,100,100,2,0,3,14,0,2,60,60,200,1",
        "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    for s in ordered:
        fs_tag = f"{{\\fs{int(s['fs'])}}}" if s.get("fs") else ""
        # per-sub anim override: full ASS tag string (partial reveal, \move, \clip…);
        # default stays the proven pop (v12+). Positioning via \an/\pos inside anim.
        tag = s.get("anim") or pop
        style = s.get("style", "Pop")
        lines.append(f"Dialogue: 0,{ass_time(s['start'])},{ass_time(s['end'])},{style},,0,0,0,,{tag}{fs_tag}{accent(s['text'], accent_hex)}")
    with open(ass_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("ass ok:", ass_path)

    # ── входы ──────────────────────────────────────────────────────────
    inputs, chains = [], []
    for i, s in enumerate(scenes):
        inputs += ["-ss", f"{s.get('offset', 0)}", "-i", s["_path"]]
    idx_snow = len(scenes)
    if snow_path:
        inputs += ["-i", snow_path]
    idx_audio = idx_snow + (1 if snow_path else 0)
    if audio_path:
        inputs += ["-i", audio_path]
    if has_ec:
        inputs += ["-loop", "1", "-framerate", str(FPS), "-t", f"{ec_dur}",
                   "-i", os.path.join(outdir, ec["image"])]
    # END image input index: scenes [0..n-1], snow, audio, endcard last.
    # (latent-bug fix: chains below previously labeled the endcard slot [n:v],
    # which is the SNOW file when snow is on — endcard rendered black)
    idx_ec = len(scenes) + (1 if snow_path else 0) + (1 if audio_path else 0)

    def fit(i):
        mode = scenes[i].get("fit", "blur-fill")
        if mode == "cover":
            return f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}"
        if mode == "crop9x16":
            return f"crop=ih*9/16:ih,scale={W}:{H}"
        return (f"split[fg{i}][bg{i}];"
                f"[bg{i}]scale={W}:{H}:force_original_aspect_ratio=increase,"
                f"crop={W}:{H},boxblur=18:2[bgo{i}];"
                f"[fg{i}]scale=-2:{H}[fgs{i}];"
                f"[bgo{i}][fgs{i}]overlay=(W-w)/2:0")

    exclude = set(look.get("exclude_scenes", []))
    grain = look.get("grain", 0)

    def scene_look(sid):
        """Пер-сценный грейд. На графике с градиентами (карточки, интро,
        эндкард) — БЕЗ unsharp и БЕЗ шума: per-frame случайный шум = шиммер
        (регрессия «gradient jitter» v13), unsharp на панорамах столов = ползущие
        края. Живые скроллы получают полный look.
        Статичные transform'ы (eq/colorbalance/vignette) — везде, они не мерцают."""
        if not look:
            return ""
        parts = []
        clean = sid in exclude
        if not clean and look.get("sharpen", 0.35):
            parts.append(f"unsharp=5:5:{look['sharpen']}:5:5:0.0")
        parts.append(f"eq=contrast={look.get('contrast', 1.05)}"
                     f":saturation={look.get('saturation', 1.07)}"
                     f":brightness={look.get('brightness', 0.004)}")
        cool = look.get("cool", 0.05)
        parts.append(f"colorbalance=rs=-{cool}:bs={cool}:rm=-{cool/2}:bm={cool/2}")
        if look.get("vignette", "PI/4.8"):
            parts.append(f"vignette=angle={look.get('vignette')}")
        if not clean and grain:
            parts.append(f"noise=alls={grain}:allf=t+u")
        return "," + ",".join(parts)

    for i in range(total_labels):
        d = durs[i]
        src = f"[{i}:v]" if i < n else f"[{idx_ec}:v]"
        f = fit(i) if i < n else f"scale={W}:{H}"
        sid = scenes[i]["id"] if i < n else "endcard"
        lk = scene_look(sid)
        chains.append(f"{src}{f}{lk},setsar=1,trim=duration={d:.3f},setpts=PTS-STARTPTS,fps={FPS},settb=AVTB[v{i}]")

    # ── переходы (механика mux.py, выверено на ffmpeg 7.x) ──────────────
    acc = durs[0]
    cur = "[v0]"
    for k in range(1, total_labels):
        t = t_of(k - 1)
        nxt, out = f"[v{k}]", f"[x{k}]"
        dur = float(t.get("dur", 0.6))
        if t.get("type") == "xfade":
            eff = t.get("effect", "fade")
            chains.append(f"{cur}{nxt}xfade=transition={eff}:duration={dur:.3f}:offset={acc - dur:.3f}{out}")
            acc = acc - dur + durs[k]
        elif t.get("type") == "stack":
            frm = t.get("from", "bottom")
            dx, dy = {"bottom": (0, -H), "top": (0, H),
                      "left": (-W, 0), "right": (W, 0)}[frm]
            out_len = acc - dur + durs[k]
            chains.append(
                f"{nxt}format=yuva420p,"
                f"tpad=start_duration={acc:.3f}:start_mode=add:color=black@0.0,"
                f"geq=lum='p(X,Y)':cb='p(X,Y)':cr='p(X,Y)'"
                f":a='if(lt(T,{acc:.3f}),0,if(lt(T,{acc+dur:.3f}),255*(T-{acc:.3f})/{dur:.3f},255))'[nw{k}];"
                f"{cur}[nw{k}]overlay=x='{dx}*(1-max(0,min((t-{acc:.3f})/{dur:.3f},1)))'"
                f":y='{dy}*(1-max(0,min((t-{acc:.3f})/{dur:.3f},1)))',"
                f"trim=duration={out_len:.3f},setpts=PTS-STARTPTS,fps={FPS}{out}"
            )
            acc = out_len
        else:  # cut
            chains.append(f"{cur}{nxt}concat=n=2:v=1:a=0{out}")
            acc = acc + durs[k]
        cur = out

    # ── PRO-стадии: снег → сабы → фейды (грейд теперь пер-сценный) ─────
    post = cur
    if snow_path:
        op = float(snow_cfg.get("opacity", 1.0))
        # blend=screen в YUV «просеивает» и хрома-плоскости → розовый сдвиг.
        # Смешиваем в RGB (gbrp): снег серый = R=G=B, экран чисто осветляет.
        chains.append(f"[{idx_snow}:v]fps={FPS},scale={W}:{H},format=gbrp[snowv]")
        chains.append(f"{post}format=gbrp[mainrgb]")
        chains.append(f"[mainrgb][snowv]blend=all_mode=screen:all_opacity={op}:shortest=1,"
                      f"format=yuv420p[snowed]")
        post = "[snowed]"
    chains.append(f"{post}ass={ass_path},"
                  f"fade=t=in:st=0:d=0.4,"
                  f"fade=t=out:st={total-0.7:.2f}:d=0.7,"
                  # pc->tv range normalization (reset-v2 lesson): PNG-цепки дают
                  # yuvj420p full-range тег — контрактом строго yuv420p/tv
                  f"scale=out_range=tv,format=yuv420p[vout]")

    # ── аудио PRO: loudnorm → мягкий конец ─────────────────────────────
    maps = ["-map", "[vout]"]
    if audio_path:
        lufs = audio_pro.get("lufs", -14)
        fade_out = audio_pro.get("fade_out", 0.9)
        # ЛИНЕЙНАЯ нормализация громкости (two-pass): однопроходный loudnorm —
        # это AGC, он «качает» тихие интро и расцепляет мастер с источником
        # (урок QA winter-irbis-reel-b: corr-проба хвоста падала до ~0).
        meas = subprocess.run(["ffmpeg", "-nostdin", "-i", audio_path, "-af",
                               f"loudnorm=I={lufs}:TP=-1.5:LRA=11:print_format=json",
                               "-f", "null", "-"], capture_output=True, text=True)
        gain = 0.0
        try:
            js = meas.stderr[meas.stderr.rfind("{"):meas.stderr.rfind("}") + 1]
            gain = lufs - float(json.loads(js)["input_i"])
        except Exception:
            gain = 0.0
        chains.append(
            f"[{idx_audio}:a]atrim=duration={total+0.5:.3f},"
            f"volume={gain:.2f}dB,"
            f"aresample=48000,"
            f"afade=t=out:st={total-0.9:.2f}:d={fade_out},"
            f"atrim=duration={total:.3f}[aout]")
        maps += ["-map", "[aout]"]

    fc = ";".join(chains)
    final = os.path.join(outdir, f"{r.get('slug', 'reel')}.mp4")
    preset = enc.get("preset", "veryfast")
    crf = enc.get("crf", 22)
    cmd = ["ffmpeg", "-y", "-v", "error", "-nostdin", *inputs,
           "-filter_complex", fc, *maps,
           "-c:v", "libx264", "-preset", preset, "-crf", str(crf),
           "-profile:v", "high", "-pix_fmt", "yuv420p",
           "-color_range", "tv", "-colorspace", "bt709",
           "-color_primaries", "bt709", "-color_trc", "bt709",
           "-movflags", "+faststart"]
    if audio_path:
        cmd += ["-c:a", "aac", "-b:a", "192k", "-ar", "48000"]
    cmd += [final]
    print("encode:", f"libx264 {preset} crf{crf} high-profile",
          "+ aac 192k" if audio_path else "(без звука)")
    subprocess.run(cmd, check=True)

    got = ffprobe_duration(final)
    print(f"FINAL: {final} {os.path.getsize(final)}B {got:.2f}s (plan {total:.1f}s)")
    if abs(got - total) > 1.5:
        sys.exit(f"FAIL: длительность {got:.2f} ≠ план {total:.1f}")

if __name__ == "__main__":
    main()

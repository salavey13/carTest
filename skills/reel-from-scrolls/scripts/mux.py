#!/usr/bin/env python3
"""reel-from-scrolls: mux сцен в один 9:16 mp4 по recipe.json.

Возможности:
  - fit-режимы: cover | blur-fill | crop9x16
  - переходы МЕЖДУ сценами: stack (карта поверх карты, подложка видна
    СНИЗУ — «page on top of page»), xfade (fade/slideleft/circleopen/…),
    cut (нет перехода)
  - scene.speed: замедление в посте (setpts*k) + scene.smooth:
    minterpolate (плавные слоу-мо без степпинга) — known bug #20: после
    setpts*k стрим VFR, minterpolate ставит ДО fps, не после
  - scene.image: still-кадр из PNG (-loop 1): логотип-карточки, эндкарды
  - thumbnail_scene: гейт (known bug #21) — середина ФАЙЛА обязана попасть
    в указанную сцену (автотхумбнал рилсов), иначе FAIL
  - ASS поп-ин сабтитры-хайлайты (верх-центр, scale-поп, |акцент|)
  - QR-эндкард картой (или still-сценой — тогда можно сцена ПОСЛЕ него)
  - ГЕЙТЫ (fail-fast, см. Known bugs): длина клипов vs offset+duration/speed,
    пересечение сабов, длительность финала, mid-frame в thumbnail_scene.

Сборка — одним filter_complex (never mpegts-concat: known bug #2).
Таймлайн: xfade/stack перекрывают сцены на dur →
total = Σdurations − Σtransition_durs.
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

    # ── ГЕЙТ 1: клипы достаточно длинные? (known bug #3, speed-aware) ─────
    for s in scenes:
        if s.get("image"):          # still-кадр: гейт длины не нужен
            p = os.path.join(outdir, s["image"])
            if not os.path.exists(p):
                sys.exit(f"FAIL: still не найден: {p}")
            s["_path"] = p
            continue
        p = os.path.join(outdir, s.get("file", s["id"] + ".webm"))
        if not os.path.exists(p):
            sys.exit(f"FAIL: клип не найден: {p} — прогони record.sh")
        d = ffprobe_duration(p)
        speed = float(s.get("speed", 1.0))
        raw = float(s.get("duration", 5)) / speed
        need = float(s.get("offset", 0)) + raw + 0.3
        if d < need:
            sys.exit(f"FAIL: {s['id']}: клип {d:.1f}s < offset+raw/speed+0.3 ({need:.1f}s) — перезапиши сцену")
        s["_path"] = p

    # ── ГЕЙТ 2: сабтитры не пересекаются? (known bug #4) ──────────────────
    ordered = sorted(subs, key=lambda x: x["start"])
    for a, b in zip(ordered, ordered[1:]):
        if b["start"] < a["end"] - 0.001:
            sys.exit(f"FAIL: сабы пересекаются: «{a['text']}» [{a['start']}–{a['end']}] и «{b['text']}» [{b['start']}–{b['end']}]")

    # ── таймлайн с учётом перекрытий переходов ────────────────────────────
    n = len(scenes)
    has_ec = bool(ec.get("image"))
    durs = [float(s.get("duration", 5)) for s in scenes] + ([ec_dur] if has_ec else [])
    total_labels = len(durs)
    t_of = lambda k: (trans[k] if k < len(trans) else {"type": "cut"})
    overlap = lambda k: 0.0 if t_of(k).get("type") == "cut" else float(t_of(k).get("dur", 0.6))
    total = sum(durs) - sum(overlap(k) for k in range(total_labels - 1))
    print(f"plan: {n} сцен{' + эндкард' if has_ec else ''}, total={total:.1f}s")

    # ── ASS сабтитры ───────────────────────────────────────────────────────
    # alignment: 8 = верх-центр (дефолт), 2 = НИЗ-центр (когда верх кадра
    # сам по себе информационно тяжёлый — правило «4-й стены»). 
    align = int(sub_style.get("alignment", 8))
    default_mv = 320 if align == 8 else 170
    ass_path = os.path.join(outdir, r.get("slug", "reel") + "-subs.ass")
    accent_hex = sub_style.get("accent_bgr", "81B910")  # emerald BGR
    pop = (r"{\fad(90,110)\fscx76\fscy76\t(0,130,\fscx108\fscy108)"
           r"\t(130,230,\fscx100\fscy100)}")
    lines = [
        "[Script Info]", "ScriptType: v4.00+",
        f"PlayResX: {W}", f"PlayResY: {H}",
        "WrapStyle: 2", "ScaledBorderAndShadow: yes",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: Pop,DejaVu Sans,{sub_style.get('fontsize', 62)},&H00FFFFFF,&H000000FF,&H00101010,&H90000000,-1,0,0,0,100,100,0,0,1,5,1.5,{align},60,60,{sub_style.get('margin_v', default_mv)},1",
        "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    for s in ordered:
        lines.append(f"Dialogue: 0,{ass_time(s['start'])},{ass_time(s['end'])},Pop,,0,0,0,,{pop}{accent(s['text'], accent_hex)}")
    with open(ass_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("ass ok:", ass_path)

    # ── нормализация сцен → [v{i}] ────────────────────────────────────────
    inputs, chains = [], []
    for s in scenes:
        if s.get("image"):
            inputs += ["-loop", "1", "-framerate", str(FPS),
                       "-t", f"{float(s.get('duration', 3)):.3f}", "-i", s["_path"]]
        else:
            inputs += ["-ss", f"{s.get('offset', 0)}", "-i", s["_path"]]
    if has_ec:
        inputs += ["-loop", "1", "-framerate", str(FPS), "-t", f"{ec_dur}",
                   "-i", os.path.join(outdir, ec["image"])]

    # ── BGM (epic_music.py / любой wav): afade-out + -shortest ───────────
    audio = r.get("audio") or {}
    has_audio = bool(audio.get("file"))
    if has_audio:
        inputs += ["-i", os.path.join(outdir, audio["file"])]
        a_idx = total_labels  # индекс аудио-входа = после всех видео-входов
        audio_chain = (f";[{a_idx}:a]volume={float(audio.get('gain', 1.0))},"
                       f"afade=t=out:st={max(total-1.3, 0):.2f}:d=1.2[aout]")

    def fit(i):
        mode = scenes[i].get("fit", "blur-fill")
        if scenes[i].get("image"):
            return f"scale={W}:{H}"
        if mode == "cover":
            return f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}"
        if mode == "crop9x16":
            return f"crop=ih*9/16:ih,scale={W}:{H}"
        return (f"split[fg{i}][bg{i}];"
                f"[bg{i}]scale={W}:{H}:force_original_aspect_ratio=increase,"
                f"crop={W}:{H},boxblur=18:2[bgo{i}];"
                f"[fg{i}]scale=-2:{H}[fgs{i}];"
                f"[bgo{i}][fgs{i}]overlay=(W-w)/2:0")

    for i in range(total_labels):
        d = durs[i]
        if i < n:
            f = fit(i)
            src = f"[{i}:v]"
        else:
            f = f"scale={W}:{H}"
            src = f"[{i}:v]"
        # NB: fps ПОСЛЕ trim/setpts — xfade требует известного CFR на входе,
        # а trim сбрасывает frame rate (ffmpeg отдаёт 1/0 → xfade падает).
        # speed: замедление в посте; smooth: minterpolate гасит степпинг
        # (known bug #20: minterpolate должен стоять ПОСЛЕ setpts*k — вход
        # VFR — и ДО fps=CFR).
        speed = float(scenes[i].get("speed", 1.0))
        smooth = bool(scenes[i].get("smooth")) and speed > 1.0
        slow = f"setpts=(PTS-STARTPTS)*{speed:.3f}" if speed != 1.0 else "setpts=PTS-STARTPTS"
        mid = f",minterpolate=fps={FPS}:mi_mode=mci:me_mode=bidir" if smooth else ""
        raw = d / speed if speed != 1.0 else d
        chains.append(f"{src}{f},setsar=1,trim=duration={raw:.3f},{slow}{mid},fps={FPS}[v{i}]")

    # ── переходы: попарная склейка с накоплением ──────────────────────────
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
            # «page on top of page»: новая сцена въезжает картой поверх
            # старой, подложка (старая) видна снизу до конца перехода.
            # Механика ffmpeg 7.x (выверено тестами):
            #   overlay без флагов живёт max(old, new); авто-repeat
            #   основного входа даёт «замороженный» фон после его конца.
            # Поэтому: новую сдвигаем прозрачным tpad-хвостом на acc
            #   (старт за пределами старой сцены), fade-in alpha за dur,
            #   скольжение x/y от края к 0, и trim до acc-dur+durs[k].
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

    # ── ГЕЙТ 4: автотхумбнал (known bug #21) ─────────────────────────────
    # платформы берут превью рилса из СЕРЕДИНЫ файла: середина обязана
    # попасть внутрь thumbnail_scene.
    ts_id = r.get("thumbnail_scene")
    if ts_id:
        # кумулятивные начала; точно для cut-only (у нас все кат-переходы)
        acc2 = 0.0
        span = None
        for k, dd in enumerate(durs):
            sid = scenes[k]["id"] if k < n else "endcard"
            if sid == ts_id:
                span = (acc2, acc2 + dd)
            acc2 += dd
        if span is None:
            sys.exit(f"FAIL: thumbnail_scene '{ts_id}' не найдена среди сцен")
        mid_t = total / 2
        if not (span[0] + 0.12 < mid_t < span[1] - 0.12):
            sys.exit(f"FAIL: середина файла t={mid_t:.2f} вне thumbnail_scene '{ts_id}' "
                     f"[{span[0]:.2f}..{span[1]:.2f}] — подвинь сцену/длину (bug #21)")
        print(f"thumbnail: середина t={mid_t:.2f}s внутри '{ts_id}' [{span[0]:.2f}..{span[1]:.2f}] ✓")

    fc = (";".join(chains)
          + f";{cur}ass={ass_path},fade=t=in:st=0:d=0.4,"
          + f"fade=t=out:st={total-0.7:.2f}:d=0.7[vout]")
    if has_audio:
        fc += audio_chain

    final = os.path.join(outdir, f"{r.get('slug', 'reel')}.mp4")
    cmd = ["ffmpeg", "-y", "-v", "error", *inputs,
           "-filter_complex", fc, "-map", "[vout]"]
    if has_audio:
        cmd += ["-map", "[aout]", "-c:a", "aac", "-b:a", "160k", "-shortest"]
    cmd += ["-c:v", "libx264", "-preset", "veryfast", "-crf", "22",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart", final]
    subprocess.run(cmd, check=True)

    got = ffprobe_duration(final)
    print(f"FINAL: {final} {os.path.getsize(final)}B {got:.2f}s (plan {total:.1f}s)")
    if abs(got - total) > 1.0:
        sys.exit(f"FAIL: длительность {got:.2f} ≠ план {total:.1f} — проверь переходы/клипы")

if __name__ == "__main__":
    main()

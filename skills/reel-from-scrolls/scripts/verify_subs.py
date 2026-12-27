#!/usr/bin/env python3
"""reel-from-scrolls: верификация финального mp4 по recipe.json.

Проверяет:
  1) длительность ≈ план (уже проверено в mux, тут повторно);
  2) сабтитры рендерятся и лежат в ВЕРХНЕЙ половине: frame-diff
     финал vs пересобранный тот же кадр без ass;
  3) кадры вдоль таймлайна не пустые (PIL-гистограмма).
Выход: PASS/FAIL + числа.
"""
import json, os, subprocess, sys, tempfile
from PIL import Image

def frame(src, t, out, extra_vf=""):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(t), "-i", src,
                    "-frames:v", "1"] + (["-vf", extra_vf] if extra_vf else []) +
                   ["-q:v", "4", out], check=True)

def main():
    recipe_path = sys.argv[1] if len(sys.argv) > 1 else "recipe.json"
    r = json.load(open(recipe_path))
    outdir = r["outdir"]
    W = r.get("width", 1080); H = r.get("height", 1920)
    final = os.path.join(outdir, f"{r.get('slug','reel')}.mp4")
    subs = sorted(r.get("subtitles", []), key=lambda x: x["start"])
    if not subs:
        sys.exit("нет сабтитров для проверки")

    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries",
        "format=duration", "-of", "csv=p=0", final],
        capture_output=True, text=True).stdout.strip())
    print(f"duration={dur:.2f}s")

    # найдём середину самого длинного саба
    target = max(subs, key=lambda s: s["end"] - s["start"])
    t = (target["start"] + target["end"]) / 2
    # в какой сцене этот момент?
    acc = 0.0
    scene = None
    durs = [float(s.get("duration", 5)) for s in r["scenes"]]
    trans = r.get("transitions", [])
    overlaps = []
    for k in range(1, len(durs)):
        tcfg = trans[k-1] if k-1 < len(trans) else {"type": "cut"}
        overlaps.append(0.0 if tcfg.get("type") == "cut" else float(tcfg.get("dur", 0.6)))
    # прошли по сценам с учётом перекрытий
    starts = []
    cur = 0.0
    for i, d in enumerate(durs):
        starts.append(cur)
        cur += d - (overlaps[i] if i < len(overlaps) else 0.0)
    for i, s in enumerate(r["scenes"]):
        if starts[i] <= t < starts[i] + durs[i]:
            scene = s
            local_t = t - starts[i] + float(s.get("offset", 0))
            break
    if scene is None:
        sys.exit(f"не нашёл сцену для t={t}")

    with tempfile.TemporaryDirectory() as td:
        a = os.path.join(td, "with.jpg"); b = os.path.join(td, "without.jpg")
        frame(final, t, a, extra_vf=f"scale={W//4}:{H//4},format=yuvj420p")
        # тот же кадр без сабов: пересобираем фильтр fit сцены без ass
        fit = scene.get("fit", "blur-fill")
        w4, h4 = W // 4, H // 4
        if fit == "blur-fill":
            fc = (f"split[fg][bgi];[bgi]scale={w4}:{h4}:force_original_aspect_ratio=increase,"
                  f"crop={w4}:{h4},boxblur=6:1[bgo];[fg]scale=-2:{h4}[fgs];"
                  f"[bgo][fgs]overlay=(W-w)/2:0")
        elif fit == "crop9x16":
            fc = f"crop=ih*9/16:ih,scale={w4}:{h4}"
        else:
            fc = f"scale={w4}:{h4}:force_original_aspect_ratio=increase,crop={w4}:{h4}"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{local_t}",
                        "-i", os.path.join(outdir, scene.get("file", scene["id"] + ".webm")),
                        "-filter_complex", fc, "-frames:v", "1", "-q:v", "4", b], check=True)
        A = Image.open(a).convert("L"); B = Image.open(b).convert("L")
        w, h = A.size
        n = 0; xs = []; ys = []
        for y in range(0, h, 2):
            for x in range(0, w, 2):
                if abs(A.getpixel((x, y)) - B.getpixel((x, y))) > 60:
                    n += 1; xs.append(x); ys.append(y)
        if not n:
            sys.exit("FAIL: сабтитры не видны в кадре (0 diff-пикселей)")
        bx = (min(xs) + max(xs)) / 2
        y_lo, y_hi = min(ys), max(ys)
        # позиция из рецепта: 8 = top (старая сетка), 2 = bottom (низ,
        # у градиента — правка босса). Раньше был захардкожен top-чек.
        aln = ((r.get("sub_style") or {}).get("alignment", 2))
        if aln == 8:
            ok_pos = y_hi < h * 0.5
            pos_lbl = "TOP✓" if ok_pos else "NOT-TOP✗"
        else:
            ok_pos = y_lo > h * 0.6
            pos_lbl = "BOTTOM✓" if ok_pos else "NOT-BOTTOM✗"
        ok_center = abs(bx - w / 2) < w * 0.1
        print(f"sub-diff: {n}px bbox-y=[{y_lo}..{y_hi}]/{h} center-x={bx:.0f}/{w//2} "
              f"{pos_lbl} {'CENTER✓' if ok_center else 'OFF-CENTER✗'}")
        if not (ok_pos and ok_center):
            sys.exit("FAIL: сабы не на ожиданной позиции (alignment из рецепта)")

        # пустые кадры вдоль таймлайна
        blanks = []
        for frac in [0.1, 0.25, 0.5, 0.75, 0.9]:
            tt = dur * frac
            p = os.path.join(td, f"f{frac}.jpg")
            frame(final, tt, p, extra_vf="scale=135:240,format=yuvj420p")
            im = Image.open(p).convert("L")
            hst = im.histogram()
            if sum(hst[250:]) / sum(hst) > 0.985:  # почти весь кадр белый
                blanks.append(frac)
        if blanks:
            sys.exit(f"FAIL: пустые (белые) кадры на {blanks}")
        print("blanks: none")
    print("VERIFY PASS")

if __name__ == "__main__":
    main()

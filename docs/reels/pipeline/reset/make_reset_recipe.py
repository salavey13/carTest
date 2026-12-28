#!/usr/bin/env python3
"""make_reset_recipe.py — рецепт флагмана «ЗИМА РЕШАЕТ» + климакс-лаборатория.

Климакс-лаб: цена героя входит с 3 измеренными офсетами относительно
самого сильного onset (16.50):
  A = -0.10 c (антиципация до хита)   B = +0.18 c (после хита)   C = +0.35 c
Каждый вариант — комп по той же цепочке, что в mux_pro (base 10-bit →
yuva-оверлеи → snow screen в 10-бит RGB), 6-сек кроп. Выбор — по файлам,
не на глаз из головы: сборка 3 стоп-кадров + клипы для просмотра.
"""
import json, os, subprocess

A = "/home/z/my-project/work/creative-reset"
R = "/home/z/my-project/cartest/docs/reels/vipbike-winter-reset-v1"
DL = "/home/z/my-project/download/winter-reset-reel"
os.makedirs(R, exist_ok=True)
os.makedirs(DL, exist_ok=True)
# файлы, которые mux резолвит относительно outdir
import shutil
for f in ["snow_overlay_medium.mp4", "music_intro.wav"]:
    dst = f"{DL}/{f}"
    if not os.path.exists(dst):
        shutil.copy(f"/home/z/my-project/download/winter-irbis-reel/{f}", dst)
shutil.rmtree(f"{DL}/scenes", ignore_errors=True)
shutil.copytree(f"{A}/scenes", f"{DL}/scenes")

plan = json.load(open(f"{A}/beat_plan.json"))
HIT = plan["climax_start"]  # 16.50

recipe = {
    "slug": "vipbike-winter-reset-v1",
    "outdir": DL,
    "tenbit": True,
    "canvas": {"width": 1080, "height": 1920},
    "fps": 30,
    "scenes": [
        {"id": "s0", "file": "scenes/s0_intro.mp4", "duration": 3.084},
        {"id": "s1", "file": "scenes/s1_mask.mp4", "duration": 1.376},
        {"id": "s2", "file": "scenes/s2_card.mp4", "duration": 3.13},
        {"id": "s3", "file": "scenes/s3_card.mp4", "duration": 3.215},
        {"id": "s4", "file": "scenes/s4_card.mp4", "duration": 2.694},
        {"id": "s5", "file": "scenes/s5_card.mp4", "duration": 3.241},
        {"id": "s6", "file": "scenes/s6_climax.mp4", "duration": 3.35},
        {"id": "s7", "file": "scenes/s7_end.mp4", "duration": 3.45},
    ],
    "look": {"exclude_scenes": ["s0", "s1", "s7"], "grain": 0,
             "contrast": 1.05, "saturation": 1.07, "brightness": 0.003, "sharpen": 0.35,
             "cool": 0.04, "vignette": "PI/4.8"},
    "transitions": [
        {"type": "xfade", "dur": 0.24, "effect": "fade"},
        {"type": "cut"}, {"type": "cut"}, {"type": "cut"},
        {"type": "cut"}, {"type": "cut"},
        {"type": "xfade", "dur": 0.30, "effect": "fade"},
    ],
    "snow": {"file": "snow_overlay_medium.mp4",
             "opacity": 1.0, "fps": 30},
    "audio_pro": {"file": "music_intro.wav"},
    "subtitles": [
        {"start": 0.50, "end": 2.70, "text": "гараж-сейл |VIP BIKE|"},
        {"start": 4.45, "end": 7.15, "text": "|Sequence Zero| — 800 000 ₽"},
        {"start": 7.55, "end": 10.40, "text": "|Y-VOLT Surge V| — 495 000 ₽"},
        {"start": 10.80, "end": 13.10, "text": "|Falcon GT| — 372 000 ₽"},
        {"start": 13.50, "end": 16.15, "text": "|IRBIS SF300 PRO| — 564 000 ₽"},
        {"start": 16.75, "end": 19.25, "text": "Falcon — |от 280 000 ₽|"},
        {"start": 19.80, "end": 22.80, "text": "5 байков — |к весне готов|"},
    ],
    "sub_style": {"fontsize": 58, "alignment": 2, "margin_v": 60, "accent_bgr": "EED322", "glow": 1.2, "spacing": 1.2, "outline": 3.2, "shadow": 1.6},
    "typography": [],  # заполнит build_typography(climax_offset)
    "encode": {"preset": "medium", "crf": 18},
}

OV = f"{A}/overlays"
BASE_TYPO = [
    {"png_dir": f"{OV}/intro_slam", "start": 1.39},
    {"png_dir": f"{OV}/mask", "start": 2.95},
    {"png_dir": f"{OV}/price_seq", "start": 4.40},
    {"png_dir": f"{OV}/price_yvolt", "start": 7.53},
    {"png_dir": f"{OV}/price_gt", "start": 10.75},
    {"png_dir": f"{OV}/price_sf", "start": 13.44},
    {"png_dir": f"{OV}/climax_slam", "start": HIT},
]


def build_typography(climax_price_start):
    t = list(BASE_TYPO)
    t.append({"png_dir": f"{OV}/climax_price", "start": round(climax_price_start, 3)})
    t.append({"png_dir": f"{OV}/endcard", "start": 19.65})
    return t


if __name__ == "__main__":
    # климакс-лаб: 3 кандидата, ДВУХСТАПЕНЧАТЫЙ рендер — 19 входов в одном
    # графе = OOM (rc -9) в 4ГБ песочнице: stage1 base-композит, stage2
    # типографика+сабы+аудио (11 входов, без сцен-цепей).
    import copy
    MUX = "/home/z/my-project/cartest/docs/reels/pipeline/mux_pro.py"
    lab = f"{A}/climax-lab"
    os.makedirs(lab, exist_ok=True)
    variants = {"A_prehit": HIT - 0.10, "B_after": HIT + 0.18, "C_late": HIT + 0.35}
    for name, off in variants.items():
        stage1 = {k: copy.deepcopy(recipe[k]) for k in
                  ("slug", "outdir", "tenbit", "canvas", "fps", "scenes",
                   "transitions", "snow", "look", "encode")}
        stage1["slug"] = f"reset-base-{name}"
        stage1["encode"] = {"preset": "medium", "crf": 16}
        p1 = f"{lab}/recipe_{name}_s1.json"
        json.dump(stage1, open(p1, "w"), ensure_ascii=False, indent=2)
        r = subprocess.run(["python3", MUX, p1], capture_output=True, text=True)
        if r.returncode != 0:
            print(name, "stage1 FAIL", r.stdout[-300:], r.stderr[-200:])
            raise SystemExit(1)

        stage2 = {
            "slug": "vipbike-winter-reset-v1", "outdir": DL, "tenbit": True,
            "canvas": {"width": 1080, "height": 1920}, "fps": 30,
            "scenes": [{"id": "base", "file": f"reset-base-{name}.mp4",
                        "duration": 22.6}],
            "audio_pro": {"file": "music_intro.wav"},
            "subtitles": recipe["subtitles"],
            "sub_style": recipe["sub_style"],
            "typography": build_typography(off),
            "encode": {"preset": "medium", "crf": 18},
        }
        p2 = f"{lab}/recipe_{name}_s2.json"
        json.dump(stage2, open(p2, "w"), ensure_ascii=False, indent=2)
        r = subprocess.run(["python3", MUX, p2], capture_output=True, text=True)
        print(name, off, r.stdout.strip().splitlines()[-1] if r.returncode == 0
              else "FAIL " + (r.stdout[-250:] + r.stderr[-120:]))
        if r.returncode != 0:
            raise SystemExit(1)
        src = f"{DL}/vipbike-winter-reset-v1.mp4"
        # 6-сек климакс-кроп + стоп-кадр хита цены
        t0 = round(HIT - 0.7, 2)
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y",
                        "-ss", str(t0), "-t", "6", "-i", src,
                        "-c:v", "libx264", "-crf", "20",
                        f"{lab}/crop_{name}.mp4"], check=True)
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y",
                        "-ss", str(off + 0.5), "-i", src, "-frames:v", "1",
                        "-vf", "scale=270:480", f"{lab}/frame_{name}.png"],
                       check=True)
    ins = sum([["-i", f"{lab}/frame_{n}.png"] for n in variants], [])
    fc = ";".join(f"[{i}:v]pad=280:490:5:5[p{i}]" for i in range(3))
    fc += ";" + "".join(f"[p{i}]" for i in range(3)) + "hstack=3"
    subprocess.run(["ffmpeg", "-v", "error", *ins, "-filter_complex", fc,
                    "-frames:v", "1", "-y", f"{lab}/lab_sheet.png"], check=True)
    print("lab sheet:", f"{lab}/lab_sheet.png")

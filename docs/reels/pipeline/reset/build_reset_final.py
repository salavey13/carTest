#!/usr/bin/env python3
"""build_reset_final.py — финал флагмана: stage2 (base-B) с исправленным
слэмом и одобренными сабами. Выбор B: цена входит сразу после хита —
та же грамматика, что на карточках (срез → удар → цена-эхо)."""
import json, subprocess

MUX = "/home/z/my-project/cartest/docs/reels/pipeline/mux_pro.py"
A = "/home/z/my-project/work/creative-reset"
DL = "/home/z/my-project/download/winter-reset-reel"
recipe = json.load(open(f"{A}/climax-lab/recipe_FINAL_s2.json"))
# слэм климакса уже перерендерен (top 690); сабы в рецепте — одобренный стиль
p = f"{A}/climax-lab/recipe_FINAL_s2.json"
json.dump(recipe, open(p, "w"), ensure_ascii=False, indent=2)
r = subprocess.run(["python3", MUX, p], capture_output=True, text=True)
print(r.stdout.strip().splitlines()[-1] if r.returncode == 0 else r.stdout[-300:])
raise SystemExit(r.returncode)

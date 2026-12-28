#!/usr/bin/env python3
"""beat_plan_reset.py — карта музыкальных событий → структура монтажа.

Музыка: music_intro.wav (наш трек, 41с). Берём первые ~24с.
Считаем onset-энвелоп (как в beat_analysis.py, SR=22050, hop=128),
плюс «фразовые» пики (мульти-окно: локальные максимумы на 0.5с/2с масштабе).

Структура (черновик → привязка к ближайшему onset ±0.25с):
  intro  ~3.0   EDITORIAL_SLAM «ЗИМА. НЕ ПАУЗА.»   (вход на первом онсете)
  mask   ~1.2   KINETIC_MASK «5 БАЙКОВ…»
  card×4 ~3.0   PRICE_LOCKUP (вход цены = срез+Δ)
  climax ~3.0   slam + price (самый сильный onset в окне)
  end    ~3.4   CTA_ENDCARD
Выход: work/creative-reset/beat_plan.json
"""
import json, subprocess
import numpy as np

SR = 22050
MUSIC = "/home/z/my-project/download/winter-irbis-reel/music_intro.wav"
OUT = "/home/z/my-project/work/creative-reset/beat_plan.json"

raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", MUSIC,
                      "-ac", "1", "-ar", str(SR), "-t", "26",
                      "-f", "f32le", "-"], capture_output=True).stdout
x = np.frombuffer(raw, np.float32)
hop = 128
n = len(x) // hop
e = np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(axis=1) + 1e-12)
db = 20 * np.log10(e + 1e-9)

o = np.diff(db)
o[o < 0] = 0
k = np.hanning(9)
o = np.convolve(o, k / k.sum(), mode="same")
times = np.arange(len(o)) * hop / SR

# пик-пикинг
order = np.argsort(o)[::-1]
onsets = []
for idx in order:
    t = times[idx]
    if o[idx] < np.percentile(o, 96):
        break
    if all(abs(t - c) > 0.22 for c in onsets):
        onsets.append(t)
    if len(onsets) >= 40:
        break
onsets.sort()

def snap(t, lo=0.0):
    c = [x for x in onsets if abs(x - t) <= 0.25 and x >= lo]
    return min(c, key=lambda v: abs(v - t)) if c else t

# структура: границы сцен на онсетах
plan = {}
plan["intro_start"] = snap(0.05, lo=0.0)
plan["mask_start"] = snap(3.05)
plan["card_starts"] = [snap(4.30), snap(7.35), snap(10.40), snap(13.45)]
plan["climax_start"] = snap(16.50)
plan["end_start"] = snap(19.55)
# самый сильный onset для входа слэма климакса (окно 0.7с после среза климакса)
w = [(o[int(t * SR / hop)], t) for t in onsets if plan["climax_start"] <= t <= plan["climax_start"] + 0.7]
plan["climax_hit"] = max(w)[1] if w else plan["climax_start"]
# цены: вход = срез карточки + измеренный микро-офсет (климакс-лаб подберёт финально)
plan["price_offsets_s"] = 0.18
plan["intro_slam_start"] = snap(plan["intro_start"] + 0.35)
plan["total"] = 23.4  # до уточнения длительностями сцен
json.dump(plan, open(OUT, "w"), indent=2)
print(json.dumps(plan, indent=1))
print("onsets:", [round(t, 2) for t in onsets[:24]])

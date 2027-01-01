# STORYBOARD — «ЧИСТО. / Незваный жилец» v3 (story reel, dark, beat-mapped)

Type: **story-driven scroll reel** · 5 chapters: hook → intrigue → details →
climax → afterreel bonus · dark theme asserted per clip · accent acid `#D8FF00`
on near-black `#070807` (toxic.css truth). City: Нижний Новгород.
Sources: live `v0-car-test.vercel.app/desinfection` (vip-bike.ru DNS down at
build time — same app/crew data) + campaign `hero.png` (operator + giant
roach) rendered into ALL plates in code (HTML/CSS → 1080×1920 screenshots).
Music: user-supplied `9MM_x_LOLI_SHIGURE_UI.mp3`, window 0 → 53.481 s
(continuous, no loop/splice), ~154.3 BPM. CTA: canonical
`https://t.me/oneBikePlsBot/desinfection`.

## v3 changes (user review of v2)

- slides **recreated in code** from the src hero picture (7 plates: hook,
  intrigue card, mid re-hook, details card, climax contrast, endcard, bonus)
- **5 chapters story-wise**: hook / intrigue / details / climax / afterreel
  bonus — retention grammar applied (see gates)
- **dark theme FORCED and ASSERTED before every recording**
  (`desinfection-theme=dark` + root `dark`; recorder FATALs otherwise —
  v2 shipped light-theme clips)
- **beat-mapped to the attached track**: strong onsets
  0.041 / 12.069 / 17.479 / 25.815 / 32.967 / 37.222 / 43.421 / 49.615 /
  53.481 — every chapter cut lands exactly on a detected transient;
  subs Montserrat 74 centered (Alignment 5), pop-in, one accent per line

## Structure (12 segments, 53.481 s)

| # | id | kind | reel t | chapter / story function |
|---|----|------|--------|--------------------------|
| 1 | s_hook | plate 2.375 | 0.000–2.375 | CH1 HOOK — «ОН УЖЕ НА ПМЖ.» roach crop, no brand (Gogol) |
| 2 | ch1 | clip 5.056 | 2.375–7.431 | site hero (dark) + subs «аренду не платит. / и правила не читает.» |
| 3 | s_ch2 | plate 1.167 | 7.431–8.598 | CH2 INTRIGUE — «КАК ЕГО ВЫСЕЛИТЬ?» + loop chip «бонус — в самом конце» (Zeigarnik) |
| 4 | ch2 | clip 5.834 | 8.598–14.432 | «Что вас беспокоит?» → Насекомые card |
| 5 | s_mid | plate 3.047 | 14.432–17.479 | MID re-hook — operator reveal = brand moment «ОПАСНОСТЬ НЕ ЖДЁТ.» |
| 6 | s_ch3 | plate 1.064 | 17.479–18.543 | CH3 DETAILS — «ТРИ НАПРАВЛЕНИЯ.» |
| 7 | ch3 | clip 7.272 | 18.543–25.815 | Грызуны → Дезинфекция cards |
| 8 | ch3b | clip 7.152 | 25.815–32.967 | breakdown = intentional stillness: «Три понятных шага» process (sub «спокойно.») |
| 9 | s_duarte | plate 4.255 | 32.967–37.222 | CH4 CLIMAX — BEFORE/AFTER contrast, both halves on screen (Duarte): dim roach «КАК СЕЙЧАС: ОН ХОЗЯИН.» / acid operator «КАК МОЖЕТ БЫТЬ: ВЫ — СНОВА.» |
| 10 | ch4 | clip 6.199 | 37.222–43.421 | организации → FAQ → «ПРОБЛЕМА ЕСТЬ?» CTA screen (build rides into slam) |
| 11 | endcard | plate 6.794 | 43.421–49.615 | QR endcard, static (scanner-safe), circleopen 0.6 blends 42.821→43.421 |
| 12 | s_bonus | plate 3.866 | 49.615–53.481 | CH5 AFTERREEL BONUS — loop payoff «ЖИЛЕЦ ВЫСЕЛЕН. дом снова ваш. правила — тоже.» |

Transitions: hard cuts on all chapter punctuation (land on transients),
single `xfade circleopen` into the endcard («and inside — the way in»),
endcard→bonus cut on the 49.615 onset. 2 transition types + cut — docs
discipline.

## Retention gates (RETENTION-GRAMMAR scorecard)

| gate | implementation | verdict |
|---|---|---|
| gogol_trouble | frame 1 = roach trouble «ОН УЖЕ НА ПМЖ.», no logo intro | PASS |
| open_loop | act 2 asks «КАК ЕГО ВЫСЕЛИТЬ?» + promises bonus | PASS |
| in_medias_res | zoompan push from frame 0; track starts loud at 0.041 | PASS |
| duarte_contrast | one explicit BEFORE/AFTER plate (both halves) | PASS |
| pixar_attempts | honest consultation-first process from real site; no invented results | PASS |

## Subs (12 lines, centered, Montserrat, gaps ≥ 0.2 s, no overlaps)

2.9–5.0 аренду не платит. · 5.3–7.3 и правила не читает. · 9.0–11.0 что вас
|беспокоит|? · 11.3–13.9 |насекомые|: тараканы, клопы · 19.0–21.2 |грызуны|:
крысы, мыши · 21.5–24.2 |дезинфекция|: вирусы, грибки · 26.3–28.0 |спокойно|.
· 28.4–30.3 три |понятных| шага · 30.6–32.6 опишешь → согласуем → |дата| ·
37.8–40.0 для организаций — |регулярно| · 40.3–42.2 вопросы — |до выезда| ·
42.4–43.0 заявка — |в Telegram|

Subs live only over site-clip scenes; text-plates carry their own typography
(v2.1 lesson kept).

## Factual limits

Three real directions (insects / rodents / disinfection), consultation-first,
Нижний Новгород. «Выезд от 2 часов» marked as витрина claim with disclaimer
on the endcard. No invented prices, certificates, guarantees, testimonials.

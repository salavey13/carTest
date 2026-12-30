# RETENTION GRAMMAR — five hold techniques for every reel we generate

Added 2026-12-30 (LAB 002 iteration 2). Source: master-supplied advice set
(Gogol / Zeigarnik / Breaking Bad / Nancy Duarte / Pixar). These five are now
part of the reels generator instructions: every storyboard MUST pass through
all five checks before rendering. They compose with, not replace, the
existing rules (beat-synced cuts, subtitle highlights, transition meaning).

## 1. Gogol — open with the trouble («Ревизор» opens with the inspector already on the road)

The first second states a PROBLEM, not a topic. Never «сейчас я расскажу про…»;
instead the bad thing is already happening.

- Copy pattern: «БИЗНЕС ЕСТЬ. СИСТЕМЫ НЕТ.» / «Сайт есть. Заявок — ?»
- Visual pattern: trouble made physical — text occluded/broken, motion already
  unresolved, no logo intro, no title card.
- Gate: frame 1 must contain tension, not branding.

## 2. Zeigarnik — open a loop, close it at the last second (interrupted tasks are remembered)

Promise ONE concrete detail early, pay it off ONLY in the final act
(aftercredits is the natural payoff slot).

- Copy pattern: «ОДНА ДЕТАЛЬ ЭТОГО РИЛСА — В САМОМ КОНЦЕ» (act 1) →
  «А ЭТОТ РИЛС? СОБРАН НАШИМ AI-ПАЙПЛАЙНОМ.» (aftercredits).
- Rule: the loop must be honest — the payoff must actually be in the video.
- Gate: if act 1 has no loop line and the last act has no payoff → FAIL.

## 3. Breaking Bad — start in the middle (in medias res)

Cold-open mid-action; the explanation of «как я сюда попал» comes later.

- Visual pattern: frame 0 is already moving (foreground drifting, type mid-wipe,
  parallax in progress). No settle-then-start.
- Gate: first 10 frames contain motion with progress already > 0.

## 4. Nancy Duarte — «как сейчас / как могло бы быть» (the Jobs speech contrast)

One explicit BEFORE/AFTER contrast in the middle of the reel. The viewer
recognises themselves in «как сейчас» and wants «как могло бы быть».
These reels get saved and forwarded more.

- Copy pattern: «КАК СЕЙЧАС: ПРОСТО САЙТ.» → «КАК МОЖЕТ БЫТЬ: СИСТЕМА.»
- Visual pattern: same subject shown flat (single layer) vs layered/occluded
  (depth). In LAB 002 the flat-vs-occluded cutout composition IS the contrast.
- Gate: exactly one contrast pairing per reel; both halves must be on screen.

## 5. Pixar — the hero is loved for attempts, not victories

Show the struggle cycle, not the trophy. Honesty beats polish.

- Copy pattern: «СТРОИТ. ЗАПУСКАЕТ. ПРАВИТ.» cycle; aftercredits keeps
  «ЭКСПЕРИМЕНТ. НЕ ГАРАНТИЯ РЕЗУЛЬТАТА.» when true.
- No invented genius artifacts (fake git lines, fake dashboards) — attempts
  must be REAL (real UI captures, real process, real disclaimers).
- Gate: the reel contains at least one honest attempt/cycle beat and zero
  fabricated evidence.

## Scorecard integration

Storyboard review adds five binary checks (gogol_trouble / open_loop /
in_medias_res / duarte_contrast / pixar_attempts). A reel that fails any of
them is not rendered until fixed or the skip is explicitly justified in the
execution report.

Applied reference implementation: `missions/20261230-sly13-text-cutout/`
iteration 2 (`scenes_sly13_v2.py`, `EXECUTION-V2.md`).

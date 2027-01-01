# EXECUTION REPORT — «ЧИСТО. / Незваный жилец» v3 story reel

## Result

- Title: ЧИСТО. — НЕЗВАНЫЙ ЖИЛЕЦ (v3 story reel, dark hype edition)
- Runtime: 53.500 s encoded (53.481 s planned; diff 0.019 s).
- Master: 1080×1920, CFR 30 fps (1605 frames), H.264 High, 8-bit yuv420p,
  faststart; AAC-LC 48 kHz stereo 192 kbps.
- Audio: user track `9MM_x_LOLI_SHIGURE_UI.mp3`, continuous window 0→53.481 s
  (no loop/splice/pitch shift), 2-pass loudnorm → **−14.05 LUFS integrated /
  −5.73 dBTP / LRA 4.3**, 0.55 s tail fade.
- Story: 5 story chapters (hook → intrigue → details → climax → afterreel
  bonus) + mid re-hook; «unwelcome tenant» narrative from the previous
  mission, rebuilt on live dark-theme site captures + code-rendered plates
  from the campaign hero picture.

## What v3 delivered against the user brief

1. **Slides recreated in code using the src hero picture** — 7 plates are
   deterministic HTML/CSS renders (agent-browser screenshots, 1080×1920)
   with hero.png crops (roach, operator, spray) as layers: s_hook, s_ch2,
   s_mid, s_ch3, s_duarte, endcard, s_bonus. Generator:
   `scripts/reel_v3_slides.py`.
2. **5 chapters story-wise** (hook / intrigue / details / climax / afterreel
   bonus) — see STORYBOARD.md table + retention gate scorecard (all PASS).
3. **Dark theme selected while recording** — recorder sets
   `localStorage['desinfection-theme']=dark` + global `theme=dark`, reloads,
   then ASSERTS `.toxic-shell[data-theme=dark]` AND root `.dark` before every
   clip; FATAL otherwise. All 5 clips recorded dark (v2 was light — fixed).
4. **Beat-mapped to the attached music** — onsets measured (154.3 BPM);
   chapter cuts at 17.479 / 25.815 / 32.967 / 37.222 / 43.421 / 49.615 land
   d=0.000 s on detected transients; start cut on 0.041; mid-phrase cuts on
   the beat grid (bar ≈ 1.556 s).
5. **Typography** — Montserrat Black/ExtraBold plates (tight leading,
   negative tracking, wide-tracked acid tags, progress ticks ×5), centered
   ASS subs (Alignment 5) Montserrat 74 with pop-in and |accent| words; subs
   only over UI scenes, plates carry their own type (v2.1 lesson).

## QA evidence

| Gate | Result |
|---|---|
| Full decode (`-xerror`) | PASS — no decode errors |
| Codec / dims / fps | PASS — H.264 High / 1080×1920 / 30 fps CFR / yuv420p |
| Duration | PASS — 53.500 vs plan 53.481 (±1.0 gate) |
| Audio | PASS — AAC 48 kHz stereo, −14.05 LUFS / −5.73 dBTP |
| Beat alignment | PASS — 6/6 chapter cuts d=0.000 on detected onsets |
| QR decode (pyzbar) | PASS — exact CTA at 44.5 / 46.5 / 48.5 s (bonus scene after 49.615 intentionally QR-free) |
| Contact sheet + blank check | PASS — 12 frames, std-dev ≥ threshold, no blanks |
| Dark theme | PASS — asserted per clip before recording (recorder gate) |
| Sub overlap gate | PASS — 12 lines, gaps ≥ 0.2 s |
| Sub render check | PASS — subs visible centered on clip frames (contact sheet) |
| Motion proxy | web proxy 540×960 delivered for phone-size preview |

## Engine notes (new battleproof lessons)

1. **Image plates mid-timeline** — `-loop 1 -t` + zoompan (2× upscale →
   zoompan crop always downsamples → no jitter). Endcard zoompan=0: QR must
   stay static (scanner discipline).
2. **xfade timebase mismatch** — concat output tb (1/1000000) ≠ plate tbn
   (1/30) → `settb=1/FPS` on BOTH xfade inputs; otherwise ffmpeg 7.x
   reinit-fails and silently truncates video at the first scene.
3. **Graph assembly invariant** — the filter_complex MUST be
   `";".join(chains) + ";" + final_chain`; passing only the final chain makes
   ffmpeg bind `cur` to nothing and emit scene-0-length video with exit 0
   (bit-identical broken output twice before caught by per-stream probe).
   Always verify VIDEO stream nb_frames, not container duration.
4. **`cur = out` must be INSIDE the transition loop** — outside, every
   transition re-reads `[v0]` and the final concat silently shortens to
   scene 0 (this produced the 71-frame master).

## Limitations and release gates

- Music public sync/distribution rights unverified → private review only.
- Recorded from the Vercel preview of the same app (vip-bike.ru DNS down at
  build time); re-record against production when DNS is back if desired.
- No real-phone playback session; evidence = contact sheet, decode, audio
  measurements, QR scans.
- Do not publish before rights + destination approval.

## Files

- Master: `chisto-unwelcome-tenant-v3.mp4`
- Web proxy: `chisto-unwelcome-tenant-v3-web.mp4`
- Recipe: `recipe.json` · Subs: `chisto-unwelcome-tenant-v3-subs.ass`
- Plates: `slides/*.png` (+ generator `scripts/reel_v3_slides.py`)
- Recorder: `scripts/reel_v3_record.sh` (dark-theme gate)
- Mux: `scripts/reel_v3_mux.py` · QA: `qa_contact_v3.jpg`
- Music plan: `music_plan.json`

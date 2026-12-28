---
name: hyperframes-reels
description: Optional editable HTML/CSS/JS motion-design renderer for oneSitePls Reels. Use for layered product reveals, genuine-screen callouts, kinetic typography, event trailers, scoreboards and reusable vertical compositions. Preserve reels-creator doctrine and reel-from-scrolls as the default proven capture/mux engine.
---

# oneSitePls HyperFrames Reels

This is an integration skill, not a replacement director. Read in order:
1. skills/reels-creator/SKILL.md — creative and factual authority.
2. skills/reel-from-scrolls/SKILL.md — existing recipe, capture, mux and QA.
3. docs/reels-cookbook.md — production history and lessons.
4. skills/hyperframes-reels/ATTACHMENTS.md — intake when files are supplied.
5. The installed, version-pinned upstream HyperFrames skill and relevant references.

## Authority and boundaries

- First-party Reels doctrine wins on brand, truth, privacy, publishing and source provenance.
- Upstream skill wins on composition syntax, timeline contract and CLI behavior.
- Do not silently enable external usage telemetry. The inspected upstream skill asks for a usage note before its first CLI invocation; tell the operator and honor an opt-out. Never send private attachment bytes or customer information to external services without authorization.
- Install in isolation, inspect generated changes, record exact version/commit, license and lockfile. Do not copy upstream over first-party skills.
- No production Vercel deployment or database migration for this offline pipeline.

## Renderer selection

Default to existing FFmpeg for proven scroll recipes, simple concatenation, batch production and already-passing edits. Prefer HyperFrames for editable layered compositions, typography, masks, real-screen callouts, scoreboards and event trailers. Hybrid is allowed only if its benefit outweighs normalization and handoff cost. Record why each scene uses its engine.

Do not rewrite existing recipe.json. Define an optional renderer-neutral production manifest beside it; adapt to existing recipes without breaking them. Existing reel-from-scrolls recipe remains authoritative for existing FFmpeg jobs. A new manifest must not pretend to be a native HyperFrames project.

## Upstream render contract (verify against pinned version)

The inspected upstream skill specifies:
- root index.html, one sub-composition per scene, local assets/fonts;
- class clip with data-start and data-duration, root duration, stable IDs;
- paused timeline registered in window.__timelines by composition ID;
- deterministic timeline time: no wall clock, unseeded randomness, network fetches, uncontrolled timers or infinite repeats;
- explicit audio IDs, muted video unless source audio intended, separate mix tracks;
- local relative assets, no crossorigin;
- title-safe and action-safe bounds;
- check, snapshot/review, preview and render in that order.
Do not invent unsupported attributes or CLI flags. Inspect pinned help and upstream format/motion/review references before implementation.

## Production flow (save with every job)

01 INTAKE: normalize request and attachments, identify audience/message/CTA, constraints, language, platform, duration, rights and privacy.
02 INVENTORY: copy authorized inputs into job-local inputs; never mutate originals. Record checksums, media metadata, source and permission. Separate reference/inspiration from publishable evidence.
03 STORY: generate 3 hooks internally, select one, write thesis and shot plan. Preserve actual prior house formats where relevant, but never force a 5-part personal promo onto an unrelated brief.
04 CAPTURE: real product and real app first; deployed authorized environment, mobile viewport, full image preload, no fabricated success state.
05 SPEC: create frame-accurate timeline, safe zones, motion, audio, captions and evidence labels. Preserve existing beat-snap and bottom-caption rules where applicable.
06 ASSEMBLE: create short vertical composition, local assets, stable IDs, editable text, deterministic animation. FFmpeg remains capture/mux fallback.
07 ROUGH CUT: early render or preview, inspect hook/proof/CTA before expensive generation. Generate only needed AI assets; save exact prompts and selected/rejected candidates.
08 QA: machine checks then full playback and visual review. Never declare completion on process exit alone.
09 FIX: timestamped P0/P1/P2 issues, smallest targeted changes, recheck affected shots and seams, then full pass.
10 DELIVER: MP4, SRT if applicable, cover, recipe/manifest, source manifest, prompts, spec, review and report. Include preview/edit link when available; do not claim remote accessibility if only local.
11 LEARN: append job-specific lessons to job report; promote reusable lessons to cookbook only after demonstrated evidence. Keep version history and rejected attempts.

## Job directory

Use a job-scoped directory (ignored generated media unless explicitly approved for repository storage):
jobs/<slug>/
  inputs/ originals copied, immutable
  work/ normalized media and captures
  compositions/ editable HTML/CSS/JS
  assets/ approved local assets
  SPEC.md
  manifest.json
  REVIEW.md
  output/ final MP4, SRT, cover
  report.md
Never commit private attachments, credentials, personal metadata or large generated media by default. Keep private source-to-output mapping in the authorized job workspace; commit only sanitized reusable fixtures/docs.

## Visual QA

Run pinned HyperFrames check and review snapshots; run ffprobe and existing FFmpeg checks. Verify actual output:
- 1080x1920, CFR 30, H.264/yuv420p, AAC 48k stereo if audio, faststart.
- duration within one frame or documented tolerance; no unintended freezes, black frames, gaps or missing endcard.
- inspect first frame, hook, every proof shot, every transition seam, CTA, final frame.
- watch complete video with sound; verify audio stream, peak/clipping, speech/music balance and seam.
- inspect at 360–390 CSS px; captions and CTA readable; no platform UI collisions.
- verify prices, dates, model names, QR destination, source evidence and private-data absence.
- subtitles must be verbatim when transcript, timed highlights when intentionally non-transcript; label accordingly.
- use existing verify_subs.py where applicable; do not claim it verifies a HyperFrames overlay unless it actually does.

Review format:
P0 | t=... | scene | broken/unreadable/factually unsafe -> exact fix -> preserve ...
P1 | t=... | scene | weak hierarchy/timing -> exact fix -> preserve ...
P2 | t=... | scene | optional polish -> exact fix -> preserve ...
P0 blocks delivery. P1 must be fixed or explicitly accepted with reason. P2 optional.

## Prior lessons — non-negotiable regressions

- No text-card slideshow, no static opening card, no more than 2 consecutive text-only shots.
- Real product/app proof early. No fake UI, fake payment, fake registration, fabricated claims or testimonials.
- Existing scroll recorder asserts 390x844, image preload, clip length, subtitle non-overlap, QR contrast, ffprobe and frame inspection.
- Existing cookbook: bottom-centered subtitles when top is busy; short highlights; beat-synced cuts for fourth-wall format; real music only when licensed; audio peak headroom; one dark GitHub frame rather than README scroll.
- These are house-specific learned rules, not universal constraints: document deliberate exceptions and why.
- Real footage/photo/screen >=70% is a creative target for typical product reels, not a reason to reject a user-supplied minimalist film.
- Never redraw a real sold product; generated imagery is metaphor or explicitly generated source.

## Acceptance

No production adoption until a controlled benchmark passes:
A existing FFmpeg, B HyperFrames, C hybrid where feasible; same brief, facts, duration, source assets and CTA. Measure setup, render, iteration, visual defects, mobile readability, factual integrity, reproducibility and maintenance. Record exact versions, commands, blockers and recommendation in docs/reels/hyperframes-evaluation.md. Do not claim superiority without measured evidence.

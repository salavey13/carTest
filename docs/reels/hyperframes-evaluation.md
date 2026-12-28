# HyperFrames evaluation — execution handoff

Status: implementation contract ready; no renderer installed or benchmark executed yet. This file is the starting report, not a result.

## Operator decisions already made

- Keep reels-creator as director and reel-from-scrolls as proven FFmpeg pipeline.
- Add optional HyperFrames motion backend; no replacement until measured.
- Preserve real product/app evidence, no fake UI or unsupported claims.
- Accept arbitrary attachments through ATTACHMENTS.md.
- Save full creation process and lessons for reuse.
- No publishing, production data changes or Vercel deployment.

## Experiment agent: run in this order

### T0 — inspect and establish baseline

Read:
- skills/reels-creator/SKILL.md
- skills/reel-from-scrolls/SKILL.md and scripts
- docs/reels-cookbook.md
- skills/hyperframes-reels/SKILL.md
- skills/hyperframes-reels/ATTACHMENTS.md
- current upstream HyperFrames skill and relevant pinned references.

Check working tree, Node/npm, Python, FFmpeg/ffprobe, browser, fonts and existing test assets. Record versions. Do not silently enable telemetry or external uploads; inspect upstream usage note, ask/obtain operator decision as required. Pin exact version and record license. Install in isolated branch/worktree; inspect lockfile and generated files.

### T1 — baseline reproduction

Select an existing sanitized reusable recipe/fixture. If existing production media is private or unavailable, create a tiny synthetic fixture (colored shapes, original placeholder text and synthesized sound) strictly as engineering test, never as product proof.

Run existing FFmpeg pipeline unchanged. Save:
- commands and versions;
- input/output metadata;
- render wall time (repeat at least 3 times where feasible);
- ffprobe report;
- contact sheet and first/final frame;
- audio peak and duration;
- failures and fixes.

Do not claim visual inspection without opening the actual output.

### T2 — minimal HyperFrames fixture

Use pinned upstream init/check/preview/snapshot/render commands as documented by installed version. Do not guess flags. Build a 3–5 second 1080x1920, 30 fps local composition:
- one stable scene ID;
- real local fixture asset;
- editable text and color;
- deterministic timeline;
- one intentional transition;
- explicit audio or intentional silence.

Run doctor, check, review snapshot, preview, render. Inspect actual frames and full playback. Verify output with ffprobe. Record any installation, browser, font or codec failure and exact recovery. If upstream cannot run, stop and report blocker; do not fake a benchmark.

### T3 — comparable creative POC

Use a verified/sanitized Bike City New Year Rock Night brief only if approved real assets and genuine captures are available. Otherwise use a clearly labeled synthetic demo fixture with no business claims. Do not publish, modify event records, or imply booking/capacity.

Produce:
A. existing FFmpeg,
B. HyperFrames,
C. hybrid only if there is a specific benefit.

Keep same source assets, factual content, target duration, dimensions, frame rate, CTA and audio rights. No AI video for this comparison unless separately approved and used consistently. Do not spend generation credits without authorization.

### T4 — attachment challenge

Test at least:
1. portrait image with EXIF rotation;
2. landscape video with audio;
3. screenshot with potentially private content (synthetic fixture only);
4. supplied transcript and mismatched subtitle timing;
5. logo with transparent background;
6. corrupt/missing asset.

Confirm originals remain unchanged, hashes recorded, orientation correct, private content redacted or blocked, no invented transcript, and failures reported. Use sanitized fixtures only in repo. Do not commit raw attachments.

### T5 — shared QA and report

For every output:
- ffprobe dimensions/fps/codecs/duration/audio;
- full playback with sound;
- first, hook, proof, transition, CTA, final frames;
- 360–390px mobile contact sheet;
- caption readability and safe-zone review;
- blank/freeze and clipping checks;
- source and claim verification;
- P0/P1/P2 timestamped findings and recheck after fixes.

Fill table:

| Metric | FFmpeg | HyperFrames | Hybrid | Evidence |
|---|---:|---:|---:|---|
| Setup time | | | | |
| Cold render median | | | | |
| Warm render median | | | | |
| Iterations to acceptable cut | | | | |
| Edit one title/price | | | | |
| P0/P1 defects | | | | |
| Mobile readability | | | | |
| Factual integrity | | | | |
| Reproducibility | | | | |
| Dependency/maintenance cost | | | | |

Do not invent numbers. Mark N/A or blocked. Include exact command logs, versions, artifact paths, checksums and screenshots/contact sheets. Link only verified accessible artifacts.

### T6 — decision

Recommend one:
- REJECT: no meaningful benefit or unacceptable reliability/maintenance.
- PARTIAL ADOPT: one or more template types demonstrably better; keep FFmpeg default.
- ADOPT: benchmark proves substantial recurring advantage and operational reliability.

Default decision threshold for partial adoption: at least one concrete recurring workflow becomes materially easier or better, without factual/QA regression, and setup/maintenance is acceptable. Explain actual evidence; no arbitrary score.

## Agent deliverables

- Reproducible branch/worktree changes only.
- Sanitized fixture and commands.
- Actual output MP4(s), cover/contact sheet and report in authorized artifact storage.
- Updated evaluation table and blockers.
- Proposed next PR split: dependency/adapter, templates, QA, docs.
- No merge, publishing, campaign activation, production data changes or external telemetry without authorization.

## Known limitations

No benchmark has run. No dependency is pinned by this document. The upstream skill is mutable; re-read pinned version. Prior personal promo v2 had real capture blockers; do not use that as proof that current access is blocked. Bike City is a concept/demo until approved.

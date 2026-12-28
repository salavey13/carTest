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


---

## Execution addendum — operator GO (2026-12-28)

The user has authorized the experiment agent to begin local testing and test generations. This is permission for **local dependency installation in an isolated worktree, synthetic/sanitized test assets, and local rendering**. It is not permission for paid generation, external upload of private files, telemetry opt-in, publication, production data changes, or deployment.

### Repository facts discovered before handoff

- The existing pipeline is documented in `skills/reel-from-scrolls/SKILL.md`.
- Its scripts are under `skills/reel-from-scrolls/scripts/`; do not assume they live at the skill root.
- The root `package.json` is the Next.js application package, not the Reels renderer package.
- Existing recipes are stored under `docs/reels/`; Bike City v4 is a documented recipe/storyboard example.
- The cookbook documents the five-part fourth-wall format, real-page capture, highlights-not-transcripts, QR white plate, subtitle timing, and prior FFmpeg failure modes.
- Agent-reported VIP BIKE exports (Irbis v12, Electro v6) are useful completed examples, but do not assume their original source media is present or suitable as benchmark fixtures. Locate the exact recipe and source bundle first.

### Exact initial commands (run from repository root)

```bash
git status --short --branch
git rev-parse HEAD
git worktree add ../carTest-hyperframes-poc -b test/hyperframes-poc
cd ../carTest-hyperframes-poc

node --version
npm --version
python3 --version
ffmpeg -version | head -n 2
ffprobe -version | head -n 2
command -v agent-browser || true
command -v chromium || command -v chromium-browser || command -v google-chrome || true
fc-list | head -n 8
```

Record outputs in `docs/reels/hyperframes-evaluation.md` or the test report. Do not run `npm install` at the main application root just to test video rendering.

### Existing-pipeline baseline

Read `skills/reel-from-scrolls/SKILL.md` and its referenced `references/json-recipe.md`, `references/transitions.md`, and scripts before invoking. Locate the archived Irbis v12 / Electro v6 recipes and source media; if source files are absent, do not benchmark from final MP4 alone. Use a sanitized existing recipe with its full input bundle, or create a synthetic baseline fixture.

The documented root-relative commands are:

```bash
ffmpeg -version
python3 -c "import qrcode; print('qrcode OK')"
bash skills/reel-from-scrolls/scripts/record.sh /absolute/path/to/recipe.json
python3 -I skills/reel-from-scrolls/scripts/endcard.py /absolute/path/to/recipe.json
python3 -I skills/reel-from-scrolls/scripts/mux.py /absolute/path/to/recipe.json
ffprobe -v error -show_streams -show_format -of json /absolute/path/to/output.mp4
```

Only run recording for a recipe whose target URL/session is explicitly authorized and safe. For a synthetic offline fixture, skip browser capture and use local generated shapes/text/audio. Run render at least three times where feasible; report median and individual times. Never alter archived production recipes or their source assets.

### HyperFrames installation — discover, then pin

1. Read the upstream skill from `heygen-com/hyperframes` at the exact revision to be tested. Inspect its install section, CLI package name, Node/browser requirements, license and first-run usage/telemetry note.
2. Use the upstream documented installation command in this isolated worktree only. The screenshot's `npx skills add heygen-com/hyperframes` installs an agent skill; it does not, by itself, prove the renderer CLI/runtime is installed.
3. Do not assume `npx hyperframes` or invent flags. Discover the installed executable with `command -v`, package metadata and `--help`; capture exact output.
4. Pin the exact renderer package version (and upstream skill commit) in the isolated test package/lockfile. Do not modify the main app package.json or lockfile for the POC.
5. Do not opt in to telemetry or send usage data by default. If a first-run usage note is mandatory and its opt-out behavior is unclear, stop and ask before proceeding.
6. Run upstream doctor/check/snapshot/preview/render in the exact order and syntax documented by that pinned version. Preserve command logs.

### Minimal fixture: acceptance contract

Build a 3–5 second local-only vertical composition:
- 1080×1920, 30 fps;
- one original synthetic background or sanitized public-domain/test image;
- editable title and accent color;
- one intentional transition;
- deterministic timeline seek (same timestamp produces same frame);
- explicit silent output or locally generated test tone;
- no network requests, credentials, private client files or external generation.

Capture snapshots at first frame, transition midpoint and final frame. Open/inspect them. Play the entire rendered file. Verify with ffprobe. Record exact output checksum, duration, codecs, dimensions and render time. A successful CLI exit is not visual QA.

### T3 comparison rules

Use the same brief, assets, shot timings, text, CTA, frame size, FPS and audio for FFmpeg and HyperFrames. Hybrid is optional: only build it if there is a specific cross-engine capability that the single-engine versions cannot achieve as well. If the VIP BIKE source bundle is complete and rights/approval are clear, it may be a real-world benchmark; otherwise use a synthetic fixture. Bike City remains a concept/demo and must not imply real booking availability or endorsement.

### T4 attachment fixture matrix

Create sanitized fixtures only (no real client PII):
- portrait JPEG with EXIF rotation;
- landscape MP4 with audio;
- transparent PNG logo;
- PDF with an embedded screenshot;
- transcript with deliberate timing mismatch;
- corrupt media file and missing path;
- synthetic screenshot with mock private fields to verify redaction/blocking.

Verify original fixture checksums remain unchanged. Record expected vs actual normalization. No raw customer attachments in Git.

### T6 report must include

- tested commit, upstream commit, package version, license and environment versions;
- exact commands and unabridged relevant logs;
- baseline and HyperFrames output checksums and ffprobe JSON;
- render timings (individual values and median);
- opened contact sheets / snapshots and timestamped review;
- complete playback/audio review statement;
- attachment matrix with pass/fail and recovery;
- actual blockers, including unavailable archived source bundles;
- recommendation REJECT / PARTIAL ADOPT / ADOPT with evidence.

### Stop conditions

Stop and report, do not improvise, if:
- upstream requires unapproved telemetry or private-file upload;
- package/license is unclear;
- dependency installation would modify the main app runtime;
- test requires paid credits or paid service;
- only final exports exist but no comparable source inputs;
- a real product, price, booking, capacity or customer claim cannot be verified;
- browser access requires credentials or secrets not explicitly provided for this test.

### Agent completion message

Return a concise result with:
1. tested environment and exact versions;
2. install and render commands;
3. links/paths to actual outputs and opened snapshots;
4. benchmark table populated with measured values or N/A;
5. attachment test results;
6. P0/P1/P2 findings;
7. adoption recommendation;
8. follow-up PRs proposed, without merging them.

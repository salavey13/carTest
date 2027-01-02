# Reels Hype Trick Ledger — mandatory acceptance contract

Purpose: stop losing hours to vague "make it hype" loops and stop shipping effects that existed only in the brief or source code. A trick counts only when it is visible in the encoded final video and has a timestamped proof frame or short clip.

## 1. Mission lock (before asset work)

Create `hype-tricks.json` with one row per owner-requested trick:

```json
{
  "id": "drop-reveal",
  "technique": "drop-synced reveal + impact flash + decaying camera shake",
  "shot_ids": ["hero"],
  "target_time_s": 14.861,
  "implementation": "render/reveal.py",
  "proof_times_s": [14.861, 14.93, 15.10],
  "status": "planned"
}
```

Allowed statuses: `planned`, `implemented`, `visible-pass`, `failed`, `waived-by-owner`. Never mark a trick complete because code contains a function or a storyboard mentions it.

## 2. Definition of a visible pass

For every requested trick:
- It has an exact shot and frame/time window.
- Its implementation is connected to the active render path (not dead code or a stale recipe).
- The final encoded video visibly contains it.
- A proof still or 0.5–1.0s proof clip demonstrates it.
- It does not obscure faces, key product details, subtitles, QR quiet zones or the intended focal point.
- It has an owner-facing status in the final report.

Examples:
- Whip zoom: show pre-hit, peak and settle frames; a 2-frame white flash alone is an impact flash, not a whip-pan.
- Parallax: demonstrate at least two independently moving depth planes with different motion vectors; a blurred background behind a static card is layered composition, not full parallax.
- Kinetic typography: show the word-by-word timing and the settled readable line; a static title with scale-in is not kinetic typography.
- Camera shake: show decay after the hit; random frame jitter without a motivated impact is not a camera move.
- Cutout/foreground: prove clean alpha edges against both dark and light backgrounds; a green-screen edge is a fail.
- Beat sync: report source onset, output frame, offset in milliseconds and intended visual event.

## 3. Fixed production order

1. **Brief lock (5 min target):** one audience, one emotional promise, one CTA, factual/rights guardrails, owner-selected hype tricks. No renderer work yet.
2. **Asset preflight (10 min target):** resolve every referenced file; verify dimensions, alpha, provenance and SHA-256. Build one asset atlas. Stop and request only missing assets; do not silently substitute.
3. **Audio preflight (5–10 min):** analyse once; write beat map, selected window, drop/impact anchors and rights status. Freeze audio before timing shots.
4. **Scenario lock (5–10 min):** frame-exact shot table; every trick linked to shot IDs and proof times. Avoid changing story after render begins.
5. **Proxy gate (10 min target):** render only 0.5–1s proof clips for each trick plus a complete low-resolution animatic. Inspect on a phone-sized viewport. No full render until all owner-requested tricks are visible.
6. **Final render + delta QA:** render once. Re-run only checks affected by changed inputs. Generate contact sheet from the final encoded file, not intermediate frames.
7. **Delivery gate:** master, proxy, contact sheet, trick ledger, beat map, input manifest and QA report. Report every waived, failed or unverified item.

Targets are planning budgets, not promises. The key optimization is eliminating repeated discovery, full renders before proof, and hidden/missing tricks—not rushing the creative decisions.

## 4. Self-contained mission contract

Every renderer must resolve paths relative to its mission root or a single explicit config. No hardcoded machine paths such as `/home/z/my-project/...`, no hidden dependency on a prior mission's extracted folder, and no font/assets loaded from an undocumented external path.

Required:
- `mission.json` declares input audio, assets, fonts, renderer version, shot plan and output settings.
- Every input path exists before rendering; every input hash is recorded.
- Reusable assets are referenced through a versioned shared asset pack, not copied by guesswork.
- A clean checkout plus the declared dependencies can reproduce the render.
- Missing input fails preflight with an exact filename and requesting shot; never silently degrade.

## 5. Hype coverage report

The final report must include this table:

| Trick | Shot | Requested | Implemented | Visible in final | Proof |
| --- | --- | --- | --- | --- | --- |
| Example: word-pop captions | opening | yes | yes | yes | `proof/caption-pop.mp4` |

No blanket statement like "all hype tricks done" without one row per trick.

## 6. Stop conditions

Stop before full render if:
- any owner-requested trick is still `planned` or `implemented` but not `visible-pass`;
- an asset path or font is unresolved;
- the audio window or reveal/drop anchor is not locked;
- factual claims, rights, CTA destination or product imagery are ambiguous;
- the low-resolution animatic has not been reviewed.

A technical export pass cannot override a missing creative acceptance item.

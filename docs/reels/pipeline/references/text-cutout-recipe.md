# GRADUATED FEATURE — TEXT-CUTOUT POSTER (proven 2026-12-30, LAB 002)

Status: PROVEN in `missions/20261230-sly13-text-cutout` (occlusion metric-verified,
QA green). The SKILL.md in-repo copy carries the same recipe appended locally;
this reference file is the canonical reusable text. Graduation note: promote to
the main skill body on the next full git push (text-only channel was used for
this session's commit).

## The composition

Giant condensed typography lives BETWEEN a dark brand plate and a transparent
foreground cutout — the object physically interrupts the letters. Independent
parallax (foreground 24-48px, type counter-motion 8-16px, settle >=0.6s) turns
an editorial poster into motion.

## Contract that made it work

1. **Alpha verification (Gate A).** NEVER trust the preview or the extension.
   Check the alpha channel first. Baked-checkerboard repair: border-connected
   keying on the two checker grays + strict-neutral, border-adjacent pocket
   removal (protects skin highlights and interior UI whites), then 200% edge
   crops on black / white / brand accent. Crop the cutout to its alpha bbox
   before placing — empty headroom is why v1 had a decorative laptop.
2. **Geometry rule (measured acceptance corridor).** The object edge must
   intersect **6-40% of the type pixels** at the settle pose:
   - 0% = decorative object, mission hard fail (depth is fake);
   - >40% = copy swallowed, unreadable at phone size.
   Metric: `count(type_alpha>128 & fg_alpha>128) / count(type_alpha>128)`.
   Assert it in the builder; fail loudly.
3. **Motion that reads.** Type wipe-in 6-10 frames; foreground drift 24-48px
   lateral + vertical approach so the object edge slides ACROSS the letters;
   type counter-motion 8-16px; settle >=0.6s. Beat-grid act windows (integer
   beats) guarantee every cut lands on music, including the first one.
4. **Proxy first.** 3s FLAT vs OCCLUDED on identical frames + the pixel
   metric; keep the sheet as before/after evidence in the mission dir.
5. **Regression laws discovered here (museum):**
   - An RGB (3-channel) layer passed through an alpha compositor replaces the
     WHOLE base plate — build RGBA or treat RGB as an opaque full-frame plate.
     Symptom: headings silently vanish when a card enters.
   - Overlay alpha must be bounded to the art box. Full-canvas alpha
     (`layer[...,3]=fade*255`) blacks out the entire frame when the fade
     completes. Symptom: CTA text erased right after QR fade-in finishes.
   - Matting: bimodal-color pocket removal eats skin highlights — pockets
     must be strict-neutral AND adjacent to the outer background.

## Reference implementation

`missions/20261230-sly13-text-cutout/tools/` — scene builder
(`scenes_sly13_lib.py`, `scenes_sly13.py` incl. `occlusion_metric()`), matting
(`matte_fg.py`), original music synth (`make_music_sly13.py`), mux recipe
(`../recipe.json`). Final QA in `../EXECUTION.md`.

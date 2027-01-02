# Build and edit

Requirements: Python 3, Pillow, NumPy, CairoSVG, qrcode, FFmpeg and ffprobe.

1. Keep the user-supplied soundtrack at inputs/money4nothing.mp3. The square gameplay clip may be kept at inputs/reference-gameplay.mp4 for reference provenance only; it is not consumed by the renderer.
2. Keep assets/roach-mascot-base.svg beside the scripts. This is the canonical existing mascot extracted from app/desinfection/ToxicCockroach.tsx.
3. Run python build_reel.py to regenerate the 13 deterministic 1080×1920 scene plates.
4. Run python build_overlays.py to generate transparent motion layers for the reticle, TV scan, eye glint, cup drop, door light and family retreat.
5. Run python render_video.py to render per-scene CFR clips, concatenate, normalize the supplied track and create the master, web proxy, SRT, cover and ffprobe report.

The operator reveal is locked to frame 424. Do not move it without re-analysing the exact soundtrack. Keep the end-card camera static and run both QR decoder checks after any change. Do not add the uploaded gameplay clip to the timeline; it is reference-only.

The complete editable source and generated asset package accompanies the owner delivery as chisto-v7-cinematic-package.zip. The audio and reference video remain user-provided inputs and are not stored in this repository.

# QA — ЧИСТО. v7 cinematic cut

## Technical master

| Check | Result |
|---|---|
| Resolution / aspect | 1080×1920 · 9:16 |
| Frame rate | 30/1 CFR |
| Frames / runtime | 683 · 22.766667s |
| Video | H.264 High · yuv420p · level 4.1 |
| Audio | AAC-LC · 48kHz · stereo · 192kbps |
| Integrated loudness | −14.2 LUFS |
| Loudness range | 2.9 LU |
| True peak | −1.5 dBFS |
| Full decode (ffmpeg -xerror) | PASS |
| Beat lock | reveal at frame 424 / 14.1333s; measured transient ≈14.12s; +13.3ms |
| QR / OpenCV | exact URL decoded 3/3 from isolated white plate crop |
| QR / zbar | exact URL decoded 3/3 from full video frames |
| Scene clips | all 13 frame counts match storyboard |
| Lead / booking / notification | none submitted |

## Motion and story checks

A 16-frame contact atlas was sampled from the final encoded master at the hook, family, TV, reactions, suspense, reveal, category flashes, payoff and end-card. Code-built animated layers: the hook ring closes around the eye; a CRT scanline crosses the President’s broadcast; a reflection glints across Mom’s eye; Dad’s cup tumbles with crumbs; the door seam pulses; the second reticle closes on the eye; the parents run toward and disappear into the crack.

Adjacent-frame motion was measured per scene at 270×480 review size. The animated story beats register non-zero movement. The QR end-card is deliberately locked (mean grayscale absolute difference 0.002); it does not drift or zoom.

The first 14.133 seconds contain only the canonical roach family and their environment; the operator silhouette first appears at frame 424. The service list appears once, in three quick flashes. No calculator tour, date picker, fake app controls, fake booking confirmation, repeated menu, invented quote or unsupported efficacy/safety claim.

## Known limitations / review status

1. The official campaign hero photo was not retrievable in the render environment. The operator reveal is a custom code-built vector silhouette, **not** the official campaign photograph.
2. The uploaded music’s public sync/distribution rights are not verified. This is **private review only** until rights are cleared.
3. The uploaded gameplay reference was used for pacing grammar only; no gameplay footage or text appears in the cut.
4. The complete encoded file passed FFmpeg full decode and keyframe-atlas inspection. A separate full-length mobile-browser playback review was not available in the render environment.
5. OpenCV decodes the QR after isolating the white plate; its full-frame detector does not lock onto the QR amid the surrounding end-card design. zbar reads the exact URL from the full frame.

## QA artifacts

- qa/video-atlas-final.jpg — sampled final-master frame atlas
- qa/key-stills-v3.jpg — critical revised still compositions
- qa/qr-results.json — decoder results
- qa/motion-diff.json — per-scene motion metrics
- qa/ebur128.log — final audio loudness analysis
- output/ffprobe.json — stream/container metadata

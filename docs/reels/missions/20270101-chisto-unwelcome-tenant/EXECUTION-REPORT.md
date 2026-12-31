# EXECUTION REPORT — private review master

## Result
- Title: ЧИСТО. — НЕЗВАНЫЙ ЖИЛЕЦ
- Runtime: 45.700s encoded (45.685s planned).
- Master: 1080×1920, CFR 30fps, H.264 High, 8-bit yuv420p, AAC-LC 48kHz stereo.
- Story: unwanted tenant gag → open question → inspection → operator reveal → three service directions → before/after clarification → Nizhny Novgorod callback → punchline → Telegram CTA.
- New image generation: none.
- Voiceover: none. SRT contains timed on-screen copy highlights, not a speech transcript.

## QA evidence
| Gate | Result |
|---|---|
| Full MP4 decode | PASS; FFmpeg returned no decode errors |
| Codec / dimensions / frame rate | PASS; ffprobe reports H.264 High / 1080×1920 / 30fps / yuv420p |
| Audio | PASS; AAC-LC, 48kHz, stereo |
| Loudness | −13.4 LUFS integrated / −2.2 dBTP / LRA 1.1 LU |
| Contact atlas | PASS; 16 representative frames from final MP4 |
| CTA QR | PASS; zbar/pyzbar decoded exact Telegram URL on six samples: 41.5, 42.2, 43.0, 43.8, 44.5, 45.1s |
| Asset provenance | PASS; supplied campaign art and existing site SVG only |

## Iterations
1. v1: removed duplicate graphic insect over the already-present photographic insect; kept the photographic and mascot shots distinct.
2. v2: rebuilt the macro tenant shot as a crop of the supplied transparent operator/roach cutout; changed adjacent repeated operator shot into an abstract task-clarification board; improved QR quiet zone.
3. v3: adjusted visual pacing and endcard spacing; tested QR module sizing on full-resolution export.
4. Final: retained the module grid that zbar could decode and regenerated the contact atlas from the final 1080 MP4.

## Editorial scorecard
| Dimension | Score |
|---|---:|
| Hook / immediate comprehension | 9.2 |
| Narrative / payoff | 9.1 |
| Visual variety under no-new-picture constraint | 8.8 |
| Service accuracy / provenance | 9.6 |
| Typography / phone readability | 9.0 |
| CTA clarity / QR reliability | 9.5 |
| Music fit / pacing | 9.0 |
**Overall self-rating: 9.0/10.** This is editorial judgement, not a measured retention result.

## Limitations and release gates
- No real-phone playback session was available; evidence is the final 1080 contact atlas, codec/decode checks, audio measurements and QR scans.
- There is no voiceover; subtitles are on-screen copy cues.
- The user-provided soundtrack’s public synchronization/distribution rights were not established. This render is for private review until cleared.
- Do not publish, distribute as an ad, or start outreach from this mission without separate approval and rights clearance.

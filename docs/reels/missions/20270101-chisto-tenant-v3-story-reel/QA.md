# QA SUMMARY — v3 story reel

- Final: 53.500s (plan 53.481), 1080x1920, 30fps CFR (1605 frames), H.264 High yuv420p, faststart; AAC-LC 48kHz stereo.
- Full decode (-xerror): PASS. Video stream nb_frames verified (not just container duration).
- Audio: continuous 0-53.481s window of user track; -14.05 LUFS integrated, -5.73 dBTP, LRA 4.3 (2-pass loudnorm).
- Beat alignment: chapter cuts 17.479/25.815/32.967/37.222/43.421/49.615 land d=0.000s on measured onsets; reel starts on the 0.041 transient.
- Dark theme: forced (localStorage desinfection-theme=dark + root dark) and ASSERTED before every clip; recorder exits non-zero otherwise.
- QR: pyzbar exact decode of https://t.me/oneBikePlsBot/desinfection at 44.5/46.5/48.5s; endcard static; bonus scene carries no QR.
- Subs: 12 lines, centered (Alignment 5), Montserrat 74, no overlaps (gaps >= 0.2s); render verified on contact sheet.
- Contact sheet: 12 frames, no blanks; web proxy 540x960 for phone-size review.
- Rights: user soundtrack public sync/distribution rights unverified - private review only.

# EXECUTION RECIPE — CHИСТО. v5

Manual owner trigger: execute reels mission about desinfection

## 0. Authority
Read MASTER-HANDOFF.md, STORYBOARD.csv, COPY-DECK.md, MUSIC-ANALYSIS.json, SOURCE-TRUTH.json, APP-PREREQUISITES.md, UI-CAPTURE-PLAN.md and QA-GATES.md. v5 story is authoritative. v3 is the technical baseline; v4 is the craft-fix list; v1 is only the comedy seed. Do not replace the family-broadcast storyline with your own alternate script.

## 1. Preflight
- Obtain the exact owner-supplied MP3 externally. Verify SHA-256 equals MUSIC-ANALYSIS.json. If absent or mismatched, stop; do not substitute 9MM.
- Re-query all three service rows, item IDs, images, rates and booking flags. Re-resolve current successful production deployment/domain.
- Confirm no generated images are planned. Use the existing mascot SVG, existing campaign hero art and actual service images only.
- Keep soundtrack external; never commit it.

## 2. P0 application readiness
- Fix the unreachable preferred-date input described in APP-PREREQUISITES.md.
- Prove chosen date reaches the real service enquiry payload in a safe test; don't submit a lead or trigger a notification.
- Do not invent/seed prices. If there is no approved per-m² rate, capture the genuine “Стоимость по согласованию” result.
- Wait for the app fix to be deployed before recording production screens. If unavailable, omit the date scene and adjust timing without changing the main story.

## 3. Mascot family pre-cook
- Use assets/roach-mascot-base.svg exactly; build Dad/Mom/President as code-only SVG/HTML/CSS instances.
- Make the first eye/head crop large and readable. At frame 0 the reticle is already in motion.
- Build 0–14.060s as the family/TV President story only. Worker and spray must not appear in any frame before 14.060s.
- Make gesture, anticipation, reaction and exits visible. No lip-sync, random wobble or identical slide-in.
- Render low-res hook and full family sequence proxies; inspect at normal and half speed.

## 4. Music lock and operator reveal
- Use one continuous source window 0.163–60.13968s. No looping, splice, speed change or pitch shift.
- Use exact measured cue at 14.060s for first operator appearance; 17.485s for second action accent; 45.349s for quiet breakdown; 54.393s for CTA return.
- Do not reuse v3's unrelated 154.3 BPM map or assume uniform 123 BPM grid.
- Operator art is existing Supabase hero.png/hero_big.png; preserve original artwork. No new fake spray beam.

## 5. Genuine product capture
- Follow UI-CAPTURE-PLAN.md exactly: 390x844, dark theme forced/asserted per clip, image preload.
- Capture real catalogue and real item screens for insects, rodents and sanitation.
- Capture real calculator output; only numeric estimate if operator-approved rate exists.
- Capture date only after P0 code fix and payload verification.
- No fake Telegram screen, mock button, simulated typing, invented human response or architecture screenshot masquerading as product proof.

## 6. Assemble and iterate
- Follow STORYBOARD.csv and COPY-DECK.md; preserve shot functions and source timing.
- Build a rough cut early. First proxies: hook/family broadcast, 14.060 operator reveal, service proof/CTA.
- Review the full timeline/contact atlas; mark P0/P1/P2. Fix all P0/P1. Up to four targeted recooks; cache unchanged scenes.
- Keep secondary type at phone scale; no empty boards or clipped/overlapping labels.
- Audio accents only where they help; avoid generic whoosh on every cut.

## 7. Final gates
Run QA-GATES.md. Watch the full exported video with sound; inspect normal/half speed; phone-size review. QR must pass both OpenCV finder detection/decode and zbar/pyzbar on final MP4 frames. Verify AAC stream is present.

## 8. Deliver
MP4 + web encode, cover, contact atlas, on-screen-copy SRT, storyboard, beat map, asset/source manifest, UI capture provenance, QA and execution report. Keep MP3 and large binaries out of Git by default. Public distribution remains blocked until rights are cleared.

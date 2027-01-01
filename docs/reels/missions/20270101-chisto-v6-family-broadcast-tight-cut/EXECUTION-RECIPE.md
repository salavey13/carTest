# EXECUTION RECIPE — ЧИСТО. v6

Manual owner trigger: **execute reels mission about desinfection**

## 0. Read order and authority
Read:
1. This folder's MASTER-HANDOFF.md, REVISION-NOTES.md, STORYBOARD.csv, COPY-DECK.md, BEAT-MAP.csv, APP-PREREQUISITES.md, UI-CAPTURE-PLAN.md, QA-GATES.md.
2. The v5 source package: ../20270101-chisto-v5-family-broadcast/ (especially MASTER-HANDOFF, MUSIC-ANALYSIS, source truth, asset manifest and base SVG).
3. The v3 gold report and storyboard: ../20270101-chisto-tenant-v3-story-reel/.
4. v1 and v4 review history and docs/reels-cookbook.md.
5. skills/reels-creator/SKILL.md, skills/reel-from-scrolls/SKILL.md; HyperFrames is optional only if already pinned/configured and demonstrably useful.

v6 overrides v5 only for service pacing, workflow timing, family payoff and copy. The family story, 14.060s operator reveal, soundtrack and no-new-images rule remain locked.

## 1. Preflight
- Locate the exact owner-supplied MP3 outside Git. Verify SHA-256 = 79f1f581b970466d821474af9d762bd310e0d86ecf5c93bffb9c9685eb38f3f1. If absent/mismatched, stop and report; do not substitute another song.
- Revalidate the current production deployment/domain, service IDs, images, booking flags and pricing fields. Use the exact three records from v5 source truth as lookup hints, not eternal proof.
- Inventory assets and provenance. Use the exact existing mascot SVG, campaign/operator image and three existing service images. **Do not generate pictures.**
- Keep user track outside Git and the handoff ZIP unless explicitly asked.

## 2. Mascot-family precook
- Create Dad, Mom and the TV President from the canonical SVG. Use code-only layered SVG/HTML/CSS.
- Build the whole first 14.060 source seconds before doing any operator shot.
- Frame 0: eye/head crop large enough to read at 390px display width; reticle already moving.
- 2.705 source: reveal both parents and TV; Dad's crumb cup, Mom's dry reaction.
- 5.016 source: reveal fictional President mid-speech inside TV.
- Animate gestures with purposeful anticipation → action → settle. No fake lip-sync, idle bob loop or repeated slide-in.
- Make a low-res proxy of only hook/family/TV sequence; inspect normal and half speed before proceeding.

## 3. Soundtrack lock and reveal
- Continuous track crop source 0.163–58.450; no loop, splice, pitch shift or time stretch.
- Re-run onset detection against the checksum-matched track. The 123.046875 BPM estimate is not a timing grid.
- Lock the first operator frame to source 14.060 exactly; second action accent source 17.485; quiet section 45.349; CTA return 54.393; final sting 57.818.
- Place flexible internal hard cuts on locally detected transients; do not fake beat-lock claims.
- First half feels like a documentary/TV broadcast; 14.060 is a hard tonal rupture into the operator/brand world.

## 4. Real UI capture / app readiness
- Use actual production /franchize/desinfection?mode=service, 390×844, forced dark theme, asserted before every clip:
  .toxic-shell[data-theme="dark"] and root .dark.
- Preload all images; wait for network idle and full image load. Capture real catalogue, real calculator, date only after the P0 fix and payload test, then genuine enquiry surface. Stop before submitting.
- **Do not open three nearly identical service modals.** Make one continuous catalogue sweep showing all three options once; animate focus over the actual UI elements.
- Do not draw over the UI with fake controls. If a card needs emphasis, use an external frame/crop/highlight that does not misrepresent app state.
- Show 45m² only as a real calculator input. Preserve actual «Стоимость по согласованию» output.

## 5. Shot sequence and pacing
- Follow STORYBOARD.csv; preserve all source windows and fixed music cues.
- Service proof total is 5.521s. Keep the catalogue pass brisk but readable. If an actual screen cannot show the service names at 390px, recrop/re-record or allocate a slightly longer part by borrowing only from adjacent flexible scenes; do not add a second service list.
- Calculator → preferred date (only if truly wired) → enquiry flow. No duplicate summary board.
- Use one human mid-re-hook, then family reaction and a physically motivated retreat in the quiet section.
- Two-beat ending line at 51.850–54.393. CTA begins exactly at 54.393.
- If the date P0 is not ready, remove the date shot and reuse that time for an actual calculator/enquiry capture or character action, never a fabricated picker.

## 6. Motion / transitions / render engine
- Reuse v3's proven FFmpeg capture/mux engine and exact recipes where compatible. Do not replace an existing recipe schema by default.
- HyperFrames is optional, not mandatory. Use it only if already pinned and its layered timeline materially improves the animated family; no new dependency/telemetry surprise.
- Prefer hard cuts on music accents. At most one stack-style page-on-page reveal for the real app journey. No generic transition on every cut.
- Distinct motion per scene: gesture, eye/antenna, ticker, focus sweep, calculator interaction, family retreat. Avoid same Ken Burns push on every still.
- Keep reusable scenes cached; only rebuild changed shots. Record exact versions/commands.
- First rough cut should arrive early; review hook/family, operator reveal, service sweep and punchline/CTA before polishing everything else.

## 7. Iteration loop — maximum four targeted recooks
Each pass must have a timestamped review log (P0/P1/P2), exact affected timecodes, smallest fix and the resulting recheck. Do not rebuild unchanged scenes.
1. Story/beat pass: hook and 14.060 reveal.
2. Readability/proof pass: service sweep, real app details, calculator/date truth.
3. Comedy/motion pass: family reactions, quiet breakdown, colony punchline.
4. Final polish: transitions, audio mix, typography, QR and endcard.
Do not self-score 9/10 based on the storyboard. Only score the rendered full export after full playback and independent QA.

## 8. Deliver
MP4 + web proxy + cover + 12+ frame contact atlas + copy SRT + storyboard/beat map + asset manifest + UI-capture provenance + QA and execution report. Keep large media and MP3 out of Git; put them in the authorized mission bundle/job workspace. Report blockers and rights clearly. No publishing.

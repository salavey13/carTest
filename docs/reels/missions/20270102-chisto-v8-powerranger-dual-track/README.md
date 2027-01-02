# CHИСТО. — POWERRANGER v8

**Status:** rendered private-review cut. Owner direction: recook with stronger visuals, combine the original Hollywood cue for act one with the supplied Money4Nothing track for act two, and build the climax in the edit.

## Creative structure
A roach family watches an absurdly confident broadcast; their uninvited tenant problem escalates; the operator reveal lands on the original Hollywood track's measured 14.071s source transient; the Money4Nothing tail takes over for the service/action section and the Telegram endcard.

The cut is 23.8s, vertical 9:16. The exact shot timing is in `STORYBOARD.csv`; source and output beat times are in `BEAT-MAP.csv`.

## Visual treatment
- Reused the campaign's transparent operator/hero asset rather than a vector silhouette.
- Split generated story/service atlases into individual source plates.
- Kept the operator and roach cutouts as independent transparent foreground assets; the roach foreground was cleaned in code to remove its green backing.
- Used slow camera push/pull, dark environmental fills, restrained particles and impact flashes; cuts are aligned to the music accents.
- Service flashes are insects, rodents and disinfection; no fake price cards or invented proof.
- QR was generated from and decoded to the verified Telegram destination: `https://t.me/oneBikePlsBot/desinfection`.

## Music edit
- Hollywood source window: 0.163–14.150s. Its 14.071s source transient lands at 13.908s in the finished edit; operator reveal starts at 13.967s.
- Money4Nothing source window: 12.817–22.755s.
- 120ms crossfade. The second track's later accents at 18.646s and 22.221s source time support the late action and CTA sting.
- Both input SHA-256 values and the exact windows are recorded in `MUSIC-ANALYSIS.md`.

## Delivery and limitations
The private owner package contains 1080×1920 social export, native 720×1280 render, source renderer, split assets, storyboard, beat map and QA. The 1080 export is an upscale of the 720 render, not extra source detail. User-supplied audio rights were not established; keep private until cleared. Generated character/service imagery is illustrative, not documentary proof of service outcomes.

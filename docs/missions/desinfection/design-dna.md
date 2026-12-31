# DESINFECTION / OPERATION TOXIC CLEAN — design DNA

## Visual north star
Campaign-first industrial editorial, not a generic service template. Reference: supplied mobile screenshot and two campaign mockups (black concrete, acid lime, hazmat operator, ruptured wall, photographic depth). Music-video energy is a composition reference, not a reason to copy copyrighted artwork or fabricate service guarantees.

## Composition
- Foreground operator must remain opaque: no CSS opacity, no edge fade mask, no multiply blend on the subject.
- Desktop: oversized editorial headline at left, operator at right, deliberate overlap with a protected reading zone.
- Mobile: headline and copy first, full-width opaque operator below; no text under a dark face or sticky header.
- Strong type: heavy condensed/italic editorial feeling, compact line breaks, acid emphasis, not generic centered hero.
- Keep hero foreground, headline, controls and stat strip on separate z-layers.
- Protect text legibility with solid/local backplates, never by fading the subject.

## Materials
- Use the uploaded `carpix/desinfection/grime_all.png` atlas as a sprite sheet (3 columns × 2 rows), not as a stretched background.
- Crop independent atlas regions for cards, seams and the wall-break frame.
- Allow grime to bleed outside section edges; use deliberate stacking and `overflow:visible` on seams.
- Use irregular card silhouettes and distressed borders, not identical rounded rectangles.
- The wall-break reveal is a real layered composition: wall fragment/frame in front, dark interior behind, localized acid light. Do not imply it is a photograph of the real facility.
- Keep primary controls crisp and clean despite the distressed environment.

## Theme contract
- Dark, light and auto must each resolve complete semantic surfaces: background, heading, body, muted, accent, borders, controls, hero reading zone and overlays.
- Never solve light theme by flipping only h1. Test computed contrast of h1, h2, body, CTA, FAQ, navigation, stats and modal.
- Light theme keeps dark type on light reading zones and preserves the high-energy acid identity.
- Do not depend on global Tailwind dark/light utilities inside a scoped campaign without checking selector precedence.
- Theme persistence must not cause unreadable first paint; validate dark → light → auto and reload.

## Reels grammar
- Hook immediately, alternate scale and rhythm, let artwork cross boundaries, use one strong visual protagonist.
- Entrance staggering, count-up on intersection, slow floating motion, and reduced-motion equivalents.
- Campaign counters must be clearly playful visual indices, never disguised business KPIs or false guarantees.
- Avoid placeholder apologies. Direct copy; uncertainty belongs in terms, pricing or availability, not every headline.
- Equipment figures/certificates must be confirmed before being presented as real technical facts.

## Conversion architecture
- Service cards open real crew catalog item deep links: `/franchize/desinfection?mode=service&vehicle=<id>`.
- Use the existing crew lead modal trigger (`data-lead-modal-open`) and callback lead endpoint; no parallel lead form.
- Telegram entry: `https://t.me/oneBikePlsBot/desinfection`.
- Calculator lives in the actual catalog item modal. Use operator-supplied rates only; without rates, collect area and offer consultation. Never fabricate a price.
- Keep service intent classified as service, not rent.
- Reuse the same closing CTA across landing and subpages.

## Mandatory visual QA / failure museum
1. Capture desktop and mobile, both themes, initial load and after scrolling.
2. Check 320, 390, 768, 1024, 1440 widths; no horizontal overflow or sticky-header clipping.
3. Inspect real hero asset alpha and compositing on dark/light backgrounds. Never call an asset transparent without verifying its alpha.
4. Verify atlas crops independently; check card border, seam overflow and wall-break reveal.
5. Check every headline and CTA contrast in both themes.
6. Verify keyboard focus, Escape, reduced motion and focus restoration for all modals.
7. Click service card → crew catalog → matching item modal → calculator. Test with and without verified rate fields.
8. Verify Telegram link and shared lead CTA trigger without submitting a real lead.
9. Confirm no default platform chrome, duplicate footer or unrelated floating controls.
10. Screenshot atlas and actual browser render, not generated concept art presented as production proof.
11. Record every discovered bug and fix in this document; don't repeat prior regressions.
12. No production hydration execution without verifying target crew, IDs, pricing fields and explicit approval.

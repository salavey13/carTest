# DESINFECTION / OPERATION TOXIC CLEAN — design DNA

## Visual north star
Campaign-first industrial editorial, not a generic service template. Keep the campaign's dark concrete / acid-lime palette, the full-colour cockroach operator artwork and the bold cinematic composition. The art is the protagonist. The interface must not hide it behind opaque panels.

## Hero composition
- The operator/cockroach PNG stays fully opaque: no CSS opacity, no edge fade mask, no multiply blend on the subject.
- Desktop: oversized editorial headline at left; operator at right; enough open area for the subject to read.
- Mobile: headline and copy first, then a large uncropped/contained operator image; compact stats float over the image with a translucent glass treatment.
- Stats must not become an opaque horizontal slab. Keep the subject legible beneath them.
- Keep hero foreground, headline, controls, stats on separate z-layers.
- Use local dark backplates only behind text, not across the artwork.

## Surface language — no grime
- Do not use `grime_all.png`, sprite atlases, grit overlays, distressed PNG textures, or pseudo-grime filters.
- Avoid repeated torn-paper seams and fake concrete noise.
- Use clean industrial surfaces: dark charcoal panels, hairline olive borders, measured acid-lime edge light, soft radial illumination, crisp rectangular geometry with restrained corner cuts.
- The wall-opening frame is CSS geometry and shadow only; hero artwork is the real image behind it.
- Cards stay readable and clean. Visual tension comes from composition, light, type and the artwork itself.

## Stats
- Stats belong inside the hero.
- Desktop: compact floating glass panel aligned to the text-side lower zone, not full-width over the subject.
- Panel background should remain visibly translucent; use subtle blur and a thin border, not an opaque fill.
- Mobile: stats follow the full-width operator image with a translucent overlap, compact three-column layout, no clipping at 320px.
- Counters are explicitly creative campaign indices, never real operational KPIs, treatment guarantees, pressure specifications or certifications.

## Theme contract
- Dark, light and auto must each resolve complete semantic surfaces: background, heading, body, muted, accent, borders, controls, hero reading zone and overlays.
- Never solve light theme by flipping only H1. Test computed contrast of H1, H2, body, CTA, FAQ, navigation, stats and modal.
- Light theme uses dark type on light reading zones and preserves the acid-lime identity.
- Do not depend on global Tailwind dark/light utilities inside the scoped campaign without checking selector precedence.
- Theme persistence must not cause unreadable first paint; validate dark → light → auto and reload.

## Reels grammar
- Hook immediately, one dominant protagonist, strong scale and rhythm.
- Slow floating motion and restrained staggered entrance are optional; reduced-motion gets a static equivalent.
- No fake technical data, fake service results or unsupported guarantees.
- Direct copy. Qualifications belong in pricing/availability notes, not every headline.

## Conversion architecture
- Service cards resolve actual item IDs from the live crew catalog by `service_code`.
- Deep links use `/franchize/desinfection?mode=service&vehicle=<real-id>`; never hardcode guessed IDs.
- Use the existing `data-lead-modal-open` trigger and callback lead endpoint; no parallel lead form.
- Telegram entry: `https://t.me/oneBikePlsBot/desinfection`.
- Calculator lives in the actual catalog item modal. It uses operator-supplied `price_per_m2_rub` and optional `minimum_price_rub` only. With no verified rate, it collects area and offers consultation. Never fabricate a quote.
- Keep service interactions classified as service, not rental.
- Reuse the same closing CTA on landing and service subpages.

## Mandatory visual QA / failure museum
1. Capture desktop and mobile at 320, 360, 390, 768, 1024 and 1440px.
2. Inspect actual hero image in dark and light themes; verify cockroach visibility, no clipping, no mask and no opacity loss.
3. Verify stats translucency over the operator image and text legibility in both themes.
4. Check no texture/grime asset is requested or referenced in markup/CSS.
5. Check every headline and CTA contrast in dark/light/auto.
6. Verify keyboard focus, Escape, reduced motion and focus restoration for all modals.
7. Click service card → live crew catalog → matching item modal → calculator. Test with and without verified rate fields.
8. Verify Telegram and shared lead CTA without creating a real lead.
9. Confirm no default platform chrome, duplicate footer, or unrelated floating controls.
10. Use actual browser screenshots, not generated concept art presented as production proof.
11. Record each discovered bug and fix here; don't repeat previous regressions.
12. No production hydration execution without verifying target crew, IDs, image and pricing fields, ownership and explicit approval.

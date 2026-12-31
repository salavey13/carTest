# DESINFECTION / OPERATION TOXIC CLEAN — design DNA

## Visual north star
Campaign-first industrial editorial. The uploaded hero artwork (cockroach / operator character) is the protagonist. Let it dominate the hero instead of covering it with textures or opaque UI.

## Hero composition
- The hero PNG remains fully opaque: no CSS opacity, no edge fade mask, no multiply blend, no filter that reduces subject clarity.
- Desktop: oversized editorial headline at left; large operator artwork at right; stats float in the lower-left open zone.
- Mobile: headline and supporting copy first, then a large contained operator image; stats overlap only slightly with a translucent glass panel.
- Stats panel must remain visibly transparent. It must never become a solid full-width slab over the subject.
- Use restrained radial illumination and local text backplates only where reading contrast requires them.

## Surface language — explicitly no grime
- Do not use `grime_all.png`, sprite atlases, grit overlays, distressed PNG textures or pseudo-grime filters.
- Do not add torn-paper seams or repeated distressed textures.
- Use clean industrial surfaces: dark charcoal panels, thin olive borders, measured acid-lime edge light and clean rectangular geometry.
- Keep the CSS-only wall opening if desired, but it must not depend on a texture image.
- Cards stay readable and clean. Visual energy comes from layout, light, typography and the cockroach artwork.

## Hero stats
- Keep the stats inside the hero.
- Desktop: compact glass panel aligned to the lower-left open zone, not across the whole image.
- Use a low-alpha panel background, subtle blur and hairline border. The cockroach must stay clearly visible behind/alongside the panel.
- Mobile: stats follow the full-width operator image with no overlap.
- Use defensible facts (current service count, process steps and city). No invented pressure, certification or performance metrics.

## Theme contract
- Dark, light and auto must each resolve complete semantic surfaces: background, heading, body, muted, accent, borders, controls, hero reading zone, stats and overlays.
- Never solve light theme by flipping only H1. Test computed contrast of H1, H2, body, CTA, FAQ, navigation, stats and modal.
- Theme persistence must not cause unreadable first paint; validate dark → light → auto and reload.

## Conversion architecture
- Service cards resolve actual item IDs from the live crew catalog by `service_code`.
- Deep links use `/franchize/desinfection?mode=service&vehicle=<real-id>`; never hardcode guessed IDs.
- Use the existing `data-lead-modal-open` trigger and callback lead endpoint; no parallel lead form.
- Telegram entry: `https://t.me/oneBikePlsBot/desinfection`.
- Calculator lives in the actual catalog item modal. It uses operator-supplied `price_per_m2_rub` and optional `minimum_price_rub` only. With no verified rate, it collects area and offers consultation. Never fabricate a quote.
- Keep service interactions classified as service, not rent.
- Reuse the same closing CTA on landing and service subpages.

## Hydration/schema contract
- The legacy `cars` table's original migration declares `daily_price`, `image_url` and `rent_link` NOT NULL.
- The current production schema has since relaxed `daily_price` and `rent_link`, but `image_url` remains NOT NULL. The draft must satisfy both schemas: `daily_price=0` (presentation is overridden by `rent_price_label`), a real hero image URL, and a valid service catalog deep link in `rent_link`.
- Keep the draft transaction rolled back by default. Never execute production hydration without explicit approval and a real crew owner.

## Mandatory visual QA
1. Capture desktop and mobile at 320, 360, 390, 768, 1024 and 1440px.
2. Inspect the actual hero image: cockroach visibility, no clipping, no mask and no opacity loss.
3. Verify stats translucency over the operator image and text legibility in both themes.
4. Confirm no grime/atlas texture asset is requested or referenced by app CSS or markup.
5. Check dark/light/auto contrast for headings, body, CTA, stats and modal.
6. Verify keyboard focus, Escape, reduced motion and focus restoration for all modals.
7. Click service card → live crew catalog → matching item modal → calculator. Test configured and unconfigured rates.
8. Verify Telegram and shared lead CTA without creating a real lead.
9. Confirm no default platform chrome, duplicate footer, or unrelated floating controls.
10. Use actual browser screenshots, not generated concept art presented as production proof.
11. Record discovered bugs and fixes here; don't repeat previous regressions.
12. Do not execute hydration until the target crew, ownership, IDs, image and operator pricing are verified.

## Scroll easter egg — Debugger achievement

- A compact illustrated cockroach appears only after the visitor has fully scrolled past the hero.
- The insect moves between deliberate viewport focus points as the active page section changes. It overlays content visually, but only the insect itself accepts pointer events; links and controls around it remain usable.
- First squash triggers the second cockroach to drop in from above. Second squash ends the sequence and awards desinfection_debugger through the existing CyberFitness feature-achievement pipeline for signed-in users.
- Anonymous or temporarily offline visitors receive a browser-local fallback reward; no account or backend mutation is created for them.
- Keep the interaction accessible by keyboard, respect reduced-motion preferences, throttle scroll work with requestAnimationFrame, and keep the sticky navigation above the insect.
- QA: scroll through every section on desktop and mobile; confirm hero threshold, viewport relocation, top-entry replacement, two-hit completion, account unlock, guest fallback, no click-through dead zones, and reduced-motion behavior.

## Telegram-aware conversion

- Public browser visitors see the optional Telegram app entry. Once Telegram initData has been verified, `isAuthenticated` is true and `dbUser.user_id` is present, the redundant app-opening CTA is removed.
- During Telegram authentication, do not show a button that asks the visitor to open Telegram from inside Telegram. On an auth failure, offer a retry link.

## Production crew hydration — 2026-12-31

- The Desinfection crew is hydrated as a consultation-first service provider with three canonical service rows: insects, rodents and sanitation.
- Crew owner: Telegram user ID `413553377`; owner membership is active.
- Metadata follows the VIP Bike structure where relevant: `enabled`, UI, branding, dark/light theme, header, footer, about/FAQ, contacts, CTA, content blocks, landing sections, catalog and explicitly disabled order/payment configuration.
- No price, phone, working hours, business address, certification, contract defaults, payment method or confirmed booking is invented. Set rates only from operator-confirmed `price_per_m2_rub` and optional `minimum_price_rub`.
- Public copy and metadata share the same three service summaries, three-step consultation process, FAQ and Нижний Новгород service area.

## Cockroach trail polish

- When the live cockroach moves between viewport reading zones, it leaves a short-lived trail of small stylized brown cartoon marks.
- Trail marks are decorative, fade automatically, stay beneath the insect, and never intercept pointer input. They are cleared when the insect is squashed or when the visitor returns above the hero.
- Reduced-motion users still get a static, low-contrast trace instead of an animated trail.

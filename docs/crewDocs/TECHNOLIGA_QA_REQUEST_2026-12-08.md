# Technoliga production QA request

**Requested by:** platform owner  
**Target:** GLM QA agent  
**Date:** 2026-12-08  
**Environment:** PR preview first; production only after merge and explicit release approval  
**Crew ownership:** remains with the platform owner; do not edit ownership, membership, roles, or notification recipients.

## Production URLs

- Bespoke Technoliga landing: https://v0-car-test.vercel.app/technoliga
- Generic crew landing (must use CrewPublicLanding): https://v0-car-test.vercel.app/franchize/technoliga/landing
- Service catalogue: https://v0-car-test.vercel.app/franchize/technoliga
- Dedicated contacts page: https://v0-car-test.vercel.app/franchize/technoliga/contacts
- About page: https://v0-car-test.vercel.app/franchize/technoliga/about
- Service cart / checkout: https://v0-car-test.vercel.app/franchize/technoliga/cart
- Both landing URLs are intentional and distinct; neither should redirect to the other.

If a route returns 404 or redirects unexpectedly, record the final URL and capture browser console/network evidence. Do not assume an unavailable route is intended to be hidden.

## Test matrix

Run primary pages at:
- Mobile: 360×800 and 390×844
- Tablet: 768×1024
- Desktop: 1440×900
- Wide desktop: 1920×1080 and 2560×1440 (check max-width, whitespace balance and image scale)

For generic crew landings and crew pages, repeat the visual pass in both light and dark themes. The bespoke /technoliga page intentionally uses its fixed brand palette; verify that palette and contrast rather than expecting a theme toggle there. If a theme toggle is not exposed on a generic route, record how the theme was set and do not infer a successful theme test from OS preference alone.

## Scope and scenarios

### A. Bespoke landing: /technoliga

This route must render the hand-authored Technoliga composition in app/technoliga/TechnoligaLanding.tsx. It is not the shared crew renderer.

- Verify Technoliga logo is visually centered and not clipped.
- Verify default global header/footer are absent where the standalone landing expects them; check for duplicated navigation/footer.
- Inspect hero hierarchy, foreground engine illustration, background image, CTA contrast and wrapping.
- Confirm the main CTA opens the intended lead modal; check focus, close, Escape, validation, keyboard behavior and mobile viewport/keyboard handling.
- Check the bespoke page's actual sequence and spacing: hero, technology explanation, capabilities, four-step process, three conceptual gallery illustrations, closing CTA and custom footer. Do not expect generic crew sections such as services, FAQ or the seven-item metadata gallery on this route.
- Confirm the bespoke gallery has three distinct conceptual illustrations and all images load without broken placeholders.
- Check image crops, object-fit, alt text, section transitions, hover/focus states, reduced-motion behavior and horizontal overflow.
- Verify claims are presented as company-provided claims, not guaranteed outcomes. Conceptual illustrations must not be mistaken for technical drawings or measured results.
- Check phone number and all CTA/contact destinations.

### A2. Generic crew landing: /franchize/technoliga/landing

- Confirm this route renders CrewPublicLanding with Technoliga crew metadata.
- Confirm the standard crew header/footer and theme controls are present exactly once.
- Confirm canonical and JSON-LD point to /franchize/technoliga/landing, not /technoliga.
- Confirm section order, imagery, gallery, service cards and lead modal use the shared renderer.
- Confirm the generic metadata gallery has seven configured items where present; check light and dark themes independently.

### B. Catalogue: /franchize/technoliga
- Confirm all four service entries appear: engine, transmission, complex treatment and consultation.
- Confirm service mode is selected by default; no empty rental mode/tab should distract or be selectable as if available.
- Confirm no fabricated prices, availability, discounts, stock, ratings or warranties appear.
- Check service cards, descriptions, images, category order, details modal and add-to-cart behavior.
- Confirm catalogue-to-cart navigation preserves selected services.

### C. Dedicated pages and navigation
- Open the burger menu from landing and catalogue.
- Verify each menu label opens its intended destination. In particular, **Контакты must open /franchize/technoliga/contacts**, not the catalogue or a generic fallback.
- Verify **О компании** opens /franchize/technoliga/about, catalogue opens /franchize/technoliga, cart opens /franchize/technoliga/cart, and feature-tour link opens the tour hub.
- On contacts page, check phone/tel link, Telegram only if configured, address, map/GPS and directions. Empty/unconfigured channels must not produce dead links.
- On about page, check text, FAQ, work steps and capability descriptions for rental/motorcycle-specific wording that does not apply to Technoliga.
- Check footer links and phone links. Flag stale routes, especially legacy /technoliga/app paths.

### D. Cart and checkout
- Add one service, then multiple services; verify quantities/selection and removal.
- Verify vehicle fields and service notes are present and usable on mobile.
- Verify checkout asks only for appropriate service-enquiry data. It must not ask for passport or driving-licence details.
- Check validation and error/success states.
- **Do not submit a real lead, place a real order, trigger Telegram notifications, or use real customer contact details.** Stop before final submission unless the owner separately provides an explicitly approved test contact and procedure.
- If a safe non-production test mode is available, document it and use only that mode.

### E. Operator-facing intake (read-only)
- If authorized access to the closer queue is already available, inspect existing records only.
- Verify a service enquiry can display customer name, phone, vehicle details and service note to the operator.
- Do not change crew ownership, invite members, alter roles, or send notifications.
- Do not expose personal customer information in screenshots or this report; redact names, phones and identifiers.

### F. Platform-wide generated landing profile regression

The Technoliga landing has an explicit editorial section configuration. Separately, verify the new automatic section composition on these production samples (their catalogues represent distinct business profiles).

**Release gate — cleared:** PR #1393 (profile classification) and PR #1394 (callback delivery reliability) are merged into main and included in the READY production deployment for PR #1395, commit `7506a69bb520238a48df37876c0ee33590d11f54`. Profile-classification checks are now unblocked and should be executed. Callback reliability is deployed, but successful lead submission remains prohibited without an owner-approved test contact/procedure.

- Rental: https://v0-car-test.vercel.app/franchize/motoprokat1/landing
- Service-only: https://v0-car-test.vercel.app/franchize/moto-selection/landing
- Hybrid (bike + service + marketplace items): https://v0-car-test.vercel.app/franchize/sly13/landing
- Retail / workshop products: https://v0-car-test.vercel.app/franchize/svarprofi/landing
- General / no catalogue: https://v0-car-test.vercel.app/franchize/georg-electro/landing

For each route:
- Record the final URL and whether the generated landing renders or redirects.
- Check that the profile has a relevant section order and no empty placeholder sections.
- Confirm the rental sample does not look like a generic service landing; the service sample does not show rider/rental copy; hybrid content does not hide one of its catalogue modes; retail does not imply rental; general crews do not get empty catalogue/community sections.
- Check 390×844 mobile and 1440×900 desktop; additionally check 1920×1080 on at least one sample from each profile.
- Inspect both light and dark themes on at least one route per profile.
- Do not submit any callback forms or create test leads.

### G. Crew menu placeholder regression

Some crew metadata uses reusable paths containing a {slug} placeholder. Open the menu and verify these resolve to the current crew's real route, not a literal brace-containing URL:
- https://v0-car-test.vercel.app/franchize/nnvolt
- https://v0-car-test.vercel.app/franchize/vip-bike

Report any item that resolves to a 404, wrong crew, or missing anchor. Do not change crew metadata or ownership during QA.

## Accessibility and robustness
- Keyboard-only navigation through menu, CTA modal, FAQ and checkout.
- Visible focus indicators and sensible focus return after modal close.
- Check color contrast in both themes, touch target sizes, text zoom to 200%, long Russian words/phone numbers, and screen-reader labels.
- Check no horizontal page overflow at 320px and no clipped sticky header/menu under mobile safe areas.
- Check reduced-motion preference.
- Record console errors, failed requests, hydration warnings and broken image/network requests.

## Report format

Create QA_NOTES.md (or a dated equivalent) with:

1. **Run metadata:** date/time/timezone, browser + version, device/emulation, exact viewport, theme, production URL.
2. **Summary:** pass / pass with issues / blocked, plus tested routes.
3. **Issues:** severity P0–P3, title, route, viewport/theme, exact repro steps, expected vs actual, likely root cause if evident, screenshot/video, console/network evidence.
4. **Passed checks:** list concrete checks, not a generic “looks good”.
5. **Blocked/not tested:** explain why and what access/data was missing.
6. **Responsive inventory:** mobile/tablet/desktop/wide and light/dark matrix.
7. **Privacy:** redact all customer and operator personal data.

## Severity guide

- **P0:** lead loss, incorrect recipient/ownership, data exposure, checkout corruption, or production outage.
- **P1:** primary CTA/navigation/checkout broken; major mobile or desktop usability failure.
- **P2:** meaningful layout/content/accessibility defect with a workaround.
- **P3:** polish, spacing, minor typography or cosmetic inconsistency.

## Important caveats

- Production currently contains the previously verified Technoliga landing and metadata polish. Newer source changes may be deployed separately; record the actual visible build/version rather than assuming a PR preview is live.
- A READY deployment is not equivalent to visual QA.
- This is visual/functional QA, not authorization to mutate production data or send real customer communications.
- Crew ownership intentionally remains with the platform owner.

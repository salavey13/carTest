# Crew landing visual DNA — from generated layout to editorial quality

**Updated:** 2026-12-20  
**Scope:** shared `CrewPublicLanding` renderer, crew metadata and standalone custom landing references.

## 1. Route contract — distinct public experiences, not aliases

The public URLs intentionally serve distinct experiences:

| URL | Renderer | Purpose |
|---|---|---|
| /technoliga | app/technoliga/page.tsx → TechnoligaLanding | Bespoke, manually art-directed Technoliga landing |
| /bike-city | app/bike-city/page.tsx → BikeCityLanding | Bespoke, hospitality-focused Bike City landing |
| /franchize/technoliga/landing | CrewPublicLanding | Standard data-driven public crew landing for Technoliga |
| /franchize/bike-city | app/franchize/[slug]/page.tsx | Bike City catalogue; never the bespoke landing |
| /franchize/bike-city/landing | CrewPublicLanding | Generated, metadata-driven Bike City landing |
| /franchize/{slug}/landing | CrewPublicLanding | The same shared renderer for every crew |

The dynamic franchise landing route must never import a bespoke crew page or special-case its metadata canonical. Its job is to resolve the slug and render the same shared component for every crew, including Bike City. The bespoke route must never replace the generated route. The franchise root remains the catalogue route; a bespoke marketing page belongs at its clean top-level slug.

The two experiences may share crew data, catalogue links, contact flows, imagery and visual assets. They must not share a canonical URL: bespoke pages use their clean top-level paths (/technoliga, /bike-city); generated pages use /franchize/{slug}/landing.

This distinction is a hard architectural invariant. Any PR that changes it must update both route tests and this guide in the same change.

## 2. What the custom references actually contribute

| Reference | Reusable visual lesson | Do not blindly copy |
|---|---|---|
| `/salavey13` | Full-screen photo rests, parallax, reveal timing, ghost numerals/words, editorial pacing, bento cards, strong typography, alternating dense and quiet sections | SLY13's neon palette, franchise copy, rental-specific claims |
| `/moto-selection` | Image-led hero, full-bleed visual rhythm, strong brand bar, large image cards, service photography, cinematic breaks, clear CTA bands | Moto orange, motorcycle language, source site's exact identity |
| Root `/` | Full-bleed image sections, glass captions, restrained motion, picture-led cards and spacious rhythm | Root page's business/partner content |
| `/leorus` | Dense real-photo portfolio, dramatic color field, staggered section reveals, image/text duets | Event-agency tone and its brand palette |

The common DNA is not “more gradients”. It is **real imagery + typography + pacing + contrast + motion used with restraint**.

## 3. Changes in this iteration

The shared renderer now supports optional local editorial images in:

- story/about;
- process;
- capabilities.

Section-level editorial images are accepted only as safe local paths (leading `/`, not protocol-relative, no `..`). Brand-level `heroImageUrl` may be a safe HTTPS asset URL. Each image has an explicit alt-text field with a brand-specific fallback. Existing crews without image metadata keep their previous layout.

Hero composition supports a `cinematic` variant. It can be enabled explicitly in metadata, or inferred when a brand-level hero image is available (including `franchize.branding.heroImageUrl`) or when both atmospheric background art and separate foreground hero art are configured. This prevents crews with a real hero asset but no explicit landing-section record from falling back to a logo-only hero. The cinematic version expands to a viewport-wide editorial hero instead of remaining a rounded card inside the content column.

Configured rest-break sections now use the shared SLY13-style full-bleed, 100svh visual pause. The existing `RestBreak` component respects reduced-motion preference and provides the image/scrim transition between sections.

Technoliga metadata now opts into:
- cinematic hero with background + foreground illustration;
- story image: engine cutaway;
- capabilities image: friction-surface study;
- process image: measurement/report illustration;
- existing full-bleed rest break;
- existing seven-image gallery.

No arbitrary external image URL is accepted by these new image slots.

## 4. The visual recipe for future crews

A good landing should feel art-directed, but it must still be driven by business content:

1. **Hero:** one strong image or art direction, one message, one primary action. If there are two distinct assets, use background atmosphere + foreground subject.
2. **Story:** explain what the crew does and why it exists. Use one contextual image, not a decorative stock collage.
3. **Rest break:** one full-bleed image, one short line, no cards. It gives the eye a pause after dense information.
4. **Capabilities:** show real outcomes or areas of expertise. Use a visual anchor beside the heading; keep the cards concise.
5. **Process:** four or fewer steps, with a process/measurement/workflow image when available.
6. **Services:** image-first cards with consistent aspect ratios and honest prices/statuses.
7. **Portfolio/gallery:** real examples with useful captions. Prefer varied editorial composition over seven identical text boxes.
8. **CTA/contact:** visually distinct closing act; no fake availability, unsupported claims or broken deep links.

## 5. Image quality and honesty rules

- Prefer owner-provided photos, actual work, real product screenshots or clearly labelled conceptual illustrations.
- Never present generated/conceptual technical art as a photograph of equipment or a technical drawing.
- Keep alt text descriptive; decorative images use empty alt.
- Avoid repeating the same hero image in every section unless it is an intentional art direction.
- Use the crew's light/dark theme variables; do not hardcode white text over an image without a scrim.
- Every image must have a mobile crop/contain strategy and must not cause horizontal overflow.
- Respect reduced-motion. Parallax and reveal are enhancements, never prerequisites for content visibility.
- No fabricated testimonials, customer counts, performance metrics, availability or guarantees.

## 6. Autogenerated versus bespoke: target architecture

Do not turn every crew into a copy of a custom landing. Instead:

- **Generated landing:** profile-aware section order + metadata-driven visual variants + shared responsive primitives.
- **Editorial landing:** same section data and safe primitives, but a curated sequence, custom hero direction, selected full-bleed rests, bespoke content blocks and optional custom interactions.
- **Fully bespoke route:** reserved for a brand whose narrative or interaction model genuinely cannot be expressed by the editorial renderer.

The target is a shared engine capable of producing a page that feels bespoke when its metadata is rich — while remaining honest and usable when content is sparse.

## 7. Next gaps

- Add explicit visual QA coverage for 360/390/768/1440/1920/2560 in both themes for at least one service, rental, retail and hybrid crew.
- Add an editorial section-order/visual-profile editor to the crew admin, with safe preview before publish.
- Provide a media inventory audit per crew: missing hero art, missing story/process imagery, repeated assets, weak alt text and broken paths.
- Add per-section image focal point/crop settings for photographic assets; keep SVG technical diagrams on `object-contain`.
- Implemented: galleries with four or more entries automatically use a responsive editorial bento lead card; shorter galleries retain the standard grid. The first item receives a wider/taller canvas, while mobile remains a single-column flow. The layout is content-count driven and requires no per-crew code branch.


## Light-theme contrast remediation — 9 Dec 2026

- Rest-break image scrims no longer blend the bottom of the artwork into the crew's light background. A neutral dark cinematic scrim protects the image edge and caption area in both themes.
- Rest-break captions use a white foreground with restrained text shadow; the accent kicker is mixed toward white for predictable contrast over imagery.
- The process-card secondary copy is being darkened against the crew's primary text color in the shared renderer; the bespoke Technoliga process cards retain a fixed high-contrast palette.
- QA should cover both `/technoliga` (bespoke) and `/franchize/technoliga/landing` (generic). The Round-2 notes predate the corrected route split, so record each route separately in the next capture set.


## Route separation and generated hero fallback — 20 Dec 2026

- Bike City bespoke hospitality page now lives at `/bike-city`; `/franchize/bike-city` remains the catalogue, and `/franchize/bike-city/landing` uses the shared generated renderer.
- The bespoke route has its own canonical and social metadata. The generated route keeps the standard `/franchize/{slug}/landing` canonical.
- Shared landing hydration now exposes `franchize.branding.heroImageUrl` as a fallback hero image when a crew has no explicit `franchize.landing` config. A configured section image still takes precedence.
- This is a general renderer improvement, not a VIP BIKE special case: any crew with brand-level hero art benefits.

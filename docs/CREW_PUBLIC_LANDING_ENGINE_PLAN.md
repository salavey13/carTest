# Crew Public Landing Engine — conversion plan

**Status (2026-12-03):** public landing engine and Reels rollout are merged to `main` (PRs #1372–#1376). Production deployment `dpl_AVUx6NCmPU8nh2hNAr6YVmwS7ZE1` is **READY** on commit `5609dc70c53ba91717ce2f9959e82eb271b7f30e`; post-merge ESLint + Vitest pass. All six canonical/legacy routes have production HTML smoke checks. Screenshot-based visual QA across mobile/desktop and light/dark remains open.  
**Objective:** make each crew's public landing a configurable composition of the same crew domain model, catalogue, reusable sections and feature registry that already power its franchise workspace.

## Executive decision

Do not create a second landing product or a parallel CMS.

The existing franchise system is the domain engine. A public landing is a **public, intentionally curated projection** of one crew:
- It reads the same crew identity, branding, theme, contacts, CTA, catalogue and content metadata.
- It reuses the same domain data and section components as operational subpages.
- It renders only public-safe sections enabled for that crew and ordered by its landing configuration.
- It does not expose operator tools, private data, internal routes or feature entitlements merely because a section is visible.

Route contract:
- `/franchize/[slug]` — existing catalogue / primary workspace surface; preserve behavior.
- `/franchize/[slug]/landing` — composed public landing.
- `/franchize/[slug]/about`, `contacts`, `community`, `onboarding`, feature pages — focused subpages and operational surfaces.
- Legacy marketing routes (for example `/reels`) become redirects only after their canonical destination is live and verified.

This is **one engine, multiple projections**, not one generic page forced onto every business.

## What the repository already contains

### Existing landing implementations

1. **`CrewLandingClient.tsx`** is a substantial server-rendered landing for legacy root routes (`/renta-car`, `/renta-flat`, `/motoprokat1`, `/snowmobile-nn`, `/snegoprokat-nn`). It reads the live crew VM and catalogue, uses crew theme tokens, includes image-led hero/catalog strips, a working `CrewLeadModal`, Telegram deep links, partner grid, footer, JSON-LD and reduced-motion-aware CSS. Valuable source, but it still needs per-route `copy`/`fallback` objects and includes rental assumptions (e.g. “Как проходит аренда”, fixed platform stats and Telegram booking flow).
2. **`/moto-selection`** is the current visual gold standard: art-directed hero, portfolio imagery, service cards, detailed service/price blocks, partners, contacts, SEO/JSON-LD and a working lead modal. Its content is intentionally bespoke and some service data is hard-coded alongside the crew catalogue.
3. **`/franchize/[slug]/about`** hydrates crew-specific `aboutCapabilities`, `aboutWorkSteps` and `aboutHeroTitle`, but fallback and some copy still assume bikes, rentals, operators and rider flows. Sparse metadata must not silently produce motorcycle language for a non-motorcycle crew.
4. **`/franchize/[slug]/contacts`** is a strong source for a reusable contacts section: Telegram/phone/email, address, GPS validation, directions, copy-address interaction, intent tracking and map. Its explanatory copy still leans toward rental/crew operations.
5. **`/franchize/[slug]/community`** is a focused live community wall. Embed only a public-safe summary/preview on a landing; the full wall remains its own route and preserves auth/visibility behavior.
6. **`/franchize/[slug]/onboarding`** is a partner onboarding workflow, not a universal public “how we work” section. Reuse checklist data and primitives where appropriate, but do not expose subrent/partner operations as public marketing by default.
7. **Feature pages and feature tour** already define a capability ecosystem. The tour registry is a source for capability labels, descriptions, dependencies and destinations. Feature flags currently also influence menu visibility. Public visibility must never grant authorization or activate a feature.

### Live crew examples inspected

Live `public.crews` data confirms materially different business types:
- `vip-bike`, `vip-cross`, `motoprokat1`, `renta-car`, `snowmobile-nn`: vehicle rental / experience flows.
- `renta-flat`: flat rental — catalogue, enquiry and booking are not vehicle-specific.
- `moto-selection`: multi-service moto business; rich FAQ, service catalogue and hero story.
- `djorudjov` (`LEORUS`): event agency with festival, DJ/show, video and corporate services.
- `georg-electro`, `nnvolt`: specialist services; value proposition is expertise and work examples, not rental.
- `svarprofi`: fabrication / project portfolio with guarantees, process, FAQ and service cards.
- `reels-league`: community/faculty product; value is people, practice, challenges and belonging, not a transactional rental catalogue.

Hydration SQL references are under `docs/crewDocs` (including VIP BIKE, SLY13, Moto Selection, network services, renta-flat and landing parity). The inspected default branch has `docs/crewDocs`, not a literal `docs/crewDocs/sql` directory.

## Domain and metadata model

### Crew hierarchy

Use existing `public.crews`. Do not add a second organization table for this use case.

Canonical relationship contract:

```json
{
  "franchize": {
    "hierarchy": {
      "kind": "umbrella | faculty | branch | partner",
      "parentSlug": "reels-league",
      "childrenEnabled": true
    },
    "landing": {
      "template": "crew-public-v1",
      "sections": [
        { "type": "hero", "enabled": true },
        { "type": "services", "enabled": true, "limit": 6 },
        { "type": "child-crews", "enabled": true }
      ]
    }
  }
}
```

Rules:
- Child crews declare `franchize.hierarchy.parentSlug`.
- Parent pages query active child crews by that metadata path. Parent-side faculty arrays may provide ordering/editorial labels, but must not be the only relationship source.
- A crew has at most one direct parent in v1. Detect self-parenting and cycles; do not recursively render arbitrary trees without a depth limit.
- Parent cards use child public branding, public director profile, short description and canonical landing URL.
- Missing/disabled children are omitted.
- Platform `owner_id` and `crew_members.role` remain authorization/ownership facts. Public `director`/`president` metadata is presentation, not authorization.

### Landing configuration

`metadata.franchize.landing` is an editorial composition, not a copy of the whole franchise config.

Recommended fields:
- `template`: visual composition preset (e.g. `crew-public-v1`, `editorial-service-v1`, `community-v1`).
- `sections[]`: ordered allow-list of section descriptors.
- Descriptor fields: `type`, `enabled`, optional `id`, `title`, `subtitle`, `limit`, `variant`, `source`, `cta`, presentation options.
- Resolve content from canonical sources (crew VM, services/catalogue, contentBlocks, contacts, related crews, reviews). Do not duplicate service/contact records in landing JSON.
- Copy is crew-authored and optional. If absent, hide the section or use neutral type-aware fallback; never fabricate guarantees, prices, ratings, hours or outcomes.

Candidate section registry:

| Section | Canonical source | Reuse / behavior |
|---|---|---|
| Hero | branding, about, hero media, public director | Shared responsive hero; media optional |
| Trust / stats | verified rating, catalogue and explicit metadata facts | Only grounded values |
| Services / partial catalogue | `public.cars` service rows + `CatalogItemVM` | Reuse catalogue mapping; limit and select featured items |
| Process / steps | `contentBlocks.aboutWorkSteps` or onboarding checklist | Crew-specific workflow; no rental assumptions |
| Capabilities | feature-tour registry + enabled flags | Capability cards; authorization remains separate |
| Story / about | description + about metadata | Crew-type vocabulary |
| Portfolio / gallery | media/content blocks and catalogue image URLs | Existing assets; no invented media |
| FAQ | about FAQ blocks | Normalize `q/a` and `question/answer` legacy shapes |
| Partners | partner registry / relationship metadata | Avoid hardcoded global partners on every crew |
| Child crews | `franchize.hierarchy.parentSlug` query | Parent-only by default |
| Community preview | public-safe community summary | Link to full community route |
| Contacts | crew contacts VM | Reuse contact actions, intent tracking and map |
| Lead form / CTA | crew CTA + existing callback flow | Reuse `CrewLeadModal` / callback API |
| Reviews | review summary + configured external link | Only real data |
| Footer | crew footer metadata | Shared renderer |

## Crew-type profiles

Introduce a small explicit profile resolver based on `provider_type` / business metadata. Profiles provide section defaults and vocabulary; crew metadata can override them.

Initial profiles:
- `rental_vehicle`: catalogue, availability, booking steps, location, rental FAQ.
- `rental_property`: property cards, stay details, booking/enquiry, location.
- `service_business`: services, expertise, process, portfolio, declared guarantees, enquiry.
- `event_agency`: event formats, portfolio, production process, partners, enquiry.
- `community`: people/faculties, activities, events, community CTA; services optional.
- `marketplace` / `retail`: product catalogue, categories, delivery/payment information.
- `umbrella_organization`: identity, leadership, child crew directory, shared community and join CTA.

Unknown type gets a conservative neutral profile: hero, authored about text, real services if any, contacts and CTA. No vehicle-specific fallback.

## Reuse boundaries: sections vs pages

Reuse the **section component and domain resolver**, not entire route files.
- Contacts page and landing call the same `CrewContactsSection` with different density/variant.
- About page and landing share story/capability/work-step sections.
- Catalogue page and landing share `CrewServiceShowcase` / `CatalogItemCard`; landing shows a featured subset, full catalogue remains canonical.
- Community route keeps its interactive wall; landing shows a read-only preview.
- Feature pages remain destinations; landing shows applicable capability cards.
- Onboarding remains a partner workflow; only its data-driven checklist is reusable when explicitly opted in.

## Conversion form standard

Unify the common CTA around existing `CrewLeadModal` → `POST /api/franchize/callback-lead` → `franchize_intents` and notification path.

Normalize:
- Required/optional fields by profile (desired service, dates, location, budget, message).
- Consent copy and privacy link.
- Source route/section attribution and campaign parameters.
- Telegram-first / phone-first fallbacks only when configured.
- Loading, success, failure, retry, duplicate submission and mobile keyboard behavior.
- Server-side validation and spam/rate controls; client-only validation is insufficient.
- No landing form silently routes every vertical into rental-specific fields.

## Feature tour and capability registry

Treat feature tour as a capability catalogue with explicit fields: `key`, `label`, `description`, `category`, `href`, `publicPresentation`, `crewProfiles[]`, `dependencies[]`, `requiresActivation`, `permission`.

Keep these concepts separate:
1. Feature exists in platform.
2. Feature is activated for a crew.
3. Feature is allowed for current user/role.
4. Feature is suitable to advertise publicly.
5. Feature is included in public landing composition.

A public card is marketing only. Route/action authorization stays in server actions and permission guards.

## Migration sequence

### Phase 0 — Inventory and contract (this document)
- Record landing implementations and reuse boundaries.
- Identify live crew types and metadata variations.
- Establish parent/child and landing composition contracts.

### Phase 1 — Reels League data split
- Keep `reels-league` as umbrella crew (Дмитрий Белов, president).
- Create `reels-ai-factory` as child faculty crew (Екатерина Быкова, director).
- Move existing Reels faculty service catalogue to the child without changing stable service IDs where possible.
- Keep technical platform owner/member roles separate from public leadership.
- Record the other seven faculties as planned directory entries only; create their crew rows when directors/content are ready.
- Verify parent/child lookup and catalogue ownership.

### Phase 2 — Canonical public landing route
- Implement `/franchize/[slug]/landing` with server-side crew hydration and metadata.
- Redirect `/reels` to `/franchize/reels-league/landing` only after destination is production-ready.
- Add `/reels/ai-factory` legacy redirect to child landing and intentionally preserve share/canonical SEO.
- Add `landing` to section-link resolver only when public landing is enabled.
- Keep `/franchize/[slug]` behavior unchanged.

### Phase 3 — Engine foundations
- Add typed, validated section descriptors and a renderer registry.
- Extract contact, CTA, service-card, process, FAQ, gallery, partners and review sections from best current implementations.
- Make order, visibility and density data-driven.
- Use crew theme tokens; support light/dark, mobile safe areas, keyboard and reduced motion.
- Normalize legacy metadata at boundary; do not bulk rewrite persisted JSONB without explicit migration.

### Phase 4 — Crew-type adaptation
- Implement profiles and neutral fallbacks.
- Remove rental-specific text from shared about/contacts/CTA paths.
- Add portfolio-first profiles for Moto Selection, LEORUS, Georg Electro, NN Volt and SvarProfi.
- Add community/umbrella profile for Reels League.
- Add non-vehicle rental profile for Renta-Flat.

### Phase 5 — Conversion, catalogue and capabilities
- Reuse the same working lead form on landing and contacts/about sections.
- Add featured catalogue subsets with `limit`, ordering and featured flags; full catalogue remains source of truth.
- Compose capability cards from feature registry and applicable features.
- Keep feature pages as destinations and preserve authorization.

### Phase 6 — Legacy landing convergence
- Convert root standalone routes to thin crew adapters or redirects only after parity tests.
- Preserve exceptional art direction (Moto Selection, SvarProfi, LEORUS) through section variants and crew media, not separate data engines.
- Retain an escape hatch for truly bespoke experiences until the shared sections can represent them.

### Phase 7 — Verification and rollout
- Unit-test section resolver, hierarchy, type profiles, FAQ normalization and featured catalogue filtering.
- Integration-test representative crew types.
- Verify SEO canonical/OG/JSON-LD, contact intent tracking, lead persistence, Telegram deep links, empty/error states.
- Visual QA mobile/tablet/desktop and light/dark.
- Roll out by crew; retain rollback routes.

## Representative acceptance matrix

| Crew | Type | Landing priorities | Must not inherit |
|---|---|---|---|
| reels-league | umbrella/community | president, faculty directory, community | AI faculty-specific copy |
| reels-ai-factory | community/faculty | Екатерина, content practice, services, league membership | league presidency |
| vip-bike | vehicle rental | bike catalogue, booking, location, rental process | event/service copy |
| renta-flat | property rental | properties, stay details, enquiry/booking | motorcycle language |
| moto-selection | service portfolio | service lines, imagery, trust, contacts | rental-first stats |
| leorus | event agency | events, formats, portfolio, Rustam, enquiry | vehicle catalogue |
| georg-electro / nnvolt | specialist service | expertise, service cards, proof, contact | rental flow |
| svarprofi | fabrication | portfolio, production process, declared guarantees | generic rental FAQ |

## Risks and safeguards

- **Data migration:** never overwrite crew metadata wholesale; use JSONB path merges and stable slug upserts.
- **Service ownership:** transfer existing service rows by crew ownership only; verify before/after. Do not duplicate stable IDs.
- **Legacy links:** redirects must not target an unshipped route.
- **SEO:** define canonical and preserve OG/social previews.
- **Feature security:** public visibility is not feature authorization.
- **Content truth:** no invented stats, guarantees, reviews, hours, prices or biographies.
- **Fallbacks:** sparse metadata hides optional sections; no motorcycle vocabulary injection.
- **Hierarchy:** bounded server-side child lookup; don't trust arbitrary parent slug arrays as sole relationship source.
- **Performance:** bounded server queries; avoid N+1 child loads.
- **Privacy:** publish only explicitly public director/contact fields.

## Immediate next implementation slice

1. Verify and apply the Reels parent/child seed.
2. Add typed public landing view model with public child summaries and normalized section descriptors.
3. Implement canonical `/landing` route using shared section renderers.
4. Only then switch `/reels` to the umbrella and expose AI Factory under its child slug.

## Phase 3 progress — reusable editorial sections

The first engine slice now supports metadata-driven `portfolio` / `gallery`, `faq`, `partners` and `reviews` sections alongside the original hero, story, leadership, catalogue, process, capabilities, child directory, community, contacts and CTA sections.

Editorial section arrays are read from the section descriptor itself (`items`, with section-specific aliases such as `projects`, `questions`, `faq`, `partners`, `reviews`, and `testimonials`). This keeps public content explicit and crew-owned. Empty or absent content hides that section; no placeholder testimonials, ratings, partners, portfolio items or guarantees are fabricated. Partner cards may fall back to the crew's already-hydrated `contentBlocks.partnerCards`.

An absent `landing.sections` array is distinct from an explicitly empty array: absent configuration receives the conservative legacy defaults; an empty array or a list where every section is disabled renders no sections. This preserves editorial intent.

Example:

```json
{
  "franchize": {
    "landing": {
      "template": "crew-public-v1",
      "sections": [
        { "type": "hero", "enabled": true },
        {
          "type": "portfolio",
          "enabled": true,
          "title": "Наши проекты",
          "items": [
            { "title": "Проект А", "description": "Краткое описание", "image": "/images/project-a.webp" }
          ]
        },
        {
          "type": "faq",
          "enabled": true,
          "items": [
            { "question": "Как начать?", "answer": "Оставьте заявку — команда свяжется с вами." }
          ]
        },
        { "type": "partners", "enabled": true },
        {
          "type": "reviews",
          "enabled": true,
          "items": [
            { "author": "Имя", "quote": "Текст отзыва", "detail": "Клиент" }
          ]
        }
      ]
    }
  }
}
```

Only authored review text and explicitly supplied rating labels are rendered; the section does not borrow the rental-review subsystem or infer aggregate scores.

## Phase 4 progress — visual quality and theme boundaries

The shared landing renderer now uses a more editorial hero composition: layered crew-accent lighting, a subtle grid texture, a responsive display heading, a framed logo treatment, and a deeper card surface. Featured catalogue cards use image-led layouts, restrained hover motion, clearer hierarchy, and a direct path to the full crew catalogue. These treatments remain token-driven so they adapt to each crew's light/dark palette rather than imposing a single brand skin.

The legacy `/reels` page is intentionally a fixed dark editorial surface. Its headings now keep the same light foreground as the rest of that surface when the global app theme is switched to light; the fix is scoped to `.reels-page` and does not alter global heading colors or the crew landing engine's theme tokens.


## Phase 4 progress — editorial leadership and faculty cards

The leadership and child-faculty sections now have a stronger editorial treatment: framed portrait panels, accent lighting, clearer role/name hierarchy, image-led faculty cards, planned/live status labels and more deliberate mobile-friendly spacing. All colors continue to use the crew theme tokens. The section remains data-driven: it does not invent portraits, bios or faculty content, and planned entries remain non-clickable.


The next visual pass borrows the most reusable part of the bespoke SLY13 / Moto Selection landing language: full-screen photographic rest acts between content sections. The shared renderer now accepts an explicit `rest-break` / `interlude` descriptor with a validated local image path, caption and accent word, rendered through the shared `RestBreak` component. The component uses the crew palette and respects reduced-motion preferences. Story, process and capability sections also received more editorial hierarchy, atmospheric surfaces and responsive spacing without changing the metadata contract or inventing content.

The generated landing content now also borrows the progressive section reveal used by LEORUS and SLY13. A tiny client observer animates only top-level landing sections as they enter view; the ready class is applied only when IntersectionObserver is available, so no-JS browsers never see hidden content. Reduced-motion users receive the fully visible, static layout. The Reels umbrella and AI Factory metadata now each configure a distinct visual interlude using their own local SVG artwork.

Hero sections may now declare a crew-specific local `backgroundImage`. The renderer validates the path and layers the art beneath a palette-aware gradient and the existing grid/glow treatment, preserving heading contrast. The Reels umbrella and AI Factory each use distinct artwork so their generated pages establish different visual identities without separate renderers.

Community and conversion endings now use the same art direction as the custom LEORUS CTA: layered palette-driven glow, fine accent rules, stronger display hierarchy and clear action surfaces. These remain optional, data-driven sections; the shared renderer still uses only configured public Telegram/contact destinations and the existing lead modal.


## Current implementation status — 2026-12-03

### Shipped foundation

- [x] Canonical public route `/franchize/[slug]/landing` is implemented and uses the existing crew domain model, theme, header/footer, catalogue view model and lead modal.
- [x] Metadata-driven sections include hero, story, leadership, services, process, capabilities, child crews, community, contacts, CTA, portfolio/gallery, FAQ, partners, reviews and visual interludes.
- [x] Public child-crew lookup is driven by `metadata.franchize.hierarchy.parentSlug`; hidden/draft/archived children are excluded. Public leadership metadata is presentation-only and never grants permissions.
- [x] Crew-specific hero artwork accepts safe local paths only; visual interludes use the shared `RestBreak` component.
- [x] Progressive section reveals are no-JS safe and reduced-motion safe.
- [x] Reels League and AI Factory live metadata have distinct hero/interlude artwork and the light/dark REELS palette.
- [x] Reusable engine foundation and editorial polish are merged in PRs #1372–#1375.

### Reels rollout slice — PR #1376

- [x] Preserve the former Reels landing at `/reels-orig`.
- [x] Provide `/reels-league-main` as the presentation/demo copy with Дмитрий Белов consistently shown as President of REELS LEAGUE.
- [x] Configure legacy `/reels` → `/franchize/reels-league/landing` and `/reels/ai-factory` → `/franchize/reels-ai-factory/landing`.
- [x] Reels umbrella and AI Factory crew rows/configuration are present in the live Supabase project; the seed SQL is idempotent and uses stable crew/service IDs.
- [x] Post-merge CI run `47129396378` passed ESLint and Vitest on production commit `5609dc70c53ba91717ce2f9959e82eb271b7f30e`.
- [x] Added `supabase/seeds/reels-league.sql` after the baseline `seed.sql` in `supabase/config.toml`, so a clean `supabase db reset` provisions both crews before route smoke tests.
- [x] Added a shared guarded legacy redirect: permanent redirect only when the target crew resolves; missing rows or lookup failures fall back to the preserved `/reels-orig` page.
- [x] Added a regression assertion covering the reset seed path and both guarded legacy routes.
- [x] Recorded the landing-engine rollout, test state, release risks and next actions in `docs/THE_FRANCHEEZEPLAN_STATUS.MD`.
- [x] Latest preview was READY and its canonical landings, preserved/demo pages and both 308 redirects were checked before merge.
- [x] PR #1376 merged to `main`; production deployment is READY and all six routes were HTML-smoke-checked on `https://v0-car-test.vercel.app`.
- [ ] Complete screenshot-based mobile/desktop and light/dark visual QA; route HTML checks do not establish visual correctness.

### Release checklist and guardrails

1. **Database bootstrap:** `supabase/config.toml` must load the Reels seed after the baseline `seed.sql`. The seed is for clean local/reset environments; production data provisioning remains an explicit Supabase operation and must be verified before enabling permanent redirects on a new project.
2. **Safe legacy fallback:** permanent redirects are valid only when the canonical crew record exists. Missing data or lookup failure must preserve access to the archived landing.
3. **Visual QA:** route/HTML checks are not screenshot QA. Still inspect mobile and desktop layouts in both light and dark themes on the latest READY preview.
4. **Truth and privacy:** no fabricated leadership, testimonials, ratings, guarantees or access promises; public profile metadata is not authorization.
5. **Regression:** preserve `/franchize/[slug]` catalogue behavior and keep the lead modal, CTA destinations and child-crew visibility rules unchanged.

### Next implementation slice

Release is live on production. Next slice: complete screenshot-based responsive/theme QA, then address any visual or interaction defects found. Keep the seed/bootstrap and missing-crew fallback safeguards in place.

#### Visual QA matrix (required before calling the landing engine visually complete)

- [ ] Umbrella landing: desktop wide (1440px), laptop (1024px), mobile (390px).
- [ ] AI Factory landing: same three widths; compare director card, faculty/parent context and service catalogue.
- [ ] Light and dark theme at each width; verify hero image scrims, text contrast, cards, borders, CTA and footer.
- [ ] Verify sticky header + mobile horizontal anchor nav do not cover section headings or trap horizontal page scrolling.
- [ ] Verify portrait/image crop, SVG interlude sizing, no broken media, and no layout shift after fonts/images load.
- [ ] Keyboard pass: visible focus, logical tab order, modal open/close, Escape, focus return and form validation.
- [ ] Reduced-motion pass: no hidden sections, no parallax/reveal animation that ignores preference.
- [ ] Capture screenshots for both canonical Reels landings and retain them with the QA notes.

Do not infer visual success from HTTP status or server-rendered HTML. The desktop screenshot route uses a billable Vercel sandbox; obtain explicit approval before creating a new sandbox solely for this QA pass.

#### Bobr comparison refresh

The internal report `docs/bobr-site-comparison-ru.html` now includes current public tariff tiers, annual prepayment totals, AI-credit add-ons, the free-trial/publishing distinction, and example cost scenarios. It explicitly avoids claiming a price-equivalent comparison for oneSitePls because no public platform price has been approved.


## Phase 4 follow-up — production HTML audit and presentation readiness (2026-12-03)

A non-visual production audit was performed against the READY production deployment after the docs-only billing clarification shipped.

Confirmed from server-rendered HTML:
- Both canonical landing routes return HTTP 200.
- Canonical URLs, Russian descriptions, OpenGraph/Twitter/VK metadata and the expected public profile imagery are present.
- The umbrella page exposes the President-led league identity; the AI Factory page exposes Екатерина Быкова as faculty director.
- The AI Factory CTA and Telegram destinations are present in the rendered response.

**Issue found:** both landing document titles repeat the crew name because the section title and crew brand name are identical (for example, “REELS LEAGUE · REELS LEAGUE | oneSitePls”). The metadata helper now has a targeted fix in branch codex/reels-presentation-bobr-platform-tco-20261203; a regression assertion is being added. Do not mark this fixed in production until the PR is merged and its deployment is READY.

Limits of this audit:
- HTML inspection does not establish visual quality, actual image loading, responsive layout, theme switching, sticky navigation behavior, modal interaction, keyboard accessibility or form submission.
- No billable desktop sandbox was created. Screenshot QA remains explicitly open.
- The page content is suitable for a guided demonstration, but the PDF and spoken materials must distinguish existing functionality from roadmap items.

### Updated next implementation slice

1. Merge and production-verify the duplicate-title metadata fix.
2. Continue code-level review of the public landing renderer, section resolver, CTA/modal and metadata boundaries; prioritize real defects found over speculative styling changes.
3. Prepare the REELS LEAGUE presentation and speaking kit; use a formal register for leadership-facing copy and a natural register for community-facing Telegram videos.
4. Extend the Bobr report from a single-site comparison to a network-of-faculties and platform-parity cost model. Keep unknown third-party CRM/backend/development costs explicitly unpriced.
5. Keep screenshot-based mobile/desktop and light/dark QA open until a non-billable visual route is available or the user explicitly authorizes a billable sandbox.

## Presentation v2 — platform capability map and external visual QA handoff (2026-12-03)

The first presentation draft focused too heavily on the REELS LEAGUE community concept and did not sufficiently explain the existing oneSitePls product behind the public landings. The expanded 13-slide deck now separates:

- REELS LEAGUE as the community and organisational structure.
- oneSitePls as the reusable multi-tenant platform and operational infrastructure.
- Public landing pages as one presentation layer, not the whole product.
- Existing modules from other business domains versus modules that are immediately applicable to the league.

The capability map is grounded in repository modules and documentation: crew hierarchy and public landing engine; catalogues; CRM leads and intent tracking; cart/order/checkout flows; Telegram integrations; crew roles and tasks; contacts/maps; community/onboarding; rental lifecycle; deposit and cash ledgers; equipment; shifts; commissions/salary; rental photos; operational analytics and reporting.

**Applicability guardrail:** existence in the platform does not mean activation for REELS LEAGUE or immediate suitability. The presentation marks CRM/catalogue/crew hierarchy/contacts/Telegram as high-fit; events, participation history, organizer tools and activity analytics as future adaptation; and rental contracts, deposits, payroll and equipment accounting as specialized modules not to be copied into the league without a domain model.

The Bobr comparison now explicitly distinguishes the cost of nine public sites (57,600 ₽/year on Agency annual prepayment) from the unknown additional cost of external CRM, shared data, roles, workflows and custom application logic. No invented price is assigned to those external components.

### Visual QA handoff

The user can delegate screenshot capture to GLM using the capture brief in docs/REELS_LEAGUE_PRESENTATION_KIT_RU.md. Requested states:
- Umbrella and AI Factory, desktop 1440×900, dark theme.
- Both pages, mobile 390×844, dark and light themes.
- First viewport and full-page captures, plus lead modal, mobile navigation, catalogue cards and footer.
- Include URL, viewport, theme and commit SHA in QA notes; do not enter real personal data.

This avoids creating a billable Vercel desktop sandbox. The screenshot QA status remains open until the captures are reviewed and defects triaged.


## QA hardening — 2026-12-09 (rebased Reels League / AI Factory fixes)

The previous QA branch diverged from the route-refactor work. Its fixes are being carried into the current shared renderer rather than restoring the old route page.

- **Public image URLs:** normalize legacy `v0-car-test.vercel.app/images/...` and malformed prefixed local paths before rendering; retain valid external HTTPS images and reject unsafe schemes / traversal.
- **Persistent landing navigation:** public editorial landings opt into `keepVisibleOnScroll`; catalogue pages retain the existing compact-on-scroll behavior.
- **Lead-modal accessibility:** preserve the current Technoliga-aware intake implementation and its focus trap, Escape handling, scroll lock and focus restoration. Do not replace it with the older branch's modal.
- **Telegram noise:** suppress auth loading/error toast behavior on public crew landing visits outside Telegram.
- **Reveal resilience:** register reveal targets before applying the motion-ready class and fail open after 2.4 seconds if an embedded browser drops IntersectionObserver callbacks. Reduced-motion and no-JS content remain visible.
- **Interlude readability:** REELS LEAGUE gets a light caption foreground on its dark interlude; the shared RestBreak text shadow remains in place.
- Regression tests target `CrewPublicLanding.tsx`, not the route wrapper `page.tsx`.

Acceptance checks: all changes must preserve bespoke `/technoliga`, generic `/franchize/[slug]/landing`, the Technoliga lead-intake flow, and the default catalogue header behavior.


## Scope guard — 2026-12-09

The personal-brand brief is a documentation deliverable only. Do not change the `/salavey13` application page, route, gallery or feature-tour behavior as part of shared crew landing work unless a separate, explicit task asks for it. Keep Djorudjov's promotion plan separate from Pavel's personal-brand copy; Djorudjov is a full partner, and `/leorus` is his page.

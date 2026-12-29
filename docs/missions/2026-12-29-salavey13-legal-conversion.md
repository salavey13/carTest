# Mission: oneSitePls conversion + crew legal capability
Date: 2026-12-29
Reference: https://sukhoi-site.ru/ and https://sukhoi-site.ru/politika-konfidencialnosti/
Internal route: /salavey13
Product principle: capability matrix, real business proof, independent handover. Reference is inspiration for clarity and proof, not a source of copy, claims or legal boilerplate.

## Mission A — legal foundation (engineering owner)
1. Inspect actual crew schema, auth and settings before choosing storage. Public configuration and private operator data must be separate. Never expose private rows through client payloads, logs, metadata, or unscoped service-role queries. Public documents use an explicit publication snapshot/allowlist.
2. Build /franchize/[slug]/privacy, /cookies and /consent (verify existing routes first). Draft, preview, publication version and updated timestamp. No invented operator facts. Incomplete operator data blocks publication, not silently filled placeholders.
3. Build first-party cookie preference control: necessary always; optional analytics off until opt-in. Accept, reject and reopen from footer. Audit existing scripts, including server-side and third-party embeds. Persist versioned preference, accessible keyboard controls, cross-tab synchronization if appropriate. No tracking on rejection; test network requests before consent.
4. Link documents from appropriate crew footer only when published. Add tests for unpublished routes, tenant isolation, public field allowlist, consent behavior and script loading. Do not claim legal compliance without human review and infrastructure verification. Do not publish for clients automatically.

## Mission B — /salavey13 conversion (engineering + executive visual pass)
Read app/salavey13/Sly13LandingClient.tsx (large existing component), Salavey13QualificationGate.tsx and page.tsx. Preserve qualification state, budget custom field, final two-button flow, existing Telegram notifications and accessibility. Do not replace with a generic agency page.
- Above fold: concrete business outcome, not stack. Explain digital operating system: catalogue, transactions, Telegram, operations, ownership.
- Proof before long technology exposition. Use real project assets and links. VIP BIKE: working catalogue/sales/rental/map where verified. Bike City: explicitly concept/demo, no endorsement. Reels League: workflow, no invented results. No fabricated numbers, logos or testimonials.
- Ownership block: client-owned GitHub, Supabase and Vercel where applicable; separate environments and handover. No guarantees unsupported by delivery.
- Keep qualification as primary CTA; test every gate, back navigation, custom budget and final submission.
- Visual direction: editorial, industrial, high contrast; restrained acid lime/orange, large type, asymmetric layout, real screenshots. Apply repo-local avoid-ai-design skill. Respect existing brand; avoid gradients and repetitive cards.
- Mobile 390px and desktop 1440px: capture actual screenshots before/after, check overflow, focus, reduced motion, contrast, image loading and CTA hit areas. No claim of browser QA without evidence.
- Rustam content bridge: five short reel hooks mapped to one landing message each; no unlicensed music or unapproved public claims. Do not block landing on reels.

## Delivery
- Engineering changes in small reviewable commits; coordinate file ownership if executive agent is editing concurrently.
- Run targeted tests, lint, typecheck; report failures separately from pre-existing failures.
- Final QA note must list actual defects found, fixes, remaining issues, screenshot paths, commit SHA and deployment status.
- Prefer direct main handoff artifacts if standing authorization applies, but do not merge untested production changes.

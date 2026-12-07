# ООО «Технолига» — launch kit

**Last reviewed:** 2026-12-08  
**Crew slug:** `technoliga`  
**Public landing:** https://v0-car-test.vercel.app/technoliga  
**Service catalogue:** https://v0-car-test.vercel.app/franchize/technoliga  
**Region:** Нижний Новгород

This is the operator-facing quick-start and launch-readiness summary. The agent's deeper architecture, evidence rules, interview questions and prioritized backlog live in `TECHNOLIGA_AGENT_ITERATION_GUIDE.md`.

## 1. Current implementation snapshot

- PR #1387 (Technoliga-specific landing lead modal) merged.
- PR #1388 (standalone layout, centered logo canvas, image-led gallery) merged.
- Production deployment for commit `8cef5d9e90556ac251fa30b7610fe90c583bac57` reached Vercel `READY`.
- Live Supabase metadata patches applied after deployment:
  - `technoliga-visual-polish-2026-12-07.sql`
  - `technoliga-landing-intake-2026-12-07.sql`
- Verified live metadata: `/images/technoliga/logo.svg`, hero foreground `/images/technoliga/engine-cutaway-3d.svg`, 7 gallery items, one cinematic visual interlude, hero and closing CTA configured to open the in-page assessment modal.
- Four service rows exist: consultation, engine, transmission, and complex treatment. All prices remain unset and must be quoted after assessment.
- PR #1389 adds hero artwork to social previews and records the rollout/gaps; it is open and its Vercel deployment is queued. Do not assume it is deployed.

## 2. Visitor journey

1. `/technoliga`: explain the offer and request an assessment in the in-page modal.
2. Landing modal: name, phone, consent, vehicle make and model required; year, mileage, engine, transmission and symptoms optional.
3. The modal posts to `POST /api/franchize/callback-lead` with `slug: "technoliga"`.
4. The secondary catalogue route is `/franchize/technoliga`.
5. Service catalogue → cart → shared service checkout. Technoliga vehicle intake fields are crew-gated; no passport or driving-licence fields should appear for this service flow.

The landing callback and catalogue checkout are separate intake paths. Verify both independently.

## 3. Services and pricing

| Service | Code | Price |
|---|---|---|
| Consultation / applicability assessment | `gtm-consultation` | По запросу |
| Engine treatment | `gtm-engine` | После оценки |
| Transmission treatment | `gtm-transmission` | После оценки |
| Combined treatment | `gtm-complex` | После оценки |

Do not set fixed prices until the owner confirms the tariff, units, included materials/diagnostics, tax treatment, cancellation and refund rules.

## 4. Customer and operator documents

- `TECHNOLIGA_VEHICLE_INTAKE_TEMPLATE.html`
- `TECHNOLIGA_SERVICE_ESTIMATE_TEMPLATE.html`
- `TECHNOLIGA_WORK_ORDER_TEMPLATE.html`
- `TECHNOLIGA_MEASUREMENT_REPORT_TEMPLATE.html`
- `TECHNOLIGA_LEAD_FLOW.md`
- `TECHNOLIGA_AGENT_ITERATION_GUIDE.md`

HTML templates are operational drafts with placeholders. Do not use them as signed legal forms until the renderer variables are validated and legal review is complete. Measurement reports must contain actual instrument readings and conditions only.

## 5. Visual asset map

All assets are in `public/images/technoliga/`:

- `logo.svg` — emblem; tightly cropped viewBox.
- `gtm-hero.svg` — atmospheric hero artwork.
- `engine-cutaway-3d.svg` — dimensional conceptual engine cutaway; not a technical drawing.
- `service-engine.svg`, `service-transmission.svg`, `service-complex.svg`, `service-consult.svg` — service card visuals.
- `friction-surface-study.svg`, `transmission-detail.svg`, `diagnostics-report.svg` — explanatory conceptual illustrations.

These are designed visuals, not photographs of the actual workshop, equipment, materials or proof of efficacy. Replace/supplement them with owner-approved real photography and manufacturer-approved diagrams when available.

## 6. Launch blockers and next actions

### P0 — resolve before active lead generation
- [ ] Confirm actual legal entity details, signatory, service address and current phone numbers.
- [ ] Confirm the real Technoliga owner/operator identity. Live DB currently has `owner_id = 413553377` and only one active owner membership with the same ID; do not reassign without explicit confirmation.
- [ ] Confirm that this owner and platform admin are the correct lead-notification recipients; test delivery to the actual operator and a fallback.
- [ ] Approve privacy notice, consent text, purpose, access policy and retention period.
- [ ] Obtain proof of dealer authorization and brand usage rights.
- [ ] Obtain official technical instructions, eligibility limits, contraindications and safe procedure.
- [ ] Obtain written warranty terms before publishing any 50,000 km warranty claim.
- [ ] Run one controlled end-to-end callback test and one checkout test; confirm CRM record, quiz/vehicle details and Telegram notification delivery.

### P1 — commercial operations
- [ ] Confirm pricing, included work, consumables, diagnostics, tax treatment, deposits and cancellations.
- [ ] Confirm response SLA, opening hours, actual workshop address and appointment availability.
- [ ] Approve before/after measurement protocol and refusal criteria.
- [ ] Confirm checkout vehicle fields are visible in the operator's CRM view and survive refresh/retry.
- [ ] Verify mobile form, validation, keyboard, consent, network errors, duplicate submissions and rate limiting.

### P2 — evidence and content
- [ ] Collect workshop, technician, equipment, materials and process photos with usage permission.
- [ ] Obtain manufacturer-approved technical diagrams and rights.
- [ ] Collect 2–3 anonymized, consented case studies with comparable before/after measurements.
- [ ] Replace placeholder FAQ with actual customer questions.
- [ ] Confirm vector logo and brand guidelines.

### P3 — automation
- [ ] Add operator workflow statuses: new → contacted → waiting for data → assessment → estimate → approved → scheduled → completed → follow-up → closed/refused.
- [ ] Move vehicle intake from free-form comments into structured CRM fields once schema/API are ready.
- [ ] Integrate document templates only after renderer contract and PDF output are verified.
- [ ] Add secure upload for diagnostics/photos with access control and retention.
- [ ] Add funnel analytics: landing → callback/catalogue → assessment → estimate → order → completed.

## 7. Release QA checklist

- [ ] 1440px and 390px; light and dark themes.
- [ ] Logo centered; global header/footer/bottom nav/chat hidden on `/technoliga`.
- [ ] All seven gallery images and hero/interlude assets load.
- [ ] CTA opens modal; catalogue CTA remains available.
- [ ] Keyboard focus enters modal, remains trapped, Escape works, focus returns to trigger.
- [ ] Consent, name, phone, make and model validation; optional vehicle fields survive API capture.
- [ ] Callback creates the intended CRM lead and operator notification is delivered.
- [ ] Catalogue checkout persists Technoliga vehicle details and does not ask for identity documents.
- [ ] No unsupported technical, warranty, price or performance claims.
- [ ] Production browser QA completed and recorded; a READY build alone is not visual QA.

## 8. Evidence and claim policy

Use qualified wording: «заявлено в материалах компании/производителя; применимость и результат требуют оценки и корректных измерений». Do not present conceptual diagrams as actual process photos, infer mechanism, invent testimonials, publish unverified results, or promise a uniform outcome. Treat the 50,000 km warranty, performance/fuel/consumption improvements and restoration claims as unverified until their documentary basis and exact conditions are approved.

# Technoliga — landing lead flow

**Canonical landing:** `/technoliga`  
**Catalogue:** `/franchize/technoliga`

## Intended visitor journey

1. Visitor reads the landing and selects the primary CTA.
2. The CTA opens the in-page `CrewLeadModal`; the visitor does not leave the landing.
3. Visitor provides name, phone, explicit consent, vehicle make and model.
4. Year, mileage, engine, transmission and symptoms are optional enrichment fields.
5. The modal sends `POST /api/franchize/callback-lead` with `slug: "technoliga"` and a `quiz` object.
6. The API requires `quiz.vehicle_make` and `quiz.vehicle_model`, checks consent and phone, rate-limits the route, records the CRM intent and notifies the configured crew recipients.
7. The secondary CTA opens `/franchize/technoliga` for visitors who prefer to select a service card.

## API contract

Required for Technoliga:
- `name`
- `phone`
- `consent: true`
- `quiz.vehicle_make` (non-empty string)
- `quiz.vehicle_model` (non-empty string)

Optional quiz values:
- `vehicle_year`
- `vehicle_mileage_km`
- `engine`
- `transmission`
- `symptoms`

Do not send passport series/number, driver's licence data, or document photographs for an initial applicability enquiry. These are not required by the technical assessment flow.

## Deployment order

1. Deploy the Technoliga-aware modal implementation in PR #1387.
2. Confirm the callback request succeeds in a test environment and the CRM intent contains the vehicle quiz.
3. Apply `technoliga-landing-intake-2026-12-07.sql` to switch hero and CTA section buttons from catalogue navigation to the in-page modal.
4. Verify the crew-level CTA remains a secondary catalogue route at `/franchize/technoliga`.
5. Test mobile, desktop, light/dark, keyboard focus, validation errors, consent and notification delivery.

Do not apply the metadata patch before the modal code is deployed: the current API rejects a Technoliga callback that omits vehicle make/model.

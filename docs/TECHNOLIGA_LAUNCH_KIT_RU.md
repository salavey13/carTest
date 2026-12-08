# ООО «Технолига» — запуск цифровой витрины

## Канонические точки
- Crew slug: `technoliga`
- Public landing: `/technoliga` (canonical URL)
- Automatic service catalogue: `/franchize/technoliga` (service-only crew; no query parameter)
- No separate `/technoliga/app` or `/technoliga/services` routes
- Location: Нижний Новгород, Россия
- Public phones supplied: 423-60-77; 8-920-033-6-333
- Logo: `/images/technoliga/logo.svg` is an accurate transparent SVG path reconstruction traced from the supplied 1254×1254 source image; it preserves the original monogram geometry and does not claim to be the brand owner's source file.

## Product positioning
ООО «Технолига» — официальный дилер ГТМ-технологии в Нижнем Новгороде. The page explains the company's stated method for treating friction surfaces in engines and transmissions without disassembly, then invites the visitor to request an applicability assessment.

## Claims and compliance guardrails
The source text supplied by the client contains claims including 2–5x wear resistance, 10–20% fuel reduction, up to 20% power increase, compression restoration, oil-pressure changes, emissions reduction and a 50,000 km warranty.
- Do not present these numerical outcomes as guaranteed for every vehicle.
- Attribute them to the supplied company/product description until supporting manufacturer documentation and test protocols are provided.
- Do not claim certification, independent test results, scientific consensus, universal compatibility or a guaranteed repair outcome.
- The exact mechanism (diamond-like carbon layer / diffusion / crystal lattice) needs technical documentation before it is written as established fact.
- Display the 50,000 km warranty only with written terms, exclusions and the party responsible for the warranty.
- Do not invent customer reviews, before/after cases, prices, service durations or treatment packages.

## Landing sections
1. Hero: «Дайте двигателю новую жизнь»; clear explanation and request CTA.
2. Technology: explain the supplied method in plain language, with mechanism caveat.
3. Capabilities: group the nine claimed effects into readable clusters; frame as potential and measurable, not universal guarantees.
4. Process: vehicle details → applicability assessment → agreed treatment and price → work and control.
5. FAQ: disassembly, additive distinction, new cars, results, warranty and pricing.
6. Contacts: Nizhny Novgorod and the two supplied phone numbers.
7. Lead CTA: name + phone via existing `/api/franchize/callback-lead` CRM flow.

## Lead flow
The public landing sends visitors to the standard service catalogue at `/franchize/technoliga`. The four service cards use the existing crew catalogue and service-order flow. The public landing callback is a separate lead-capture route; it requires consent and vehicle make/model in its quiz payload. Do not assume the callback and checkout paths are interchangeable. There is no separate Technoliga intake application or Telegram Web App route. Configure client-specific Telegram routing only after the client supplies the actual bot identity and approves the notification destination.

## Pricing
No GTM treatment price list was supplied. The landing must use «Стоимость — после уточнения автомобиля и состава работ» rather than invented prices. Do not reuse SLY13's oneSitePls implementation prices as Technoliga treatment prices.

## Operational document templates
- `docs/crewDocs/TECHNOLIGA_VEHICLE_INTAKE_TEMPLATE.html` — primary vehicle and enquiry record.
- `docs/crewDocs/TECHNOLIGA_SERVICE_ESTIMATE_TEMPLATE.html` — estimate after applicability assessment.
- `docs/crewDocs/TECHNOLIGA_WORK_ORDER_TEMPLATE.html` — approved scope and work checklist.
- `docs/crewDocs/TECHNOLIGA_MEASUREMENT_REPORT_TEMPLATE.html` — measured before/after report; never fill with estimated or illustrative values.
- `docs/crewDocs/TECHNOLIGA_AGENT_ITERATION_GUIDE.md` — implementation map, agent instructions and prioritized gaps.

These are draft operational templates. Their placeholders must be mapped to the actual document renderer and their legal text reviewed before customer use.

## Requested materials from client
- Официальный исходный брендовый SVG от правообладателя, если он существует; текущая версия уже точно трассирует предоставленное изображение.
- Proof of official dealer status and permission to use GTM marks.
- Manufacturer technical description and application regulation.
- Warranty terms for the 50,000 km statement.
- Evidence and conditions behind numerical performance claims.
- Actual workshop/process photos and real measured cases.
- Treatment price list by vehicle / engine / transmission / package.
- Full legal entity details, address, operating hours and contact owner.

## Current implementation
- The crew seed is in `supabase/seeds/technoliga.sql`.
- The landing uses the existing shared public landing engine and theme tokens.
- The landing uses the shared public landing engine, with the canonical route at `/technoliga`; the standard catalogue is `/franchize/technoliga`.
- `public/images/technoliga/logo.svg` contains a transparent SVG path trace of the exact burgundy monogram from the image supplied by the owner; all existing crew metadata references remain valid.
- Four consultation/service catalogue rows are seeded (consultation, engine, transmission, complex treatment). They intentionally have no fixed price (`daily_price = NULL`) until the client approves a price list.

## Production launch gates
- The crew currently uses the platform operator account as the temporary owner so the crew can be bootstrapped. Replace `crews.owner_id` and the active `crew_members` owner membership with the client's actual account / Telegram chat identity before handing over lead notifications.
- Obtain the client's full legal details and an approved privacy policy, publish the policy URL, and link it from the shared lead flow before enabling public lead capture.
- Confirm the Technoliga-only checkout vehicle fields in PR #1385 are merged, built and visible to the operator/CRM before describing them as live.
- If the brand owner later supplies an approved original vector file, compare it against this trace before replacing the current asset.
- Confirm the bot username only if Telegram-based lead notifications or a future Web App are required.
- Confirm the two phone numbers and the written warranty terms with the client before final publication.

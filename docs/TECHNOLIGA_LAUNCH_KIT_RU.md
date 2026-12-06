# ООО «Технолига» — запуск цифровой витрины

## Канонические точки
- Crew slug: `technoliga`
- Public landing: `/franchize/technoliga/landing`
- Crew workspace/catalogue: `/franchize/technoliga`
- Redirect alias: `/technoliga`
- Location: Нижний Новгород, Россия
- Public phones supplied: 423-60-77; 8-920-033-6-333
- Logo: awaiting the original client asset; do not replace it with a generated mark.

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

## Telegram Web App
The landing should eventually open a client-specific Telegram Web App that collects:
- make, model, year, engine / fuel type, mileage;
- symptoms (oil consumption, compression, noise, vibration, power loss, fuel use, other);
- desired treatment area (engine, transmission, ask specialist);
- name, phone and consent.
The form must not diagnose the engine or promise suitability. It submits a structured enquiry for a technician to review.

**Bot username / Web App URL are not yet supplied.** The intake page is implemented at `/technoliga/app` and is ready to be opened inside Telegram Web App. The landing hero CTA and footer link to this route. The final CTA section retains the shared crew callback modal as a fallback. A bot deep link cannot be published until the client supplies or creates its own bot; do not link to the SLY13 developer bot as if it belonged to Technoliga.

## Pricing
No GTM treatment price list was supplied. The landing must use «Стоимость — после уточнения автомобиля и состава работ» rather than invented prices. Do not reuse SLY13's oneSitePls implementation prices as Technoliga treatment prices.

## Requested materials from client
- Original logo as SVG/PNG.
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
- The current visual hero illustration is a temporary original SVG, not the client's logo. The original logo asset still needs to be uploaded and wired into `logo_url`, `franchize.branding.logoUrl` and `franchize.header.logoUrl`.
- No GTM catalogue rows are seeded until real prices and service definitions are approved.

## Production launch gates
- The crew currently uses the platform operator account as the temporary owner so the crew can be bootstrapped. Replace `crews.owner_id` and the active `crew_members` owner membership with the client's actual account / Telegram chat identity before handing over lead notifications.
- Obtain the client's full legal details and an approved privacy policy, publish the policy URL, and link it from the intake consent before enabling public lead capture.
- Upload the original logo and replace the temporary visual-only hero treatment if the client wants the exact emblem used in the first mockup.
- Confirm the bot username and configure its Telegram Web App menu button / deep link to `https://<production-host>/technoliga/app`.
- Confirm the two phone numbers and the written warranty terms with the client before final publication.

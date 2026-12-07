# Technoliga feature-tour applicability audit

**Date:** 2026-12-08  
**Crew:** technoliga · service_business  
**Principle:** enable existing platform features only when their current page semantics and required data fit a service/repair business. A menu flag is navigation visibility, not authorization and not proof that the feature is operationally ready.

## Enabled in production metadata

| Feature key | Route | Decision | Why |
|---|---|---|---|
| about | /franchize/technoliga/about | Enabled | Company, technology, capabilities and work process deserve a dedicated page. The page needs service-business wording rather than rental/rider copy. |
| contacts | /franchize/technoliga/contacts | Enabled | A dedicated contacts page is a natural conversion destination. It should show only configured channels and grounded location data. |
| cart | /franchize/technoliga/cart | Enabled | The service cart is the current multi-service enquiry/checkout flow. It must remain a quotation request, not imply instant booking or fixed pricing. |

The feature-tour hub link is injected into every crew menu by the platform. The storefront is always the permanent home entry. discovery is a global tour finale, not a crew menu flag.

## Keep disabled for now

| Feature key | Why it is not a good fit yet | Revisit when |
|---|---|---|
| community | Current page copy and interactions are rider/community oriented; an empty wall would add noise. | Technoliga has an owner/editor-approved stream of real case notes, maintenance education or customer stories, plus moderation ownership. |
| sales | Current sales surface is inventory/product oriented, not a service quotation page. | Technoliga offers approved physical products or consumables for sale. |
| profile | Current semantics are rider rentals, bookings and rental documents. | A customer portal exists for service history, estimates, approvals and warranty documents. |
| price_calc | Existing crew-only explainer documents rental, equipment, deposits, commission and salary formulas. It is not a service quote calculator. | A dedicated estimator is built around vehicle/aggregate inputs and approved service rules. Do not reuse rental pricing math. |
| onboarding | Existing page is partner/sub-rental/franchise onboarding and may promise a business model Technoliga has not offered. | There is an approved dealer/installation partner program with terms and qualification flow. |
| bikes, map_riders, wheel, season_stats, electro_enduro, configurator | Rental fleet, rider engagement, promotion, seasonal rental finance or VIP BIKE-specific product flows. | Not applicable to the current service proposition. |

## Other platform capabilities worth using

1. **Closer / lead queue:** use the existing lead pipeline as the single operator work queue. Confirm every landing callback and service checkout enquiry is visible with customer, vehicle, requested service, notes, source route and delivery state.
2. **Intent attribution:** preserve sourceRoute, section and campaign context so the operator can see whether a lead came from the landing, contacts page or catalogue checkout.
3. **Service catalogue:** keep the four service rows as canonical data; landing cards should link to the catalogue, not duplicate price or eligibility claims.
4. **FAQ and process blocks:** use the existing public landing section registry and contentBlocks.aboutWorkSteps/aboutCapabilities; only publish approved, evidence-backed technical copy.
5. **Portfolio/gallery:** the current gallery is seven items, but most are conceptual illustrations. Replace/add actual workshop, equipment, process and documented measurement photos as they become available. Label conceptual visuals clearly.
6. **Reviews:** the landing engine supports a reviews section, but do not enable it until real, attributable reviews and permission to publish are available.
7. **Partners:** the landing engine supports partner cards. Add manufacturer/technical partners only after names, logos and relationship wording are approved.
8. **Operational document templates:** keep service intake, estimate, work acceptance, measurement report and warranty/aftercare templates in crewDocs/internal workflows. Do not expose legal documents to customers until legal review, variables and PDF rendering are verified.

## Data and trust gaps before enabling more

- No published fixed prices; preserve quote-after-assessment language.
- No verified street address or GPS coordinates in the current crew metadata; contacts page must not fabricate a map pin or route.
- Telegram handle/email are not configured; do not show dead messenger links.
- No approved public review corpus or manufacturer partner list has been supplied.
- Technical claims, warranty distance, exclusions, measurement protocol and evidence remain documentary gates.
- Crew owner remains the platform owner. Do not change owner/member records or notification recipients without explicit authorization.

## QA focus

Use TECHNOLIGA_QA_REQUEST_2026-12-08.md for the production test matrix. Specifically verify the menu flags resolve to the dedicated about, contacts and cart routes, and that no rental-specific copy leaks into Technoliga's service journey.

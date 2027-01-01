# APP PREREQUISITES

P0 preferred-date issue: app/franchize/modals/Item.tsx dedicated slug=desinfection && isServiceItem branch returns the ToxicAreaCalculator before the later generic service-date-picker block. The latter is unreachable for Desinfection items.

Fix before filming: add native preferred-date input in the real calculator modal, reuse existing theme/date helpers, label «Желаемая дата», and carry the chosen date into the actual service-enquiry payload. Keep it a service, not rent; booking_enabled=false means preference only, no slots/confirmed booking. Test safely without submitting a lead/notification. If not deployed and payload-verified, omit the shot.

All three live service rows have no approved price_per_m2_rub/minimum_price_rub. Do not invent or seed prices. Existing calculator correctly shows «Стоимость по согласованию».

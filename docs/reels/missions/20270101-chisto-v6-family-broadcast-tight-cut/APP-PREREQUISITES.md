# APP PREREQUISITES — v6

## P0: preferred-date input remains unreachable

Known from v5 source review: app/franchize/modals/Item.tsx special branch for slug === desinfection && isServiceItem returns the ToxicAreaCalculator before the generic service-date-picker block, so the date picker never renders for Desinfection service items.

Before shooting the date scene:
1. Add a native preferred-date input inside the actual Desinfection calculator modal.
2. Reuse the project's existing date utilities, locale and theme styles; inspect another functioning service/rental modal rather than building a new date picker from scratch.
3. Label as a preference, not a confirmed booking.
4. Pass its value into the actual service enquiry payload.
5. Keep booking_enabled=false, booking_mode=consultation; no slots, rental cart or instant booking.
6. Verify the constructed payload safely, without submitting a real lead or triggering notifications.
7. Deploy, resolve the current production URL and capture that deployment.

If this cannot be completed and verified, omit the date scene and reallocate its 2.650s to actual calculator/enquiry evidence or family action. No fake UI.

## Price truth
V5 SOURCE-TRUTH.json found no approved price_per_m2_rub or minimum_price_rub. Calculator truth is «Стоимость по согласованию». Re-query live records before filming. Do not seed temporary prices.

## Three live service records
Revalidate IDs and current content before recording:
- desinfection-svc-insects / service_code=insects
- desinfection-svc-rodents / service_code=rodents
- desinfection-svc-sanitation / service_code=sanitation

All were consultation-only, booking_enabled=false, and daily_price=0 on 2027-01-01. Treat as a prior snapshot, not a guarantee of current production state.

## Capture safety
No real lead, payment, booking, Telegram notification or customer message during capture. Stop before submit. Use a safe authorised test session only.

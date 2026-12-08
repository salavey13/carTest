# Technoliga production QA — round 2 handoff

**Run only after PR #1396 is merged and its production deployment is READY.**  
**Baseline:** PR #1395 is now deployed to production.  
**Target:** verify the new editorial visual layer and remaining round-1 fixes.  
**No real lead submission or Telegram notification is authorised by this request.**

## Production routes

- https://v0-car-test.vercel.app/technoliga
- https://v0-car-test.vercel.app/franchize/technoliga
- https://v0-car-test.vercel.app/franchize/technoliga/contacts
- https://v0-car-test.vercel.app/franchize/technoliga/about
- https://v0-car-test.vercel.app/franchize/technoliga/cart
- https://v0-car-test.vercel.app/franchize/nnvolt
- https://v0-car-test.vercel.app/franchize/vip-bike

## Visual regression — Technoliga landing

Check both dark and light themes at 360×800, 390×844, 768×1024, 1440×900, 1920×1080 and 2560×1440.

1. Hero is cinematic / viewport-wide, not a rounded card stranded inside the content container.
2. Hero background and foreground illustrations load; both have meaningful alt text.
3. Story section shows the engine cutaway artwork in its own image panel.
4. Rest-break is a full-bleed, viewport-height visual pause between story and capabilities.
5. Capabilities section shows the friction-surface illustration.
6. Process section shows the diagnostics/measurement illustration beside its heading.
7. Services retain their real catalogue images and honest quote-only labels.
8. Gallery retains all seven distinct illustrations with captions.
9. Images do not stretch, crop important diagram details, or create horizontal overflow.
10. Section reveals and parallax remain readable; reduced-motion users still see all content.

## Round-1 remediation recheck

- P1-1: service CTA with no bot configured must lead to the crew Contacts route and must not generate t.me//app.
- P1-2: footer links on nnvolt and vip-bike must not contain literal {slug}.
- P2-1: normal browser visitors must not see Telegram auth failure toasts.
- P2-2: no fabricated “Свободен сегодня” badges on service catalogue cards or service detail modals.
- P2-3: short desktop catalogue row should be centred at wide viewports.
- P3-1: from the Technoliga catalogue, “Технология”, “Как проходит” and “Вопросы” should navigate to the corresponding landing anchors when those anchors are not present on the catalogue page.
- P3-3: hero background and foreground artwork should have valid descriptive alt text.
- P3-5: footer should not repeat the same Contacts destination; telephone links must not announce that they open a new tab.
- P3-7: check Google Maps in a real browser, especially light theme. If it remains blank, record browser, console and network evidence.

## Platform profile regression

Re-run the five sample routes from round 1 and verify section order/content profile after PR #1393 is confirmed in production:

- Rental: https://v0-car-test.vercel.app/franchize/motoprokat1/landing
- Service-only: https://v0-car-test.vercel.app/franchize/moto-selection/landing
- Hybrid: https://v0-car-test.vercel.app/franchize/sly13/landing
- Retail: https://v0-car-test.vercel.app/franchize/svarprofi/landing
- General: https://v0-car-test.vercel.app/franchize/georg-electro/landing

Check that profile classification matches the actual catalogue types and that no empty placeholder sections or unrelated rental/service copy appear.

## Safety / blocked checks

- Do not submit callback or lead forms.
- Do not trigger Telegram messages.
- Do not create fake users, reservations, payments or catalogue orders.
- Operator intake remains blocked unless an authorised read-only account is provided.
- Report successful checks, blocked checks, exact viewport/theme, screenshot names and reproducible defects separately.

## Result format

For each finding include:
- severity (P1/P2/P3);
- exact URL, viewport and theme;
- concise reproduction steps;
- expected vs actual;
- screenshot and console/network evidence;
- likely source file/component when identifiable.

Do not mark a deployment or a CI pass as visual QA. This is a browser verification task.

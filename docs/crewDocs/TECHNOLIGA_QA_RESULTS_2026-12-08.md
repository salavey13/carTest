# Technoliga production QA results — 2026-12-08

**Source:** GLM agent report `QA_NOTES` for `TECHNOLIGA_QA_REQUEST_2026-12-08.md`  
**Environment:** production, headless Chromium  
**Overall:** PASS WITH ISSUES  
**Ownership:** unchanged; remains with platform owner.

## Coverage

- Six Technoliga routes returned HTTP 200 without unexpected redirects.
- 38 responsive/theme states across 360, 390, 768, 1440, 1920 and 2560px widths.
- Both light and dark themes checked.
- Keyboard navigation, modal focus/escape behavior, form validation, 200% text zoom, touch targets, contrast, image loading and horizontal overflow were checked.
- No real lead submissions, Telegram notifications, ownership changes, role changes or metadata mutations were performed.

## Verified strengths

- Landing logo is centred and unclipped; no duplicate global header/footer.
- Seven distinct gallery items load; all 15 inspected images loaded.
- Landing CTA opens an accessible lead modal; empty required fields block submission.
- Service enquiry fields are appropriate and do not request passport or driving-licence data.
- Dedicated Contacts and About routes work; menu Contacts target is correct.
- About page contains no rental/motorcycle-specific copy.
- Empty service cart is intentional under the current order flow; there is no add-to-cart action for these service items.
- No horizontal overflow in the tested viewport/theme matrix; console reported no errors or hydration warnings.

## Findings and remediation

| ID | Severity | Finding | Status |
|---|---|---|---|
| P1-1 | P1 | Service CTA could produce `https://t.me//app` when the crew has no bot username | **Patched and deployed in PR #1395:** empty usernames no longer produce Telegram URLs; browser CTA falls back to the crew Contacts route |
| P1-2 | P1 | Footer social links did not resolve `{slug}` placeholders | **Patched and deployed in PR #1395:** footer social links now resolve the current crew slug |
| P2-1 | P2 | Telegram auth error/loading toast appeared for regular browser visitors | **Patched and deployed in PR #1395:** auth toasts are gated on Telegram WebApp init data |
| P2-2 | P2 | Service cards and detail modal claimed availability without a service schedule | **Patched and deployed in PR #1395:** service items no longer receive default availability labels or availability badges |
| P2-3 | P2 | Four-card desktop catalogue appeared left-aligned with excessive empty space | **Patched and deployed in PR #1395:** short desktop carousels are centred when five or fewer cards fit; requires visual re-check |
| P3-1 | P3 | Catalogue menu contains landing-only anchors | Open: route those menu actions to the landing section or provide meaningful catalogue-page targets |
| P3-2 | P3 | Technoliga-specific service template missing; generic template was used | **Template added in PR #1395:** `docs/crewDocs/technoliga_SERVICE_DEAL_TEMPLATE.html`; uses the existing supported placeholder vocabulary and clearly identifies itself as a preliminary request, not a signed contract |
| P3-3 | P3 | Two hero illustrations lacked alt text | Open: add concise descriptive alt text at both render sites |
| P3-4 | P3 | Callback success message named VIP BIKE | **Patched and deployed in PR #1395:** generic wording now refers to the crew representative |
| P3-5 | P3 | Duplicate Contacts links in the landing footer; inconsistent targets | Open: deduplicate and standardise link behavior |
| P3-6 | P3 | Legacy `/technoliga/app` route returns 404 | Open: confirm no remaining inbound links; redirect only if compatibility is required |
| P3-7 | P3 | Google Maps embed was a blank grey block in headless light mode | Needs manual real-browser verification; directions link itself worked |

## Blocked / not tested

- Operator intake remains blocked without authorised read-only closer-queue access.
- Full checkout with selected services is not applicable to the current UI: service cards use callback/Telegram order flow rather than cart additions.
- Successful lead submission was intentionally not attempted because it would create a real lead and may notify operators.
- Profile-classification regression was blocked during the first QA run. It is now unblocked: PR #1393 is included in the READY PR #1395 production deployment (commit `7506a69`). The five sample URLs still need visual/profile verification; HTTP 200 alone does not prove correctness.
- Reduced-motion behavior needs a Playwright/CDP run.
- Google Maps embed needs a real browser check.

## PR #1395 scope

PR #1395 addresses P1-1, P1-2, P2-1, P2-2 and P3-4, and adds the Technoliga service-request template for P3-2.

**Important:** PR #1395 is not production until merged and its Vercel production deployment reaches READY. Do not treat source changes or a green CI run as visual production verification.

## Remaining follow-up

1. Re-test the desktop catalogue alignment patch and fix landing-only catalogue anchors.
2. Add alt text to the two hero illustrations.
3. Deduplicate footer contacts and standardise targets.
4. Decide whether the legacy route deserves a redirect.
5. Run the blocked profile matrix after PR #1393 is deployed.
6. Arrange an owner-approved test procedure before any end-to-end lead submission.

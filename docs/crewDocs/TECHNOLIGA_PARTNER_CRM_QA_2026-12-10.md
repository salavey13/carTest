# QA results — Technoliga landing (PR #1404) + Partner CRM (PR #1403)

**Date:** 2026-12-10 · **Executor:** independent browser QA pass (Playwright/Chromium, local VM)
**Request:** «QA request — Technoliga landing + Partner CRM» (from GPT, 2026-12-09)

## Deployments under test

| PR | Branch | Tested commit | Deployment | Tested on |
|----|--------|---------------|------------|-----------|
| #1404 Technoliga | `polish/technoliga-theme-header-responsive` | `ad3f0a0accdae2b38c8a0d8262b85d803f2360b9` | Vercel READY ("Deployment has completed", 2026-12-09T18:49:30Z) | **local `next build`+`next start` of the exact head SHA** — the branch preview alias exceeds the 63-char DNS limit and could not be resolved publicly (`DEPLOYMENT_NOT_FOUND` on all slug-truncation variants; Vercel dashboard URL requires auth). PR marker `data-technoliga-landing` present in served HTML confirms PR head code. |
| #1403 Partner CRM | `feat/partner-crm-v1` | `b2d233ebf44d917ba6ce3d8ed7c7397dbfc2f47b` | **https://v0-car-test-git-feat-partner-crm-v1-salavey13s-projects.vercel.app** (READY, 2026-12-09T18:54:06Z) | real Vercel preview deployment |

Production reference (base behaviour): `https://v0-car-test.vercel.app`.

No real lead submissions, no Telegram notifications, no writes to real partner/prospect records.

## Matrix

| # | Check | Result |
|---|-------|--------|
| 1 | `/technoliga` + `/franchize/technoliga`: no horizontal scrollbar at 360/390/430/768/1024/1440/1920/2560, both themes | **PASS** (32/32 combos: `scrollWidth == innerWidth`) |
| 2 | Titles readable in both system themes; light-section titles stay dark, dark/burgundy titles stay white; no global heading override | **PASS** (computed h1–h3 colors: `rgb(36,21,26)` on light surfaces, `rgb(255,255,255)` on `[data-tl-dark-surface]`, identical under `prefers-color-scheme: dark`) |
| 3 | Mobile header compact; «ОФИЦИАЛЬНЫЙ ДИЛЕР ГТМ…» subtitle does not oversize it | **PASS** (header 64 px @360, subtitle `display:none` <640 px, logo 42 px, CTA 161×37 px, no wrap) |
| 4 | Hero title scales smoothly, no collision with image | **PASS** (fluid `clamp()`: 40.8 px @360 → 91 px @2560; grid layout, no overlap) |
| 5 | Sections/cards/gallery/footer adapt without clipping | **PASS** (360→2560 fullpage screenshots) |
| 6 | Ultrawide composed, not stretched | **PASS** (1920/2560 content capped at `max-width:1440px`, centered) |
| 7 | Circular Technoliga logo loads in crew header at `/franchize/technoliga`, no first-letter avatar fallback | **FAIL** → Issue 1 |
| 8 | Every «Обсудить автомобиль»/consultation CTA opens lead modal | **PASS** (header, hero, CTA-section, footer «Контакты»; modal opens, focus moves to first input, `Escape` closes) |
| 9 | Modal validation, consent and submit flow | **PASS** (UI renders correctly; no real submission performed — not authorized) |
| 10 | Navigation / catalogue links resolve | **PASS** (`/franchize/technoliga` 200, `/franchize/technoliga/about` 200, anchors `#technology/#approach/#gallery` present) |
| 11 | No missing images / runtime errors on Technoliga routes | **PASS** (all local SVG assets 200; standalone-landing logo loads via absolute URL; 0 `pageerror`) |
| 12 | CRM: authorized partner sessions (Pavel, Djorudjov) open CRM + all CRM workflows | **BLOCKED** (requires real Telegram sessions; not available to QA — see below) |
| 13 | CRM: non-member Telegram user denied | **PASS** (fresh signed initData of fake user `710000000001` → «Доступ закрыт», no account list) |
| 14 | CRM: invalid initData denied | **PASS on production** (401 `Hash mismatch (strict check failed)`); **note on preview** — trusted bypass accepts invalid signatures by design (Issue 3) |
| 15 | CRM: stale / missing `auth_date` must not receive fresh actor cookie | **FAIL on preview** → Issue 2; production enforcement verified by code path only (end-to-end BLOCKED) |
| 16 | CRM: fresh valid initData continues to authenticate | **PASS on preview** (200, `dbUser` synced inline, actor cookie minted); prod end-to-end BLOCKED |
| 17 | Trusted preview bypass not available in production | **PASS** (prod: garbage and signed initData both → 401; `VERCEL_ENV` guard + host marker hold) |
| 18 | CI green on PR heads | **FAIL (process)** — `Vitest + ESLint` check failed on #1404 head `ad3f0a0` (2026-12-09T18:41Z) |

## Issues (bugs)

### Issue 1 — Crew header logo falls back to the first-letter avatar (High)

**Where:** `/franchize/technoliga` (crew header), both themes, all widths. Reproduces on the real PR #1403 preview deployment **and** production (same code path).

**Steps to reproduce:**
1. Open `/franchize/technoliga` on any deployment.
2. Observe the header centre: a circular letter avatar «Т» pulses instead of the Technoliga logo.
3. DevTools → Network: two requests `GET /supabase-mirror/carpix/technoliga-logo-transparent.png` → **404**.
4. DOM after hydration: header `<img>` is unmounted (`src: null`), replaced by the single-letter span «Т».

**Root cause (source, PR #1404 head):**
- `app/franchize/components/CrewHeader.tsx` (~line 294) renders `<Image src={localImageSrc(logoUrl)}>`. `localImageSrc()` (`lib/image-fallback.tsx`) rewrites every Supabase Storage URL to a same-origin path `/supabase-mirror/<bucket>/<key>`.
- No `/supabase-mirror/*` rewrite or route exists in `next.config.mjs`; the path 404s on production and preview (verified directly).
- `onError` sets `brokenLogoUrls` and swaps the img for the `SpookyLetter` first-letter avatar — it never falls back to the original absolute URL.
- The PR #1404 fallback `crew.header.logoUrl || crew.logoUrl || ""` cannot trigger because `crew.header.logoUrl` **is** set: the Supabase migrations were applied, all four metadata aliases (`logo_url`, `metadata.logoUrl`, `franchize.branding.logoUrl`, `franchize.header.logoUrl`) hold the correct absolute URL (verified via REST read of `crews` where `slug='technoliga'`).

**Fix direction (for the implementation pass — pick one):**
1. Render the absolute `logoUrl` directly in CrewHeader (skip `localImageSrc` for the header logo), or
2. Extend `onError`: try the original absolute Supabase URL before showing the letter avatar, or
3. Add a `/supabase-mirror/[...path]` rewrite to `https://<proj>.supabase.co/storage/v1/object/public/<path>` (also fixes the dead roundtrip in Suggestion 2).

Note: the same code path affects **any** crew whose logo is hosted on Supabase Storage (e.g. vip-bike); crews with external CDN logos (tildacdn etc.) are unaffected because `localImageSrc` passes non-Supabase URLs through.

**Evidence:** `franchize_technoliga_1440_light_full.jpg`, `franchize_technoliga_390_dark_full.jpg` (avatar visible), request log `404 /supabase-mirror/carpix/technoliga-logo-transparent.png` ×2.

### Issue 2 — Stale/missing `auth_date` still receives a fresh actor cookie on preview (Medium, auth)

**Where:** PR #1403 preview deployment, `POST /api/validate-telegram-auth`.

**Steps to reproduce (tested with properly HMAC-signed initData of a fake QA user `710000000001`):**
1. `POST {"initData": "<valid signature, auth_date = now-8d>"}` → **200** `{"isValid":true,...}` + fresh `cartest_tg_actor` cookie (6 h).
2. `POST {"initData": "<valid signature, auth_date absent>"}` → **200** `isValid:true` + actor cookie.

**Root cause:** the freshness guard added in `b2d233e` is conditioned on `result.isValid && !bypassValidation && !isTelegramInitDataFresh(initData)`. On this preview deployment `TEMP_BYPASS_TG_AUTH_VALIDATION` is active (bypass host marker «salavey13» + `VERCEL_ENV=preview`), so `bypassValidation === true` and the freshness check is skipped entirely — the PR-head fix is voided on the very environment used to QA it. On production the bypass is off, so the guard is enforced by code path; an end-to-end production check was BLOCKED (production runs a different bot token than the one available to QA — signed probes are rejected at the hash stage with 401).

**Fix direction:** make freshness mandatory for cookie minting regardless of bypass (the bypass may skip the HMAC check but must not mint session cookies from stale/undated initData), or let the bypass path never issue `cartest_tg_actor`.

## Suggestions (not bugs)

1. **Preview bypass identity exposure.** While `TEMP_BYPASS_TG_AUTH_VALIDATION` is set, *any* visitor of *any* preview URL of this project can obtain a signed actor cookie for an arbitrary `userId` using garbage initData (verified: `hash=deadbeef` → 200 `isValid:true`, cookie minted, user row synced). CRM data stays gated by the `partner_crm_members` allowlist, but that allowlist becomes the only boundary. Recommend removing the bypass env from this project or restricting it to an explicit host allowlist (`TELEGRAM_AUTH_BYPASS_ALLOWED_HOSTS`).
2. **Dead `/supabase-mirror/` roundtrip.** Every crew-header logo load costs one guaranteed 404 request + console noise before the (broken) fallback. Fixed by any Issue 1 option; option 3 also preserves the local-first intent.
3. **CI failing on PR #1404 head** (`Vitest + ESLint`, job 148562399449) — should be green before merge.
4. New raster assets for the landing are ready (owner-requested, not yet wired): 8 images uploaded to `carpix/technoliga/` — hero background, engine cutaway, friction surface, diagnostics, 4 service cards — see `technoliga-image-links.md` deliverable. The PR body note «Photographic asset replacement is intentionally deferred» can be revisited.

## Accessibility

| Finding | Severity | Detail |
|---------|----------|--------|
| Footer disclaimer contrast | Minor | `white/35` on `#160e11` = **3.19:1** (< 4.5:1, 10 px text). Suggest `white/55+` (→ ~6:1). |
| Step numerals contrast | Minor | `#c9a2aa` on white card = **2.27:1** (decorative 4xl numerals; below 3:1 large-text). Suggest `#a04a60`-family. |
| Hero subtitle contrast | Note | `white/45` on hero bg ≈ **4.48:1** — borderline; `white/60` gives headroom. |
| Touch target size | Minor | Header CTA 161×37 px @360 (< 44 px height guideline). |
| Focus / keyboard | PASS | Modal: focus moves to first input on open, `Escape` closes; all CTAs have `focus-visible` outlines; header is keyboard-navigable. |

Other measured pairs pass: gallery captions 6.08:1, body 6.39:1, accent-on-light 7.65:1, CTA 8.59:1.

## Console errors and failed network requests

| Request | Where | Verdict |
|---------|-------|---------|
| `GET /supabase-mirror/carpix/technoliga-logo-transparent.png` → 404 (×2 per load) | `/franchize/technoliga`, all deployments | Real — Issue 1 |
| `GET /_vercel/insights/script.js` → 404 | Technoliga routes | Local-build artifact only (200 on real Vercel deployments) |
| `pageerror` / runtime exceptions | all routes, all widths, both themes | **0** |

## CRM items BLOCKED and why

The request requires **real Telegram sessions** for Pavel (platform owner) and Djorudjov (partner). No real member sessions, tokens or cookies were available to QA, and minting/impersonating member identities was out of scope (the preview bypass technically allows it — that is exactly why it is flagged in Suggestion 1). Consequently BLOCKED: CRM loaded in both authorized sessions (screenshots), search/filter, account details + non-stage edits, QA-account creation, inbound/outbound activities, per-account history scoping, >50-activity pagination behaviour, rapid account switching race, evidence-backed stage transitions, activity+stage atomicity, task create/complete/reopen, follow-up persistence after refresh, «More» clipboard prompt. Static coverage for several of these exists in `tests/franchize/partner-crm-integrity.spec.ts` (per-account bounded pagination, atomic `partner_crm_record_activity` RPC, RPC ACL to `service_role`, no silent history truncation). `/partner-crm` on production returns 404 (feature not merged — expected).

## Screenshots

Full matrix (JPEG) kept locally: `qa-technoliga/screens/` — `technoliga_{360,390,430,768,1024,1440,1920,2560}_{light,dark}_full.jpg` + `_viewport.jpg`, `franchize_technoliga_*` same grid, plus modal / scrolled states.

Evidence set (public, Supabase Storage `carpix/qa-technoliga/`):

| Screenshot | Shows |
|------------|-------|
| [technoliga_1440_light_full.jpg](https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/qa-technoliga/technoliga_1440_light_full.jpg) | `/technoliga` desktop light — full page |
| [technoliga_360_light_full.jpg](https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/qa-technoliga/technoliga_360_light_full.jpg) | `/technoliga` mobile 360 light — compact header, hidden subtitle |
| [technoliga_1440_dark_full.jpg](https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/qa-technoliga/technoliga_1440_dark_full.jpg) | `/technoliga` desktop dark system theme — headings unchanged |
| [technoliga_2560_light_full.jpg](https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/qa-technoliga/technoliga_2560_light_full.jpg) | ultrawide 2560 — content capped, composed |
| [franchize_technoliga_1440_light_full.jpg](https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/qa-technoliga/franchize_technoliga_1440_light_full.jpg) | `/franchize/technoliga` desktop — **header shows letter avatar «Т» (Issue 1)** |
| [franchize_technoliga_390_dark_full.jpg](https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/qa-technoliga/franchize_technoliga_390_dark_full.jpg) | `/franchize/technoliga` mobile dark — letter avatar + catalogue layout |
| [technoliga_390_light_modal.jpg](https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/qa-technoliga/technoliga_390_light_modal.jpg) | lead modal open at 390 — fields, consent, close |
| [crm_1440_unauthenticated.jpg](https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/qa-technoliga/crm_1440_unauthenticated.jpg) | `/partner-crm` no session — «Доступ закрыт» |
| [crm_1440_nonmember.jpg](https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/qa-technoliga/crm_1440_nonmember.jpg) | `/partner-crm` non-member signed session — «Доступ закрыт» |


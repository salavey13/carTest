# Codereview — Desinfection fixes + franchize modal recent fixes (2027-01-02)

Scope: (1) spec balloons on catalogue item cards, (2) desinfection crew menu
links, (3) the franchize modal changes shipped with the toxic-clean launch
(`4a3425f`, PR #1449) plus `dff953e`.

## 1. Spec balloons («too huge / too long text») — ROOT CAUSE + FIX

**Root cause (server, `actions-runtime.ts`).** The item VM builds the display
`specs` array from every string/number key of the DB `specs` JSONB minus
`hiddenSpecKeys`. The desinfection service rows carry consultation-flow keys —
`service_code`, `details`, `preparation`, `booking_mode` — which are whole
sentences (90–170 chars). None were hidden, so the card's balloon pipeline
(`getVisibleSpecChips` → last-resort fallback) rendered «details» and
«preparation» paragraphs as `catalog-spec-chip` balloons on a 220 px card.

**Fix (patch `docs/crewDocs/patches/2027-01-02-desinfection-balloon-menu-modal.patch`).**
- `actions-runtime.ts`: `service`, `service_code`, `details`, `preparation`,
  `booking_mode`, `booking_enabled` added to `hiddenSpecKeys` — consultation
  keys never become display specs for ANY crew; the item modal still reads
  them from `rawSpecs` (that path is untouched).
- `CatalogClient.tsx` `getVisibleSpecChips`: hard guard — any chip whose text
  exceeds 48 chars is dropped at all four build paths (pipeline override,
  equipment, propulsion defs, structured fallback). A chip is «3 кВт», never a
  sentence, regardless of future data.

Verified: `typecheck:franchize` strict slice PASS, eslint 0 on touched files.

## 2. Menu links — what was actually live + fix

Live audit (v0-car-test.vercel.app, 2027-01-02): the DB metadata (toxic-v3)
burger menu already mixed real links with landing anchors —
`Услуги → /desinfection#services`, `Как это работает → #process`,
`Для бизнеса → #business`, `FAQ → #faq` (4 anchor entries + the
«Выбрать услугу» quick action also `#services`), services pointing at the
standalone `/desinfection/services/*` content pages. Landing, footer and
shared landing surfaces were checked the same way.

**Fix: `docs/crewDocs/desinfection-menuLinks-v4.sql`** (idempotent, transactional,
fail-closed verification, same style as the hydration SQL). toxic-v4 menu =
crew franchize surfaces only:

| Label | toxic-v4 href |
|---|---|
| Каталог | `/franchize/desinfection` |
| Услуги | `/franchize/desinfection?mode=service` |
| Насекомые | `/franchize/desinfection?mode=service&vehicle=desinfection-svc-insects` |
| Грызуны | `/franchize/desinfection?mode=service&vehicle=desinfection-svc-rodents` |
| Дезинфекция | `/franchize/desinfection?mode=service&vehicle=desinfection-svc-sanitation` |
| О нас | `/franchize/desinfection/about` |
| Контакты | `/franchize/desinfection/contacts` |

Quick action «Выбрать услугу» → `?mode=service`. Vehicle ids are the live
`public.cars` rows from the hydration SQL — the catalog deep-link effect in
`CatalogClient.tsx` (also from `4a3425f`) opens the item modal directly.
Rollback: previous toxic-v3 array is preserved in the SQL header comment.
The `/desinfection` web landing keeps its own header (its anchors scroll the
landing itself — correct there); run the SQL to apply (no creds in repo).

**Applied + verified live (2027-01-02).** The metadata was written through the
Supabase REST API (same merge semantics as the SQL, script:
`scripts/apply-desinfection-menu-v4.py` outside the repo; key never stored).
The production payload now serves the v4 burger menu: Каталог, Услуги
(?mode=service), Насекомые/Грызуны/Дезинфекция (item-card deep-links), ⭐
Фичи экипажа. Note: «О нас» and «Контакты» stay metadata-only until the crew
enables the about/contacts feature-tour flags (`filterMenuLinksByFeatureTour`
hides tour-controlled crew pages while `flags[key] !== true`) — that is the
existing grow-the-menu quest behavior, not a bug. All five rendered hrefs
return HTTP 200.

## 3. Codereview — franchize modal recent fixes (`4a3425f`, `dff953e`)

**Verified good**
- The desinfection early-return modal (`Item.tsx` ~1966) reuses the shared
  hook-level focus trap: `modalRef` is bound, so Escape-close, Tab-cycle and
  body scroll-lock (lines ~1545–1593) all cover the new block. `tabIndex={-1}`
  + rAF focus match the main dialog shell.
- `price_per_m2_rub` / `minimum_price_rub` are `Number(...)`-guarded with
  `Number.isFinite` before reaching `ToxicAreaCalculator`; the calculator
  itself gates on `hasRate` → «Стоимость по согласованию» path is correct for
  the consultation-only crew (both price keys are absent in the live rows).
- `recordRentIntent` service fix + deep-link service resolution in
  `CatalogClient` are correctly ordered after the event lookup and depend on
  `resolvedSlug` (dep array updated).
- `dff953e` (lead-modal telegram hint copy) is copy-only, safe.
- Global `import "@/app/desinfection/toxic.css"` in the shared `Item.tsx`:
  audited — every selector is `.toxic-*`/`.toxic-shell[data-theme]`-scoped;
  only `toxic-*`-prefixed keyframes are global. No leak into other crews'
  modals; acceptable as a crew-skin import.

**Found + fixed (see the patch)**
- `ToxicAreaCalculator` was rendered without `itemId` → the Telegram-CTA lead
  enrichment wrote `bikeId: undefined` and a generic `service-desinfection-*`
  userId, losing the exact service row (insects/rodents/sanitation) in CRM.
  Now passes `itemId={item.id}`.

**Notes (no action)**
- `slug === "desinfection"` hardcode in the shared modal follows the same
  crew-specific-skin pattern as the event modal branch; if a third service
  crew appears, lift it into crew metadata (`franchize.modal.skin`).
- The modal block's `aria-label` uses `item.title` («ЧИСТО. Насекомые») — fine.

## Deploy order

1. Apply the patch file (3 code files + worklog), commit, push → Vercel.
2. Run `desinfection-menuLinks-v4.sql` (needs Supabase creds; SQL-only patch).
3. Redeploy → menu becomes franchize-native; cards show clean balloons.

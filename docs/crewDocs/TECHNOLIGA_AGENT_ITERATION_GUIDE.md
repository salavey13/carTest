# ООО «Технолига» — агентский guide для следующих итераций

**Дата аудита:** 2026-12-07  
**Crew slug:** `technoliga`  
**Авторский лендинг:** `/technoliga`  
**Универсальный публичный лендинг экипажа:** `/franchize/technoliga/landing`  
**Каталог услуг:** `/franchize/technoliga`  
**Регион:** Нижний Новгород, Россия

Этот документ — рабочая карта для следующего AI/разработчика. Он фиксирует текущую архитектуру, проверенные факты, ограничения, открытые вопросы и безопасную последовательность изменений. Обновляй его после каждого существенного изменения.

---

## 1. Правила достоверности — сначала это

### Можно утверждать как сведения из текущих материалов
- ООО «Технолига» позиционируется как официальный дилер ГТМ-технологии в Нижнем Новгороде.
- Предлагается обработка поверхностей трения двигателя и трансмиссии без разборки — только после оценки применимости к конкретному автомобилю.
- В каталоге предусмотрены консультация/оценка, обработка двигателя, трансмиссии и комплексная заявка.
- В seed/hydration цены GTM не заданы: `daily_price = NULL`, отображаемая стоимость — после оценки.
- В имеющихся контактах указаны телефоны 423-60-77 и 8-920-033-6-333. Перед публикацией подтвердить актуальность обоих.

### Не выдавать за доказанный технический факт
Исходное коммерческое описание содержит заявления о росте износостойкости в 2–5 раз, снижении расхода топлива на 10–20%, увеличении мощности до 20%, восстановлении компрессии, изменении давления масла, снижении выбросов и гарантии 50 000 км. До получения документов:
- не обещать эти эффекты каждому автомобилю;
- не писать «доказано», «сертифицировано», «восстанавливает любой двигатель», «гарантированный результат»;
- не описывать DLC/алмазоподобный слой, диффузию или изменение кристаллической решётки как установленный механизм;
- не публиковать гарантию 50 000 км как действующее обязательство без полного письменного регламента, исключений и ответственного гаранта;
- не создавать вымышленные отзывы, кейсы, фотографии «до/после», замеры, цены и сроки.

Формулировка по умолчанию: **«заявлено в материалах компании / производителя; применимость и результат требуют оценки и корректных измерений»**.

## 2. Архитектура и точки изменения

| Область | Файл / маршрут | Назначение |
|---|---|---|
| Авторский лендинг Технолиги | `app/technoliga/page.tsx` → `TechnoligaLanding` | Ручная композиция, отдельная визуальная история и собственные навигация/подвал |
| Универсальный публичный лендинг | `app/franchize/[slug]/landing/page.tsx` → `CrewPublicLanding` | Общая data-driven витрина для всех экипажей, включая Technoliga |
| Общий renderer | `app/franchize/[slug]/landing/CrewPublicLanding.tsx` | Единый набор секций, темизация, CTA, SEO/JSON-LD для публичной витрины экипажа |
| Global shell | `components/layout/ClientLayout.tsx` | `/technoliga` must resolve to a standalone theme with global Header/Footer/BottomNav/StickyChat disabled |
| Каталог | `app/franchize/[slug]/page.tsx` | Автоматический service-mode для service-only crew |
| Seed | `supabase/seeds/technoliga.sql` | Создание crew и начальных service rows |
| Hydration | `docs/crewDocs/technoliga-hydration-2026-12-06.sql` | Landing metadata, контакты, capabilities, process и услуги |
| Visual patch | `docs/crewDocs/technoliga-visual-landing-2026-12-07.sql` | Initial hero foreground image + gallery |
| Visual polish | `docs/crewDocs/technoliga-visual-polish-2026-12-07.sql` | Centered logo canvas, dimensional hero art, visual interlude and expanded gallery |
| Artwork | `public/images/technoliga/` | Логотип и SVG-иллюстрации |
| Callback API | `app/api/franchize/callback-lead/route.ts` | Сайт-заявка, consent, rate limit, CRM intent и уведомление |
| Order checkout | `app/franchize/components/OrderPageClient.tsx` | Общий checkout; Technoliga-only поля должны оставаться строго crew-gated |
| Order draft | `app/franchize/lib/order-draft.ts` | Локальное восстановление незавершённой формы |
| Tests | `tests/franchize/public-landing-sections.spec.ts`, `tests/franchize/order-draft.spec.ts` | Регрессии секций/каталога/форм |

### Как устроен публичный контент

- /technoliga — самостоятельная авторская композиция. Не подключать к ней CrewPublicLanding и не превращать в редирект.
- /franchize/technoliga/landing — универсальная витрина Technoliga на CrewPublicLanding, как и для любого другого slug.
- /franchize/[slug]/landing всегда остаётся общим маршрутом: без импорта TechnoligaLanding, без slug-specific redirect и без канонического URL на другой маршрут.

Секции универсального landing берутся из crew.metadata.franchize.landing.sections. Для изменений generic renderer сначала проверь, можно ли выразить задачу настройкой существующей секции. Не добавляй Technoliga-only условия в общий renderer. Авторскую страницу /technoliga меняй только в отдельной композиции TechnoligaLanding. Перед добавлением нового типа секции проверь renderer, sanitization, тесты и мобильный вид.

Для hero:
- `backgroundImage` — атмосферный фон;
- `heroImage` — foreground illustration/photo;
- `heroImageAlt` — осмысленный alt;
- `primaryCtaHref` — внутренний путь каталога `/franchize/technoliga`.

Для gallery:
- используй `items[]` с `title`, `description`, `image`;
- изображения — локальные SVG/растровые assets; gallery cards use a large image-led 2-column layout on desktop;
- one optional `rest-break` section can create a cinematic visual pause between text sections;
- подпиши схемы как иллюстрации, а не фотографии реального оборудования или доказательство эффекта;
- `public/images/technoliga/logo.svg` is traced from the supplied original 1254×1254 logo artwork. It uses a transparent background, an even-odd compound path for the exact counters/cutouts, and a restrained burgundy gradient. Preserve this silhouette; do not redraw the monogram or add a white backdrop.

### Публичная заявка и checkout — разные потоки
1. Landing callback отправляет имя, телефон, consent и объект `quiz` с `vehicle_make` + `vehicle_model`. Technoliga callback отклоняет заявку без согласия и без этих vehicle keys.
2. Заказ через каталог идёт через общий service checkout. Дополнительные Technoliga vehicle fields из PR #1385 — отдельная доработка checkout; не считай её эквивалентом landing callback.
3. Не запрашивать паспортные данные для консультации/оценки применимости. Паспорт не подтверждает техническую пригодность автомобиля. Документы клиента могут потребоваться только при отдельном юридически обоснованном сценарии, который нужно согласовать с владельцем и юристом.
4. Не хранить VIN, госномер, фотографии документов или подробные диагностические данные в открытом комментарии/уведомлении без отдельного решения о цели, доступе, сроке хранения и политике приватности.

## 3. Текущие услуги в каталоге

| Код | Карточка | Текущий прайс |
|---|---|---|
| `gtm-consultation` | Консультация и оценка применимости ГТМ | По запросу |
| `gtm-engine` | Обработка двигателя ГТМ | После оценки |
| `gtm-transmission` | Обработка трансмиссии ГТМ | После оценки |
| `gtm-complex` | Комплексная обработка двигателя и трансмиссии | После оценки |

Не менять `daily_price` и не добавлять фиксированные тарифы, пока клиент не утвердит прайс и единицу расчёта. Уточнить, включены ли диагностика, материалы, повторный контроль, расходники и НДС/налоговый режим в цену.

## 4. Документы в этом каталоге

- `TECHNOLIGA_VEHICLE_INTAKE_TEMPLATE.html` — первичный сбор данных; не является диагностическим заключением.
- `TECHNOLIGA_SERVICE_ESTIMATE_TEMPLATE.html` — предложение/смета после оценки; не обещает результат.
- `TECHNOLIGA_WORK_ORDER_TEMPLATE.html` — согласованный заказ-наряд и чек-лист процесса.
- `TECHNOLIGA_MEASUREMENT_REPORT_TEMPLATE.html` — отчёт до/после; заполнять только реальными измерениями.
- `CREW-HYDRATION-INTERVIEW.md` — универсальная анкета подключения экипажа; для Технолиги использовать с дополнительными вопросами ниже.

Шаблоны — черновые операционные формы с плейсхолдерами. Перед использованием в автоматической генерации сверить синтаксис переменных с реальным document renderer, проверить обязательные поля и получить юридическое согласование. Не отправлять клиенту документ с незаполненными `{{...}}`.

## 5. Дополнительное интервью для Технолиги

### Компания и полномочия
- Полное юридическое наименование, ИНН, ОГРН, юридический и фактический адрес.
- Кто подписывает документы и на каком основании?
- Подтверждение официального дилерского статуса и право использовать бренд/товарные знаки ГТМ.
- Кто владелец crew, кто получает лиды, резервный контакт, рабочие часы.

### Технология и область применения
- Производитель, точное коммерческое название технологии и материалов.
- Технический паспорт, SDS/паспорт безопасности, сертификаты/декларации (если применимы), официальная инструкция и актуальная версия.
- Какие агрегаты/материалы/двигатели/типы трансмиссий допустимы и запрещены?
- Ограничения по пробегу, износу, типу масла, состоянию агрегата, модификациям и предыдущим ремонтам.
- Что обязательно проверить до процедуры? Когда нужно отказать и направить на ремонт/диагностику?
- Требуемые расходники, объёмы, допуски, условия хранения и утилизации.
- Пошаговый регламент, длительность, температура/режимы, интервалы повторных процедур — только по официальной инструкции.

### Измерения и контроль
- Какие параметры измеряются до/после, каким оборудованием и по какому протоколу?
- Как обеспечивается сопоставимость: температура, масло, нагрузка, топливо, прибор, оператор, повторяемость?
- Какие исходные значения и критерии результата фиксируются?
- Кто подписывает протокол? Как клиент получает копию?
- Есть ли реальные кейсы с разрешением клиента на публикацию?

### Коммерческие условия
- Прайс по двигателю/трансмиссии/объёму/типу автомобиля или формула расчёта.
- Что включено, что оплачивается отдельно, правила предоплаты/отмены/возврата.
- Доступные слоты и реальная продолжительность работ.
- Нужна ли предварительная диагностика и оплачивается ли она отдельно.
- Условия гарантии, исключения, процедура рекламации, ответственное юридическое лицо.

### Согласия и данные
- Утверждённая privacy policy и URL.
- Срок хранения лидов, заказов, фото, VIN и результатов измерений.
- Кто имеет доступ к данным, кто оператор персональных данных, как клиент отзывает согласие.
- Отдельное согласие на фото/видео и публикацию кейса; оно не должно быть объединено с согласием на обработку заявки.

## 6. Открытые пробелы — backlog по приоритету

### P0 — до публичного масштабирования / приёма заказов
- [ ] Подтвердить юридическое лицо, ИНН/ОГРН, адрес, подписанта и актуальные телефоны.
- [ ] Передать crew ownership от временного platform owner реальному владельцу.
- [ ] Утвердить privacy policy, согласие, срок хранения и доступ к лидам.
- [ ] Утвердить маршрутизацию Telegram-уведомлений и резервный канал; сейчас нельзя предполагать, что временный owner — правильный адресат.
- [ ] Получить документы дилерского статуса и право использования ГТМ брендинга.
- [ ] Получить техническую инструкцию, список противопоказаний/ограничений и безопасный регламент.
- [ ] Получить письменные гарантийные условия; до этого не обещать 50 000 км.
- [ ] Убедиться, что callback и checkout лиды попадают в CRM и уведомление доставляется; провести end-to-end тест с тестовым телефоном.

### P1 — коммерческая готовность
- [ ] Утвердить прайс и состав каждой услуги.
- [ ] Утвердить SLA первого ответа, график, адрес мастерской и запись.
- [ ] Утвердить измерительный протокол и шаблон отчёта.
- [ ] Утвердить отказные критерии: когда нельзя выполнять обработку.
- [ ] Проверить обработку дубликатов лидов, повторную отправку, согласие, rate limit и ошибки уведомления.
- [ ] Проверить, что vehicle fields из checkout попадают в intent/заказ и видны оператору без потери форматирования.
- [ ] Проверить мобильную форму, клавиатуру, восстановление черновика, ошибки сети и повторную отправку.

### P2 — доказательства и контент
- [ ] Получить реальные фото мастерской, процесса, оборудования и материалов; current SVG visuals are conceptual placeholders, not proof of actual equipment or process.
- [ ] Получить официальные product diagrams/права на изображения and replace conceptual illustrations where factual product detail is required.
- [ ] Получить минимум 2–3 документированных кейса с исходными и повторными замерами и согласием клиента.
- [ ] Подготовить FAQ из фактических вопросов клиентов.
- [ ] Заменить схематические SVG на реальные фото там, где они повышают доверие; сохранить схемы для объяснения принципа.
- [ ] Подтвердить исходный логотип в векторе и брендбук.

### P3 — продукт и автоматизация
- [ ] Согласовать онлайн-запись/календарь, подтверждение времени и напоминания.
- [ ] Добавить статусы заявки: новая → контакт → ожидание данных → оценка → предложение → согласовано → запланировано → выполнено → контроль → закрыто/отказ.
- [ ] Добавить отдельные структурированные поля для vehicle intake вместо одного длинного комментария, когда CRM schema/API готовы.
- [ ] Встроить шаблоны документов в document renderer только после проверки его переменных/условий.
- [ ] Добавить защищённую загрузку фото/VIN/диагностических файлов с ограничением доступа и retention.
- [ ] Добавить аналитику воронки: landing → callback/catalog → оценка → согласование → заказ → выполнено.

## 7. Правила безопасной разработки

1. Сначала прочитай этот guide, launch kit, текущий seed, hydration SQL и renderer.
2. Проверь production schema/metadata и текущий main, не считай старую SQL-выгрузку фактом о live DB.
3. SQL hydration делай идемпотентным, транзакционным, ключевым JSONB merge; не затирай чужие metadata keys целиком.
4. Service rows: `type='service'`, `specs.service=true`, `specs.subtype='service'`; сохраняй стабильные IDs и `ON CONFLICT`.
5. Не добавляй цены, технические обещания, warranty/legal copy или реальные отзывы без подтверждения.
6. Изменения общих checkout/landing компонентов всегда crew-gated и с regression tests для других crew.
7. Не помещай паспортные данные в Technoliga service intake.
8. Любые фото/видео клиента требуют отдельного согласия и контролируемого доступа.
9. Проверяй desktop + mobile, light + dark, keyboard, reduced motion, empty/error/loading states.
10. В PR указывай, что действительно проверено; не называй pending build успешным.

## 8. Definition of Done для следующего агента

- Landing и каталог доступны по каноническим маршрутам, CTA не ведёт в тупик.
- Hero/gallery assets загружаются; alt осмысленный; gallery is image-led; visual pause is optional; `/technoliga` hides global platform chrome; emblem is centered; visuals do not present a schematic as a real photo.
- В светлой/тёмной теме читаемы все тексты и карточки.
- Callback требует consent и корректный телефон; vehicle make/model сохраняются; лид виден оператору.
- Service checkout не запрашивает паспорт; vehicle intake сохраняется при refresh и доходит до CRM.
- Все цены/сроки/гарантии подтверждены либо честно помечены «после оценки/уточнения».
- Документы заполнены тестовыми данными, отрендерены в PDF и проверены на переносы/пустые поля; юридические шаблоны подписаны юристом до реального использования.
- Unit/integration tests, production build и ручной smoke test завершены.
- Этот guide и launch kit обновлены вместе с кодом.


## 9. Verified rollout update — 2026-12-08

### Production and live metadata
- PR #1387 (Technoliga-aware in-page lead form) merged into `main` as `f36cd2ee9b966c1d3494b30902763d90abebc660`.
- PR #1388 (standalone ClientLayout treatment, centered logo canvas, image-led gallery) merged into `main` as `8cef5d9e90556ac251fa30b7610fe90c583bac57`.
- Vercel production deployment for `8cef5d9` reached `READY`.
- Applied `technoliga-visual-polish-2026-12-07.sql` and `technoliga-landing-intake-2026-12-07.sql` to the live Supabase project after the production deployment became READY.
- Verified live crew metadata: logo URL remains `/images/technoliga/logo.svg`; hero foreground is `/images/technoliga/engine-cutaway-3d.svg`; gallery has 7 items; one `rest-break` is present; hero and closing section CTA hrefs are empty so the renderer opens the in-page modal.
- Verified all referenced SVG assets exist in `public/images/technoliga/` on `main`.

### Current operator ownership — still unresolved
- Live query shows `public.crews.owner_id = 413553377` and the only active `crew_members` row is the same user with role `owner`.
- Do not silently reassign ownership. Obtain the actual Technoliga operator's Telegram/user identity and explicit authorization first.
- The current notification resolver includes the crew owner and platform admin fallback; confirm that the actual business operator receives and can act on leads before public promotion.

### Remaining verification gaps
- Browser-level desktop/mobile + light/dark visual QA is still outstanding; the Vercel production deployment is READY, but automated browser inspection could not access the protected page.
- No real callback has yet been submitted end-to-end in this rollout. Verify CRM intent creation, vehicle quiz note, notification recipient and delivery using an agreed test contact before advertising the form.
- The service checkout's vehicle intake and the landing callback are separate pathways. Confirm both persist the fields to the intended CRM surfaces; do not assume checkout draft persistence proves CRM persistence.
- Social preview metadata currently chooses the crew profile/logo image instead of the new hero foreground image. Fix this in the next code iteration and add a metadata regression assertion.

### Updated next actions
1. Verify callback/CRM/Telegram delivery with a test phone and confirm recipient ownership.
2. Resolve crew ownership and recipient routing with the real operator.
3. Complete visual QA at 1440px and 390px, light and dark, including modal keyboard flow and all seven gallery assets.
4. Fix Technoliga Open Graph/Twitter/VK image to prefer the configured hero image, with profile/logo fallback.
5. Verify order checkout vehicle fields reach the operator-visible order/lead record, not only local draft or free-form comment.
6. Gather actual workshop/equipment/process photography and manufacturer-approved diagrams; keep conceptual SVGs clearly labeled.
7. Collect technical documentation, eligibility/exclusion rules, measurement protocol, warranty terms, pricing, legal entity details and privacy/retention policy before treating the service as fully launch-ready.

## 10. Follow-up implementation and ownership update — 2026-12-08

### Ownership and navigation
- The platform owner explicitly confirmed that Technoliga crew ownership must remain with them for now. Keep owner_id and crew_members unchanged; no transfer/invite/role edits.
- Live metadata now enables feature-tour flags about, contacts and cart.
- Header menu now links to dedicated /franchize/technoliga/about, /contacts and /cart routes; the contacts item must never be replaced by a catalogue link.
- Footer consultation link now targets /franchize/technoliga/contacts; stale /technoliga/app link removed.
- Seed and hydration SQL are being synchronized with the same navigation/feature-tour state.

### Feature applicability
- Enabled: about, contacts, cart.
- Deferred: community (needs editorial stream/moderation), sales (no product inventory), profile (currently rider/rental profile), price_calc (rental calculator semantics), onboarding (no approved dealer program), and all fleet/rider/VIP BIKE-specific tools.
- See TECHNOLIGA_FEATURE_APPLICABILITY_AUDIT_2026-12-08.md for rationale and future activation criteria.

### Service journey and operator visibility
- The shared cart currently had rental-only returning-user passport hints and could display an unpriced service enquiry as 0 ₽. Service-only crews now suppress rental identity prompts; quote-only service carts explain that price follows assessment and hide rental promo controls.
- Service checkout metadata now carries the customer name and service note; closer queue mapping/card UI exposes customer, phone, vehicle quiz and note. Regression coverage is included in the current implementation PR.
- Do not treat this as proof of notification delivery. A controlled end-to-end test with an approved test contact is still required.

### Generated landing quality
- Shared public landing now derives a profile class from actual catalogue composition (service / retail / rental / general), uses a wider 1680px canvas, adds wide-screen spacing and more deliberate mobile gutters/typography, and gives service catalogue illustrations contain-fit treatment.
- Generic /franchize/[slug]/landing social metadata now prefers the enabled hero foreground art, matching the Technoliga-specific route.
- Shared About page now has service-business wording for service-only crews instead of rental-first "bike / rides / rider" assumptions.
- Screenshot QA remains delegated; code-level responsive rules do not replace visual inspection.

### PR status at time of update
- PR #1389 (Technoliga-specific social preview hero art + launch kit) merged.
- PR #1390 was closed as superseded; its operator-intake changes were carried onto the current branch for PR #1391.
- PR #1391 contains the generated landing, service About/cart and operator intake work; do not call it deployed until CI + Vercel are READY and production is verified.
- Production QA request: TECHNOLIGA_QA_REQUEST_2026-12-08.md.

### Still-open P0/P1 gates
1. Callback endpoint must not return success if persistence failed; separate persistence success from notification delivery and design safe idempotent retry.
2. Verify the real operator notification recipient/delivery while ownership remains with the platform owner.
3. Run GLM production visual QA, including 320px overflow, 360/390 mobile, tablet, 1440/1920/2560 wide, light/dark and keyboard/modal flows.
4. Verify service checkout order/intent persistence and closer queue display end-to-end without using real customer data.
5. Confirm real street address/GPS before presenting a map route; current metadata has city-level location only.
6. Obtain real workshop/process/equipment photography, approved technical diagrams, evidence, warranty conditions and privacy/legal details.


## UPDATE 2026-12-10 — editorial depth for /technoliga

- Авторский лендинг `/technoliga` расширен от коротких рекламных тезисов к объясняющему материалу: основы трибологии и режимы смазки; что называют геотрибомодификаторами; опубликованная гипотеза трибохимического формирования поверхностного слоя; диагностика применимости отдельно для двигателя и трансмиссии; ограничения безразборной обработки; корректный протокол сравнения до/после; источники для самостоятельного чтения.
- Принцип подачи: общие сведения о трибологии не доказывают характеристики конкретного продукта. Публикация о геотрибомодификаторах рассматривается как одна из гипотез и сама указывает на неполную изученность механизма. Не заявлять точный состав/механизм применяемого ООО «Технолига» продукта без его технического паспорта и инструкции производителя.
- На странице добавлены ссылки на профильную публикацию «Механизмы образования триботехнических покрытий при использовании геомодификаторов трения» (Труды ГОСНИТИ, 2017), обзор «Наноструктурирование поверхностей трения и износа машин и механизмов» и обзор tribochemical reactions (Friction, 2022). Они являются educational context, не product certification.
- Контент сознательно не обещает восстановление повреждённого агрегата, фиксированное снижение расхода топлива, прирост мощности или одинаковый эффект для каждого автомобиля. Подчёркнуты предварительная диагностика, ограничения, сравнимые условия замеров и необходимость письменной документации производителя.
- Концептуальные изображения маркируются как иллюстрации, не как реальные фотографии деталей, оборудование или доказательство испытаний.

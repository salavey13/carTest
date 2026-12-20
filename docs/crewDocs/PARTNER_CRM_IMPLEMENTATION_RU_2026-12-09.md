# Partner CRM v1 — архитектура и рабочий регламент

**Дата:** 9 декабря 2026  
**Репозиторий:** `salavey13/carTest`  
**Маршрут:** `/partner-crm`  
**Supabase:** production project `inmctohsodgdohamhzag`

## Зачем

Партнёрский dossier перестаёт быть единственным местом, где вручную поддерживается pipeline. CRM фиксирует организации, подтверждённые отношения, реальные касания, задачи и follow-up. Документ dossier остаётся контекстной базой и объяснением продукта; CRM — изменяемый журнал работы.

## Участники и доступ

- Pavel / Telegram user ID `413553377` — `owner`.
- Djorudjov / Telegram user ID `7813830016` — `partner`.
- Доступ задаётся только активной записью в `public.partner_crm_members`.
- Идентичность разрешается сервером через подписанную Telegram actor cookie или проверенный Telegram WebApp initData с freshness check.
- Каждое server action повторно проверяет членство. Нельзя полагаться только на скрытие UI.
- CRM-таблицы имеют RLS enabled, но не выдают доступ ролям `anon` / `authenticated`; права на Data API отозваны. Server actions используют service-role клиент только после проверки actor + allowlist.
- Не добавлять публичные RLS policies и не переносить CRM в пользовательский клиентский запрос.

## Таблицы

| Таблица | Назначение |
|---|---|
| `partner_crm_members` | Allowlist участников и их роль |
| `partner_crm_accounts` | Компания / партнёр / клиент, этап, источник, контакты, гипотеза, следующий шаг |
| `partner_crm_activities` | Неизменяемая история звонков, писем, сообщений, встреч и заметок |
| `partner_crm_tasks` | Конкретные задачи, срок, назначение и выполнение |

Миграции: `supabase/migrations/20261209031015_partner_crm_v1.sql` и `supabase/migrations/20261209174446_partner_crm_atomic_activity_v1.sql`. Вторая добавляет server-only RPC для атомарной записи активности и обновления карточки. Обе миграции применены к production Supabase.

## Начальная загрузка

В CRM загружены 12 записей:
- VIP BIKE — действующий клиент / production-кейс. История фиксирует, что это единственная компания, подтверждённая как contacted в исходном плане; не использовать как cold lead.
- Djorudjov / LEORUS — подтверждённый партнёрский контекст.
- 10 подготовленных prospects из плана продаж: Moto.selection, МотоПрокат №1 СПб, Эндуро Горький, Мотопрокат52, Квадро Н, Мама Я на Мото!, Snegoprokat, Snowmobile-NN, Рента-Кар, AktivMoto.

В базе десять prospects: восемь имеют stage `ready`, а Эндуро Горький и Мотопрокат52 оставлены на `researched`, потому что их контактные данные основаны на источниках уровня B и требуют повторной сверки. `ready` означает «подготовлены к персональному касанию», а не «письмо отправлено» или «звонок состоялся». Контакты из исторического snapshot требуют повторной проверки перед обращением. Demo crew не превращает компанию в клиента. Поле `website` хранит только официальный сайт компании; наши `landing` / `demo` URL хранятся отдельно в `metadata.our_landing` и `metadata.our_demo_landing`, чтобы не выдавать нашу демонстрацию за сайт клиента.

## Правила pipeline

- `researched` — найден кандидат, собраны источники.
- `ready` — есть персональный повод, подходящий канал и следующий шаг.
- `attempted` — была попытка, но разговор/ответ не состоялся.
- `contacted` — реальное исходящее или входящее касание зафиксировано событием.
- `replied` — получен ответ.
- `qualified` — собеседник подтвердил задачу, fit и следующий шаг.
- `meeting` / `proposal` — встреча назначена / конкретное предложение отправлено.
- `won` / `lost` / `nurture` / `not_a_fit` / `do_not_contact` — результат с причиной в истории.
- `active_client` / `partner_active` — подтверждённые существующие отношения.

Не менять этап только потому, что подготовлен текст, создан demo landing или добавлена компания в базу. Для `contacted` сервер требует тип события call/email/message/meeting и направление inbound/outbound.

## Ежедневный сценарий

1. Открыть `/partner-crm`, выбрать prospect со статусом Ready.
2. Перепроверить сайт, контакт, роль адресата и источник; обновить карточку при необходимости.
3. Провести одно персональное касание и сразу записать результат.
4. Если договорились вернуться — поставить follow-up и/или задачу с ответственным и сроком.
5. Записать подтверждённую потребность отдельно от нашей гипотезы.
6. На встрече/предложении сохранить конкретный scope, цену, ограничения и дату.
7. В конце дня проверить просроченные follow-up и открытые задачи.

## UI v1

- Сводка: prospects, ready, active partners, overdue follow-ups, open tasks.
- Поиск по названию, городу и контактным полям; фильтры по типу и этапу.
- Карточка с подтверждённым контекстом, гипотезой, контактом, источником и следующим шагом.
- История касаний загружается постранично отдельно для выбранной компании (по 50 событий); старые события не теряются из-за общего лимита CRM.
- Запись касания и обновление этапа/следующего контакта выполняются одной PostgreSQL RPC-транзакцией `partner_crm_record_activity`; частичный успех невозможен.
- Добавление и редактирование карточек, включая тип, приоритет, контакты, гипотезу, источник, уровень уверенности и дату последней проверки.
- Этап pipeline не редактируется напрямую: `researched` → `ready` переводится только после заполнения даты проверки источника; остальные переходы выполняются через соответствующее событие.
- Нижняя кнопка **More** копирует в clipboard готовый prompt для следующей итерации. Prompt содержит текущую сводку и просит сначала перепроверить main/PR/CRM, затем делать QA и улучшения.

## Известные ограничения v1

- Контактные данные — snapshot из dossier на 2026-12-09, не live-проверка.
- Пока нет интеграции с почтой, телефонией или Telegram-отправкой; запись активности не отправляет сообщение.
- Нет автоматического назначения владельца по очереди и нет автоматических напоминаний.
- Нет отдельного UI для управления составом CRM members; изменение allowlist — контролируемая миграция/админская операция.
- Редактирование карточки доступно участникам CRM; изменение pipeline stage вынесено в запись события, чтобы случайно не перепрыгивать этапы без истории.
- События и задачи доступны обоим активным участникам; это общий партнёрский pipeline, не персональные CRM-воронки.

## QA checklist

- [ ] Pavel opens the page from an authenticated Telegram session.
- [ ] Djorudjov opens the same page and can read/write shared records.
- [ ] Non-member Telegram account is denied by server actions.
- [ ] Anonymous browser without a signed cookie/initData is denied.
- [ ] Public anon/authenticated Data API requests cannot select CRM tables.
- [ ] Creating a prospect leaves stage at researched unless explicitly advanced.
- [ ] Logging a note cannot set contacted.
- [ ] Logging a real outbound/inbound call/email/message/meeting may set contacted.
- [ ] Saving an activity does not overwrite existing account metadata.
- [ ] Follow-up and task completion survive refresh.
- [ ] Activity history loads per account in pages of 50, including older history beyond the former global 150-event cap.
- [ ] Activity insertion and account stage/follow-up update are atomic; a failed update leaves no orphan activity.
- [ ] Account edits preserve JSONB metadata and do not silently clear next action, follow-up or contact channel.
- [ ] Source verification promotes only `researched` → `ready`; ordinary edits cannot spoof contacted/replied/won.
- [ ] Source confidence and source-checked timestamp are editable.
- [ ] More copies a complete continuation prompt on mobile and desktop.
- [ ] Production route and server actions are smoke-tested after deployment.


## UI follow-up — персональные research briefs (2026-12-10)

- В каждой карточке типа `prospect` доступна отдельная кнопка «Подготовить исследование». Она копирует контекстный prompt с конкретными полями аккаунта, текущим stage/source confidence, гипотезой и заметками.
- Research brief требует актуальных публичных источников, прямых ссылок, даты проверки, разграничения фактов/гипотез и персонального следующего шага. Контакты не генерируются, одноимённые компании не смешиваются.
- Подготовка исследования не вызывает server action, не пишет activity, не меняет stage/follow-up и не отправляет сообщение. Это copy-only workflow. Draft outreach остаётся draft до реального касания и явной записи события.
- Нижний handoff обновлён: больше не фиксирует старую ветку/PR как рабочие. Он просит проверить актуальные main/PR/CI/deployments и production schema перед продолжением.
- `/partner-crm` получил отдельную тему в `ClientLayout`: global Header/Footer/BottomNav/StickyChat отключены для standalone CRM workspace.


## Пополнение — ООО «Технолига» (2026-12-16)

- В CRM добавлена 13-я запись: `technoliga` / ООО «Технолига» — `prospect`, stage `researched`, priority `high`, source confidence `C`. Применено к production REST-ом (account `025c03f0-bc43-4d80-9953-d347f17640ba`) и зеркалировано миграцией `supabase/migrations/20261216120000_partner_crm_technoliga_account.sql`.
- Статус по dossier 2026-12-09: bespoke-лендинг `/technoliga` и каталог `/franchize/technoliga` в production, но контакт — значения проекта (hydration SQL), оператор ООО не подтверждён. По правилам pipeline demo-лендинг не продвигает этап: `ready` требует подтверждённого канала.
- `metadata` хранит `our_landing` / `our_catalog`, статус контактов и чек-лист P0 (юрлицо/ИНН, дилерские полномочия, оператор, актуальный телефон, маршрутизация заявок). Записана системная activity «Импорт контекста Technoliga» с тем же guard-паттерном, что и в seed.

## Роль Partner CRM в Full Package (2026-12-20)

Partner CRM — внутренний операционный cockpit для развития партнёрств и бизнес-кейсов oneSitePls. Это не публичный клиентский CRM и не просто адресная книга.

### Что в ней ведём

- **Account** — организация или бизнес-кейс, тип, ниша, подтверждённый контекст, гипотеза, источник, контактные данные и ответственный.
- **Pipeline stage** — реальное состояние отношений: researched → ready → attempted → contacted → replied → qualified → meeting → proposal → won/lost/nurture и подтверждённые active client/partner.
- **Activity** — неизменяемая история реальных звонков, сообщений, писем, встреч и системных импортов.
- **Task / follow-up** — конкретное следующее действие, ответственный и срок.
- **Delivery progress** — отдельный от sales stage прогресс Full Package в `metadata.full_package.steps`. Он показывает, что уже сделано в продуктовой упаковке бизнес-кейса, а что ещё требует discovery, реализации или proof.

Важно различать две шкалы:
1. **Relationship stage** отвечает на вопрос «насколько продвинулось реальное партнёрское/клиентское взаимодействие?».
2. **Full Package progress** отвечает на вопрос «насколько завершена наша работа по упаковке и внедрению решения?».

Созданный лендинг, seed или демонстрация не являются касанием с владельцем и не переводят account в `contacted`, `qualified` или `won`. Delivery progress также не должен автоматически менять relationship stage.

### Визуальный прогресс Full Package

Для кейсов с `metadata.full_package.steps` интерфейс показывает прогресс-бар, процент завершённых шагов и список этапов с состояниями:
- `done` — результат подготовлен и проверен;
- `in_progress` — есть рабочий черновик, нужны подтверждение или QA;
- `planned` — ещё не выполнено;
- `blocked` — продолжение зависит от внешнего решения/материалов.

Базовая последовательность: Vertical → pains → capability matrix → data model → customer journey → operational workflow → branded landing → automation → proof → independent handover.

### Bike City — первый hospitality case

- `bike-city` — prospect, stage `researched`, priority `high`; создание crew/лендинга не считается реальным контактом.
- Djorudjov назначен owner crew и ответственным за account; Pavel — admin crew и автор записи в CRM.
- Это распределение платформенных ролей, не заявление о юридическом владении заведением.
- В `metadata.full_package` хранится пошаговый прогресс. Текущая оценка: вертикаль определена; матрица модулей сопоставлена; discovery болей и модель данных продолжаются; путь гостя, операционный процесс, автоматизация, proof и handover впереди.
- Текущий следующий шаг — подтвердить полномочия Djorudjov и владельца, получить реальные материалы и пройти discovery гостевого пути до решения о бронированиях/ивентах.

### Event catalogue как следующий hospitality capability

Для Bike City discovery уточнён: событие должно быть сущностью franchize catalogue, а Community Wall — каналом анонса, не источником истины по расписанию и остаткам мест. Конкретный occurrence хранит дату/время, timezone, capacity и availability; ticket/reservation ссылается на occurrence. Один Event может иметь несколько дат.

Билетный flow должен повторно использовать общие reservation primitives (availability, hold, idempotent create, confirmation, cancellation/expiry, notifications), но не vehicle-specific rental checkout. Текущие CatalogItemVM/public.cars и OrderPageClient имеют rental-shaped assumptions; event/ticket schema и адаптер пока не реализованы. Поэтому CRM progress не считать завершённым: сначала discovery оплаты/бесплатной регистрации, вместимости, hold TTL, ручного подтверждения, отмены и check-in; затем отдельный scoped implementation + QA.

Это также пример правила Full Package: модульный reuse определяется общими инвариантами и lifecycle, а не совпадением названия кнопки «Забронировать».


## Актуализация Bike City / event catalogue (20.12.2026)

Предыдущее описание «event/ticket schema и адаптер пока не реализованы» уточнено после проверки модели данных: `public.cars` — полиморфное хранилище catalogue entities, а не таблица только мотоциклов. `type` задаёт вид сущности, `specs` JSONB содержит специфичные поля. Поэтому `type='event'` — штатный тип catalogue item, а не fake bike.

Что уже сделано в PR #1423:
- каталоговый read adapter включает `event`;
- event rows исключаются из rental availability и rental-review joins;
- ticket price не выводится из `daily_price`; читается из `specs.ticket_price_rub` или occurrence override;
- Bike City landing — отдельный bespoke hospitality renderer с AI-generated hero-концептом (не фото площадки), авторскими stage/moto SVG, story, atmosphere, event agenda, gallery, contacts и mobile navigation;
- афиша показывает только `event_status='published'` и будущие `occurrences[]`, учитывая timezone;
- пока нет event rows в Bike City crew, landing показывает честный empty state;
- текущий event CTA ведёт в lead intake / общий Telegram, а не создаёт билет или резерв.

**Ещё не реализовано:** атомарное удержание capacity, ticket/reservation records, payment/refund, cancellation/expiry и check-in. Для них нужен отдельный adapter к общим reservation primitives. Не выдавать lead form за бронирование билета.

Текущий Full Package остаётся 2/10 done (20%): вертикаль и capability matrix завершены; боли и data model in progress; landing in progress до реальных фото, подтверждения фактов и preview QA. Relationship stage остаётся `researched`, пока не было подтверждённого контакта с владельцем/уполномоченным лицом.


### Уточнение по переиспользованию booking engine

`public.rentals` — реальный кандидат для event reservations: `vehicle_id` ссылается на polymorphic `public.cars`, есть общие status/payment/date/total_cost/metadata поля, а `crew_id` выставляется от catalogue row. Equipment уже использует `metadata.item_type='equipment'`.

Но bike `createBooking` напрямую не подходит: invoice `car_rental`, 10% interest/deposit, vehicle-specific messages и finance trigger `income_rental` / «Аренда» / `rental_hourly`; возврат депозита и vehicle-return workflow тоже bike-specific. Для event нужен отдельный adapter, atomic capacity lock, idempotency, event-specific payment/webhook, ledger category/commission, cancellation/expiry/check-in и исключение event rows из bike dashboards. Если downstream consumers не удаётся безопасно ветвить по `item_type`, использовать отдельную `event_reservations` таблицу с общими payment/notification primitives.

Это уточняет «почти готовое переиспользование»: общий storage и lifecycle primitives есть, готового ticket checkout нет.


Event authoring is wired through the existing `CarSubmissionForm`: `type='event'`, title and event metadata in JSONB Specs, draft-by-default, future timezone-aware occurrence required for publish, `daily_price=0`, random stock covers hidden, and `booking_enabled=true` rejected until ticket checkout is implemented.


Event catalogue validation is shared between `CarSubmissionForm` and the server `/api/cars` endpoint, so invalid public event data and premature ticket-booking flags cannot bypass the UI.


The event type is exposed from crew-scoped catalogue management; the global legacy admin/streamer form does not offer it without a crew context. Bike City is the first public event renderer; other verticals need a verified event section before enabling this catalogue type.

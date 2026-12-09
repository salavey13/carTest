# SLY13 / oneSitePlsBot — мастер-план: Technoliga, CrewPublicLanding, личный бренд и партнёрское продвижение

**Дата аудита:** 8 декабря 2026  
**Репозиторий:** salavey13/carTest  
**Рабочая ветка:** fix/technoliga-bespoke-landing-and-sales-kit-20261208  
**Связанный PR:** #1397  
**Назначение:** единый источник истины для следующих итераций. Перед любыми изменениями по этим направлениям агент обязан прочитать этот документ и сверить фактическое состояние GitHub/Vercel.

---

## 0. Сначала понять, что именно строим

Здесь пересекаются несколько самостоятельных направлений. Их нельзя сливать в одну «страницу Technoliga» или один общий PR без понимания границ:

1. **Авторская витрина клиента — Technoliga.** Ручная композиция, собственная визуальная история, header/footer и CTA.
2. **Универсальный генератор crew landing — CrewPublicLanding.** Общий data-driven renderer для всех экипажей.
3. **Платформа SLY13 / oneSitePlsBot.** Продуктовая упаковка, личный бренд, демонстрации реальных сценариев и воронки.
4. **Партнёрское продвижение.** Djorudjov — полноценный партнёр, а не сотрудник; план продаж — инструмент совместной работы.
5. **Операционная упаковка Technoliga.** Достоверный контент, каталог, заявки, документы и безопасный запуск.

**Главный принцип:** отдельная клиентская композиция не должна превращаться в special case универсального генератора. И наоборот — универсальный генератор не должен становиться «одной красивой страницей для Technoliga».

## 1. Архитектурные инварианты — обязательны для каждого PR

### 1.1 Маршруты и компоненты

| URL | Что это | Реализация |
|---|---|---|
| /technoliga | Авторский лендинг Technoliga | app/technoliga/page.tsx → TechnoligaLanding |
| /franchize/technoliga/landing | Универсальная публичная витрина экипажа Technoliga | app/franchize/[slug]/landing/page.tsx → CrewPublicLanding |
| /franchize/{slug}/landing | Универсальная публичная витрина любого экипажа | Тот же CrewPublicLanding, без slug-specific renderer |
| /franchize/technoliga | Каталог услуг Technoliga | Существующий service-mode каталог |
| /franchize/technoliga/contacts | Контакты | Существующая страница экипажа |
| /franchize/technoliga/about | О компании | Существующая страница экипажа |

Правила:

- /technoliga **не редиректит** на franchise landing и не рендерит CrewPublicLanding.
- /franchize/[slug]/landing **всегда** рендерит CrewPublicLanding, включая slug technoliga.
- В dynamic franchise route запрещены импорт TechnoligaLanding, условие slug === technoliga для выбора компонента и редирект на custom route.
- Canonical custom page — /technoliga.
- Canonical generic page — /franchize/{slug}/landing, в том числе для Technoliga.
- JSON-LD URL обязан совпадать с фактическим URL конкретной страницы.
- ClientLayout отключает глобальные Header/Footer/BottomNav/StickyChat на standalone custom route; custom page рисует собственные header/footer.
- Franchise routes используют собственные CrewHeader / CrewFooter; глобальный shell не должен дублировать их.

### 1.2 Протокол против повторной путаницы

Перед изменением маршрутов агент обязан:

1. Прочитать эту таблицу и последнюю явную формулировку владельца продукта.
2. Проверить актуальный branch HEAD и фактические route files.
3. Нарисовать таблицу URL → компонент → canonical → shell.
4. Найти slug-specific условия в route, metadata, JSON-LD, меню и тестах.
5. Изменить реализацию, тесты и документацию в одном согласованном изменении.
6. Проверить обе Technoliga страницы отдельно и хотя бы один чужой slug.
7. Не считать READY deployment визуальным QA.
8. Если требования кажутся противоречивыми — остановиться и запросить уточнение, а не выбирать вариант по старому PR.

## 2. Аудит состояния на старте

### Уже сделано в main

- PR #1396 объединён: общий crew landing получил editorial-возможности — cinematic hero, дополнительные локальные изображения для story/process/capabilities, full-bleed rest-break, gallery и общие visual primitives.
- CrewPublicLanding уже поддерживает профили service/rental/retail/hybrid/general и секции hero, story/about, director/president, services/catalog, process, capabilities, child-crews/faculties, portfolio/gallery, FAQ, partners, reviews, community, contacts, CTA и rest-break/interlude.
- Используются CrewLandingMotion и RestBreak с поддержкой reduced motion.
- Есть Technoliga seed/hydration, каталог из четырёх услуг, отдельные страницы, intake flow и операционные документы.
- Есть отдельные guides: visual DNA, Technoliga agent iteration, production QA.
- Создан краткий русский документ SLY13 с упаковкой, тремя воронками, контент-моделями на 7/14/30 публикаций, Highlights «Кто я» и знакомством с сообществом.
- Создан дневной план продаж для Djorudjov.

### Текущее состояние после последней итерации (8 декабря 2026)

- Маршрутная граница реализована: /technoliga → TechnoligaLanding; /franchize/[slug]/landing → CrewPublicLanding без исключений.
- Исходный логотип владельца (1254×1254) восстановлен в прозрачный SVG compound path; публичный путь /images/technoliga/logo.svg сохранён, seed и live metadata менять не требуется.
- Основные CTA bespoke landing снова открывают CrewLeadModal; callback сохраняет обязательные consent, телефон, марку и модель автомобиля. Каталог — отдельный вторичный путь.
- Модальное окно вынесено за пределы overflow-hidden main, чтобы fixed overlay не обрезался.
- Codex P2 о потерянном callback flow исправлен, review thread закрыт.
- ESLint на коммите 1ead38c прошёл, но тот запуск отменён до Vitest после появления нового коммита. Новый CI run 48161871513 на актуальном коде выполняется.
- Vercel preview блокируется лимитом Hobby: более 100 deployments за сутки. Визуальная QA текущего HEAD пока не выполнена; не использовать старый READY preview как подтверждение новой версии.

### Shared renderer — latest visual iteration (9 Dec 2026)

- Added a responsive editorial bento treatment to the generic `CrewPublicLanding` gallery: when a gallery has at least four entries, the first image becomes a wider/taller lead card; remaining cards keep the existing visual system. Short galleries retain the standard grid. Mobile remains one column and hover transforms are disabled for reduced-motion users.
- Added source-level regression assertions in `tests/franchize/public-landing-sections.spec.ts`.
- Updated `CREW_LANDING_VISUAL_DNA_GUIDE_2026-12-08.md`; no crew-specific renderer branch or new metadata requirement was introduced.
- Latest commit at this point: `eb94329873a7f40d44d6babd37f1cf7d4bcf2893`; CI run `48190112057` is in progress. Wait for it before treating the gallery change as verified.

### Найдено при аудите PR #1397

- Изначальная версия PR перепутала маршруты: custom component оказался на /franchize/technoliga/landing, а /technoliga редиректил на него. Это архитектурная ошибка.
- GitHub Actions: ESLint прошёл; Vitest упал на одном устаревшем ожидании SVG viewBox. В том запуске было 4 157 успешных тестов, 23 пропуска и один failure.
- Codex review завершился на предыдущем SHA, не на последнем HEAD; после исправлений требуется повторный review.
- Vercel deployment для исходного SHA стал READY. Это доказывает сборку/доступность preview, но не визуальное качество.
- Нельзя считать production DB, ownership, заявки или уведомления проверенными этим PR: они не менялись.

## 3. Направление A — авторский лендинг Technoliga

### Цель

Сделать /technoliga полноценной клиентской витриной с ручной визуальной композицией, которую нельзя спутать с шаблонной crew-страницей.

### Состав

- Собственный брендовый header/footer.
- Hero: ясное обещание, контекст ГТМ-технологии, один главный CTA, сильная визуальная композиция.
- Объяснение технологии без неподтверждённых механизмов и обещаний.
- Оценка применимости к конкретному автомобилю.
- Порядок работы: исходные данные → оценка → согласование → выполнение → фиксация доступных результатов.
- Разные визуальные материалы для разных смысловых секций; не повторять один и тот же SVG без причины.
- Галерея с честными подписями концептуальных схем.
- Финальный CTA, контакты и переход к каталогу.
- Никаких дублей глобальной навигации, StickyChat или системного footer.

### Критерии готовности

- /technoliga отдаёт 200 и рендерит TechnoligaLanding.
- Нет редиректа на /franchize/technoliga/landing.
- Логотип использует точную геометрию исходного загруженного изображения, прозрачный фон и аккуратный SVG compound path; проверен на светлом и тёмном окружении, не растянут и читаем при 32–56 px.
- Все ссылки ведут в реальные контакты/каталог; основные консультационные CTA открывают встроенный CrewLeadModal, а каталог остаётся отдельным вторичным маршрутом.
- CrewLeadModal подключён к существующему callback API и сохраняет обязательные consent, телефон, марку и модель автомобиля; не заменять его переходом на страницу контактов.
- Изображения загружаются, имеют осмысленный alt либо пустой alt для декоративного изображения.
- Нет горизонтального overflow при ширине 320 px.
- Длинные русские заголовки и CTA не ломают мобильный layout.
- Схематичные SVG явно обозначены как концептуальные иллюстрации, а не фотографии оборудования или ремонтные чертежи.

## 4. Направление B — CrewPublicLanding на уровне custom landings

### Цель

Сделать универсальную витрину визуально выразительной, современной и редакционно собранной, сохранив data-driven архитектуру, профильные defaults, light/dark темы и совместимость со всеми экипажами.

### Что уже умеет renderer

- Профили service/rental/retail/hybrid/general.
- Настраиваемый порядок секций из crew.metadata.franchize.landing.sections.
- Cinematic hero с background + foreground art.
- Локальные editorial images в story/about, process и capabilities.
- Full-bleed rest-break/interlude.
- Галерея/портфолио, FAQ, партнёры, отзывы, community, contacts, CTA.
- Безопасная обработка ссылок и локальных путей изображений.
- CrewHeader/CrewFooter, theme variables, JSON-LD.
- Reveal/motion с уважением к prefers-reduced-motion.

### Что исследовать и улучшать дальше

**Визуальная система**
- Один главный смысл на экран; не превращать каждый блок в одинаковую карточку.
- Чередовать плотные и тихие секции, использовать выразительную типографику и управляемую ширину текста.
- Добавить контролируемые варианты hero/story/process/capabilities/gallery/CTA только при наличии понятной схемы метаданных.
- Проверять визуальный вес на 320–390 px и на 1920–2560 px.
- Добавить focal point/crop controls для фотографий; SVG/технические схемы по умолчанию отображать через contain.
- Контраст проверять на обеих темах, включая accent-кнопки, muted text, badges, footer и scrims.
- Следить за CLS, размерами изображений и загрузочными состояниями.

**Данные и fallback**
- Явно пустой/отключённый список секций остаётся намеренно пустым; не подменять его автоматически.
- Если конфигурации нет, defaults должны соответствовать профилю каталога.
- Не выводить пустые FAQ, community, child crews, services или portfolio.
- Не придумывать фотографии, кейсы, отзывы, метрики, цены, наличие и гарантии.
- Отсутствующее hero image не должно создавать пустой или сломанный визуальный блок.
- Невалидные ссылки и картинки должны безопасно исчезать.

**SEO и навигация**
- Canonical и JSON-LD формируются из фактического маршрута.
- Generic landing всегда canonical /franchize/{slug}/landing.
- Metadata image выбирает релевантный hero/background/logo asset с правильным alt.
- Ссылки меню на якоря должны сначала открыть generic route, затем прокрутить к существующему anchor.
- Custom landing клиента не влияет на generic renderer.

**Доступность**
- Keyboard navigation, focus-visible, aria-label и логичный порядок заголовков.
- Reduced motion не скрывает контент и CTA.
- Проверять 200% zoom, длинные русские слова и touch targets.
- Hover не должен быть единственным способом получить важную информацию.

### Профильная матрица

| Профиль | Пример экипажа | Главный риск |
|---|---|---|
| service | moto-selection | Не подменять сервисную услугу арендой |
| rental | motoprokat1 | Не скрыть условия/доступность аренды |
| hybrid | sly13 | Не потерять один из каталогов |
| retail | svarprofi | Не показывать аренду там, где её нет |
| general | georg-electro | Не создавать пустые каталожные блоки |

Не менять production metadata этих экипажей ради визуального теста.

## 5. Направление C — Technoliga: достоверность и операционная готовность

### Подтверждённые сведения из текущих материалов

- ООО «Технолига» позиционируется как официальный дилер ГТМ-технологии в Нижнем Новгороде.
- Каталог содержит консультацию/оценку, обработку двигателя, трансмиссии и комплексную заявку.
- Фиксированные цены не заданы; стоимость определяется после оценки.
- Публичная форма обращения и заказ через каталог — разные потоки.
- Контакты из материалов требуют подтверждения перед масштабной публикацией.

### Доказательная дисциплина

Исходный коммерческий текст содержит заявления о росте износостойкости в 2–5 раз, снижении расхода топлива на 10–20%, приросте мощности до 20%, восстановлении компрессии и гарантии 50 000 км. Пока нет официальной документации и утверждённого гарантийного регламента:

- не выдавать показатели за гарантированный результат;
- не описывать неподтверждённый механизм действия как научно установленный факт;
- не создавать вымышленные кейсы, отзывы, измерения и фотографии «до/после»;
- не придумывать цены, сроки и доступность;
- возможные эффекты описывать как заявления компании/производителя с оговоркой о применимости и необходимости оценки.

### Операционные документы

Поддерживать отдельные шаблоны:

1. Карточка первичного обращения и автомобиля.
2. Предложение/смета после оценки.
3. Заказ-наряд с согласованным составом работ.
4. Протокол измерений до/после.

Перед автоматизацией сверить placeholders с реальным document renderer. Не отправлять документы с незаполненными переменными. Не запрашивать паспортные данные для первичной технической консультации. Не включать VIN, госномер и подробные диагностические сведения в открытые уведомления без согласованной цели, доступа и срока хранения.

### P0 до масштабирования

- Подтвердить юридические реквизиты, дилерский статус и право использовать бренд/товарные знаки.
- Получить техническую документацию, инструкцию, область применения и ограничения.
- Подтвердить контакты и ответственных за заявки.
- Утвердить цены/формулу расчёта и коммерческие условия.
- Утвердить гарантию, исключения и ответственное юридическое лицо.
- Проверить согласие на обработку данных и получателей уведомлений.
- Получить реальные фото и права на публикацию.

## 6. Направление D — личный бренд и упаковка SLY13 / oneSitePlsBot

Рабочий краткий русский документ: docs/crewDocs/SLY13_PERSONAL_BRAND_FUNNEL_2026-12-08.md.

Он закрывает:
- позиционирование: опытный инженер и создатель независимой студии;
- упаковку: аудит → проектирование → запуск → сопровождение;
- три воронки под разные намерения клиента;
- модели контента на 7, 14 и 30 публикаций;
- восьмикадровую историю «Кто я» для Highlights;
- текст знакомства с клубом/сообществом.

Перед публикацией:
- цены сверить с актуальным каталогом SLY13;
- ссылки и демонстрации проверить;
- не выдавать тестовые цифры за бизнес-результаты;
- показывать реальные сценарии и работающие продукты, а не только лозунги;
- сохранить русский язык, кроме названий технологий и продуктов.

**Публичное открытие счёта в текущий объём не входит и в документ не возвращать.** Банковские действия не выполняются.

## 7. Направление E — партнёрское продвижение и Djorudjov

Djorudjov — полноценный партнёр по развитию/продвижению платформы и партнёр REELS LEAGUE, а не сотрудник или подчинённый. /leorus — отдельная публичная витрина проекта LEORUS, связанного с ним; не смешивать её с oneSitePlsBot / SLY13.

Рабочий документ на 9 декабря: docs/crewDocs/DJORUDJOV_DAILY_SALES_PLAN_2026-12-09.md.

Базовый ритм дня:
- 10 подходящих компаний с персональной гипотезой потребности;
- 5 звонков;
- 5 адресных писем;
- до 5 follow-up касаний;
- фиксация разговоров, проблем, возражений и согласованных следующих шагов.

Начинать с бизнес-проблемы, а не списка функций. Следующий шаг: аудит, оценка или демонстрация. Не обещать рост выручки, поток заявок и сроки без анализа. План — инструмент координации, не должностная инструкция и не односторонний KPI.

## 8. Порядок исполнения и зависимости

### Этап 0 — baseline
- Проверить актуальные PR, branch HEAD, CI, review и Vercel deployment.
- Прочитать этот мастер-план, visual-DNA guide, Technoliga agent guide и QA request.
- Получить список changed files и проверить отсутствие незапланированных изменений.

**Выход:** подтверждённый baseline с commit SHA и списком блокеров.

### Этап 1 — маршруты
- Перенести bespoke rendering на /technoliga.
- Оставить /franchize/[slug]/landing универсальным.
- Разделить canonical и JSON-LD.
- Проверить ClientLayout shell.
- Обновить route tests и документы.

**Gate:** разные компоненты, разные canonical; generic route не содержит Technoliga-specific renderer.

### Этап 2 — CI и review
- Обновить тесты логотипа под фактический viewBox 1254×1254, even-odd геометрию и отсутствие белой подложки.
- Запустить ESLint и полный Vitest.
- Разобрать каждый failure; не отключать и не ослаблять тест ради зелёного статуса.
- Запустить Codex review на последнем HEAD.
- Проверить типы и production build.

**Gate:** все обязательные проверки зелёные; нет unresolved P1/P2.

### Этап 3 — визуальная QA
- Проверить /technoliga и /franchize/technoliga/landing отдельно.
- Затем проверить минимум один чужой slug.
- Снять screenshots с указанием viewport/theme.
- Проверить мобильную навигацию, CTA, изображения, overflow, focus и reduced motion.
- Не отправлять реальные заявки и не вызывать Telegram-уведомления.

**Gate:** нет P0/P1; P2 исправлены или явно приняты владельцем.

### Этап 4 — улучшение универсального генератора
- Анализировать screenshots и реальные данные representative crews.
- Исправлять общие primitives, не добавлять клиентские if-ветки.
- Добавлять visual variants только при ясной схеме метаданных и fallback.
- Сохранять profile defaults, sanitization и theme tokens.
- Добавлять регрессионные тесты для пустых, частичных и невалидных данных.

**Gate:** улучшения заметны на service/rental/hybrid/retail/general; ни один профиль не деградировал.

### Этап 5 — Technoliga
- Проверить логотип, галерею, контакты и CTA.
- Сверить документы с реальными placeholders.
- Получить подтверждения по юридическим, техническим и коммерческим фактам.
- Обновить launch kit и QA request по факту проверок.

**Gate:** публичный текст не содержит неподтверждённых обещаний; пробелы обозначены.

### Этап 6 — SLY13 и продвижение
- Сверить цены и ссылки SLY13.
- Подготовить реальные демонстрации для Highlights и контент-плана.
- Djorudjov использует ежедневный план как партнёрский инструмент.
- Вести фактический журнал контактов и следующих шагов.

**Gate:** материалы можно использовать публично без ложных утверждений и внутренних деталей.

### Этап 7 — выпуск
- Проверить PR diff и отсутствие случайных файлов.
- Проверить CI, review, preview URL и production build.
- Проверить обе Technoliga страницы и generic landing после deployment.
- Только после этого merge.
- После merge проверить production URL и обновить этот документ commit SHA и статусом.

## 9. QA-матрица

### Размеры
- 320×700 — узкий экран.
- 360×800 и 390×844 — мобильные.
- 768×1024 — планшет.
- 1024×768 — компактный ноутбук.
- 1440×900 — desktop.
- 1920×1080 и 2560×1440 — wide desktop.

### Темы
- Generic crew landing: light и dark на каждом профиле минимум на одном представителе.
- Bespoke Technoliga: проверить фиксированную фирменную палитру; не требовать переключатель темы, если он не предусмотрен дизайном.
- Проверять текст, muted text, accent buttons, borders, badges, scrims и footer.

### Функциональность
- Все внутренние ссылки, якоря и внешние ссылки.
- CTA, lead modal, close/Escape, validation, focus management.
- Телефон, Telegram, email, адрес/часы — только если данные существуют.
- Изображения: загрузка, alt, crop, отсутствие CLS.
- Header/footer: отсутствие дублей и правильный контекст.
- Reduced motion, keyboard navigation, zoom 200%.
- Console errors, hydration warnings, failed requests и horizontal overflow.

### Безопасность QA
- Не создавать реальные заявки, заказы, оплаты или Telegram-уведомления.
- Не менять ownership, membership, роли, права, контакты и production metadata без отдельного запроса.
- Не использовать настоящие клиентские данные в скриншотах.
- Не выполнять seed/hydration SQL на production ради визуального теста.

## 10. Definition of Done

- [ ] Route table соответствует разделу 1.
- [ ] Custom и generic страницы используют разные компоненты.
- [ ] Canonical, OpenGraph и JSON-LD не конфликтуют.
- [ ] ClientLayout не добавляет глобальные шапки/подвалы поверх custom landing.
- [ ] Generic renderer не содержит Technoliga-only route branch.
- [ ] Нет непреднамеренных production DB изменений.
- [ ] Линтер, тесты и production build успешны.
- [ ] Codex review относится к последнему HEAD.
- [ ] Preview READY и визуально проверен.
- [ ] Проверены мобильная и широкая ширина.
- [ ] Документы и тесты обновлены вместе с реализацией.
- [ ] PR description и мастер-план отражают фактическое состояние.

## 11. Протокол следующего агента

1. Прочитать этот документ.
2. Получить актуальные PR, branch HEAD, CI и deployment state из GitHub/Vercel.
3. Прочитать относящиеся к текущему этапу файлы; не опираться только на старый summary.
4. Сообщить baseline: merged/open/failing/unverified.
5. Выбрать один этап и довести его до gate.
6. После архитектурного изменения обновить таблицу маршрутов и тесты.
7. В конце обновить документ датой, commit SHA, статусом и остаточными рисками.

### Не делать

- Не переписывать работающую платформенную механику ради косметического рефакторинга.
- Не превращать /technoliga в alias generic landing.
- Не превращать generic route в набор клиентских исключений.
- Не переводить внутренний термин crew как «экипаж».
- Не называть Djorudjov сотрудником или подчинённым.
- Не обещать технические и коммерческие результаты без подтверждения.
- Не говорить «готово», если CI/build/visual QA не пройдены.

---

**Ближайшая цель:** закрыть route architecture PR #1397, исправить единственный известный Vitest failure, синхронизировать документацию и только после этого продолжать визуальный цикл CrewPublicLanding.


## Production QA round 2 — owner-supplied evidence (9 Dec follow-up)

Source: `docs/crewDocs/TECHNOLIGA_QA_ROUND2_2026-12-08.md` and the owner-provided `QA_NOTES_ROUND2` excerpt. The report says all 9 round-one remediation items passed; the editorial visual layer passed its 10-point desktop/dark-theme review; two new P2s remain (light-theme illustration/secondary-copy contrast and motoprokat1 rental catalogue empty state). It also records no lead submissions, Telegram triggers, fake users, reservations or payments.

### Important route interpretation

The QA capture predates the route split now required by the owner. Therefore its `/technoliga` visual findings must not be treated as evidence for the current generic renderer route. New QA must capture separately:
- `/technoliga` — authored `TechnoligaLanding`.
- `/franchize/technoliga/landing` — shared `CrewPublicLanding`.

### Round-two follow-up changes on this branch

- Updated live `public.crews` logo references to the owner-uploaded transparent PNG at `https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga-logo-transparent.png`: `logo_url`, `metadata.franchize.header.logoUrl`, `metadata.franchize.branding.logoUrl`, plus root `metadata.logoUrl`.
- Updated both logo placements on the bespoke page to use that exact public Storage asset. Generic header/branding consume the crew metadata.
- Corrected the editorial bento implementation: the featured span now belongs to the direct grid child (anchor/div), not the nested article. This resolves the latest Codex P2.
- Fixed a brittle source test that expected exact JSX whitespace around the modal.
- Light-theme contrast: rest-break now uses a neutral dark cinematic scrim and white/shadowed captions so light crew backgrounds do not wash out the lower artwork; shared process/capability secondary text is mixed toward primary text; bespoke Technoliga secondary copy is darker.
- Added regression assertions for the bento grid, Storage logo, and light-theme contrast.

### Open verification gates

- Latest PR head at time of this update: `f79e1de41818b0651eacbf722cb688f6ddf3e015`.
- CI run `48202881287` is in progress. Earlier Vitest failure was one brittle assertion in `technoliga-bespoke-landing.spec.ts` about whitespace between `</main>` and `<CrewLeadModal>`; that assertion has been replaced with two stable content assertions. The latest CI must pass before merge.
- Codex review has been requested on the latest head; wait for a completed review and inspect findings.
- Vercel deployments are still QUEUED for the branch. No new preview is READY, so visual re-QA of the latest source remains outstanding.
- motoprokat1 data inspection found 10 `cars` rows of type `bike`, all with category and image but no daily price and no explicit `specs.rent` flag. The empty rental mode is therefore consistent with current `hasRentPrice` rules; do not invent rental prices or change production item flags without confirming the intended rental policy. Track as a separate data/product decision, not a landing visual fix.

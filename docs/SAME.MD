**# КУЛИНАРНАЯ КНИГА КИБЕРДЕМОНА**  
**grok версия 4.20**

### 10 секунд на хук  
На этой неделе появился **первый соло-миллиардер в AI**.  

Один чувак за 2 месяца в одиночку запилил OpenClaw — агента, который живёт в Telegram/Slack, имеет полный доступ к твоему ПК (через secrets), читает файлы, пишет код, запускает тесты, лазит по базам и присылает готовый результат со скриншотами. Полная автономия 24/7. Altman лично позвал его в OpenAI.  

(Для сравнения: похожего агента целая команда делала 2 года — Facebook купил за 2 миллиарда. А этот — один парень, который уже был миллионером. Хайп просто ядерный.)

Из России туда не попасть.  
Карты не проходят. VPN с оплатой не дружит. Закрытая вечеринка.

А теперь **хорошая новость для всех нас**.

### 60 секунд — и у тебя уже работает **то же самое, только лучше и бесплатно**

Я собрал связку:  
**бесплатный Codex + мой публичный репо** с Telegram-интеграцией.

Получилось **Telegram-first CyberVibe Studio** — твой личный кибердемон.

- Открыл чат → кинул скриншот задачи → через 2–7 минут готовый результат.  
- Ничего не ставишь локально.  
- Лучшая модель OpenAI в облаке.  
- Всё сохраняется в общую базу скиллов.  
- Один клик — новый скилл живёт в репо навсегда.

Разница с OpenClaw только одна:  
Там ты платишь.  
Здесь ты **растишь скиллы словами**.

Ты просто говоришь агенту:  
«Научись делать X по шаблону из homework-скилла».  
Он сам тестирует, сохраняет, создаёт PR.  
Ты жмёшь «Create PR» — готово.  

Никакого кода. Никаких «посмотри в файл». Только имена файлов и человеческие слова.

### Рецепт №1: Агент, который решает домашку за семиклассника

Я сделал это за первые 4 дня, пока квота не кончилась.

Кидаешь в Telegram-бота **один скриншот** списка заданий + `/codex`.

Агент:  
1. Вытаскивает номера задач  
2. Берёт точные формулировки из PDF-учебников (уже в репо)  
3. Решает всё с полными пояснениями  
4. Сохраняет в Supabase (чтобы все пользовались)  
5. Генерит красивую страницу  
6. Присылает скрин + ссылку

Скриншот на вход → идеальное решение на выход.  
Полный автопилот. Работает **прямо сейчас**.

Любой процесс (документы + шаблоны + база) — точно так же.

### Win-Win по лоху (метод Po-Shen Loh)

Профессор Carnegie Mellon Po-Shen Loh взял умных старшеклассников и актёров Broadway.  
Умные учили математике.  
Актёры — харизме.  
Вместе снимали видео. Производство окупало себя. Все в плюсе.

Здесь ровно то же.

**Я даю:**  
- готовый репо `salavey13/carTest`  
- всех агентов и скиллы  
- Telegram-мост  
- CyberVibe Studio (когда у тебя квота Codex кончится — просто переключаешься на мой инстанс)

**Ты даёшь:**  
- остатки своей недельной квоты токенов Codex  
- добавляешь меня в свой Slack-чат, привязанный к Codex (чтобы я мог триггерить задачи от твоего имени)

Я получаю вычислительную мощь.  
Ты получаешь **полную систему** и возможность автоматизировать что угодно **без единой строки кода**.

В эпоху AI код стоит ноль рублей.  
**Доверие и токены — всё**.

### Дорожная карта: как нуб за 7 часов становится кибердемоном

1. **Час 0** — Залогинься в chatgpt.com/codex тем же GitHub-аккаунтом.  
2. **Час 1** — Напиши мне в Telegram, я добавлю тебя коллаборатором.  
3. **Час 2** — В настройках Codex создай Environment (выбери репо).  
4. **Час 2–4** — Кидай любые скрины рутины и говори: «Сделай скилл по шаблону homework». Агент сам всё напишет, протестирует, пришлёт callback.  
5. **Час 5** — Жми «Create PR». Мержим.  
6. **Час 6–7** — Форкни репо себе, подключи свой Supabase + Vercel. Теперь у тебя **полная автономия** + свой клон системы.

Никаких терминалов.  
Никакого «посмотри в код».  
Только имена файлов и человеческие команды.

Агенты делают end-to-end.  
Ты — просто владелец.

### Твоя домашка (самое важное)

Семиклассник теперь получает решение домашки за 3 минуты.

А **ты** что хочешь автоматизировать первым?

- Разбор почты?  
- Генерация контента?  
- Напоминания админу принести чай?  
- Любая рутина, креатив, админка, эксперименты.

Кидай скриншот → получи идеальный результат.

Говоришь агенту «вырасти новый скилл» — он делает.  
Ты в игре.  
Ты — следующий кибердемон.

---

**Как стартануть прямо сейчас**  
1. Залогинься GitHub-аккаунтом в chatgpt.com/codex  
2. Напиши мне в Telegram  
3. Я добавлю тебя в репо  
4. Открой Codex и скажи агенту: «Покажи мне первый скилл для новичка»

Готов?  

**Что именно ты хочешь автоматизировать первым?**  

Пиши.  
Я жду твой скриншот.  

Кибердемоны не ждут.  
Они создают.  

Включайся. 🔥
---

# НОВАЯ ГЛАВА · ONE SITE PLS — МАТРИЦА ВОЗМОЖНОСТЕЙ И FULL PACKAGE

**Редакция:** 19.12.2026  
**Статус:** актуальная продуктовая модель. Доступность каждого модуля проверяется для конкретной конфигурации crew.

> Разделы выше — исторический промо-текст про CyberVibe Studio и агентный workflow. Они не являются точной спецификацией текущей платформы. Эта глава — актуальная карта продукта. Не обещать клиенту функцию, пока не проверены её маршрут, права, данные, интеграции и готовность именно в его конфигурации.

## 1. Главная идея: Vertical × Platform Modules

oneSitePls — не набор отдельных нишевых сайтов и не «аренда мотоциклов, к которой прикрутили ещё пару страниц». Это общий бизнес-движок с модулями, из которых собирается операционный контур конкретной ниши.

**Vertical отвечает на вопрос «какой бизнес и какой у него процесс?». Module отвечает на вопрос «какую часть процесса умеет закрыть платформа?».**

Обозначения: **● основной** · **○ дополнительный** · **△ специализированный / требует адаптации** · **— не нужен**. Матрица показывает применимость, а не гарантирует одинаковую готовность каждого сценария.

## 2. Матрица вертикалей и модулей

| Возможность / модуль | Прокат | Сервис | Розница / склад | Hospitality | Контент / агентство | Сообщество / лига |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Telegram Mini App + авторизация | ● | ● | ● | ○ | ● | ● |
| Crew, команда, роли и доступы | ● | ● | ● | ● | ● | ● |
| Бренд, тема, палитра, логотип, меню | ● | ● | ● | ● | ● | ● |
| Автоматическая public landing | ● | ● | ● | ● | ● | ● |
| Bespoke landing / отдельная арт-дирекция | ○ | ○ | ○ | ○ | ○ | ○ |
| Каталог объектов / услуг / предложений | ● | ● | ● | ○ | ● | ○ |
| CRM, лиды и очередь обработки | ● | ● | ● | ● | ● | ○ |
| Источник лида / intent attribution | ● | ● | ● | ● | ● | ○ |
| Запись / бронирование / календарь | ● | ● | ○ | ● | ○ | ○ |
| Договоры, документы, подтверждения | ● | ○ | ○ | ○ | ○ | ○ |
| Продажи, корзина, заказ, оплата | ○ | ○ | ● | ○ | ○ | ○ |
| Смета / предложение / согласование работ | ○ | ● | ○ | ○ | ● | — |
| Остатки, складские ячейки, инвентаризация | ○ | ○ | ● | ○ | — | — |
| Синхронизация маркетплейсов | ○ | — | ● | — | — | — |
| Парк, доступность, жизненный цикл объекта | ● | ○ | ● | ○ | — | — |
| Карта, GPS, live locations, маршруты | ● | ○ | ○ | △ | — | ○ |
| Community wall, фото, комментарии, реакции | ○ | ○ | ○ | ● | ● | ● |
| Instagram / Reels embeds в постах | ○ | ○ | ○ | ● | ● | ● |
| Лидерборды, очки, достижения, цели | ○ | ○ | ○ | ○ | ● | ● |
| Parent crew → child crews / факультеты | ○ | ○ | ○ | ○ | ● | ● |
| Задачи, ежедневки, подтверждение выполнения | ○ | ○ | ○ | ○ | ● | ● |
| Смены / команда на смене | ● | ● | ○ | ● | ○ | ○ |
| Комиссии, начисления, зарплаты | ● | ● | ○ | ○ | ○ | ○ |
| Cash ledger / финансовая аналитика | ● | ● | ● | ● | ○ | ○ |
| Аналитика операций и эффективности | ● | ● | ● | ● | ● | ● |
| Telegram-уведомления и доставка файлов | ● | ● | ● | ● | ● | ● |
| Партнёры / субарендаторы / дилеры | ○ | ○ | ○ | ○ | ● | ○ |
| Афиша, новости и события | ○ | ○ | ○ | ● | ● | ● |
| Квиз / диагностика / квалификация клиента | ○ | ● | ● | ○ | ● | ○ |

**Важно:** лидерборд — не одна универсальная таблица. Есть рейтинги активности сообщества, обработки лидов, реальных поездок/MapRiders и общий зачёт parent league. Не смешивать их очки и KPI без явной формулы.

## 3. Карта возможностей платформы

### 3.1. Identity, Telegram и команда

- Telegram Mini App entrypoint и crew-specific deep links через startapp.
- Серверная проверка Telegram initData. Клиентский initDataUnsafe не является доказательством подлинности.
- Привязка Telegram-пользователя к платформенному пользователю.
- Crew membership и роли owner, admin, co-owner, operator и member — в пределах прав конкретного раздела.
- Изоляция данных по crew; управление участниками и приглашениями.
- Bot username и deeplink разрешаются из crew configuration, а не должны быть пришиты к VIP BIKE в UI.
- Telegram delivery через forwarding endpoint, когда прямой доступ к Telegram API недоступен. Доставка зависит от бота, доступности адресата и прав; ошибку нельзя выдавать за успех.

### 3.2. Parent и child crews

- Parent crew — общий штаб, бренд и агрегирующий обзор.
- Child crews — самостоятельные команды со своими участниками, стеной, задачами, настройками и landing.
- Публичная витрина parent может показывать дочерние crews, их бренд, руководителя и canonical landing.
- Dashboard может агрегировать показатели дочерних команд.
- Ownership и полномочия — реальные authorization facts в БД. Публичное поле «директор» не назначает владельца.
- Parent dashboard — специальная capability, а не блок, автоматически появляющийся у каждого crew.
- Передача ownership должна быть явным подтверждённым workflow с аудитом, а не побочным эффектом иерархии.

Живой пример: REELS LEAGUE как parent и UGC / НЕЙРО / МАМА как child faculties.

### 3.3. CRM и лиды

- Приём callback/lead-заявок с landing и рабочих поверхностей.
- Crew-scoped очередь заявок и обработка ответственными.
- Контекст: клиент, комментарии, источник, маршрут, действие и связанная сущность.
- История действий, заметки, задачи, callbacks и статусы.
- Intent attribution: контакты, переходы, checkout, интерес к бронированию и другие поддерживаемые события.
- Очки и leaderboard сотрудников по обработке лидов там, где включён этот сценарий.
- Telegram-уведомления ответственным — best effort; показывать реальный статус доставки.

Для hospitality путь может быть: «гость увидел анонс → спросил о вечере → оставил запрос → менеджер ответил → гость подтвердил визит». CRM не знает о фактическом визите, пока это событие не зарегистрировано.

### 3.4. Каталог, корзина, продажи и склад

- Crew-specific каталог общих сущностей и карточек.
- Разделение типов записей, например товары и услуги, и фильтрация по crew.
- Категории, характеристики/specs, фото, цена и дополнительные поля.
- Корзина / checkout и заявки в подходящих сценариях.
- Продажные сценарии и статусы заказов там, где включены.
- Складские локации/ячейки, количества и операции учёта в WarehouseBot.
- Синхронизация с маркетплейсами только в подключённом и настроенном контуре.
- Конфигураторы и подборщики продукта — специализированные flows, не универсальный конструктор любого бизнеса.

Для бара каталог не обязан быть магазином. Там могут быть афиша, события, запрос брони и гостевые обращения; товарная корзина не нужна, если бар не продаёт товары через неё.

### 3.5. Бронирования, аренда и документы

Rental capability включает:
- парк и карточки техники/объектов;
- календарь/период и проверку доступности в rental flow;
- запрос/создание бронирования и статусы;
- выдачу и возврат, активные и завершённые аренды;
- договоры, документы, шаблоны и доставку файлов;
- оборудование/дополнительные позиции в поддерживаемых сценариях;
- аналитику аренд и операционные списки;
- комиссии и партнёрские доли в настроенных rental-сценариях.

Для других вертикалей процесс может выглядеть как запись на услугу, бронь столика или резерв товара. Но это не означает, что rental-модуль можно просто переименовать в универсальный booking engine без проверки.

### 3.6. Деньги, комиссии и зарплаты

- Crew-scoped cash ledger и финансовые операции.
- Настраиваемые комиссии — процентные или фиксированные там, где поддержаны соответствующие типы операций.
- Планы начисления и расчёт заработка.
- Фактические выплаты и история выплат.
- Разделение «начислено / выплачено» и защита от двойного учёта между регистрами.
- Партнёрская экономика и распределение долей в подходящих сценариях.
- Отчёты и аналитика по crew.

Это операционные инструменты, не банковский процессинг и не обещание автоматической бухгалтерской/налоговой отчётности. Денежные правила клиента требуют настройки и проверки.

### 3.7. Карта и MapRiders

- Live locations участников при разрешённом sharing.
- Режимы видимости, пауза и срок жизни координат в поддерживаемых flows.
- Сессии поездок, точки и история маршрутов.
- Meetup spots и check-ins.
- Просмотр участников и агрегированная карта.
- Лидерборды по поездкам/дистанции и другие метрики MapRiders.
- Realtime обновления и фильтрация устаревших/некорректных пакетов.

Это специализированный модуль, не обязательный для каждой компании. Геолокация требует согласия, понятной цели, приватности и подходящих прав доступа.

### 3.8. Community wall, Instagram и контент

- Crew-scoped лента публикаций.
- Текст, фото и связанные сущности там, где поддержаны.
- Реакции, комментарии, закрепление и модерация.
- Поиск/теги и deep links к публикациям.
- Контекст публикации из некоторых операционных flows.
- Публичные Instagram post/Reel ссылки могут показываться как отложенный официальный embed после действия пользователя.
- Если публикация приватная, удалена или недоступна, остаётся обычная ссылка.
- Платформа считает собственные реакции на стене. Не выдавать их за Instagram likes/views.

### 3.9. Геймификация и parent league

В зависимости от конкретной функции:
- очки за подтверждённые действия;
- персональные и командные рейтинги;
- weekly goals и rolling periods;
- задачи и ежедневки;
- проверка доказательства выполнения;
- уведомления участнику и руководителям после успешного зачёта;
- агрегирование показателей child faculties в parent dashboard.

REELS LEAGUE — пример композиции: факультеты ведут собственные волны и задачи, parent dashboard показывает общую картину. Формула, период и источник каждого показателя должны быть названы.

### 3.10. Брендинг, configurator и public landings

Crew configuration может включать:
- название, slug, описание, логотип и изображения;
- light/dark палитры и визуальные токены;
- шапку, меню, footer, контакты и CTA;
- каталог, категории и публичные карточки;
- capabilities/feature flags и доступные разделы;
- landing sections, порядок, заголовки, тексты, FAQ, process steps, gallery/portfolio;
- публичные дочерние crews и ссылки;
- bot username и deeplink поведение.

Есть два разных класса landing:

1. **Auto landing** — data-driven композиция общего CrewPublicLanding, конфигурации и crew data. Масштабируемая стандартная витрина.
2. **Custom landing** — отдельная вручную арт-директированная страница под бренд/кампанию, как /salavey13, /moto-selection или /technoliga. Она может использовать те же данные, но имеет свой дизайн и маршрут.

Auto landing — не дешёвая копия custom landing. Это стандартный продуктовый слой, который должен приблизиться к custom по визуальному качеству.

**Roadmap визуального усиления auto landings — будущая работа, не заявление о готовности:**
- использовать реальные crew logo, hero, entity/product/service images и галереи из metadata и каталога;
- выразительный editorial hero: атмосферный background + foreground subject;
- art-directed bento/portfolio grids, cinematic rest breaks, чередование плотных и тихих секций;
- реальные сущности и предложения как полноценные визуальные карточки, не только текст;
- хорошие skeleton/empty/fallback states при отсутствии фото;
- проверять image URLs и alt text, не подставлять чужие crew assets;
- адаптировать палитру и контраст к light/dark;
- mobile-first, reduced-motion и быстрый первый экран;
- не выдумывать отзывы, цены, расписание, меню, характеристики и фотографии;
- сравнивать с соответствующим custom landing на desktop/mobile и вести список parity gaps.

### 3.11. Уведомления и доставка

- Telegram bot delivery для сообщений, документов, фото и media groups через поддерживаемый forwarding endpoint.
- Deep links в нужный crew, раздел, публикацию или задачу.
- Уведомления о лидах, статусах, действиях, выполненных задачах и других событиях при включённой логике.
- Предпочтения и типы уведомлений там, где предусмотрены настройками.
- Best-effort и retry не гарантируют, что пользователь увидел сообщение.

## 4. Как собирать Full Package

**Full package — не включить все функции. Это закрыть релевантный путь бизнеса от первого касания до повторного обращения подходящими модулями.**

Для каждой вертикали:
1. **Vertical brief:** кто бизнес, клиент, покупатель/гость, что продаётся и где возникает ценность.
2. **Pain map:** конкретные потери в привлечении, квалификации, продаже/записи, исполнении, оплате и повторных продажах.
3. **Capability matrix:** какие модули закрывают боль; основное, дополнительное, не нужно, требует разработки.
4. **Data model:** сущности и источник правды — услуга, товар, объект аренды, событие, бронь, заказ, клиент, сотрудник.
5. **Customer journey:** landing/ad → diagnostic/lead → CRM → booking/order → delivery/service → payment → feedback/repeat.
6. **Operational journey:** роли, очереди, статусы, уведомления, документы, отчёты и эскалации.
7. **Brand package:** реальные логотипы/фото, палитра, copy, landing sections, CTA и социальные ссылки.
8. **Automation package:** Telegram triggers, reminders, event notifications, digest и cron — после проверки расписания, получателей и отказоустойчивости.
9. **Proof:** демонстрационный сценарий с тестовыми данными, проверенные маршруты и скриншоты; отдельно ограничения и ручные шаги.
10. **Handover:** независимый deployment и владение клиентской инфраструктурой.

## 5. Примеры вертикальных сборок

### Прокат / VIP BIKE
Реальный парк → каталог и фильтры → доступность и бронирование → аренда и документы → выдача/возврат → cash/commissions/salary → rental analytics. Дополнительно: MapRiders, wall, leaderboard, partner/subrenter economics, storage, winter sale.

### Сервис / TECHNOLIGA
Публичная сервисная витрина → услуги и кейсы → диагностика/заявка → CRM/closer queue → оценка/смета → согласование и статусы → документы/отчёт → follow-up. Rental booking и rider map не включать без потребности.

### Hospitality / BIKE CITY
Брендированная landing → афиша/события → гостевое обращение или запрос брони → CRM → подтверждение менеджером → Telegram-напоминание → посещение/обратная связь → повторное приглашение. Не обещать онлайн-оплату, столики, меню или автоматическую посадку, пока workflows и данные не подключены.

### Контент / REELS LEAGUE
Parent league → child faculties → свои команды/стены → задачи/ежедневки → Instagram evidence embeds → подтверждение выполнения → очки и weekly goals → parent dashboard → Telegram-уведомления и onboarding/status.

### Розница / WarehouseBot
Каталог SKU → складские локации и остатки → операции сборки/упаковки → зарплатные единицы/начисления → интеграции маркетплейсов при подключении → отчётность и уведомления.

## 6. Sandbox, fork и независимость клиента

Общий salavey13/carTest — sandbox и reference implementation. Здесь можно экспериментировать, создавать crews, проверять workflows и улучшать общую платформу.

**Целевая модель клиента:**
- собственный fork/repository;
- собственный Supabase project и credentials;
- собственный Vercel project/team/domain;
- собственные users, leads, crews, orders, files, secrets и operational data;
- выбор нужных модулей и branding;
- обновления общей платформы переносятся осознанно через GitHub sync/PR, а не через общую production database.

Fork сам по себе не является магической изоляцией. Перед handover проверить Supabase URL/keys, storage buckets, auth callbacks, Telegram bot/webhook, Vercel env vars, cron jobs, domains, OAuth/third-party integrations, admin accounts, backup/restore и отсутствие sandbox secrets/data в репозитории или seed-файлах.

Не переносить production customer data в демо-копию. Не класть service-role keys, bot tokens или forwarding secrets в Git.

## 7. Как честно продавать матрицу

Не говорить: «У нас есть всё для всех».

Говорить:

> У нас один движок и набор проверенных модулей. Мы разбираем вашу нишу и путь клиента, затем собираем конфигурацию: витрина, CRM, запись/заказ, операционные статусы, команда, деньги, уведомления и аналитика — только то, что действительно нужно вашему бизнесу. Если нужного workflow пока нет, мы отмечаем его как интеграцию или разработку, а не продаём как готовую кнопку.

Показываем не список фич, а то, как конкретные модули убирают конкретные потери бизнеса.

## 8. Definition of Done для vertical full package

- [ ] Подтверждены владелец/контакт и разрешение на бренд/материалы.
- [ ] Собраны реальные боли и customer journey.
- [ ] Матрица Vertical × Modules заполнена; спорные клетки помечены.
- [ ] Для каждого включённого модуля есть маршрут, роль, данные и тест.
- [ ] Нет чужих crew data или hardcoded VIP BIKE branding.
- [ ] Landing использует реальные entity images/logo либо честные placeholders.
- [ ] CTA создаёт ожидаемый lead/booking/order и передаёт source context.
- [ ] Telegram delivery проверена end-to-end, включая failure path.
- [ ] Роли owner/admin/operator/member протестированы.
- [ ] Аналитика не смешивает разные источники метрик.
- [ ] Mobile, light/dark, empty/loading/error states проверены.
- [ ] Клиентский fork и отдельная инфраструктура задокументированы.
- [ ] Ограничения, ручные операции и будущие этапы перечислены.

**Итог:** Full Package = ниша + боли + применимые модули + данные + customer journey + операционный workflow + брендированная витрина + автоматизации + доказанная работа + независимый handover.

## Partner CRM как cockpit развития бизнес-кейсов

`/partner-crm` — внутренний операционный cockpit развития партнёрств и бизнес-кейсов oneSitePls. Это не публичный CRM клиентов и не адресная книга. Он хранит account, проверяемый relationship stage, activity history, tasks/follow-ups и ответственного.

Ключевое архитектурное разделение:
- **Relationship stage** показывает реальное состояние отношений с компанией. Создание лендинга, demo или seed не является контактом и не повышает stage.
- **Full Package progress** показывает выполнение продуктовой работы по методологии `Vertical → pains → capability matrix → data model → customer journey → operational workflow → branded landing → automation → proof → independent handover`.

Delivery progress хранится в `partner_crm_accounts.metadata.full_package.steps` и визуализируется в карточке аккаунта. Допустимые состояния шага: `done`, `in_progress`, `planned`, `blocked`. `done` означает готовый проверенный результат, а не просто созданную задачу или документ.

Partner CRM — общий pipeline для партнёрской команды; он не заменяет операционную CRM самого клиента. На discovery мы фиксируем, какие модули реально нужны конкретной вертикали, и не выдаём существующие rental/warehouse/community возможности за hospitality booking, POS или retention analytics.

Bike City — первый hospitality-кейс с отдельной записью в Partner CRM: `researched` остаётся relationship stage до реального контакта с владельцем/уполномоченным лицом. Пошаговый Full Package progress ведётся отдельно. Роли Djorudjov owner / Pavel admin относятся к платформенному crew и не утверждают юридическое владение баром.

## Hospitality: событие как сущность каталога, билет как бронирование

Для Bike City уточнение discovery: **события должны быть полноценными сущностями каталога franchize**, а не только текстовыми постами на Community Wall. Посетитель должен увидеть карточку события, открыть подробности и оформить место/билет через знакомый платформе reservation/checkout-подобный путь.

### Модель предметной области

Разделять два уровня:

1. **Event (событие)** — описание и публичная карточка: название, описание, постер/медиа, crew, статус публикации, правила участия, возрастные/доступные ограничения при необходимости.
2. **Event occurrence (конкретный сеанс/дата)** — дата и время, timezone, площадка/зона, вместимость, доступное количество мест, статус, правила регистрации. Одно событие может иметь несколько дат/сеансов.

Билет/резерв относится к конкретному occurrence, а не только к общему Event. Это позволяет повторять вечеринки и концерты без дублирования описания события и корректно учитывать вместимость по каждому сеансу.

### Что можно переиспользовать

У платформы уже есть общие элементы каталога, корзины/checkout, order creation, статусы операций, уведомления, Telegram entrypoints и части rental availability/confirmation lifecycle. Поэтому **бронирование билета концептуально близко к аренде**, но это не означает, что текущий rental flow можно подключить к бару без адаптации.

Переиспользовать стоит общие primitives после выделения их от rental-specific поведения:
- выбор сущности/предложения и количества;
- проверка доступности перед подтверждением;
- создание reservation/order с идемпотентным ключом;
- pending → confirmed / cancelled / expired (и paid/refunded, если подключена оплата);
- уведомления гостю и ответственному;
- аудит изменений и безопасная повторная доставка уведомлений;
- capacity decrement/restore при подтверждении/отмене/истечении hold.

### Что не переносить из аренды

Не связывать билет с bike/car, rental dates, договором аренды, водительскими документами, залогом или возвратом техники. Не использовать поля pricePerDay и availabilityStatus как будто это естественная event-модель. Нужны отдельные event/ticket DTO и явные адаптеры к общим checkout/reservation primitives. Для Bike City event fields: `title`, `event_status`, `event_category`, `ticket_price_rub`, `occurrences[]` с `starts_at`, `ends_at`, `timezone`, `capacity`, `booking_enabled`; occurrence-level `ticket_price_rub` может переопределять цену события. `daily_price` не является ценой билета.

### Текущая граница реализации

На момент этой редакции `public.cars` — полиморфное хранилище catalogue entities, несмотря на историческое имя таблицы: `type` задаёт вид сущности, `specs` JSONB — доменные данные. `type='event'` является корректным типом, а не фиктивным bike row. Каталоговый адаптер включает `event` и исключает его из rental availability/review joins. Однако универсальный Ticket/Reservation checkout и capacity lifecycle ещё не подтверждены. Поэтому:
- хранить Event как `public.cars.type='event'`, не маскировать его под bike;
- держать публичные event-поля и occurrences в `specs` JSONB, а транзакционные ticket/reservation записи — в отдельном reservation/order контуре;
- не выдавать существующий rental checkout за готовую продажу билетов;
- спроектировать event/ticket DTO и public-safe catalogue adapter;
- выделить общий reservation lifecycle из rental-specific checkout;
- покрыть capacity race conditions, idempotency, holds, cancellation/expiry и роли оператора тестами;
- после подтверждения требований Bike City решить, нужен ли платёж онлайн, депозит, бесплатная регистрация или ручное подтверждение.

**Продуктовое решение:** события входят в franchize catalogue как отдельный тип доменной сущности; билет/место бронируется через общий reservation pattern. Это целевая архитектура hospitality, а не уже shipped feature.


## Bike City: implementation update (20.12.2026)

- `/franchize/bike-city/landing` now has a bespoke hospitality composition, distinct from the generic public landing renderer.
- The page uses an editorial dark industrial art direction, asymmetrical sections, custom navigation, a full-bleed concept hero, atmosphere/story, event agenda, gallery and contact block.
- Hero is an AI-generated photorealistic concept image; stage and motorcycle SVG artworks are original concept illustrations. All are explicitly labelled as concepts, never as actual venue photography.
- The catalogue read adapter includes `type='event'`; event entities are excluded from rental availability and rental-review joins.
- Event cards render only published events with future occurrences. Empty state is shown when no confirmed event is available.
- The CTA currently opens the existing crew lead intake / Telegram path. It does **not** create a ticket, reserve capacity or take payment. Those require the dedicated reservation adapter and atomic capacity protection.

### Human-first landing design standard

For bespoke landings, optimize for authored identity and truthful content rather than the familiar AI-generated visual pattern:
- Distinctive art direction and real visual hierarchy; avoid interchangeable card grids and over-rounded containers everywhere.
- Avoid gratuitous gradients, glassmorphism, floating blobs, icon confetti, fake metrics, placeholder testimonials and invented social proof.
- Use authentic, vertical-specific copy; real entity/venue photography wherever approved; label generated concepts.
- Use a varied but coherent rhythm: full-bleed hero, editorial story, wide imagery, functional catalogue/events, concise contact close.
- Keep motion purposeful and restrained; honor reduced-motion preferences.
- Mobile-first QA: typography, contrast, touch targets, keyboard focus, image crop, no horizontal overflow, and every CTA tested.
- Never publish unconfirmed menu, hours, prices, event dates, venue photographs, reviews or contact handles.

Bike City remains a researched prospect/demo, not a customer endorsement. The bespoke landing is a product demo until the venue owner approves the brand, imagery and public facts.

 
### Источники для human-first landing QA

- Honter Studio (2026-10-29): https://www.honterstudio.com/insights/make-website-look-less-ai-generated — проверка generic hero, типографики, контраста, карт, текста и подлинности proof.
- DeLaParra Services Frontend Design (Apache-2.0): https://delaparra-services.nl/skills/frontend-design.pdf — контекст предмета, визуальная иерархия, намеренная типографика и движение.
- Refero Design Anti-AI-Slop Guide: https://github.com/referodesign/refero_skill/blob/master/skills/refero-design/references/anti-ai-slop.md — не использовать карточки и декоративные паттерны без функциональной причины; сохранять роль важных изображений.

Эти источники — эвристики, не жёсткие запреты: тёмный индустриальный дизайн и выразительная типографика оправданы Bike City, если это осознанная брендовая система, а не генераторный дефолт.


### Bike City event booking: shared rentals candidate, not drop-in reuse

Production audit confirms that `public.rentals.vehicle_id` references `public.cars(id)`, the row carries common status/payment/date/total-cost/metadata fields, and `crew_id` can be derived from the linked catalogue item. Equipment already uses this shared table with `metadata.item_type='equipment'`. Therefore an event reservation may use `metadata.item_type='event'` and point `vehicle_id` to a `cars.type='event'` row.

Do **not** call the current bike `createBooking` directly: it creates a `car_rental` invoice, computes a 10% interest/deposit, sends vehicle-specific messages, and the completion trigger writes `income_rental` / category «Аренда» / `rental_hourly` commission. Deposit-return and vehicle-return/odometer flows are also bike-specific. Rental dashboards and lifecycle notifications need explicit event exclusions/branches.

Preferred implementation: event-specific booking adapter + atomic DB capacity lock + idempotency + event payment/webhook discriminator + ticket-specific ledger category/commission + event cancellation/expiry/check-in. Reuse the shared `rentals` row only after auditing all downstream consumers; otherwise use a dedicated `event_reservations` table while reusing payment/notification primitives. This is not implemented yet.


The catalogue admin form now exposes `type='event'` and uses the existing JSONB Specs editor for `title`, `event_status`, `event_category`, `ticket_price_rub`, and `occurrences[]`. New events default to draft; publishing requires a future, timezone-aware occurrence. Event rows always store `daily_price=0`; random stock imagery and `booking_enabled=true` are blocked until approved media and ticket checkout exist.


Event publishing is validated both client-side and in `/api/cars`: published events need at least one future occurrence with ISO-8601 offset + valid timezone; ticket price/capacity must be non-negative; `booking_enabled=true` is rejected until the event reservation adapter exists.


Event authoring is crew-scoped. The generic legacy admin/streamer form does not offer the event type without a crew context; the public event agenda is currently implemented in Bike City's bespoke landing. Enable the type in another vertical only after its landing has a verified event section.

The `/api/cars` endpoint rejects event rows without a `crew_id`; events are crew-owned catalogue entities, not global orphan inventory.


## SLY13 flagship visual asset set (20.12.2026)

The `/salavey13` landing is the product/creator flagship, not a Bike City clone. Keep its cyan/graphite identity, founder voice, actual product UI captures and crew case studies. The new generated concept imagery is only atmospheric art direction:

- `carpix/salavey13/studio.webp` — hero atmosphere / maker studio.
- `carpix/salavey13/design.webp` — creative direction visual pause.
- `carpix/salavey13/platform.webp` — platform infrastructure visual pause.
- `carpix/salavey13/workbench.webp` — final CTA atmosphere.

Generated imagery must never be presented as an actual office, real infrastructure, product UI or customer proof. Keep screenshots and real crew/product imagery as the evidence layer. Upload with `scripts/upload-salavey13-assets.mjs`; use the same local server-only Supabase credential handling as the Bike City uploader. The images are optimized WebP and served from the public `carpix` bucket. The ZIP is a handoff artifact; do not commit generated binaries into the application repository.

Human-first art direction: preserve a distinct identity per vertical; use imagery to create pacing and context rather than filling every section with generic cards; avoid fabricated dashboards, metrics, testimonials and client logos; use actual product captures where making capability claims; maintain contrast, readable overlays, responsive crops, reduced-motion and useful image alt text.


## Technoliga bespoke landing visual refresh (20.12.2026)

The canonical public route remains `/technoliga`; service catalogue remains `/franchize/technoliga`. This is a surgical redesign within the existing burgundy/graphite identity, not a rebrand.

- New hero and three alpha-feathered floating WebP assets live under `carpix/technoliga/landing/`.
- Hero is a generated concept image, not a photo of Technoliga's actual premises or equipment.
- Floating images are decorative composition layers only; they must never imply measured product outcomes, customer cases, or real test equipment.
- The hero social-preview metadata uses the same hero asset.
- The mobile section menu exposes all major anchors; decorative floating images are hidden on small screens.
- The process section uses an open numbered sequence rather than four identical cards; source references are an editorial bibliography rather than a three-card feature grid.
- Existing technical claims guardrails, research links, lead modal, CRM path, service catalogue, and legal copy remain intact.

Project-local humanization skill: `.agents/skills/avoid-ai-design/SKILL.md`. It adapts the workflow of [funboy322/avoid-ai-design](https://github.com/funboy322/avoid-ai-design), checked 2026-12-20. Its core rule: audit the actual product and existing design system first; remove generic defaults structurally; derive the visual direction from the vertical; preserve behavior, truth, accessibility and responsive quality; render and re-scan after edits.

The Technoliga art direction is documented in `docs/crewDocs/TECHNOLIGA_DESIGN.md`. Do not copy Bike City's red/black rock-bar identity or SLY13's creator-studio imagery into Technoliga. Different verticals need distinct visual languages.

## Event reservation architecture — production audit update (20.12.2026)

The catalogue model is confirmed: `public.cars` is the shared polymorphic catalogue table; `type` selects the entity kind and `specs` stores type-specific JSONB. `type='event'` is a first-class catalogue entity, not a vehicle subtype. The crew-scoped `CarSubmissionForm` already supports event authoring; `lib/event-catalog-validation.ts` validates event status, timezone-aware occurrences, non-negative capacity/price, future occurrence for publication, and rejects `booking_enabled=true` until checkout exists.

The legacy `public.events` table is an operational event/audit log linked to `rental_id`, not the public event catalogue. Do not confuse the two.

### Why ticket reservations must not be inserted into rentals blindly

Production schema confirms `rentals.vehicle_id -> cars.id` and a crew-derivation trigger. However, `rentals` has bike lifecycle side effects:
- completing a row triggers automatic deposit-return logic;
- completing a row creates `income_rental` and a `rental_hourly` commission;
- cancellation/completion can create deposit ledger entries;
- existing server actions, notifications, dashboards, contracts, photos, odometer and return flows assume a vehicle.

Therefore `public.rentals` is technically capable of pointing to an event catalogue row, but it is **not a safe drop-in ticket reservation store**. Do not create event bookings there until every trigger and downstream consumer has an explicit item-type branch and regression coverage.

### Recommended first implementation

Use `public.cars(type='event')` for the event entity and a dedicated `public.event_reservations` transaction table for ticket/seat reservations. Reuse shared platform primitives (crew authorization, customer identity, Telegram notifications, payment provider integration, ledger interfaces) through an event adapter, not vehicle semantics.

Minimum reservation contract:
- `event_id` FK to `cars.id`, `crew_id`, stable `occurrence_id` (not an array index), `user_id`, ticket quantity and frozen unit/total price;
- lifecycle states: `pending_payment`, `confirmed`, `cancelled`, `expired`, `refunded`, `checked_in` (with allowed transitions enforced server-side);
- payment state/provider/reference stored separately from reservation state;
- unique idempotency key scoped to crew/user; webhook event IDs deduplicated;
- atomic capacity protection in one database transaction (lock a normalized occurrence/capacity row, count active holds and confirmed tickets, reject oversell);
- hold expiry and cleanup; cancellation/refund policy; check-in token with single-use/duplicate scan protection;
- ticket-specific ledger category and optional `ticket_sales` commission rule; never `income_rental`, rental deposits or `rental_hourly` by accident;
- RLS and server-side Telegram `initData` validation; service-role access stays server-only.

Because occurrences currently live in `specs.occurrences[]`, the implementation should first normalize occurrence identity/capacity into a small occurrence table (or equivalent transactional capacity rows) while retaining `cars` as the canonical catalogue entity. Updating a JSONB array under concurrent checkouts is not a safe capacity lock by itself.

### Current Bike City truth

- Event catalogue authoring and validation exist; the bespoke Bike City landing can display published future events.
- No actual Bike City event row currently exists in production; do not invent an event/date or show a fake ticket CTA.
- Ticket checkout, capacity lock, payment, refunds and check-in are not shipped.
- Bike City remains a researched/demo prospect; venue owner approval and real venue content are outstanding.
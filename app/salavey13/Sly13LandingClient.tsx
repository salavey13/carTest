"use client";

// /app/salavey13/Sly13LandingClient.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Клиентская часть витрины SLY13 (task 136; 2026-10-25 — messaging overhaul;
// task167 2026-10-30 — маршрут канонизирован на /salavey13, слит контент
// случайно созданного /public/salavey13.html: секция «07 · автор» с карточками
// разработчика и боевого экипажа, полоса «как проходит работа» в услугах,
// контакты (email, бот, площадка) в футере; сам статичный файл удалён).
// Палитра приходит с RSC-страницы (с фолбэком), всё остальное — здесь:
// собственные nav+footer (chrome подавлен через THEME_CONFIG.sly13),
// bento-сетки, framer-motion reveal-ы, счётчики, параллакс фонов,
// spotlight-карточки, marquee, зерно.
//
// 2026-10-25 (boss): «ditch 'stats of vip-bike' ... these numbers were not
// actually intended for publication ... generalize 'the message' — focus on
// variety of supported/tested features of my platform». Весь контент
// переведён на публичное промо платформы (Каталог → CRM, PDF босса):
//
// task175 2026-11-11 (boss: «apply lessons, but properly»): 10 уроков промо
// Businesses in ChatGPT вшиты с ПОПРАВКОЙ на реальную архитектуру:
//   · headline = possession + place: свой бизнес, место — твоя витрина и
//     репозиторий, НЕ чужой чат (бот — клерк /doc, НЕ client-facing agent);
//   · заголовки секций начинаются с глагола владельца (Залей / Считай /
//     Запускай / Выбери / Посмотри / Проверь);
//   · воронка получает имя «интерес → бронь → договор»;
//   · онбординг сжат до 3 шагов: Подключил → Проверил → Опубликовал;
//   · единый CTA «Подключить экипаж» ×3 (герой, FAQ, финал);
//   · radical honesty: «не гарантирует броней — гарантирует, что бронь
//     дойдёт до договора»;
//   · eligibility-scarcity: «первый прокат катает сезон 2026»;
//   · FAQ = возражения, убитые заранее (новая секция 08);
//   · «sell being seen»: аналитика как «ты видишь, как тебя находят»;
//   · секция 04 разложена по ролям: витрина продаёт · бот ведёт бумаги ·
//     агент строит и деплоит (Supabase/Vercel/GH) — страница = воронка.
//   · 6 контуров (витрина / лиды / аренда / деньги / команда / аналитика);
//   · онбординг в 3 шага (task175), freemium FREE/PRO;
//   · двойная книга денег и зеркало выплат — без приватных цифр;
//   · «один движок — любой бизнес»: вертикали от байков до катеров,
//     moto-selection как живой пример услуг без аренды (+ deep links);
//   · AI-воркер в каждом экипаже (лендинги и настройки — фразой в чате,
//     «не бот для CRM — CRM для бота»).
//
// task225 2026-11-28 (boss: base44.com — DNA спонсорского скрипта
// «spreadsheet → platform»): hero-абзац «опиши своими словами → всё
// встроено → не прототип → ты и так знаешь, как должно работать»,
// панч про таблицу в акт 06 (лид-абзац с accent-границей), FAQ №6
// «мне хватает Google-таблицы». Дословного копирования нет —
// структура аргументации адаптирована под франшизу.

// task196 2026-11-21, reframed 2026-11-29: секция «06 · метод» сравнивает
// длинный цикл «бриф → макет → живая страница в конце» с формой, которая
// отдаёт витрину за вечер. Без названий студий и без чужих прайсов —
// страницу читает и заказчик проката, и веб-студия.
//
// task197 2026-11-21 (boss: №15 лид-листа — Motoclub, франшиза эндуро с
// сайтом от той же студии, motoclub-buisness.ru): секция «08 · франшиза» —
// стадии запуска филиала на платформе (4 этапа за вечер) и левелы масштаба
// (точка / сеть городов / федеральная) по 0 ₽ против пайков LOW/BASE/PRO
// 3–5 млн ₽; автор → 09, FAQ → 10, NAV + «Франшиза».
//
// task199 2026-11-21 (boss: rubitime.ru — сосед по рынку, сервис онлайн-записи
// + CRM; «копируем их объяснения, не текст»). Дельта подсветки — у них явные,
// у нас молчаливые фишки, framing «функция → деньги» (их урок из статей
// «Как выбрать программу для учёта клиентов» и «Мобильная CRM: функции»):
//   · напоминания клиенту и предоплата при брони → меньше неявок и простоя
//     техники (неявка = слот, который не продал никто);
//   · клиентская база как актив: карточка райдера с историей + возврат
//     прошлых клиентов акцией через бота (повторная аренда = дешёвый лид);
//   · QR на технике = офлайн-точка продаж (скан → каталог с бронью) —
//     наш deep-link, у Rubitime его нет;
//   · перенос базы из тетрадки/Excel → новый FAQ-ответ (возражение убито
//     заранее, урок task175).
// Вплетено стрипом «функция → деньги» в акт 02 (не новая секция — нумерацию
// актов 01–10 не ломаем) и пятым вопросом в FAQ. Дословного копирования нет.

// Приватные цифры сезона vip-bike со страницы сняты (полный список запрещённых
// строк пинит спека task138). «Crank it to 13» — тренды-2026 остаются:
// kinetic display type (solid/outline/gradient), bento, scroll-parallax
// picture backgrounds, spotlight hover, JetBrains Mono, grain, marquee,
// reduced-motion.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { MotionConfig, AnimatePresence, motion, useScroll, useTransform, useInView, animate } from "framer-motion";
import { ChevronDown, ChevronRight } from "lucide-react";
import { FaTelegramPlane } from "react-icons/fa";
import { GatePainBand, GateChecklistBand, GateQualificationBand, type GateLevel } from "./Salavey13QualificationGate";
import PartnerLogoGrid from "@/components/landing/PartnerLogoGrid";
import { GhostWordmark } from "@/components/landings/GhostWordmark";
import { TOUR_FEATURES } from "@/components/roman-gift/tourFeatures";

const CASE_STUDY_SCREENS = [
  {
    key: "storefront",
    label: "Клиентская витрина",
    description: "Каталог, карточки техники и первый шаг к заявке.",
  },
  {
    key: "configurator",
    label: "Конфигуратор",
    description: "Выбор комплектации и живой предпросмотр продукта.",
  },
  {
    key: "cart",
    label: "Корзина и оформление",
    description: "Собранный заказ перед переходом к сделке.",
  },
  {
    key: "profile",
    label: "Кабинет райдера",
    description: "Брони, договоры, статусы и QR-доступы после оформления.",
  },
  {
    key: "bikes",
    label: "Операционный мотопарк",
    description: "История техники: аренды, сервис, выручка и пробег.",
  },
  {
    key: "sales",
    label: "Витрина продаж",
    description: "Отдельный путь от карточки техники до сделки.",
  },
  {
    key: "season_stats",
    label: "Аналитика сезона",
    description: "Сводная картина аренды, продаж и финансов экипажа.",
  },
  {
    key: "contacts",
    label: "Контакты и шоурум",
    description: "Публичные каналы связи и информация о точке.",
  },
] as const;

type Palette = {
  bgBase: string;
  bgCard: string;
  accentMain: string;
  accentMainHover: string;
  textPrimary: string;
  textSecondary: string;
  borderSoft: string;
};

// ── Данные витрины (публичное промо платформы — «Каталог → CRM») ────────────
const SB = "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix";
const IMG = {
  hero: `${SB}/46f34997-2589-4ae7-9082-a374f19419a6-c899f118-1692-45b9-b6ef-d1066a607426.jpg`,
  money: `${SB}/ducati-1199-panigale-2012/image_1.jpg`,
  ai: `${SB}/ural-bobber/image_1.jpg`,
  cta: `${SB}/suzuki-vzr1800-boulevard-2006/image_1.jpg`,
  motoHero: "https://static.tildacdn.com/tild3739-3737-4761-a335-353163363963/harley-davidson-ride.jpg",
  // full-screen «передышки» (boss 2026-10-27: «wall of text — we need full
  // screen rest picture sections») — та же студийная electro-серия с неоном,
  // что у актов 02/04: золото ведёт в «деньги», аэро с cyan-трубой — в AI.
  restGold: `${SB}/ducati-panigale-s-electro-gold/image_1.jpg`,
  restAero: `${SB}/ducati-panigale-s-electro-black-aero/image_1.jpg`,
};

// Telegram Mini App deep links (boss 2026-10-25): партнёрский блок ведёт в
// зимнее хранение и каталог услуг moto-selection через startapp-параметры.
// Роутер — hooks/use-start-param-target.ts (storage_<slug> / crew_<slug>),
// грамматика покрыта startapp-routing-regression.spec.ts.
const TG_APP_BASE = "https://t.me/oneBikePlsBot/app?startapp=";
const MS_TG_STORAGE = `${TG_APP_BASE}storage_moto-selection`;
const MS_TG_CATALOG = `${TG_APP_BASE}crew_moto-selection`;
const MS_WEB_CATALOG = "/franchize/moto-selection?mode=service";

// Шесть контуров платформы — «Всё, что нужно арендному бизнесу, в одном
// контуре» (промо PDF, раздел ПРОДУКТ · ОБЗОР).
const CONTOURS = [
  {
    id: "vitrina",
    title: "Витрина под своим именем",
    text: "/franchize/<slug>: каталог с тарифами от часа до месяца, корзина, промокоды, отзывы.",
  },
  {
    id: "lidy",
    title: "Лиды и Авито",
    text: "Заявки с сайта, коллбэк-форм и Авито — в одной очереди оператора, с источником и историей.",
  },
  {
    id: "arenda",
    title: "Аренда и документы",
    text: "Договоры, залоги (наличные или СТС), чек-листы выдачи и приёмки — жизненный цикл целиком.",
  },
  {
    id: "dengi",
    title: "Деньги",
    text: "Кошелёк владельца, двойная книга, автоматические зарплатные расчёты.",
  },
  {
    id: "komanda",
    title: "Команда и роли",
    text: "owner / admin / оператор: каждый видит только своё. Рейтинг, ачивки, лидерборд.",
  },
  {
    id: "analitika",
    title: "Аналитика",
    // task175 (урок №9 OpenAI «sell being seen»): аналитика продаётся не как
    // «у нас есть цифры», а как чувство «тебя замечают».
    text: "Ты видишь, как тебя находят: воронка лидов, скорость ответов, выгрузки CSV — цифры, а не ощущения.",
  },
];

// task175 (урок №8 OpenAI: FAQ = возражения, убитые заранее). Пять
// вопросов-страха до разговора. Честные ответы, включая роль бота (/doc —
// клерк, не продавец) и агента (строит и деплоит, владение у владельца).
const FAQ = [
  {
    q: "Нужен программист?",
    a: "Нет. Каталог, палитра, тарифы и меню — из админки, без кода. Понадобится новая фича — её напишет ИИ-агент, а не штат.",
  },
  {
    q: "У меня один байк — рано?",
    a: "Начни с одного: система не зависит от размера. Витрина, договор и сверка работают и для одной единицы техники.",
  },
  {
    q: "Кто ведёт документы?",
    a: "Бот-клерк: договор, залог, напоминания и QR-выдача — плюс сводка за день в 21:00. Канцелярия закрыта без тетрадки.",
  },
  {
    q: "А если что-то сломается?",
    a: "Бизнес живёт в твоём репозитории: агент деплоит и чинит, правки видны в истории. Деньги считает двойная книга — сверка до копейки.",
  },
  {
    q: "Весь прокат в тетрадке и Excel — переезд будет болезненным?",
    a: "Перенос входит в запуск: каталог — из твоей таблицы, постоянные клиенты — в карточки райдеров. Дальше история ведётся сама, и к новому сезону бот вернёт прошлых клиентов акцией. Тетрадка уходит в архив — база остаётся твоей.",
  },
  // task225: FAQ по скрипту Base44 — таблица как способ думать, который
  // ломается о ручное обновление (та же боль, та же развязка).
  {
    q: "Мне хватает Google-таблицы. Зачем платформа?",
    a: "Таблица — отличный способ продумать бизнес. Проблемы начинаются, когда её приходится обновлять руками каждую пятницу, чтобы трое других могли сделать свою работу: ценник разъехался с витриной, брони в чатах, касса в столбике «прочее». Здесь ты описываешь прокат своими словами — и получаешь работающую систему: каталог с оплатой, договоры, кассу и напоминания. Не прототип, чтобы «посмотреть», а то, по чему работает живой бизнес. Ты и так знаешь, как он устроен, — платформа это строит.",
  },
];

// task175: онбординг по формуле OpenAI — 3 шага, средний = контроль,
// последний = превью. Глаголы прошедшего времени: «уже сделал» читается
// быстрее, чем «сделай» (урок №4 их страницы).
const ONBOARDING = [
  { n: 1, title: "Подключил", text: "экипаж, палитра, контакты и каталог — из админки, без кода" },
  { n: 2, title: "Проверил", text: "договоры, залоги, роли и двойная книга денег — до первой сделки" },
  { n: 3, title: "Опубликовал", text: "витрина принимает заказы и оплату: интерес → бронь → договор" },
];

// «Один движок — любой бизнес» (промо PDF, ТЕХНОЛОГИИ): вертикали мультиарендности.
const VERTICALS = [
  "Байки и мото",
  "Авто",
  "Квадроциклы",
  "Велосипеды",
  "Снаряжение",
  "Инструмент",
  "Катера и water-техника",
  "Сервисы и работы",
  "Бары, рок-клубы и локальные площадки",
];

// AI-воркер: демо-команды боту (промо PDF, ГЛАВНОЕ · АРХИТЕКТУРА).
const AI_DEMOS = [
  { cmd: "добавь в каталог U7 Pro — 249 000 ₽, три штуки", ack: "+ модель в каталоге · 3 ед." },
  { cmd: "сдай Skyline Пете с пятницы по воскресенье", ack: "аренда #482 создана" },
  { cmd: "подними цену на Kugoo до 900 ₽ в сутки", ack: "тариф обновлён" },
  { cmd: "добавь в карточку клиента поле «залог»", ack: "витрина расширена · без кода" },
];

// Услуги sly13 — обложки из каталога экипажа (public.cars type=service,
// task 135 присвоил image_1_4x3.jpg каждому). Цены/тексты — из сид-дока.
const SERVICES = [
  {
    id: "sly13-setup-001",
    title: "Запуск экипажа «Базовый»",
    price: "25 000 ₽",
    text: "Полный запуск витрины: брендинг, каталог, корзина, админка, Telegram-бот. Два дня работы.",
    tag: "установка",
  },
  {
    id: "sly13-setup-002",
    title: "Запуск экипажа «Под ключ»",
    price: "60 000 ₽",
    text: "Всё из «Базового» + аналитика, документооборот, обучение двух админов, неделя сопровождения.",
    tag: "установка",
  },
  {
    id: "sly13-vibe-001",
    title: "Vibe-сессия «Аудит»",
    price: "5 000 ₽",
    text: "Разбор текущих процессов бизнеса. Онлайн 1,5 часа: план цифровизации и первые шаги, готовый roadmap.",
    tag: "консультация",
  },
  {
    id: "sly13-vibe-002",
    title: "Vibe-сессия «Проектирование»",
    price: "7 000 ₽",
    text: "Проектируем структуру экипажа: каталог, роли, процессы, документы. Онлайн 2 часа.",
    tag: "консультация",
  },
  {
    id: "sly13-edu-001",
    title: "Обучение админа (1 час)",
    price: "3 000 ₽",
    text: "Индивидуально: товары, заказы, аналитика, пользователи — под ваш экипаж.",
    tag: "обучение",
  },
  {
    id: "sly13-edu-002",
    title: "Обучение админа (5 часов)",
    price: "12 000 ₽",
    text: "Полный курс админа экипажа пакетом — от каталога до кассовой книги и сверки.",
    tag: "обучение",
  },
  {
    id: "sly13-mnt-001",
    title: "Сопровождение (месяц)",
    price: "15 000 ₽",
    text: "Апдейты, новые фичи, помощь админу, Telegram-саппорт в рабочее время.",
    tag: "поддержка",
  },
];

// task167 (2026-10-30): контент, слитый из случайно созданного
// /public/salavey13.html (статичный лендинг 2026-10-22, версия 20261022a).
// Правила слияния от босса: полезное — в реальный лендинг, стены текста — нет,
// ссылки на витрины экипажей ведут на канонический origin (rental-реплой
// живёт на subdomain — в React-лендинге это относительные ссылки), форму
// заявки НЕ переносим (на витрине уже есть FeedbackModal → CRM+Telegram).
// Приватные цифры сезона из статичного HTML (аренды/ДКП/оборот кассы/аудит
// октября) НЕ слиты — запрещены боссом 2026-10-25, пинит task138; карточка
// экипажа рассказывает КАК экипаж работает на платформе, а не сколько
// заработал. Фото карточки — флагман каталога vip-bike из carpix
// (http 200 проверен при слиянии).
const AUTHOR_IMG = `${SB}/sequence-zero/image_1.jpg`;

// «Как проходит работа» (из статичного HTML, секция 05 · Процесс) —
// уложена в компактную полосу внутри услуг, чтобы не раздувать страницу.
const PROCESS = [
  { n: "01", title: "Заявка", text: "Напишите в Telegram: бизнес, задача, сроки." },
  { n: "02", title: "Бриф", text: "Созваниваемся — фиксируем каталог, процессы и бюджет." },
  { n: "03", title: "Запуск", text: "Брендинг, каталог, корзина, админка, бот — от двух дней." },
  { n: "04", title: "Рост", text: "Обучение админов, новые фичи, сверка денег — софт растёт вместе с прокатом." },
];

// task196, reframed 2026-11-29: две колонки цикла. Слева — обычный путь
// до живой страницы, без чужого прайса. Справа — форма /franchize/create.
// Вкус и договор остаются у студии, узкое место — срок до страницы,
// по которой уже можно кликать.
const OLD_METHOD = [
  { n: "01", title: "Бриф", text: "Задача, конкуренты, объём. Фиксируем, что клиенту реально нужно." },
  { n: "02", title: "Концепция", text: "Визуальный язык и структура. Здесь решает вкус, не скорость." },
  { n: "03", title: "Сборка", text: "Вёрстка, CMS, каталог, формы. Обычно именно этот шаг растягивает срок." },
  { n: "04", title: "Наполнение", text: "Тексты, фото, товары. Чем раньше есть живая страница, тем точнее правки." },
  { n: "05", title: "Запуск", text: "Проверка, хостинг, договор. Клиент получает сайт, а не папку с макетами." },
];
const NEW_METHOD = [
  { n: "01", title: "Форма", text: "franchize/create: название, слоган, контакты, каталог." },
  { n: "02", title: "Сборка", text: "Бот поднимает витрину: лого, описание, каталог, CRM — без кода." },
  { n: "03", title: "Публикация", text: "Вечером ссылка живая: каталог, корзина, договоры, бот-клерк." },
];

// task226: DNA base44 (website-builder/ecommerce/online-store) — «Your store
// comes with everything included» (Hosting handled for you / Secure from the
// first visit / Your address, then your own domain) и «Bring shoppers to your
// store across channels». Переведено в продуктовую ДНК SLY13: витрина без
// отдельных счетов за хостинг/бэкенд + клиенты уже там, где живёт прокат
// (Авито, Telegram, витрина). Два блока одной секции после «метода».
const INCLUDED = [
  { title: "Хостинг и SSL", text: "Сайт живёт на платформе, https с первого визита — не «перенесём после оплаты»." },
  { title: "Свой адрес", text: "Сначала страница на платформе, потом свой домен — как у vip-bike.ru." },
  { title: "База данных", text: "С историей и бэкапами, а не эксель в мессенджере, который врёт после первой смены." },
  { title: "Вход и роли", text: "Оператор, админ, механик — у каждого своё окно и свой доступ." },
  { title: "Бот-клерк", text: "Telegram-бот бронирует, принимает залог и напоминает о возврате — 24/7." },
  { title: "Двойная книга", text: "Касса отделена от личного, каждая операция — с датой, автором и фото." },
];
const CHANNELS = [
  { title: "Авито", text: "Заявки с двух аккаунтов падают в одно окно оператора — без копипасты." },
  { title: "Telegram", text: "Бот-клерк отвечает и бронирует прямо в чате, где клиент и живёт." },
  { title: "Витрина", text: "Каталог с корзиной и оплатой. Одна ссылка — на визитку, в сторис, в QR." },
];

// task197: секция «франшиза» — против франшиз-продавцов (кейс №15 из
// лид-листа: Motoclub, motoclub-buisness.ru — сайт франшизы от той же
// студии): пайки LOW/BASE/PRO до 3 / от 3,5 / от 5 млн ₽, окупаемость
// 12–18 мес, этапы «договор → смета → помещение → запуск». Наш ответ:
// цифровые стадии запуска филиала за вечер и левелы масштаба по 0 ₽.
// Экипаж на платформе = филиал франшизы.
const FRANCHIZE_STAGES = [
  { n: "01", title: "Форма", text: "franchize/create: название, слоган, контакты, палитра бренда." },
  { n: "02", title: "Бренд и каталог", text: "Лого, описание, позиции каталога — без дизайнера и вёрстки." },
  { n: "03", title: "Процессы", text: "Заказы и бронь, договоры с залогами, бот-клерк, двойная книга денег." },
  { n: "04", title: "Запуск", text: "Вечером ссылка живая. Поддержка — фразой в чат, а не тикетом." },
];
const FRANCHIZE_LEVELS = [
  {
    name: "Одна точка",
    text: "Своя витрина с каталогом, заказами и бот-клерком — вас находят в поиске, а не в ленте Авито.",
    price: "0 ₽",
    ref: "паёк «LOW» у франшиз-продавцов — до 3 000 000 ₽",
  },
  {
    name: "Сеть городов",
    text: "Несколько экипажей на одной платформе: свой бренд и каталог в каждом, деньги, договоры и стандарты — общие.",
    price: "0 ₽",
    ref: "паёк «BASE» — от 3 500 000 ₽",
  },
  {
    name: "Федеральная сеть",
    text: "Мультиарендность из коробки: панель сети, аналитика и регламенты для всех точек сразу.",
    price: "0 ₽",
    ref: "паёк «PRO» — от 5 000 000 ₽",
  },
];
const FRANCHIZE_INCLUDES = [
  "витрина под бренд",
  "каталог 24/7",
  "заказы и бронь",
  "договоры и залоги",
  "бот-клерк",
  "двойная книга денег",
  "панель сети",
  "аналитика",
];

// Стек разработчика (карточка «автор»).
const STACK_CHIPS = ["TypeScript", "React", "Next.js", "Supabase / PostgreSQL", "REST API", "Telegram Mini App", "GitHub", "AI-assisted development"];

// 2026-11-29: блок «студиям» внутри «автор». Не замена брифа и дизайна —
// сборка и доработка, которую студия может отдать в производство.
const STUDIO_OFFER = [
  { title: "Лендинг и визитка", text: "Один экран с задачей и текстом. Копирайт пишу сам, не жду отдельного человека." },
  { title: "Каталог и магазин", text: "Карточки, заявка или корзина. Наполнение можно отдать клиенту, когда каркас уже живой." },
  { title: "Бот и Mini App", text: "Telegram, где клиент уже сидит: каталог, заявка, напоминание — рядом с сайтом, не вместо него." },
  { title: "Чужой код", text: "Читаю то, что уже стоит. Новый стек, включая MODX Revolution, разбираю на тестовом — не на боевом сайте." },
];

// task 141: href — куда ведёт карточка (лендинг, если он есть, иначе
// каталог экипажа /franchize/{slug}; djorudjov теперь настоящий экипаж
// в БД — мёртвой ссылки больше нет). Используется в компактном списке
// «Живые бизнес-кейсы» секции «Сценарии» (ниже по странице); лого-витрина
// партнёров рендерится из PARTNER_LOGOS выше.
const PIPELINE_CREWS = [
  { slug: "georg-electro", href: "/georg-electro", label: "georg-electro", note: "электрик электробайков — диагностика, контроллеры, свет" },
  { slug: "nn-mototeh-nn", href: "/mototehnn", label: "nn-mototeh-nn · МотоТех НН", note: "мотосалон — техника, запчасти, мотосервис, хранение, эвакуация" },
  { slug: "djorudjov", href: "/leorus", label: "djorudjov · LEORUS", note: "ивент-агентство — фестивали, DJ и шоу, видео, корпоративы" },
  { slug: "vip-bike", href: "/vipbikerental", label: "VIP BIKE Rental", note: "аренда электромото — каталог, бронь, договоры и парк" },
  { slug: "bike-city", href: "/franchize/bike-city/landing", label: "Bike City", note: "рок-бар — афиша, события, обращения гостей и повторные визиты" },
];

// task 141→144: витрина пайплайна рендерится сквозным компонентом
// PartnerLogoGrid (босс 2026-10-27: только логотипы, название на
// hover/долгом тапе). djorudjov — реальный экипаж в БД, его витрина —
// лендинг /leorus.
// Task 148: у nn-mototeh-nn появилась собственная витрина /mototehnn —
// экипаж переехал из «пайплайна без лого» в лого-сетку (5/5: каждая
// витрина ссылается на каждую).
const PARTNER_LOGOS = [
  {
    href: "/moto-selection",
    title: "Moto.Selection",
    tagline: "мотосервис — обучение, подбор мото, ТО, детейлинг, хранение 24/7",
    logoSrc: "https://static.tildacdn.com/tild6335-3266-4164-b461-363834666561/__.png",
    logoAlt: "Moto.Selection",
    backing: "#f2efea",
    lightBacking: true,
  },
  {
    href: "/georg-electro",
    title: "georg-electro",
    tagline: "электрик электробайков — диагностика, контроллеры, свет",
    logoSrc: "/logos/georg-electro-logo.png",
    logoAlt: "Georg.Electro",
    backing: "#140f06",
  },
  {
    href: "/leorus",
    title: "LEORUS · djorudjov",
    tagline: "ивент-агентство — фестивали, DJ и шоу, видео, корпоративы",
    logoSrc: "/logos/leorus-logo.png",
    logoAlt: "LEORUS",
    backing: "#0A0612",
  },
  {
    href: "/vipbikerental",
    title: "VIP BIKE Rental",
    tagline: "аренда электромото — флагман платформы",
    logoSrc: "/leorus/partner-vipbike.png",
    logoAlt: "VIP BIKE ELECTRO",
    backing: "#050508",
  },
  {
    href: "/mototehnn",
    title: "МотоТех НН",
    tagline: "мотосалон — техника, 10 000+ запчастей, мотосервис, хранение и эвакуация",
    logoSrc: "/logos/mototehnn-logo.png",
    logoAlt: "МотоТех НН",
    backing: "#e8edf6",
    lightBacking: true,
  },
  // task205: зелёные экипажи лид-листа — двусторонний линкинг витрин
  // (PartnerLogoGrid на каждом из них уже ведёт на /salavey13 и соседей).
  {
    href: "/renta-car",
    title: "Рента-Кар НН",
    tagline: "автопрокат в Нижнем — подача бесплатно, круглосуточно",
    logoSrc: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/about/renta-car-logo.png",
    logoAlt: "Рента-Кар НН",
    backing: "#eef1f6",
    lightBacking: true,
  },
  {
    href: "/motoprokat1",
    title: "МотоПрокат1",
    tagline: "мотопрокат — от BMW до Ducati, бронь в Telegram",
    logoSrc: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/about/motoprokat1-logo.png",
    logoAlt: "МотоПрокат1",
    backing: "#eef1f6",
    lightBacking: true,
  },
  {
    href: "/snowmobile-nn",
    title: "Snowmobile NN",
    tagline: "снегоходы — катания и обучение, бронь в Telegram",
    logoSrc: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/about/snowmobile-nn-logo.png",
    logoAlt: "Snowmobile NN",
    backing: "#eef1f6",
    lightBacking: true,
  },
  {
    href: "/snegoprokat-nn",
    title: "СнегоПрокат НН",
    tagline: "снегоходы — одиночные и тандемные катания",
    logoSrc: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/about/snegoprokat-nn-logo.png",
    logoAlt: "СнегоПрокат НН",
    backing: "#eef1f6",
    lightBacking: true,
  },
  // task207: демо-вертикаль «аренда квартир» — платформа не привязана к
  // технике; та же цепочка каталог→бронь→договор работает на жилом фонде.
  {
    href: "/renta-flat",
    title: "Рента-Флэт НН",
    tagline: "аренда квартир посуточно — демо-вертикаль за пределы техники",
    logoSrc: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/about/renta-flat-logo.png",
    logoAlt: "Рента-Флэт НН",
    backing: "#eef1f6",
    lightBacking: true,
  },
  {
    href: "/franchize/bike-city/landing",
    title: "Bike City",
    tagline: "рок-бар — события, гостевые обращения и локальная аудитория",
    logoSrc: "/logos/bike-city-logo.svg",
    logoAlt: "Bike City",
    backing: "#111012",
  },
];

const TICKER = [
  "залил каталог — получил CRM",
  "витрина под своим именем",
  "лиды и авито в одной очереди",
  "договоры docx + ocr",
  "двойная книга денег",
  "ai-ответы за секунды",
  "вечерние сводки в 21:00",
  "смены и зарплаты",
  "мотопарк с историей",
  "telegram mini app",
];

const NAV_LINKS = [
  { href: "#platform", label: "Платформа" },
  { href: "#money", label: "Деньги" },
  { href: "#any", label: "Сценарии" },
  { href: "#ai", label: "AI" },
  { href: "#services", label: "Услуги" },
  { href: "#method", label: "Метод" },
  { href: "#partners", label: "Портфолио" },
  { href: "#franchize", label: "Франшиза" },
  { href: "#author", label: "Автор" },
  { href: "#case-study", label: "Кейс SLY13" },
  { href: "#faq", label: "FAQ" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

// ── Хелперы анимации ────────────────────────────────────────────────────────
function Reveal({
  children,
  delay = 0,
  y = 26,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.65, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Счётчик с запуском при появлении в вьюпорте; формат ru-RU. */
function CountUp({
  to,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 1.7,
}: {
  to: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  useEffect(() => {
    if (!inView || !ref.current) return;
    const controls = animate(0, to, {
      duration,
      ease: "easeOut",
      onUpdate: (v) => {
        if (ref.current) {
          ref.current.textContent =
            prefix + v.toLocaleString("ru-RU", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
        }
      },
    });
    return () => controls.stop();
  }, [inView, to, decimals, prefix, suffix, duration]);
  return (
    <span ref={ref}>
      {prefix}0{suffix}
    </span>
  );
}

/** Карточка со spotlight-подсветкой, следующей за курсором (CSS-переменные). */
function SpotlightCard({
  children,
  className = "",
  style,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`sly-spot relative ${className}`}
      style={style}
      {...rest}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </div>
  );
}

/** Фоновая картинка секции с мягким параллаксом (scroll-linked).
 *  imageClassName: класс поверх object-cover (по умолчанию приглушённые
 *  opacity-45 под текстовые акты; полноэкранные передышки зовут с более
 *  сильной прозрачностью — картинка там сама контент). */
function ParallaxBg({
  targetRef,
  src,
  scrim,
  glow,
  imageClassName = "opacity-45",
}: {
  targetRef: React.RefObject<HTMLElement | null>;
  src: string;
  scrim: string;
  glow?: string;
  imageClassName?: string;
}) {
  const { scrollYProgress } = useScroll({ target: targetRef, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-9%", "9%"]);
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <motion.div style={{ y }} className="absolute -inset-y-[10%] inset-x-0">
        <Image src={src} alt="" fill sizes="100vw" className={`object-cover ${imageClassName}`} />
      </motion.div>
      <div className="absolute inset-0" style={{ background: scrim }} />
      {glow && <div className="absolute inset-0" style={{ background: glow }} />}
    </div>
  );
}

// ── Основной компонент ──────────────────────────────────────────────────────
/**
 * Гост-водяной знак секции — ДНК moto-selection.ru (тон Word/нумерал
 * 175–250px ЗА контентом; на тёмных артбордах оригинал добавляет blur 2px),
 * перекрашен в cyan-on-graphite SLY13 (6% акцента). На обычных секциях
 * -z-10 внутри isolate-секции (ниже статического контента); на
 * параллакс-актах above=true → z-[1]: ВЫШЕ фото-скрима, НИЖЕ контента (z-10).
 */
function SlyGhostWord({ word, above = false }: { word: string; above?: boolean }) {
  return (
    <span
      aria-hidden
      className={`font-jb pointer-events-none absolute -top-2 left-0 select-none whitespace-nowrap text-[13vw] font-extrabold uppercase leading-none tracking-tight sm:text-[8vw] ${above ? "z-[1]" : "-z-10"}`}
      style={{ color: "color-mix(in srgb, var(--sly-accent) 6%, transparent)", filter: "blur(2px)" }}
    >
      {word}
    </span>
  );
}

/**
 * Акцентная лента-бегущая строка между актами — ДНК t1003
 * moto-selection.ru (50px, сплошной акцент, вордмарк-повторы), палитра
 * SLY13: фон = акцент, текст = bgBase, шрифт JetBrains Mono. Две ленты на
 * странице идут ВСТРЕЧНО (reverse у второй, как data-marquee-direction=
 * "opposite" у оригинала). CSS-only, aria-hidden; reduced-motion гасит
 * общий .sly-marquee-track.
 */
function SlyBrandTicker({ p, reverse = false }: { p: { accentMain: string; bgBase: string }; reverse?: boolean }) {
  const items = [
    "залил каталог — получил CRM",
    "двойная книга денег",
    "ai-воркер в команде",
    "telegram mini app",
    "SLY13",
  ];
  return (
    <div aria-hidden className="overflow-hidden py-3.5" style={{ background: p.accentMain }}>
      <div
        className="sly-marquee-track font-jb flex w-max items-center gap-10 whitespace-nowrap pr-10 text-[13px] font-bold uppercase tracking-[0.2em]"
        style={{ animation: `sly-marquee 20s linear infinite${reverse ? " reverse" : ""}`, color: p.bgBase }}
      >
        {[...items, ...items].map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>
    </div>
  );
}

export default function Sly13LandingClient({ palette: p }: { palette: Palette }) {
  const auditRef = useRef<HTMLElement>(null);
  const aiRef = useRef<HTMLElement>(null);
  const ctaRef = useRef<HTMLElement>(null);
  // полноэкранные передышки (rest-акты) — параллаксу нужны свои таргеты
  const restGoldRef = useRef<HTMLElement>(null);
  const restAeroRef = useRef<HTMLElement>(null);

  // task 145-б: карточки услуг получили то же обращение, что georg services
  // и leorus directions (стекло — ДНК /moto-selection): ховер ПК снимает
  // графит-стекло ЦЕЛИКОМ (тинт и blur уходят вместе), фото наводится на
  // резкость. У тача ховера нет — ПЕРВЫЙ тап открывает карточку, ВТОРОЙ
  // ведёт в каталог; грамматика PartnerRevealCard / MsServicesGrid /
  // GlassServiceCard. Клавиатуре — :focus-within.
  const [revealedSvcs, setRevealedSvcs] = useState<Record<string, boolean>>({});
  // task177 2026-11-12: пасхалка из футера — скрин Cyberpunk TCG «BUILD YOUR CREW»
  // (boss прислал с комментом «creating crews is going mainstream» — фиксируем
  // официальное признание мейнстрима в академической сноске).
  const [eggOpen, setEggOpen] = useState(false);
  // task241 2026-12-15 (boss: «gates unlock respective part of the landing,
  // not a total blocker»): инлайн-гейты вместо fixed-оверлея. gateLevel:
  // 0 → закрыта зона A · 1 → открыты передышка/02–04 · 2 → открыты 05–08 ·
  // 3 → заявка ушла, открыт финальный CTA. gateProblems — выбор из Gate 02,
  // тот же список уходит в payload заявки (контракт task240 сохранён).
  const [gateLevel, setGateLevel] = useState<GateLevel>(0);
  // (polish 2026-12-17): gate strips must show «ПРОЙДЕН» only for gates the
  // visitor really completed — gate 03 (web handoff / sent) raises the global
  // level to 3 and previously retroactively marked skipped gates 01/02 passed.
  const [gate1Passed, setGate1Passed] = useState(false);
  const [gate2Passed, setGate2Passed] = useState(false);
  const [gateProblems, setGateProblems] = useState<string[]>([]);
  const toggleGateProblem = (id: string) =>
    setGateProblems((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  const visibleNavLinks = NAV_LINKS.filter((l) => {
    if (["#money", "#any", "#ai"].includes(l.href)) return gateLevel >= 1;
    if (["#services", "#method", "#partners", "#franchize"].includes(l.href)) return gateLevel >= 2;
    return true;
  });
  const lastPointerWasTouch = useRef(false);
  const svcGate = (key: string) => ({
    "data-reveal-active": revealedSvcs[key] ? "true" : undefined,
    onPointerDown: (e: React.PointerEvent) => {
      lastPointerWasTouch.current = e.pointerType === "touch";
    },
    onClick: (e: React.MouseEvent) => {
      if (lastPointerWasTouch.current && !revealedSvcs[key]) {
        e.preventDefault();
        e.stopPropagation();
        setRevealedSvcs((prev) => ({ ...prev, [key]: true }));
      }
    },
  });

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="sly-root min-h-screen overflow-x-clip"
        style={{
          ["--sly-bg" as string]: p.bgBase,
          ["--sly-card" as string]: p.bgCard,
          ["--sly-accent" as string]: p.accentMain,
          ["--sly-accent2" as string]: p.accentMainHover,
          ["--sly-text" as string]: p.textPrimary,
          ["--sly-text2" as string]: p.textSecondary,
          ["--sly-border" as string]: p.borderSoft,
          background: p.bgBase,
          color: p.textPrimary,
        }}
      >
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;800&display=swap');
          /* Явный цвет заголовков: globals.css даёт h1-h6 Archivo Black +
             text-foreground — на всегда тёмной витрине в light-схеме это
             «тёмное на тёмном» (bug пойман в task 134). */
          .sly-root h1, .sly-root h2, .sly-root h3, .sly-root h4 {
            font-family: 'Inter', system-ui, sans-serif;
            color: var(--sly-text);
          }
          .font-jb { font-family: 'JetBrains Mono', ui-monospace, monospace; }
          @keyframes sly-marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
          @keyframes sly-kenburns { 0% { transform: scale(1) translateY(0); } 100% { transform: scale(1.14) translateY(-2%); } }
          @keyframes sly-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(8px); } }
          /* spotlight-подсветка карточки за курсором */
          .sly-spot::before {
            content: ''; position: absolute; inset: 0; border-radius: inherit;
            opacity: 0; transition: opacity .35s ease; pointer-events: none;
            background: radial-gradient(240px circle at var(--mx,50%) var(--my,50%),
              color-mix(in srgb, var(--sly-accent) 13%, transparent), transparent 68%);
          }
          .sly-spot:hover::before { opacity: 1; }
          /* плёночное зерно поверх всего лендинга */
          .sly-grain {
            position: fixed; inset: 0; z-index: 60; pointer-events: none; opacity: .05;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E");
          }
          @media (prefers-reduced-motion: reduce) {
            .sly-marquee-track, .sly-kenburns, .sly-float { animation: none !important; }
          }
          /* TV/клавиатурный паритет мыши-спотлайта: outline с offset,
             НИКОГДА box-shadow внутри overflow-hidden (урок task139-iter2) */
          .sly-root a:focus-visible, .sly-root button:focus-visible {
            outline: 2px solid var(--sly-accent);
            outline-offset: 2px;
          }
          /* карточный лифт: transform не двигает layout (без CLS на ТВ);
             !important перекрывает inline borderColor карточек */
          .sly-lift { transition: transform .3s ease, border-color .3s ease; }
          .sly-lift:hover {
            transform: translateY(-4px);
            border-color: color-mix(in srgb, var(--sly-accent) 45%, var(--sly-border)) !important;
          }
          /* ── карточки услуг: стекло растворяется (ДНК /moto-selection) ── */
          .sly-glass {
            background: rgba(15, 20, 25, 0.72);
            -webkit-backdrop-filter: blur(5px);
            backdrop-filter: blur(5px);
            transition: opacity 0.5s ease;
          }
          .sly-svc img { transition: transform 0.5s ease; }
          @media (hover: hover) and (pointer: fine) {
            .sly-svc:hover .sly-glass { opacity: 0; }
            .sly-svc:hover img { transform: scale(1.05); }
          }
          .sly-svc[data-reveal-active="true"] .sly-glass,
          .sly-svc:focus-within .sly-glass { opacity: 0; }
          .sly-svc[data-reveal-active="true"] img { transform: scale(1.05); }
          /* текст поверх резкого фото после растворения — лёгкая тень */
          .sly-svc h3, .sly-svc p { text-shadow: 0 1px 12px rgba(15, 20, 25, 0.8); }
        `}</style>

        <div className="sly-grain" aria-hidden />

        {/* ── NAV ─────────────────────────────────────────────────────────── */}
        <header
          className="sticky top-0 z-50 border-b backdrop-blur-xl"
          style={{ borderColor: p.borderSoft, background: `${p.bgBase}CC` }}
        >
          <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            {/* task209: лого ведёт на канонический /salavey13 (task167),
                а не на редирект-маршрут /sly13 — минус хоп на каждый клик
                из шапки и консистентность с canonical в metadata. */}
            <Link href="/salavey13" className="flex items-center gap-2 whitespace-nowrap">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: p.accentMain, boxShadow: `0 0 10px ${p.accentMain}` }}
                aria-hidden
              />
              <span className="text-sm font-black uppercase tracking-[0.22em]" style={{ color: p.textPrimary }}>
                SLY<span style={{ color: p.accentMain }}>13</span>
              </span>
            </Link>
            <nav aria-label="Основная навигация" className="hidden items-center gap-6 md:flex">
              {visibleNavLinks.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  className="font-jb text-[11px] font-semibold uppercase tracking-[0.16em] transition hover:opacity-100"
                  style={{ color: p.textSecondary }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = p.accentMain)}
                  onMouseLeave={(e) => (e.currentTarget.style.color = "")}
                >
                  {l.label}
                </a>
              ))}
            </nav>
            {/* task209 v2: BUG FIX мобильной навигации — класс был
                `hidden … md:hidden` (display:none на ВСЕХ брейкпоинтах, ни
                один из них не включает flex): ряд якорей из task207 физически
                не рендерился, 10 якорей оставались недостижимыми на мобиле.
                Правильный паттерн — `flex md:hidden`, как у зелёных
                CrewLandingClient. */}
            <nav
              aria-label="Мобильная навигация"
              className="absolute inset-x-0 top-full flex items-center gap-5 overflow-x-auto px-4 pb-2.5 pt-1.5 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
              style={{ borderTop: `1px solid ${p.borderSoft}`, background: `${p.bgBase}E6` }}
            >
              {visibleNavLinks.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  className="whitespace-nowrap font-jb text-[11px] font-semibold uppercase tracking-[0.12em] py-2 -my-2"
                  style={{ color: p.textSecondary }}
                >
                  {l.label}
                </a>
              ))}
            </nav>
            <a
              href="https://t.me/SALAVEY13"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-full px-4 text-xs font-bold uppercase tracking-[0.1em] transition hover:brightness-110 active:scale-95"
              style={{ background: p.accentMain, color: p.bgBase }}
            >
              <FaTelegramPlane className="h-3.5 w-3.5" aria-hidden />
              @SALAVEY13
            </a>
          </div>
        </header>

        {/* ── HERO ────────────────────────────────────────────────────────── */}
        <section className="relative flex min-h-[100svh] items-center overflow-hidden">
          <div className="absolute inset-0" aria-hidden>
            <div
              className="sly-kenburns absolute inset-0 will-change-transform"
              style={{ animation: "sly-kenburns 28s ease-in-out infinite alternate" }}
            >
              <Image src={IMG.hero} alt="" fill priority sizes="100vw" className="object-cover opacity-45" />
            </div>
            <div
              className="absolute inset-0"
              style={{ background: `linear-gradient(to bottom, ${p.bgBase}D9 0%, ${p.bgBase}80 45%, ${p.bgBase} 96%)` }}
            />
            {/* кибер-сетка поверх фото — тонкие линии, растворяются к краям */}
            <div
              className="absolute inset-0 opacity-[0.13]"
              style={{
                backgroundImage: `linear-gradient(${p.accentMain} 1px, transparent 1px), linear-gradient(90deg, ${p.accentMain} 1px, transparent 1px)`,
                backgroundSize: "72px 72px",
                maskImage: "radial-gradient(75% 60% at 50% 42%, black 0%, transparent 100%)",
                WebkitMaskImage: "radial-gradient(75% 60% at 50% 42%, black 0%, transparent 100%)",
              }}
            />
            <div
              className="absolute inset-0"
              style={{ background: `radial-gradient(56% 52% at 50% 36%, ${p.accentMain}21 0%, transparent 70%)` }}
            />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-28 pt-32 text-center sm:px-6">
            <Reveal>
              <p
                className="font-jb mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border px-4 py-1.5 text-[11px] uppercase tracking-[0.2em] backdrop-blur"
                style={{ borderColor: p.borderSoft, background: `${p.bgCard}B3`, color: p.textSecondary }}
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ background: p.accentMain, boxShadow: `0 0 8px ${p.accentMain}` }}
                  aria-hidden
                />
                salavey13 · oneSitePlsBot · продуктовая студия
              </p>
            </Reveal>

            {/* kinetic display: solid / outline / gradient — трёхслойный заголовок,
                соизмеримый с moto-selection. 2026-10-25: сообщение обобщено —
                платформа не только для байков (boss: «not only bike rentals,
                but any rental, sale, service»). */}
            <h1 className="select-none font-black uppercase leading-[0.92] tracking-tight">
              <Reveal delay={0.05}>
                <span className="block text-[17vw] text-white sm:text-8xl lg:text-9xl">SLY13</span>
              </Reveal>
              <Reveal delay={0.15}>
                <span
                  className="block text-[9.4vw] sm:text-6xl lg:text-7xl"
                  style={{
                    color: "color-mix(in srgb, var(--sly-text) 12%, transparent)",
                    WebkitTextStroke: `1.5px ${p.textPrimary}99`,
                  }}
                >
                  платформа
                </span>
              </Reveal>
              <Reveal delay={0.25}>
                {/* TV-safe gradient: class .landing-accent-clip из globals.css —
                    сплошной акцент по умолчанию, градиент только внутри
                    @supports (boss 2026-10-25: на ТВ акцентное слово красилось
                    цветным квадратом — тот же класс бага, что на /vipbikerental). */}
                <span
                  className="landing-accent-clip block text-[9.4vw] sm:text-6xl lg:text-7xl"
                  style={{
                    ["--accent-clip-from" as string]: p.accentMain,
                    ["--accent-clip-to" as string]: p.accentMainHover,
                  }}
                >
                  проката и сервисов
                </span>
              </Reveal>
            </h1>

            <Reveal delay={0.35}>
              <p className="mx-auto mt-7 max-w-2xl text-balance text-base leading-relaxed sm:text-lg" style={{ color: p.textPrimary }}>
                Я Павел. Создаю oneSitePlsBot — небольшую продуктовую мастерскую, где бизнес-процессы
                превращаются в работающие сайты, каталоги, Telegram Mini Apps и внутренние инструменты.
                SLY13 — один из главных полигонов этой работы: платформа выросла из реальных задач
                проката и связала витрину, заявки, аренду, документы и операционную логику.
                Я проектирую сценарии, структуру данных и интерфейсы, связываю сервисы и проверяю
                результат на живых продуктах. ИИ ускоряет разработку, но не принимает решения вместо меня.
              </p>
            </Reveal>

            <Reveal delay={0.45}>
              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  href="/franchize/sly13"
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-full px-8 text-sm font-bold uppercase tracking-[0.08em] transition hover:brightness-110 active:scale-95"
                  style={{
                    background: p.accentMain,
                    color: p.bgBase,
                    boxShadow: `0 0 24px ${p.accentMain}55, 0 0 64px ${p.accentMain}22`,
                  }}
                >
                  Выбрать формат работы
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
                <a
                  href="https://t.me/SALAVEY13"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border px-8 text-sm font-bold uppercase tracking-[0.08em] backdrop-blur transition active:scale-95"
                  style={{ borderColor: `${p.textPrimary}44`, color: p.textPrimary }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = p.accentMain;
                    e.currentTarget.style.color = p.accentMain;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = `${p.textPrimary}44`;
                    e.currentTarget.style.color = "";
                  }}
                >
                  <FaTelegramPlane className="h-4 w-4" aria-hidden />
                  Написать в Telegram
                </a>
                <a
                  href="#case-study"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border px-8 text-sm font-bold uppercase tracking-[0.08em] backdrop-blur transition hover:brightness-110"
                  style={{ borderColor: `${p.accentMain}66`, color: p.accentMain }}
                >
                  Смотреть кейс
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </a>
              </div>
            </Reveal>
            <Reveal delay={0.5}>
              <p className="mt-5 text-sm" style={{ color: p.textSecondary }}>
                Студия или команда?{" "}
                <a href="#author" className="underline decoration-dotted underline-offset-4" style={{ color: p.accentMain }}>
                  Кто собирает и что умеет
                </a>
              </p>
            </Reveal>

            <Reveal delay={0.55}>
              <div className="font-jb mx-auto mt-10 flex max-w-3xl flex-wrap items-center justify-center gap-2 text-[11px] uppercase tracking-[0.14em]">
                {[
                  "6 контуров — одна система",
                  "45+ серверных модулей",
                  "старт за 1 день",
                  "первый прокат катает сезон 2026",
                  "ai-воркер в команде",
                ].map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border px-3.5 py-1.5 backdrop-blur"
                    style={{ borderColor: p.borderSoft, background: `${p.bgCard}80`, color: p.textSecondary }}
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </Reveal>
          </div>

          {/* scroll cue */}
          <a
            href="#platform"
            aria-label="Листать к платформе"
            className="sly-float absolute bottom-16 left-1/2 z-10 -translate-x-1/2"
            style={{ animation: "sly-float 2.4s ease-in-out infinite" }}
          >
            <ChevronDown className="h-6 w-6" style={{ color: p.textSecondary }} aria-hidden />
          </a>

          {/* ticker-строка фич платформы */}
          <div
            className="absolute inset-x-0 bottom-0 z-10 overflow-hidden border-t py-3"
            style={{ borderColor: p.borderSoft, background: `${p.bgBase}66`, backdropFilter: "blur(8px)" }}
          >
            <div
              className="sly-marquee-track font-jb flex w-max items-center gap-8 whitespace-nowrap pr-8 text-[11px] uppercase tracking-[0.24em]"
              style={{ animation: "sly-marquee 32s linear infinite", color: p.textSecondary }}
            >
              {[...TICKER, ...TICKER].map((t, i) => (
                <span key={`${t}-${i}`} className="flex items-center gap-8">
                  {t}
                  <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: p.accentMain }} aria-hidden />
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* лента №1 (ДНК t1003): между героем и актами */}
        <SlyBrandTicker p={p} />

        <main className="mx-auto w-full max-w-7xl space-y-24 px-4 pb-24 sm:px-6">
          {/* ── 01 · ПЛАТФОРМА (6 контуров + онбординг; промо PDF) ────────── */}
          <section id="platform" className="relative isolate scroll-mt-20 overflow-hidden pt-8">
            <SlyGhostWord word="платформа" />
            <Reveal>
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                01 · что такое платформа
              </p>
              <h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Залей каталог — <span style={{ color: p.accentMain }}>остальное достроится</span>
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                Витрина с корзиной и оплатой, заявки из Авито и сайта, аренда с договорами и залогами,
                двойная книга денег, зарплаты команды и аналитика. Проблемы, которые она закрывает, знакомы
                каждому, кто вёл прокат в переписках: заявки тонут в пяти мессенджерах,
                брони и залоги живут в таблицах, которые врут после первой же смены,
                зарплаты считаются «на словах», а касса не отделена от личной. Воронка одна
                и честная: интерес → бронь → договор. И честно, как в readme: платформа не
                гарантирует броней — она гарантирует, что каждая бронь дойдёт до договора,
                а каждый рубль — до сверки.
              </p>
            </Reveal>

            {/* онбординг: три шага до первой сделки (task175: Подключил → Проверил → Опубликовал) */}
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ONBOARDING.map(({ n, title, text }, i) => (
                <Reveal key={n} delay={0.05 + i * 0.06}>
                  <SpotlightCard
                    className="h-full rounded-2xl border p-5"
                    style={{ background: p.bgCard, borderColor: p.borderSoft }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="font-jb inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold"
                        style={{ background: `${p.accentMain}1F`, color: p.accentMain }}
                      >
                        {n}
                      </span>
                      <h3 className="text-sm font-bold leading-snug" style={{ color: p.textPrimary }}>
                        {title}
                      </h3>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed" style={{ color: p.textSecondary }}>
                      {text}
                    </p>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>

            {/* шесть контуров — одна система */}
            <h3 className="mt-14 text-xl font-black tracking-tight sm:text-2xl" style={{ color: p.textPrimary }}>
              Шесть контуров — <span style={{ color: p.accentMain }}>одна система</span>
            </h3>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CONTOURS.map((c, i) => (
                <Reveal key={c.id} delay={0.04 + (i % 3) * 0.06}>
                  <SpotlightCard
                    className="sly-lift h-full rounded-2xl border p-6"
                    style={{ background: p.bgCard, borderColor: p.borderSoft }}
                  >
                    <div className="font-jb text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: p.accentMain }}>
                      контур {String(i + 1).padStart(2, "0")}
                    </div>
                    <h4 className="mt-2 text-base font-bold" style={{ color: p.textPrimary }}>
                      {c.title}
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                      {c.text}
                    </p>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>

            {/* продуктовые факты (публичные — из промо PDF, не приватные цифры);
                count-up оставлен ради живости — считаются продуктовые пороги,
                а не чья-то выручка */}
            <Reveal delay={0.1}>
              <div className="font-jb mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { prefix: "≤", to: 15, suffix: "", u: "мин", t: "целевой первый ответ клиенту" },
                  { prefix: "", to: 2, suffix: "+", u: "аккаунта", t: "Авито в одном окне оператора" },
                  { prefix: "", to: 100, suffix: "%", u: "событий", t: "мотопарка — с датой, автором и фото" },
                  { prefix: "", to: 45, suffix: "+", u: "модулей", t: "серверной логики обкатаны живым бизнесом" },
                ].map(({ prefix, to, suffix, u, t }) => (
                  <div
                    key={t}
                    className="rounded-2xl border p-4"
                    style={{ borderColor: p.borderSoft, background: `${p.bgCard}80` }}
                  >
                    <div className="text-2xl font-extrabold leading-none" style={{ color: p.accentMain }}>
                      <CountUp to={to} prefix={prefix} suffix={suffix} duration={1.4} />{" "}
                      <span className="text-xs font-bold uppercase tracking-[0.14em]" style={{ color: p.textSecondary }}>{u}</span>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed" style={{ color: p.textSecondary }}>
                      {t}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </section>

          {/* task241: GATE 01 — боль. Инлайн после «что такое платформа»;
              прохождение открывает зону A (передышка золото, 02 деньги,
              03 сценарии, cyan, 04 ai-воркер). Пока не пройден — зона A
              не рендерится вовсе, вместо неё компактный тизер в гейте. */}
          <GatePainBand palette={p} passed={gate1Passed} onPass={() => { setGate1Passed(true); setGateLevel((l) => (l < 1 ? 1 : l)); }} />

          {gateLevel >= 1 && (<>
          {/* ── ПЕРЕДЫШКА · ЗОЛОТО ── full-screen picture break (boss 2026-10-27:
              лендинг «wall of text» — между текстовыми секциями нужны
              полноэкранные картинки-передышки). Ноль карточек, одна mono-строка;
              фото электросерии — то же неоновое семейство, что у актов 02/04.
              Золотая трубка и золотые диски ведут в следующий акт — «деньги».
              mx-calc(50%-50vw) = истинный full-bleed на любую ширину (внутри
              max-w-7xl-колонки), горизонтальный перелив от скроллбара гасит
              overflow-x-clip на .sly-root (clip НЕ создаёт scroll-контейнер —
              sticky-навигация продолжает липнуть к вьюпорту). */}
          <section
            ref={restGoldRef}
            className="relative isolate mx-[calc(50%-50vw)] flex h-[100svh] min-h-[560px] items-end overflow-hidden"
          >
            <ParallaxBg
              targetRef={restGoldRef}
              src={IMG.restGold}
              imageClassName="opacity-90"
              scrim={`linear-gradient(to bottom, ${p.bgBase} 0%, ${p.bgBase}14 20%, ${p.bgBase}14 70%, ${p.bgBase} 100%)`}
              glow={`radial-gradient(46% 52% at 18% 42%, ${p.accentMain}12 0%, transparent 70%)`}
            />
            <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 sm:pb-20">
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                sly13 · передышка
              </p>
              <p className="font-jb mt-2 text-2xl font-extrabold uppercase leading-tight tracking-tight sm:text-4xl" style={{ color: p.textPrimary }}>
                Прокат как <span style={{ color: p.accentMain }}>система</span>
              </p>
              <p
                className="font-jb mt-3 text-[10px] uppercase leading-relaxed tracking-[0.22em] sm:text-[11px]"
                style={{ color: p.textSecondary }}
              >
                витрина · лиды · аренда · деньги · команда · аналитика
              </p>
            </div>
          </section>

          {/* ── 02 · ДЕНЬГИ (picture background + параллакс) ──────────────── */}
          <section
            id="money"
            ref={auditRef}
            className="relative isolate -mx-4 scroll-mt-20 overflow-hidden border-y px-4 py-20 sm:-mx-6 sm:px-6 sm:py-28"
            style={{ borderColor: p.borderSoft }}
          >
            {/* гост-нумерал акта — ДНК «02» (250px/700) оригинала; above:
                ВЫШЕ параллакс-фото, НИЖЕ контента */}
            <SlyGhostWord word="02" above />
            <ParallaxBg
              targetRef={auditRef}
              src={IMG.money}
              scrim={`linear-gradient(100deg, ${p.bgBase}F2 0%, ${p.bgBase}CC 45%, ${p.bgBase}59 100%)`}
              glow={`radial-gradient(52% 60% at 78% 40%, ${p.accentMain}1A 0%, transparent 70%)`}
            />
            <div className="relative z-10">
              <Reveal>
                <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                  02 · деньги
                </p>
                <h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                  Считай каждый рубль <span style={{ color: p.accentMain }}>дважды</span>
                </h2>
                <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                  Двойная книга денег: живая касса владельца и формальный леджер зарплат —
                  две независимые записи одних и тех же операций. Зеркало выплат связывает
                  их архитектурно: зарплата, выданная со страницы расчётов, появляется в
                  обеих книгах автоматически. Двойных выплат и споров «сколько же мы
                  насчитали?» больше нет — этот класс ошибок закрыт конструкцией, а не
                  внимательностью.
                </p>
              </Reveal>
              <div className="mt-9 grid gap-4 sm:grid-cols-3">
                {[
                  {
                    h: "Кошелёк владельца",
                    t: "Живая касса: доходы, расходы, снятия. Каждая запись — источник, человек, дата (MSK). Виден только владельцу.",
                  },
                  {
                    h: "Леджер зарплат",
                    t: "Расчёт по каждому оператору: доход, коэффициенты, баланс. Отметки «уже выплачено» с историей.",
                  },
                  {
                    h: "Зеркало выплат",
                    t: "Выплата со страницы расчётов автоматически отражается в обеих книгах — сверка в один тап.",
                  },
                ].map(({ h, t }, i) => (
                  <Reveal key={h} delay={0.1 + i * 0.08}>
                    <SpotlightCard
                      className="h-full rounded-2xl border p-6 backdrop-blur-sm"
                      style={{ background: `${p.bgCard}D9`, borderColor: p.borderSoft }}
                    >
                      <div className="font-jb text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: p.accentMain }}>
                        книга {String(i + 1).padStart(2, "0")}
                      </div>
                      <h3 className="mt-2 text-base font-bold" style={{ color: p.textPrimary }}>
                        {h}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                        {t}
                      </p>
                    </SpotlightCard>
                  </Reveal>
                ))}
              </div>
              <Reveal delay={0.2}>
                <p className="mt-7 max-w-3xl text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                  Под капотом: комиссия по правилам экипажа (процент или фикс, по типу
                  операции — почасовая аренда, посуточная, продажи, оборудование), планы
                  зарплат, кассовая книга с проводками и payout-хаб. То, что для обычного
                  проката — «тетрадка и калькулятор», здесь — код.
                </p>
              </Reveal>

              {/* task199: стрип «функция → деньги» (урок rubitime.ru — соседа по
                  рынку: каждая функция продаётся через эффект на выручку, а не
                  через список возможностей). 4 молчаливые фишки нашей платформы,
                  теперь названные деньгами: напоминания/предоплата → неявки,
                  карточка райдера → повторная аренда, QR на технике → точка продаж. */}
              <Reveal delay={0.25}>
                <p
                  className="mt-10 font-jb text-[11px] font-bold uppercase tracking-[0.3em]"
                  style={{ color: p.accentMain }}
                >
                  функция → деньги
                </p>
              </Reveal>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    k: "меньше неявок",
                    h: "Напоминание — до выезда",
                    t: "Бот напоминает клиенту о брони и возврате заранее. Неявка — это слот, который не продал никто: напоминание дешевле упущенной аренды.",
                  },
                  {
                    k: "выше явка",
                    h: "Предоплата — фильтр брони",
                    t: "Бронь без денег — просто разговор. Оплата при чекауте (полная или символическая) отсеивает «посмотрю и пропаду»: явка выше, отказы дешевле.",
                  },
                  {
                    k: "дешёвый лид",
                    h: "Карточка райдера — память",
                    t: "Что, когда и на сколько брал — в одном профиле, открытом всей команде. Прошлый сезон возвращается акцией: предложение уходит через бота.",
                  },
                  {
                    k: "офлайн → онлайн",
                    h: "QR на технике — точка продаж",
                    t: "Стикер на каждой единице: скан камерой — и клиент уже в каталоге с бронью. Техника собирает заявки, пока стоит на точке.",
                  },
                ].map(({ k, h, t }) => (
                  <Reveal key={h} delay={0.3}>
                    <SpotlightCard
                      className="h-full rounded-2xl border p-5 backdrop-blur-sm"
                      style={{ background: `${p.bgCard}D9`, borderColor: p.borderSoft }}
                    >
                      <div className="font-jb text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: p.accentMain }}>
                        {k}
                      </div>
                      <h3 className="mt-2 text-sm font-bold" style={{ color: p.textPrimary }}>
                        {h}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                        {t}
                      </p>
                    </SpotlightCard>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* ── 03 · ОДИН ДВИЖОК — ЛЮБОЙ БИЗНЕС ───────────────────────────── */}
          <section id="any" className="relative isolate scroll-mt-20 overflow-hidden">
            <SlyGhostWord word="сценарии" />
            <Reveal>
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                03 · сценарии
              </p>
              <h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Запускай <span style={{ color: p.accentMain }}>любой бизнес</span> на одном движке
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                Байки и мото — только первый сценарий. Каждый экипаж — отдельный бизнес-контур
                с собственной витриной, лидами, данными и командой. Набор модулей зависит
                от ниши: прокату — каталог, доступность, бронь и договор; сервису — услуги,
                заявки, сметы и статусы; бару — афиша, события, гостевые обращения и
                бронирования. Не заставляем бар вести аренду, а сервис — продавать байки.
                Общие CRM, роли и аналитика собирают нужный процесс в одном месте.
              </p>
            </Reveal>

            {/* вертикали мультиарендности */}
            <Reveal delay={0.08}>
              <ul className="mt-6 flex flex-wrap gap-2">
                {VERTICALS.map((v) => (
                  <li
                    key={v}
                    className="font-jb rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.1em]"
                    style={{ borderColor: p.borderSoft, background: `${p.bgCard}80`, color: p.textSecondary }}
                  >
                    {v}
                  </li>
                ))}
              </ul>
            </Reveal>

            <div className="mt-9 grid gap-4 md:grid-cols-2">
              <Reveal delay={0.08}>
                <SpotlightCard
                  className="h-full rounded-2xl border p-6"
                  style={{ background: p.bgCard, borderColor: p.borderSoft }}
                >
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    <span className="font-jb" style={{ color: p.accentMain }}>
                      ⌁
                    </span>
                    Живые бизнес-кейсы
                  </h3>
                  <div className="mt-4 space-y-3">
                    {PIPELINE_CREWS.map((c) => (
                      <Link
                        key={c.slug}
                        href={c.href || `/franchize/${c.slug}`}
                        className="group flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition"
                        style={{ borderColor: p.borderSoft, background: `${p.bgBase}80` }}
                      >
                        <span>
                          <span className="font-jb block text-sm font-semibold" style={{ color: p.textPrimary }}>
                            {c.label}
                          </span>
                          <span className="text-xs" style={{ color: p.textSecondary }}>
                            {c.note}
                          </span>
                        </span>
                        <ChevronRight
                          className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1"
                          style={{ color: p.accentMain }}
                          aria-hidden
                        />
                      </Link>
                    ))}
                    <Link
                      href="/moto-selection"
                      className="group flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition"
                      style={{ borderColor: `${p.accentMain}55`, background: `${p.accentMain}0D` }}
                    >
                      <span>
                        <span className="font-jb block text-sm font-semibold" style={{ color: p.textPrimary }}>
                          moto-selection · лендинг
                        </span>
                        <span className="text-xs" style={{ color: p.textSecondary }}>
                          мотосервис, 8 услуг, первый экипаж на платформе
                        </span>
                      </span>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1"
                        style={{ color: p.accentMain }}
                        aria-hidden
                      />
                    </Link>
                  </div>
                </SpotlightCard>
              </Reveal>
              <Reveal delay={0.16}>
                <SpotlightCard
                  className="h-full rounded-2xl border p-6"
                  style={{ background: p.bgCard, borderColor: p.borderSoft }}
                >
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    <span className="font-jb" style={{ color: p.accentMain }}>
                      ↑
                    </span>
                    Не только прокат
                  </h3>
                  <p className="mt-4 text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                    Живой пример — партнёрский{" "}
                    <Link href="/moto-selection" className="underline decoration-dotted underline-offset-4" style={{ color: p.accentMain }}>
                      Moto.selection
                    </Link>
                    : в экипаже нет ни одной аренды, но платформа закрывает весь мотосервис —
                    подбор и покупка, ТО и ремонт, детейлинг, эвакуация 24/7 и зимнее
                    хранение с договором ответственного хранения, фотофиксацией и ПЭП
                    прямо в Telegram. Смены, зарплаты и комиссии работают так же, как в
                    прокате, — меняется каталог, а не логика.
                  </p>
                  <ul className="mt-4 space-y-3.5 text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                    <li>
                      <span style={{ color: p.textPrimary }}>Сервисы и работы</span> — услуги
                      с записью, прайсом и корзиной; эвакуация и выездные осмотры.
                    </li>
                    <li>
                      <span style={{ color: p.textPrimary }}>Хранение</span> — сезонные
                      договоры, статусы, фотоотчёты и оплаты на стене экипажа.
                    </li>
                    <li>
                      <span style={{ color: p.textPrimary }}>Продажи</span> — витрина, воронка
                      и договоры купли-продажи рядом с арендой.
                    </li>
                  </ul>
                </SpotlightCard>
              </Reveal>
            </div>
          </section>

          {/* ── ПЕРЕДЫШКА · CYAN ── вторая передышка (boss 2026-10-27): аэро
              Panigale с cyan-трубой и дымом — чистый вход в мир AI-акта.
              Строка-тизер следующей секции, без карточек и списков. */}
          <section
            ref={restAeroRef}
            className="relative isolate mx-[calc(50%-50vw)] flex h-[100svh] min-h-[560px] items-end overflow-hidden"
          >
            <ParallaxBg
              targetRef={restAeroRef}
              src={IMG.restAero}
              imageClassName="opacity-90"
              scrim={`linear-gradient(to bottom, ${p.bgBase} 0%, ${p.bgBase}14 20%, ${p.bgBase}14 70%, ${p.bgBase} 100%)`}
              glow={`radial-gradient(46% 52% at 12% 40%, ${p.accentMain}1A 0%, transparent 70%)`}
            />
            <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 sm:pb-20">
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                sly13 · передышка
              </p>
              <p className="font-jb mt-2 text-2xl font-extrabold uppercase leading-tight tracking-tight sm:text-4xl" style={{ color: p.textPrimary }}>
                Бот <span style={{ color: p.accentMain }}>не спит</span>
              </p>
              <p
                className="font-jb mt-3 text-[10px] uppercase leading-relaxed tracking-[0.22em] sm:text-[11px]"
                style={{ color: p.textSecondary }}
              >
                команды голосом и текстом · сводка за день в 21:00
              </p>
            </div>
          </section>

          {/* ── 04 · AI-ВОРКЕР В КАЖДОМ ЭКИПАЖЕ ───────────────────────────── */}
          <section
            id="ai"
            ref={aiRef}
            className="relative isolate -mx-4 scroll-mt-20 overflow-hidden border-y px-4 py-20 sm:-mx-6 sm:px-6 sm:py-28"
            style={{ borderColor: p.borderSoft }}
          >
            <SlyGhostWord word="04" above />
            <ParallaxBg
              targetRef={aiRef}
              src={IMG.ai}
              scrim={`linear-gradient(to bottom, ${p.bgBase}E6, ${p.bgBase}B3 45%, ${p.bgBase}F2)`}
              glow={`radial-gradient(50% 55% at 50% 45%, ${p.accentMain}1C 0%, transparent 70%)`}
            />
            <div className="relative z-10">
              <Reveal>
                <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                  04 · ai-воркер
                </p>
                <h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                  Не бот для CRM — <span style={{ color: p.accentMain }}>CRM для бота</span>
                </h2>
                <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                  Разложим по ролям, как это устроено на самом деле. Витрина — продавец:
                  каталог, корзина, оплата. Бот — клерк экипажа: командами /doc ведёт договоры, депозиты,
                  напоминания и QR-выдачу, вечером присылает сводку за день в 21:00. А
                  настоящий «business agent» — это ИИ-агент, подключённый к Supabase, Vercel
                  и репозиторию: он строит фичи, деплоит и правит конфиги. Новый сценарий
                  экипажа — фраза в чате, а не тикет разработчику.
                </p>
              </Reveal>

              {/* демо: команды человеческим языком → подтверждения бота */}
              <div className="mt-9 grid gap-3 md:grid-cols-2">
                {AI_DEMOS.map(({ cmd, ack }, i) => (
                  <Reveal key={cmd} delay={0.05 + i * 0.06}>
                    <div
                      className="rounded-2xl border p-4 backdrop-blur-sm"
                      style={{ borderColor: p.borderSoft, background: `${p.bgCard}D9` }}
                    >
                      <p className="font-jb text-sm" style={{ color: p.textPrimary }}>
                        <span style={{ color: p.accentMain }}>›</span> {cmd}
                      </p>
                      <p className="font-jb mt-2 flex items-center gap-2 text-xs" style={{ color: p.accentMain }}>
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full"
                          style={{ background: p.accentMain }}
                          aria-hidden
                        />
                        {ack}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>

              <Reveal delay={0.15}>
                <div className="mt-8 grid gap-4 md:grid-cols-2">
                  <SpotlightCard
                    className="sly-lift h-full rounded-2xl border p-6 backdrop-blur-sm"
                    style={{ background: `${p.bgCard}D9`, borderColor: p.borderSoft }}
                  >
                    <h3 className="text-base font-bold" style={{ color: p.textPrimary }}>
                      Оператору — готовый ответ за секунды
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                      AI читает вопрос клиента, определяет интент — цена, наличие, залог,
                      документы, доставка — и собирает ответ из библиотеки скриптов
                      экипажа. Оператор правит пару слов и отправляет; источник ответа
                      честно помечен бейджем ai / hybrid / rules. Продажу закрывает
                      человек — AI только ускоряет черновик.
                    </p>
                  </SpotlightCard>
                  <SpotlightCard
                    className="sly-lift h-full rounded-2xl border p-6 backdrop-blur-sm"
                    style={{ background: `${p.bgCard}D9`, borderColor: p.borderSoft }}
                  >
                    <h3 className="text-base font-bold" style={{ color: p.textPrimary }}>
                      Агент строит — ты владеешь
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                      Лендинг Moto.selection, витрины экипажей и каталоги собирались и
                      правились в диалоге — так же агент ведёт и твой экипаж: фича утром,
                      вечером в проде. Разница с «бизнесом в чужом чате» принципиальна:
                      репозиторий, база и витрина остаются твоими. Не аренда софта —
                      цифровой актив.
                    </p>
                  </SpotlightCard>
                </div>
              </Reveal>
            </div>
          </section>

          {/* лента №2 — встречное направление (ДНК «opposite» оригинала) */}
          <SlyBrandTicker p={p} reverse />
          </>)}

          {/* task241: GATE 02 — чеклист болей. Пройден → открыта зона B
              (05 услуги, 06 метод, 07 портфолио, 08 франшиза). Выбор проблем
              поднят в лендинг и уходит в payload заявки из Gate 03. */}
          <GateChecklistBand
            palette={p}
            selected={gateProblems}
            onToggle={toggleGateProblem}
            passed={gate2Passed}
            onPass={() => { setGate2Passed(true); setGateLevel((l) => (l < 2 ? 2 : l)); }}
          />

          {gateLevel >= 2 && (<>
          {/* ── 05 · УСЛУГИ (обложки из каталога экипажа) ─────────────── */}
          <section id="services" className="relative isolate scroll-mt-20 overflow-hidden">
            <SlyGhostWord word="услуги" />
            <Reveal>
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                05 · услуги
              </p>
              <h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Выбери <span style={{ color: p.accentMain }}>свой запуск</span>
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                Продуктизированный список: от разовой сессии до полного запуска витрины под ключ.
                Обложки — из живого каталога экипажа. Актуальные цены и оформление заказа — в
                каталоге.
              </p>
            </Reveal>
            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {SERVICES.map((s, i) => (
                <Reveal key={s.id} delay={0.05 + (i % 3) * 0.07}>
                  <SpotlightCard
                    className="sly-svc group relative h-full min-h-[340px] overflow-hidden rounded-2xl border transition-transform duration-300 hover:-translate-y-1"
                    style={{ background: p.bgCard, borderColor: p.borderSoft }}
                    {...svcGate(s.id)}
                  >
                    <Image
                      src={`${SB}/${s.id}/image_1_4x3.jpg`}
                      alt=""
                      aria-hidden
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover"
                    />
                    {/* графит-стекло: ДНК карточек moto-selection.ru
                        (чёрный 60% + backdrop-blur 5px) в палитре SLY13.
                        Ховер/первый тап снимает его ЦЕЛИКОМ (opacity 1→0,
                        тинт И blur вместе — ground truth оригинала), фото
                        наводится на резкость; без blur-поддержки остаётся
                        graphite 72% — читается */}
                    <div className="sly-glass absolute inset-0" aria-hidden />
                    <span
                      className="font-jb absolute right-3 top-3 z-10 rounded-full px-2.5 py-1 text-[11px] font-bold"
                      style={{ background: p.accentMain, color: p.bgBase }}
                    >
                      {s.price}
                    </span>
                    <div className="relative z-10 flex h-full flex-col items-center p-6 text-center">
                      {/* гост-нумерал из-под верхнего края — как на карточках
                          услуг moto-selection (цифры до 250px), cyan */}
                      <span
                        aria-hidden
                        className="font-jb pointer-events-none -mt-10 select-none text-[72px] font-extrabold leading-none"
                        style={{ color: `${p.accentMain}B3` }}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <h3 className="mt-2 text-base font-bold uppercase leading-snug">{s.title}</h3>
                      <p className="mt-2 text-xs leading-relaxed" style={{ color: p.textSecondary }}>
                        {s.text}
                      </p>
                      <p className="font-jb mt-2 text-[11px] uppercase tracking-[0.18em]" style={{ color: p.accentMain }}>
                        {s.tag}
                      </p>
                      <Link
                        href="/franchize/sly13"
                        className="mt-auto inline-flex h-11 w-[200px] items-center justify-center self-center rounded-full text-[11px] font-bold uppercase tracking-[0.08em] transition hover:brightness-110"
                        style={{ background: p.accentMain, color: p.bgBase, marginTop: "auto" }}
                      >
                        Оформить в каталоге
                      </Link>
                    </div>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.15}>
              <div className="mt-9 text-center">
                <Link
                  href="/franchize/sly13"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-8 text-sm font-bold uppercase tracking-[0.08em] transition hover:brightness-110 active:scale-95"
                  style={{
                    background: p.accentMain,
                    color: p.bgBase,
                    boxShadow: `0 0 24px ${p.accentMain}44`,
                  }}
                >
                  Открыть каталог
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </Reveal>
            {/* task167: полоса «как проходит работа» — слита из статичного
                salavey13.html (там была секция 05 · Процесс), уложена в 4
                компактные карточки, чтобы не превращать страницу в стену */}
            <Reveal delay={0.2}>
              <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {PROCESS.map((s) => (
                  <div
                    key={s.n}
                    className="rounded-2xl border p-5"
                    style={{ background: p.bgCard, borderColor: p.borderSoft }}
                  >
                    <span
                      className="font-jb text-[11px] font-bold uppercase tracking-[0.2em]"
                      style={{ color: p.accentMain }}
                    >
                      {s.n}
                    </span>
                    <h3 className="mt-1.5 text-sm font-black uppercase tracking-wide">{s.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed" style={{ color: p.textSecondary }}>
                      {s.text}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </section>

          {/* ── 06 · МЕТОД (task196, reframed 2026-11-29). Сравнение циклов
              без названия студии и без чужого прайса: слева обычный путь
              до живой страницы, справа форма, которая отдаёт витрину. */}
          <section id="method" className="relative isolate scroll-mt-20 overflow-hidden">
            <SlyGhostWord word="метод" />
            <Reveal>
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                06 · метод
              </p>
              <h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Долгий цикл кончается макетом. Короткий — <span style={{ color: p.accentMain }}>рабочей страницей</span>.
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                Классический путь честный: бриф, концепция, сборка, наполнение, запуск.
                Он нужен, когда у проекта есть вкус и договор. Ломается он на сроке:
                пока макет едет по почте, клиент ещё не видит, как страница берёт заявку.
              </p>
              {/* task225: панч по скрипту Base44 — таблица как «способ думать»,
                  который ломается о ручное обновление. Прямая параллель боли:
                  пятница, руки, «трое других делают свою работу». */}
              <p className="mt-4 max-w-3xl border-l-2 pl-5 text-base font-medium leading-relaxed md:text-lg" style={{ borderColor: p.accentMain, color: p.textPrimary }}>
                Таблица — отличный способ <span style={{ color: p.accentMain }}>думать</span> о бизнесе.
                Проблемы начинаются, когда её приходится обновлять руками каждую пятницу,
                чтобы трое других могли сделать свою работу. База, входы, бэкенд и хостинг
                здесь уже встроены — ты описываешь прокат своими словами и получаешь
                работающую систему, а не прототип.
              </p>
            </Reveal>
            <div className="mt-9 grid gap-4 lg:grid-cols-2 lg:gap-6">
              {/* старый метод — классическая студия */}
              <Reveal delay={0.06}>
                <div
                  className="h-full rounded-2xl border p-7 sm:p-9"
                  style={{ background: p.bgCard, borderColor: p.borderSoft }}
                >
                  <p className="font-jb text-[11px] font-bold uppercase tracking-[0.24em]" style={{ color: p.textSecondary }}>
                    классический цикл
                  </p>
                  <h3 className="mt-3 text-xl font-black uppercase tracking-tight sm:text-2xl">
                    Сначала макет, потом сайт
                  </h3>
                  <div className="mt-5 space-y-2.5">
                    {OLD_METHOD.map((s) => (
                      <div
                        key={s.n}
                        className="flex items-start gap-3 rounded-xl border px-4 py-3"
                        style={{ borderColor: p.borderSoft }}
                      >
                        <span
                          className="font-jb text-[11px] font-bold uppercase tracking-[0.2em]"
                          style={{ color: p.textSecondary }}
                        >
                          {s.n}
                        </span>
                        <p className="text-xs leading-relaxed sm:text-sm" style={{ color: p.textSecondary }}>
                          <span className="font-bold" style={{ color: p.textPrimary }}>
                            {s.title}.
                          </span>{" "}
                          {s.text}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 grid gap-2 text-sm">
                    <p className="flex justify-between gap-3">
                      <span style={{ color: p.textSecondary }}>сильная сторона</span>
                      <span className="font-black">вкус и договор</span>
                    </p>
                    <p className="flex justify-between gap-3">
                      <span style={{ color: p.textSecondary }}>узкое место</span>
                      <span className="font-black">срок до живой страницы</span>
                    </p>
                    <p className="flex justify-between gap-3">
                      <span style={{ color: p.textSecondary }}>правки</span>
                      <span className="font-black">по почте, на макете</span>
                    </p>
                  </div>
                  <p className="mt-5 text-xs leading-relaxed" style={{ color: p.textSecondary }}>
                    Студия держит задачу, визуальное направление и поиск. Без этого сайт не продаёт.
                    Сборка при этом не обязана занимать недели.
                  </p>
                </div>
              </Reveal>
              {/* новый метод — платформа + бот */}
              <Reveal delay={0.12}>
                <SpotlightCard
                  className="h-full rounded-2xl border p-7 sm:p-9"
                  style={{ background: p.bgCard, borderColor: `${p.accentMain}55` }}
                >
                  <p className="font-jb text-[11px] font-bold uppercase tracking-[0.24em]" style={{ color: p.accentMain }}>
                    новый метод · платформа + бот
                  </p>
                  <h3 className="mt-3 text-xl font-black uppercase tracking-tight sm:text-2xl">
                    Один вечер до <span style={{ color: p.accentMain }}>витрины</span>
                  </h3>
                  <div className="mt-5 space-y-2.5">
                    {NEW_METHOD.map((s) => (
                      <div
                        key={s.n}
                        className="flex items-start gap-3 rounded-xl border px-4 py-3"
                        style={{ borderColor: `${p.accentMain}33` }}
                      >
                        <span
                          className="font-jb text-[11px] font-bold uppercase tracking-[0.2em]"
                          style={{ color: p.accentMain }}
                        >
                          {s.n}
                        </span>
                        <p className="text-xs leading-relaxed sm:text-sm" style={{ color: p.textSecondary }}>
                          <span className="font-bold" style={{ color: p.textPrimary }}>
                            {s.title}.
                          </span>{" "}
                          {s.text}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 grid gap-2 text-sm">
                    <p className="flex justify-between gap-3">
                      <span style={{ color: p.textSecondary }}>витрина с каталогом</span>
                      <span className="font-black" style={{ color: p.accentMain }}>0 ₽</span>
                    </p>
                    <p className="flex justify-between gap-3">
                      <span style={{ color: p.textSecondary }}>бот-клерк и CRM</span>
                      <span className="font-black" style={{ color: p.accentMain }}>включено</span>
                    </p>
                    <p className="flex justify-between gap-3">
                      <span style={{ color: p.textSecondary }}>правки</span>
                      <span className="font-black" style={{ color: p.accentMain }}>фразой в чат</span>
                    </p>
                  </div>
                  <Link
                    href="/franchize/create"
                    className="group mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-8 text-sm font-bold uppercase tracking-[0.08em] transition hover:brightness-110 active:scale-95"
                    style={{ background: p.accentMain, color: p.bgBase, boxShadow: `0 0 24px ${p.accentMain}44` }}
                  >
                    Создать такой же сайт
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                  <p className="mt-3 text-xs leading-relaxed" style={{ color: p.textSecondary }}>
                    Форма спрашивает то, без чего сайт не собрать: название, слоган, контакты, каталог.
                    На выходе — живая витрина, которую можно править дальше, а не папка с макетами.
                  </p>
                </SpotlightCard>
              </Reveal>
            </div>
          </section>

          {/* ── 06½ · ВСЁ ВКЛЮЧЕНО (task226: DNA base44 «everything included»
              + «across channels»). Два блока: что уже встроено в витрину
              (шесть плашек) и где клиенты её находят (три канала). После
              «метода»: сначала «как строится», потом «что внутри» — и лишь
              затем портфолио живых экипажей. */}
          <section id="included" className="relative isolate scroll-mt-20 overflow-hidden">
            <SlyGhostWord word="встроено" />
            <Reveal>
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                06½ · всё включено
              </p>
              <h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Витрина приезжает <span style={{ color: p.accentMain }}>со всем встроенным</span>
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                Хостинг, база и бэкенд обычно живут отдельными шагами. Здесь они уже в корпусе
                системы: витрина не собирается из плагинов и не ждёт, пока каждый кусок
                подключат по очереди. И клиенты не приходят «потом, с рекламой» — они уже там,
                где живёт прокат.
              </p>
            </Reveal>

            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {INCLUDED.map((it, i) => (
                <Reveal key={it.title} delay={0.04 + (i % 3) * 0.06}>
                  <SpotlightCard
                    className="h-full rounded-2xl border p-6"
                    style={{ background: p.bgCard, borderColor: p.borderSoft }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="font-jb inline-block h-2 w-2 shrink-0 rotate-45"
                        style={{ background: p.accentMain }}
                        aria-hidden
                      />
                      <h3 className="text-base font-bold" style={{ color: p.textPrimary }}>
                        {it.title}
                      </h3>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                      {it.text}
                    </p>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.08}>
              <h3 className="mt-14 text-xl font-black tracking-tight sm:text-2xl" style={{ color: p.textPrimary }}>
                Клиенты приходят там, <span style={{ color: p.accentMain }}>где ты уже есть</span>
              </h3>
            </Reveal>
            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              {CHANNELS.map((c, i) => (
                <Reveal key={c.title} delay={0.05 + i * 0.06}>
                  <SpotlightCard
                    className="sly-lift h-full rounded-2xl border p-6"
                    style={{ background: `${p.accentMain}0F`, borderColor: `${p.accentMain}33` }}
                  >
                    <p className="font-jb text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: p.accentMain }}>
                      канал {String(i + 1).padStart(2, "0")}
                    </p>
                    <h4 className="mt-2 text-lg font-black uppercase tracking-tight" style={{ color: p.textPrimary }}>
                      {c.title}
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                      {c.text}
                    </p>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
          </section>

          {/* ── 07 · ПОРТФОЛИО (бывш. 06 · партнёры; cross-link с /moto-selection) ── */}
          <section id="partners" className="relative isolate scroll-mt-20 overflow-hidden">
            <SlyGhostWord word="портфолио" />
            <Reveal>
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                07 · портфолио
              </p>
              <h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Посмотри, кто уже <span style={{ color: p.accentMain }}>варится</span>
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                Портфолио без фотошопа: каждая витрина ниже собрана на этой платформе и работает
                прямо сейчас — не скриншоты в PDF, а живые лендинги и каталоги. Каждый экипаж — со
                своим брендом, каталогом и ботом, но цифры, договоры и сверка — общие.
              </p>
            </Reveal>

            {/* Флагманская карточка: moto-selection */}
            <Reveal delay={0.08}>
              <SpotlightCard
                className="mt-9 grid overflow-hidden rounded-2xl border lg:grid-cols-[1.15fr_1fr]"
                style={{ background: p.bgCard, borderColor: `${p.accentMain}44` }}
              >
                <div className="p-7 sm:p-9">
                  <p className="font-jb text-[11px] font-bold uppercase tracking-[0.24em]" style={{ color: p.accentMain }}>
                    флагман платформы · мотосервис
                  </p>
                  <h3 className="mt-3 text-2xl font-black uppercase tracking-tight sm:text-3xl">
                    Moto<span style={{ color: p.accentMain }}>.</span>selection
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: p.textSecondary }}>
                    Мотосервис из Нижнего Новгорода: обучение, подбор, ТО, хранение, детейлинг и
                    эвакуация 24/7. Первый экипаж платформы со своим лендингом — копия
                    moto-selection.ru, синхронизированная с каталогом экипажа.
                  </p>
                  <div className="font-jb mt-5 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.12em]">
                    {["8 услуг", "7 городов", "24/7"].map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full border px-3 py-1"
                        style={{ borderColor: p.borderSoft, color: p.textSecondary }}
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <Link
                      href="/moto-selection"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-xs font-bold uppercase tracking-[0.1em] transition hover:brightness-110 active:scale-95"
                      style={{ background: p.accentMain, color: p.bgBase }}
                    >
                      Открыть лендинг
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                    <Link
                      href={MS_WEB_CATALOG}
                      className="inline-flex h-11 items-center justify-center rounded-full border px-6 text-xs font-bold uppercase tracking-[0.1em] transition active:scale-95"
                      style={{ borderColor: `${p.textPrimary}44`, color: p.textPrimary }}
                    >
                      Каталог экипажа
                    </Link>
                  </div>
                  {/* Deep links в разделы экипажа (boss 2026-10-25: «add proper
                      links to moto-selection crew winter storage from landing,
                      and for services, maybe even using deep links via
                      startappparamrouter»). storage_moto-selection / crew_
                      moto-selection роутит сам Mini App (startapp-параметры). */}
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                    <a
                      href={MS_TG_STORAGE}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-jb inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition hover:opacity-100"
                      style={{ color: p.accentMain }}
                    >
                      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: p.accentMain }} aria-hidden />
                      зимнее хранение · mini app
                    </a>
                    <a
                      href={MS_TG_CATALOG}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-jb inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition hover:opacity-100"
                      style={{ color: p.accentMain }}
                    >
                      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: p.accentMain }} aria-hidden />
                      8 услуг · mini app
                    </a>
                  </div>
                </div>
                <div className="relative min-h-56 lg:min-h-full">
                  <Image
                    src={IMG.motoHero}
                    alt="Moto.selection — Harley на закате"
                    fill
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    className="object-cover"
                  />
                  <div
                    className="absolute inset-0"
                    style={{ background: `linear-gradient(90deg, ${p.bgCard} 0%, transparent 40%)` }}
                    aria-hidden
                  />
                </div>
              </SpotlightCard>
            </Reveal>

            {/* Остальные витрины бизнес-кейсов (task 144, босс 2026-10-27: только
                логотипы, название на hover/долгом тапе — сквозной
                PartnerLogoGrid, как на всех лендингах) */}
            <Reveal delay={0.12}>
              <div className="mt-4">
                <PartnerLogoGrid
                  accent={p.accentMain}
                  columns={5}
                  ariaLabel="Витрины экипажей пайплайна"
                  partners={PARTNER_LOGOS}
                />
              </div>
            </Reveal>
          </section>

          {/* ── 08 · ФРАНШИЗА (task197: босс нашёл №15 из лид-листа — Motoclub,
              франшиза эндуро-проката, сайт франшизы от той же студии
              (motoclub-buisness.ru): пайки LOW/BASE/PRO — до 3 / от 3,5 /
              от 5 млн ₽, окупаемость 12–18 мес, этапы «договор → смета →
              помещение → запуск», форма «имя + телефон». Наш ответ: цифровая
              инфраструктура франшизы (витрина, каталог, договоры, бот, панель
              сети) — 0 ₽, обкатана на VIP BIKE и витринах платформы. ─────── */}
          <section id="franchize" className="relative isolate scroll-mt-20 overflow-hidden">
            <SlyGhostWord word="франшиза" />
            <Reveal>
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                08 · франшиза
              </p>
              <h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Франшиза — это <span style={{ color: p.accentMain }}>экипаж на платформе</span>. Не паёк за 5 миллионов.
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                Классическая франшиза продаёт бренд и регламенты: паёк 3–5 млн ₽, окупаемость
                12–18 месяцев, сайт филиала обычно заказывают отдельно. Цифровую половину франшизы мы
                отдаём бесплатно: витрина под бренд, каталог, договоры и бот уже обкатаны на
                живом прокате VIP BIKE.
              </p>
            </Reveal>
            {/* стадии запуска — как «этапы открытия филиала», только за вечер */}
            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
              {FRANCHIZE_STAGES.map((s, i) => (
                <Reveal key={s.n} delay={0.05 + (i % 4) * 0.06}>
                  <div
                    className="h-full rounded-2xl border p-6"
                    style={{ background: p.bgCard, borderColor: p.borderSoft }}
                  >
                    <span
                      className="font-jb text-[11px] font-bold uppercase tracking-[0.2em]"
                      style={{ color: p.accentMain }}
                    >
                      этап {s.n}
                    </span>
                    <h3 className="mt-2 text-lg font-black uppercase tracking-tight">{s.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{ color: p.textSecondary }}>
                      {s.text}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
            {/* левелы масштаба — против пайков LOW/BASE/PRO */}
            <div className="mt-6 grid gap-4 lg:grid-cols-3 lg:gap-5">
              {FRANCHIZE_LEVELS.map((lvl, i) => (
                <Reveal key={lvl.name} delay={0.08 + i * 0.07}>
                  <div
                    className="h-full rounded-2xl border p-7"
                    style={{ background: p.bgCard, borderColor: i === 2 ? `${p.accentMain}55` : p.borderSoft }}
                  >
                    <h3 className="text-lg font-black uppercase tracking-tight">{lvl.name}</h3>
                    <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{ color: p.textSecondary }}>
                      {lvl.text}
                    </p>
                    <p className="mt-4 flex items-baseline gap-2">
                      <span className="text-2xl font-black" style={{ color: p.accentMain }}>
                        {lvl.price}
                      </span>
                      <span className="text-xs" style={{ color: p.textSecondary }}>
                        вход на платформе
                      </span>
                    </p>
                    <p className="mt-2 text-[11px] leading-relaxed" style={{ color: p.textSecondary }}>
                      {lvl.ref}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
            {/* что входит + живые франшизы + CTA */}
            <Reveal delay={0.16}>
              <div className="mt-6 flex flex-wrap gap-2">
                {FRANCHIZE_INCLUDES.map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border px-3 py-1 text-[11px]"
                    style={{ borderColor: p.borderSoft, color: p.textSecondary }}
                  >
                    {chip}
                  </span>
                ))}
              </div>
              <p className="mt-5 max-w-3xl text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                Живые франшизы платформы — в{" "}
                <Link
                  href="#partners"
                  className="underline decoration-dotted underline-offset-4"
                  style={{ color: p.accentMain }}
                >
                  портфолио выше
                </Link>
                : VIP BIKE Rental, Moto.selection, МотоТех НН, LEORUS, georg-electro — у каждой
                свой бренд и каталог на общем движке.
              </p>
              <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/franchize/create"
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-full px-8 text-sm font-bold uppercase tracking-[0.08em] transition hover:brightness-110 active:scale-95"
                  style={{ background: p.accentMain, color: p.bgBase, boxShadow: `0 0 24px ${p.accentMain}44` }}
                >
                  Открыть филиал
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
                <p className="max-w-md text-xs leading-relaxed" style={{ color: p.textSecondary }}>
                  Паёк 0 ₽ и окупается мгновенно — окупать нечего. Помещение, технику и людей
                  придётся докупить самостоятельно: с этим бессильна даже ИИ.
                </p>
              </div>
            </Reveal>
          </section>
          </>)}

          {/* ── 09 · АВТОР. Карточка человека + что он отдаёт студии.
              Две карточки ниже — кто строит и где это уже в бою (VIP BIKE).
              Без приватных цифр сезона. */}
          <section id="author" className="relative isolate scroll-mt-20 overflow-hidden">
            <SlyGhostWord word="автор" />
            <Reveal>
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                09 · обо мне
              </p>
              <p className="font-jb mt-3 text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: p.accentMain }}>
                независимая продуктовая студия · Нижний Новгород / удалённо
              </p>
              <h2 className="mt-3 max-w-4xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Павел. 13 лет в разработке — и теперь <span style={{ color: p.accentMain }}>строю своё.</span>
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                Я не пришёл в разработку вчера и не начал с промптов. За плечами — около тринадцати
                лет инженерной работы: от C++ и Java до архитектуры, интеграций и систем, где
                ошибка быстро становится чьей-то реальной проблемой. Этот опыт никуда не делся —
                просто теперь я направляю его на собственные продукты и задачи бизнеса.
              </p>
              <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                В какой-то момент мне стало интереснее не добавлять ещё один слой корпоративной
                сложности, а доводить идею до инструмента, которым человек пользуется каждый день.
                Так я прошёл через no-code и low-code к TypeScript, React и полноценной веб-разработке.
                Сейчас развиваю SLY13 и oneSitePlsBot: собираю сайты, каталоги, Telegram Mini Apps,
                внутренние панели и автоматизацию вокруг реальных процессов.
              </p>
              <p className="mt-4 max-w-3xl border-l-2 pl-5 text-base font-medium leading-relaxed" style={{ borderColor: p.accentMain, color: p.textPrimary }}>
                ИИ здесь — ускоритель, а не авторитет и не волшебная кнопка. Он помогает исследовать
                незнакомый код, быстро проверять гипотезы и снимать рутину. Архитектуру, продуктовые
                решения, проверку и ответственность за результат я оставляю за собой.
              </p>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                Мой принцип простой: сначала понять, как на самом деле работает бизнес; потом
                убрать лишние ручные действия; затем показать живой результат. Не обещаю магию —
                показываю работающие сценарии, ограничения и следующий шаг.
              </p>
            </Reveal>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { n: "01", title: "Инженерный фундамент", text: "C++ и Java, системное мышление, интеграции и ответственность за работающий код." },
                { n: "02", title: "Поворот к продукту", text: "От no-code и low-code — к TypeScript, React и собственным цифровым продуктам." },
                { n: "03", title: "Своя мастерская", text: "oneSitePlsBot · GitHub · Supabase · Vercel. Идея превращается в продукт, который можно открыть и проверить." },
              ].map((step) => (
                <Reveal key={step.n} delay={Number(step.n) * 0.04}>
                  <article className="h-full rounded-2xl border p-5" style={{ background: p.bgCard, borderColor: p.borderSoft }}>
                    <p className="font-jb text-[11px] font-bold tracking-[0.2em]" style={{ color: p.accentMain }}>{step.n} / STORY</p>
                    <h3 className="mt-3 text-base font-black" style={{ color: p.textPrimary }}>{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: p.textSecondary }}>{step.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>

            {/* CASE STUDY · конкретный продукт вместо абстрактного списка навыков */}
            <div id="case-study" className="mt-14 scroll-mt-24 border-t pt-12" style={{ borderColor: p.borderSoft }}>
              <Reveal>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-jb text-[11px] font-bold uppercase tracking-[0.28em]" style={{ color: p.accentMain }}>
                    case file / 001
                  </p>
                  <span className="font-jb rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.16em]" style={{ borderColor: p.accentMain + "66", color: p.accentMain }}>
                    SLY13 · продукт в развитии
                  </span>
                </div>
                <h3 className="mt-4 max-w-3xl text-2xl font-black leading-tight tracking-tight sm:text-4xl">
                  От заявки до учёта — <span style={{ color: p.accentMain }}>одна связанная система.</span>
                </h3>
                <p className="mt-4 max-w-3xl text-sm leading-relaxed sm:text-base" style={{ color: p.textSecondary }}>
                  Кейс вырос из операционной задачи реального проката. Вместо набора разрозненных
                  таблиц и чатов я развиваю единый продукт, в котором клиентский путь связан
                  с работой команды и внутренним учётом.
                </p>
              </Reveal>

              <div className="mt-8 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
                <Reveal>
                  <SpotlightCard className="relative min-h-[390px] overflow-hidden rounded-2xl border" style={{ background: p.bgCard, borderColor: p.borderSoft }}>
                    <Image
                      src={AUTHOR_IMG}
                      alt="Электробайк Sequence Zero из каталога VIP BIKE"
                      fill
                      sizes="(max-width: 1024px) 100vw, 52vw"
                      className="object-cover"
                    />
                    <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, ${p.bgBase}12 10%, ${p.bgBase}20 42%, ${p.bgBase}F2 100%)` }} aria-hidden />
                    <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full border px-3 py-1.5 backdrop-blur" style={{ borderColor: p.textPrimary + "33", background: p.bgBase + "99" }}>
                      <span className="h-2 w-2 rounded-full" style={{ background: p.accentMain, boxShadow: `0 0 10px ${p.accentMain}` }} />
                      <span className="font-jb text-[10px] uppercase tracking-[0.18em]" style={{ color: p.textPrimary }}>реальный бизнес-контекст</span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                      <p className="font-jb text-[10px] uppercase tracking-[0.22em]" style={{ color: p.accentMain }}>полевой кейс · нижний новгород</p>
                      <h4 className="mt-2 text-3xl font-black">VIP BIKE</h4>
                      <p className="mt-2 max-w-md text-sm leading-relaxed" style={{ color: p.textPrimary }}>
                        Прокат электромотоциклов — среда, на которой проверяются сценарии каталога,
                        заявок, аренды, документов и работы команды.
                      </p>
                      <Link href="/franchize/vip-bike" className="mt-5 inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-bold uppercase tracking-[0.1em]" style={{ background: p.accentMain, color: p.bgBase }}>
                        Открыть живую витрину <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                      </Link>
                    </div>
                  </SpotlightCard>
                </Reveal>

                <Reveal delay={0.08}>
                  <div className="flex h-full flex-col rounded-2xl border p-5 sm:p-7" style={{ background: p.bgCard, borderColor: p.borderSoft }}>
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-jb text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: p.accentMain }}>схема продукта</p>
                      <span className="font-jb text-[10px]" style={{ color: p.textSecondary }}>high-level view</span>
                    </div>
                    <div className="mt-6 rounded-xl border p-4" style={{ borderColor: p.borderSoft, background: p.bgBase }}>
                      <p className="font-jb text-[10px] uppercase tracking-[0.16em]" style={{ color: p.textSecondary }}>01 · точки входа</p>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {["Веб-витрина", "Telegram Mini App"].map((item) => (
                          <div key={item} className="rounded-lg border px-3 py-3 text-center text-xs font-semibold" style={{ borderColor: p.accentMain + "55", color: p.textPrimary }}>{item}</div>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-center py-2"><ChevronDown className="h-5 w-5" style={{ color: p.accentMain }} aria-hidden /></div>
                    <div className="rounded-xl border p-4" style={{ borderColor: p.borderSoft, background: p.bgBase }}>
                      <p className="font-jb text-[10px] uppercase tracking-[0.16em]" style={{ color: p.textSecondary }}>02 · приложение и API</p>
                      <div className="mt-3 rounded-lg px-3 py-3 text-center text-sm font-bold" style={{ background: p.accentMain + "18", color: p.accentMain }}>Next.js · TypeScript · бизнес-логика</div>
                    </div>
                    <div className="flex justify-center py-2"><ChevronDown className="h-5 w-5" style={{ color: p.accentMain }} aria-hidden /></div>
                    <div className="rounded-xl border p-4" style={{ borderColor: p.borderSoft, background: p.bgBase }}>
                      <p className="font-jb text-[10px] uppercase tracking-[0.16em]" style={{ color: p.textSecondary }}>03 · данные и процессы</p>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {["Supabase / PostgreSQL", "Документы и аналитика", "Роли и доступы", "Финансовые сценарии"].map((item) => (
                          <div key={item} className="rounded-lg px-3 py-2 text-center text-[11px] leading-snug" style={{ background: p.bgCard, color: p.textSecondary }}>{item}</div>
                        ))}
                      </div>
                    </div>
                    <p className="mt-auto pt-5 text-xs leading-relaxed" style={{ color: p.textSecondary }}>
                      Схема показывает основные уровни продукта, а не исчерпывающую карту всех сервисов и интеграций.
                    </p>
                  </div>
                </Reveal>
              </div>

              <div className="mt-8">
                <Reveal>
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="font-jb text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: p.accentMain }}>real product screens</p>
                      <h4 className="mt-2 text-xl font-black tracking-tight">Не концепт. Экраны действующего продукта.</h4>
                    </div>
                    <p className="max-w-sm text-xs leading-relaxed" style={{ color: p.textSecondary }}>
                      Реальные мобильные снимки страниц VIP BIKE из feature-tour, а не нарисованные макеты.
                    </p>
                  </div>
                </Reveal>
                <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {CASE_STUDY_SCREENS.map((screen, index) => {
                    const feature = TOUR_FEATURES.find((item) => item.key === screen.key);
                    if (!feature?.preview) return null;
                    return (
                      <Reveal key={screen.key} delay={0.04 * index}>
                        <SpotlightCard className="h-full overflow-hidden rounded-2xl border p-3" style={{ background: p.bgCard, borderColor: p.borderSoft }}>
                          <div className="flex h-64 items-center justify-center overflow-hidden rounded-xl border" style={{ borderColor: p.borderSoft, background: "#080d12" }}>
                            <Image
                              src={feature.preview}
                              alt={`Реальный экран продукта: ${screen.label}`}
                              width={620}
                              height={1344}
                              unoptimized
                              sizes="(max-width: 640px) 45vw, (max-width: 1280px) 40vw, 20vw"
                              className="h-full w-auto max-w-full object-contain object-top"
                            />
                          </div>
                          <div className="px-1 pb-1 pt-4">
                            <p className="font-jb text-[9px] font-bold uppercase tracking-[0.18em]" style={{ color: p.accentMain }}>
                              screen / {String(index + 1).padStart(2, "0")}
                            </p>
                            <h5 className="mt-2 text-sm font-bold">{screen.label}</h5>
                            <p className="mt-1 text-xs leading-relaxed" style={{ color: p.textSecondary }}>{screen.description}</p>
                            <Link href={feature.href} className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em]" style={{ color: p.accentMain }}>
                              Открыть экран <ChevronRight className="h-3 w-3" aria-hidden />
                            </Link>
                          </div>
                        </SpotlightCard>
                      </Reveal>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  { n: "01", title: "Клиентский путь", text: "Каталог → заявка → бронь: интерфейс должен передавать корректные данные дальше по системе." },
                  { n: "02", title: "Операционная работа", text: "Роли команды, документы, залоги и статусы связывают клиентскую заявку с реальным процессом аренды." },
                  { n: "03", title: "Контроль и развитие", text: "Структура данных, финансовые сценарии и аналитика помогают видеть не только страницу, но и работу бизнеса." },
                ].map((item) => (
                  <SpotlightCard key={item.n} className="rounded-xl border p-5" style={{ background: p.bgCard, borderColor: p.borderSoft }}>
                    <p className="font-jb text-[10px] font-bold tracking-[0.2em]" style={{ color: p.accentMain }}>{item.n} / FIELD NOTE</p>
                    <h4 className="mt-2 text-base font-bold">{item.title}</h4>
                    <p className="mt-2 text-xs leading-relaxed" style={{ color: p.textSecondary }}>{item.text}</p>
                  </SpotlightCard>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a href="https://github.com/salavey13/carTest" target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full px-6 text-xs font-bold uppercase tracking-[0.1em]" style={{ background: p.accentMain, color: p.bgBase }}>
                  Изучить исходный код <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                </a>
                <a href="https://t.me/oneBikePlsBot/sly13" target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-full border px-6 text-xs font-bold uppercase tracking-[0.1em]" style={{ borderColor: p.accentMain + "66", color: p.accentMain }}>
                  Открыть Mini App
                </a>
              </div>

              <div className="mt-12 border-t pt-8" style={{ borderColor: p.borderSoft }}>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="font-jb text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: p.accentMain }}>engineering notes</p>
                    <h4 className="mt-2 text-xl font-black tracking-tight">Не только собрать. Ещё и не сломать.</h4>
                  </div>
                  <p className="max-w-sm text-xs leading-relaxed" style={{ color: p.textSecondary }}>Три небольших решения из самого проекта — о надёжности, совместимости и сохранении пользовательского пути.</p>
                </div>
                <div className="mt-5 grid gap-3 md:grid-cols-3">
                  {[
                    { file: "page.tsx · resilience", title: "Страница переживает сбой БД", text: "Если Supabase временно недоступен, серверная страница использует безопасную палитру по умолчанию вместо того, чтобы уронить всю витрину." },
                    { file: "routing · compatibility", title: "Старые ссылки продолжают жить", text: "У /salavey13 есть канонический адрес, а прежний /sly13 перенаправляется на него — без разрыва старых ссылок." },
                    { file: "FeedbackModal · callback-lead", title: "Редизайн не теряет заявки", text: "Портфолио и кейс добавлены поверх существующей формы обратной связи: путь обращения клиента остаётся подключённым." },
                  ].map((note) => (
                    <div key={note.file} className="rounded-xl border p-5" style={{ background: p.bgCard, borderColor: p.borderSoft }}>
                      <p className="font-jb text-[10px] uppercase tracking-[0.12em]" style={{ color: p.accentMain }}>{note.file}</p>
                      <h5 className="mt-2 text-sm font-bold">{note.title}</h5>
                      <p className="mt-2 text-xs leading-relaxed" style={{ color: p.textSecondary }}>{note.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STUDIO_OFFER.map((item, i) => (
                <Reveal key={item.title} delay={0.04 + i * 0.05}>
                  <SpotlightCard
                    className="h-full rounded-2xl border p-5"
                    style={{ background: p.bgCard, borderColor: p.borderSoft }}
                  >
                    <p className="font-jb text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: p.accentMain }}>
                      студии · {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-2 text-base font-black tracking-tight">{item.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{ color: p.textSecondary }}>
                      {item.text}
                    </p>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
            <div className="mt-6 grid gap-4 lg:grid-cols-2 lg:gap-6">
              {/* разработчик: кто и на чём это делает */}
              <Reveal>
                <SpotlightCard
                  className="h-full rounded-2xl border p-6 sm:p-8"
                  style={{ background: p.bgCard, borderColor: p.borderSoft }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span
                      className="font-jb flex h-14 w-14 select-none items-center justify-center rounded-xl text-lg font-black"
                      style={{
                        background: `${p.accentMain}1A`,
                        color: p.accentMain,
                        border: `1px solid ${p.accentMain}55`,
                        boxShadow: `0 0 18px ${p.accentMain}33`,
                      }}
                      aria-hidden
                    >
                      S13
                    </span>
                    <span
                      className="font-jb rounded-full border px-3 py-1 text-[11px] uppercase tracking-[0.18em]"
                      style={{ borderColor: p.borderSoft, color: p.textSecondary }}
                    >
                      Нижний Новгород
                    </span>
                  </div>
                  <p className="font-jb mt-6 text-[11px] uppercase tracking-[0.2em]" style={{ color: p.textSecondary }}>
                    разработчик · основатель SLY13
                  </p>
                  <h3 className="mt-1 text-2xl font-black tracking-tight">Павел · salavey13</h3>
                  <p className="mt-3 text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                    Развиваю продукт от интерфейса до серверной логики: каталог, заявки, аренды,
                    документы, роли и финансовые сценарии. Не выдаю себя за senior — хочу расти
                    в команде и готов показать конкретный код и рабочие пользовательские сценарии.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {STACK_CHIPS.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full border px-3 py-1 text-[11px]"
                        style={{ borderColor: p.borderSoft, color: p.textSecondary }}
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <a
                      href="https://t.me/SALAVEY13"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-bold uppercase tracking-[0.08em] transition hover:brightness-110"
                      style={{ background: p.accentMain, color: p.bgBase }}
                    >
                      <FaTelegramPlane className="h-3.5 w-3.5" aria-hidden /> @SALAVEY13
                    </a>
                    <a
                      href="mailto:salavey13@gmail.com"
                      className="font-jb inline-flex h-10 items-center rounded-full border px-5 text-xs font-semibold transition hover:opacity-80"
                      style={{ borderColor: `${p.textPrimary}44`, color: p.textPrimary }}
                    >
                      salavey13@gmail.com
                    </a>
                    <a
                      href="https://github.com/salavey13/carTest"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-jb inline-flex h-10 items-center rounded-full border px-5 text-xs font-semibold transition hover:opacity-80"
                      style={{ borderColor: `${p.accentMain}66`, color: p.accentMain }}
                    >
                      GitHub · исходный код
                    </a>
                  </div>
                </SpotlightCard>
              </Reveal>
              {/* боевой экипаж: где это уже работает */}
              <Reveal delay={0.1}>
                <SpotlightCard
                  className="sly-svc group relative min-h-[380px] overflow-hidden rounded-2xl border"
                  style={{ background: p.bgCard, borderColor: p.borderSoft }}
                >
                  <Image
                    src={AUTHOR_IMG}
                    alt="Электробайк боевого экипажа VIP BIKE"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <div className="sly-glass absolute inset-0" aria-hidden />
                  <span
                    className="font-jb absolute right-3 top-3 z-10 rounded-full px-2.5 py-1 text-[11px] font-bold"
                    style={{ background: p.accentMain, color: p.bgBase }}
                  >
                    Live
                  </span>
                  <div className="relative z-10 flex h-full min-h-[380px] flex-col justify-end p-6 sm:p-8">
                    <p className="font-jb text-[11px] uppercase tracking-[0.2em]" style={{ color: p.textSecondary }}>
                      первый клиент платформы · Нижний Новгород
                    </p>
                    <h3 className="mt-1 text-2xl font-black tracking-tight">VIP BIKE</h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                      Прокат электробайков, работающий на платформе с первого дня: заказы из
                      Telegram Mini App, договоры с OCR паспорта и ВУ, залоги, касса, смены и
                      зарплаты операторов.
                    </p>
                    <div className="mt-5">
                      <div className="flex flex-wrap gap-3">
                        <Link
                          href="/franchize/vip-bike"
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-xs font-bold uppercase tracking-[0.1em] transition hover:brightness-110"
                          style={{ background: p.accentMain, color: p.bgBase }}
                        >
                          Смотреть продукт
                          <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                        </Link>
                        <a
                          href="https://t.me/oneBikePlsBot/sly13"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-11 items-center justify-center rounded-full border px-6 text-xs font-bold uppercase tracking-[0.1em] transition hover:brightness-110"
                          style={{ borderColor: `${p.accentMain}66`, color: p.accentMain }}
                        >
                          Открыть Mini App
                        </a>
                      </div>
                    </div>
                  </div>
                </SpotlightCard>
              </Reveal>
            </div>
          </section>

          {/* ── 10 · FAQ (task175, урок №8 OpenAI: возражения убитые заранее) ─
              Пять вопросов-страха ДО разговора; закрывает секция с тем же
              CTA «Подключить экипаж» (урок №5: один CTA, повторённый ×3). */}
          <section id="faq" className="relative isolate scroll-mt-20 overflow-hidden">
            <SlyGhostWord word="вопросы" />
            <Reveal>
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: p.accentMain }}>
                10 · вопросы
              </p>
              <h2 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Проверь, что спрашивают <span style={{ color: p.accentMain }}>до тебя</span>
              </h2>
              <p className="mt-4 max-w-3xl text-base leading-relaxed md:text-lg" style={{ color: p.textSecondary }}>
                Пять ответов, которые экономят один разговор.
              </p>
            </Reveal>
            <div className="mt-9 grid gap-4 md:grid-cols-2">
              {FAQ.map((f, i) => (
                <Reveal key={f.q} delay={0.04 + (i % 2) * 0.07}>
                  <SpotlightCard
                    className="sly-lift h-full rounded-2xl border p-6"
                    style={{ background: p.bgCard, borderColor: p.borderSoft }}
                  >
                    <div className="font-jb text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: p.accentMain }}>
                      вопрос {String(i + 1).padStart(2, "0")}
                    </div>
                    <h3 className="mt-2 text-base font-bold" style={{ color: p.textPrimary }}>
                      {f.q}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: p.textSecondary }}>
                      {f.a}
                    </p>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.15}>
              <p className="mt-8 text-center text-sm" style={{ color: p.textSecondary }}>
                Не нашёл свой вопрос? Один разговор на 15 минут закроет остальные —{" "}
                <Link
                  href="/franchize/sly13"
                  className="underline decoration-dotted underline-offset-4"
                  style={{ color: p.accentMain }}
                >
                  Подключить экипаж
                </Link>
              </p>
            </Reveal>
          </section>

          {/* task241: GATE 03 — квалификация (эволюция task240, теперь инлайн,
              а не оверлей). Успешная заявка → gateLevel 3 → открыт финальный CTA
              и контакты. Автор/кейс/FAQ выше открыты всем — не тотальный блокер. */}
          <GateQualificationBand
            palette={p}
            problems={gateProblems}
            onPass={() => setGateLevel((l) => (l < 3 ? 3 : l))}
          />

          {gateLevel >= 3 && (<>
          {/* ── ФИНАЛЬНЫЙ CTA (picture background) ────────────────────────── */}
          <section
            ref={ctaRef}
            className="relative -mx-4 overflow-hidden rounded-none border-y px-4 py-20 text-center sm:-mx-6 sm:px-6 sm:py-24"
            style={{ borderColor: p.borderSoft }}
          >
            <ParallaxBg
              targetRef={ctaRef}
              src={IMG.cta}
              scrim={`linear-gradient(to bottom, ${p.bgBase}E6, ${p.bgBase}B3 45%, ${p.bgBase}F2)`}
              glow={`radial-gradient(50% 55% at 50% 45%, ${p.accentMain}1C 0%, transparent 70%)`}
            />
            <div className="relative z-10 mx-auto max-w-2xl">
              <Reveal>
                <h2 className="text-2xl font-black tracking-tight sm:text-4xl">
                  Есть прокат, сервис или продажи — нужна <span style={{ color: p.accentMain }}>такая же витрина?</span>
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed md:text-base" style={{ color: p.textSecondary }}>
                  Напишите: покажу живой экипаж изнутри, посчитаем запуск под ваш каталог и город.
                </p>
              </Reveal>
              <Reveal delay={0.12}>
                <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                  {/* Форма заявки модалкой — та же механика, что на
                      /moto-selection: существующий callback-lead endpoint,
                      заявка летит в CRM + Telegram (ADMIN_CHAT_ID = salavey13;
                      когда у sly13 появится экипаж/владелец — уведомления
                      подхватятся автоматически из ростера экипажа). */}
                  <button
                    type="button"
                    data-lead-modal-open
                    className="inline-flex h-12 items-center justify-center rounded-full px-8 text-sm font-black uppercase tracking-[0.08em] text-black transition hover:brightness-110 active:scale-95"
                    style={{ background: `linear-gradient(135deg, ${p.accentMainHover} 0%, ${p.accentMain} 65%)` }}
                  >
                    Подключить экипаж
                  </button>
                  <a
                    href="https://t.me/SALAVEY13"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full border px-8 text-sm font-bold uppercase tracking-[0.08em] transition hover:brightness-110 active:scale-95"
                    style={{ borderColor: `${p.accentMain}66`, color: p.accentMain }}
                  >
                    <FaTelegramPlane className="mr-1 inline" aria-hidden /> @SALAVEY13
                  </a>
                  <Link
                    href="/franchize/sly13/contacts"
                    className="inline-flex h-12 items-center justify-center rounded-full border px-8 text-sm font-bold uppercase tracking-[0.08em] transition active:scale-95"
                    style={{ borderColor: `${p.textPrimary}44`, color: p.textPrimary }}
                  >
                    Контакты
                  </Link>
                </div>
                <p className="mt-6 text-sm" style={{ color: p.textSecondary }}>
                  Или посмотрите витрину партнёра —{" "}
                  <Link href="/moto-selection" className="underline decoration-dotted underline-offset-4" style={{ color: p.accentMain }}>
                    мотосервис Moto.selection
                  </Link>
                </p>
              </Reveal>
            </div>
          </section>
          </>)}
        </main>

        {/* ── ГИГАНТСКИЙ ВОРДМАРК (task 145) — ДНК /moto-selection: гост-текст
            ровно на всю ширину экрана перед подвалом (SVG textLength).
            JetBrains Mono — фирменный шрифт витрины; «13» — акцентная. */}
        <div className="border-t py-5" style={{ borderColor: p.borderSoft }} aria-hidden>
          <GhostWordmark
            parts={[
              { text: "SLY", color: p.textPrimary, opacity: 0.05 },
              { text: "13", color: p.accentMain, opacity: 0.35 },
            ]}
            fontFamily="'JetBrains Mono', ui-monospace, monospace"
          />
        </div>

        {/* ── FOOTER (собственный) ─────────────────────────────────────────── */}
        <footer className="border-t" style={{ borderColor: p.borderSoft, background: `${p.bgBase}` }}>
          <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
            <div>
              <p className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.22em]" style={{ color: p.textPrimary }}>
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ background: p.accentMain, boxShadow: `0 0 10px ${p.accentMain}` }}
                  aria-hidden
                />
                SLY<span style={{ color: p.accentMain }}>13</span>
              </p>
              <p className="mt-3 text-xs leading-relaxed" style={{ color: p.textSecondary }}>
                Личная витрина salavey13. Платформа франшиз проката: витрины экипажей, каталоги,
                заказы, аналитика — Next.js + Supabase + Telegram Mini App.
              </p>
              {/* task167: контакты, слитые из статичного salavey13.html —
                  адрес площадки (реальный hq vip-bike, пл. Комсомольская 2)
                  ведёт на главный сайт vip-bike.ru (не rental-subdomain) */}
              <a
                href="https://vip-bike.ru"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-xs transition hover:opacity-80"
                style={{ color: p.textSecondary }}
              >
                пл. Комсомольская, 2 · Нижний Новгород →
              </a>
              {/* djorudjov — телефон из визитки /interview (guest card, низ страницы):
                  bold-номер + мелкая uppercase-подпись, как vc-item там */}
              <div className="mt-4 flex flex-col gap-1.5 text-xs">
                <a href="tel:+79877453737" className="group flex items-baseline gap-2">
                  <span
                    className="font-bold tracking-wide transition group-hover:text-[var(--sly-accent)]"
                    style={{ color: p.textPrimary }}
                  >
                    +7 987 745-37-37
                  </span>
                  <span
                    className="text-[10px] uppercase tracking-[0.14em]"
                    style={{ color: p.textSecondary }}
                  >
                    телефон · можно звонить
                  </span>
                </a>
                <a href="https://t.me/DJORUDJOV" target="_blank" rel="noopener noreferrer" className="group flex items-baseline gap-2">
                  <span
                    className="font-bold tracking-wide transition group-hover:text-[var(--sly-accent)]"
                    style={{ color: p.textPrimary }}
                  >
                    t.me/DJORUDJOV
                  </span>
                  <span
                    className="text-[10px] uppercase tracking-[0.14em]"
                    style={{ color: p.textSecondary }}
                  >
                    телеграм · отвечает лично
                  </span>
                </a>
              </div>
            </div>
            <div>
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: p.textSecondary }}>
                навигация
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {visibleNavLinks.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="transition hover:opacity-100" style={{ color: p.textSecondary }}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-jb text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: p.textSecondary }}>
                платформа и партнёры
              </p>
              <ul className="mt-3 space-y-2 text-sm" style={{ color: p.textSecondary }}>
                <li>
                  <Link href="/franchize/sly13" className="transition hover:text-[var(--sly-accent)]" style={{ color: p.textSecondary }}>
                    Витрина экипажа sly13
                  </Link>
                </li>
                <li>
                  <Link href="/franchize/vip-bike" className="transition hover:text-[var(--sly-accent)]" style={{ color: p.textSecondary }}>
                    Боевой экипаж VIP BIKE
                  </Link>
                </li>
                <li>
                  <Link href="/moto-selection" className="transition hover:text-[var(--sly-accent)]" style={{ color: p.textSecondary }}>
                    Партнёр · Moto.selection
                  </Link>
                </li>
                <li>
                  <a href="https://github.com/salavey13" target="_blank" rel="noopener noreferrer" className="transition hover:text-[var(--sly-accent)]" style={{ color: p.textSecondary }}>
                    GitHub · salavey13
                  </a>
                </li>
                <li>
                  <a href="https://t.me/SALAVEY13" target="_blank" rel="noopener noreferrer" className="transition hover:text-[var(--sly-accent)]" style={{ color: p.textSecondary }}>
                    Telegram · @SALAVEY13
                  </a>
                </li>
                <li>
                  <a href="mailto:salavey13@gmail.com" className="transition hover:text-[var(--sly-accent)]" style={{ color: p.textSecondary }}>
                    salavey13@gmail.com
                  </a>
                </li>
                <li>
                  <a href="https://t.me/oneBikePlsBot" target="_blank" rel="noopener noreferrer" className="transition hover:text-[var(--sly-accent)]" style={{ color: p.textSecondary }}>
                    Бот заказов · oneBikePlsBot
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t px-4 py-5 sm:px-6" style={{ borderColor: p.borderSoft }}>
            <p className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 text-[11px]" style={{ color: p.textSecondary }}>
              <span>
                © 2026 SLY13 · платформа франшиз: витрина, лиды, аренда, деньги, команда — на одном движке
              </span>
              <button
                type="button"
                onClick={() => setEggOpen(true)}
                className="font-jb uppercase tracking-[0.14em] underline decoration-dotted underline-offset-4 transition hover:text-[var(--sly-accent)]"
                style={{ color: p.textSecondary }}
              >
                пасхалка: создание экипажей уже в мейнстриме
              </button>
            </p>
          </div>
        </footer>

        {/* task241: the qualification gate is no longer a fixed full-page overlay.
            It is woven into the flow as GatePainBand (after «01 платформа»),
            GateChecklistBand (before «05 услуги») and GateQualificationBand
            (before the final CTA) — each unlocks its own zone of the landing. */}

        {/* task177 2026-11-12: пасхалка — скрин Cyberpunk TCG (новый трейлер):
            «BUILD YOUR CREW» — создание экипажей официально в мейнстриме.
            Клик по фону/крестик закрывают. */}
        <AnimatePresence>
          {eggOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/90 p-4 sm:p-8"
              onClick={() => setEggOpen(false)}
              role="dialog"
              aria-modal="true"
              aria-label="Пасхалка: Cyberpunk TCG — Build Your Crew"
            >
              <motion.figure
                initial={{ scale: 0.94, y: 14 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.96, y: 8 }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                className="relative my-auto w-full max-w-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setEggOpen(false)}
                  aria-label="Закрыть пасхалку"
                  className="absolute -top-3 -right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border text-lg leading-none transition"
                  style={{ borderColor: p.borderSoft, background: p.bgCard, color: p.textPrimary }}
                >
                  ×
                </button>
                <Image
                  src="/images/cyberpunk-tcg-build-your-crew.png"
                  alt="Cyberpunk TCG — Build Your Crew: скрин нового трейлера"
                  width={1919}
                  height={904}
                  className="h-auto w-full rounded-lg border shadow-2xl"
                  style={{ borderColor: p.accentMain }}
                />
                <figcaption className="mt-3 text-center text-sm" style={{ color: p.textSecondary }}>
                  Cyberpunk TCG: «BUILD YOUR CREW» — скрин нового трейлера.{" "}
                  <span style={{ color: p.accentMain }}>
                    Создание экипажей официально в мейнстриме — добро пожаловать в клуб.
                  </span>
                </figcaption>
              </motion.figure>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

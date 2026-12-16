"use client";

// task241 2026-12-15 (boss: «i wanted gates to unlock respective part of the
// landing, not be a total blocker right away»): одиночный fixed-оверлей из
// task240 (закрывал ВСЮ страницу с первого кадра — hard stop) перепилен на
// ТРИ инлайн-гейта, вплетённые в поток лендинга. Страница рендерится сразу;
// каждый гейт открывает свою зону:
//   GatePainBand          → зона A (передышка золото, 02 деньги, 03 сценарии, cyan, 04 ai)
//   GateChecklistBand     → зона B (05 услуги, 06 метод, 07 портфолио, 08 франшиза)
//   GateQualificationBand → финальный CTA / контакты
// Автор, кейс и FAQ открыты всем. Контракт бэкенда не тронут:
// /api/salavey13/* по-прежнему валидируют initData и жёстко требуют
// role/readiness/budget — «never trust display labels or qualification
// flags supplied by the browser» остаётся серверной истиной.
// task247 2026-12-16 (boss: «gates are not blocking content as expected» —
// live click-through caught Gate 03 dead-ending OUTSIDE Telegram: submit
// threw on missing initData, so the final CTA stayed locked forever for
// every web visitor). Fix: web (без initData) больше не throws — гейт
// открывает финальную зону и честно передаёт контакт на @SALAVEY13;
// заявка в базу по-прежнему уходит только из Telegram Mini App, где личность
// подписана initData (проверка на сервере не ослаблена).

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, LockKeyhole, ShieldCheck } from "lucide-react";

type Palette = {
  bgBase: string; bgCard: string; accentMain: string; accentMainHover: string;
  textPrimary: string; textSecondary: string; borderSoft: string;
};

// 0 — не пройдено ничего · 1 — боль осознана (открыта зона A) ·
// 2 — боли отмечены (открыта зона B) · 3 — заявка ушла (открыт финальный CTA)
export type GateLevel = 0 | 1 | 2 | 3;

const PROBLEMS = [
  { id: "leads", title: "Заявки теряются в чатах", detail: "Единая CRM, история клиента, статусы, источники и ответственные." },
  { id: "catalog", title: "Каталог, сайт и продажи живут отдельно", detail: "Витрина, карточки, корзина, оформление заказа и Telegram Mini App." },
  { id: "booking", title: "Брони и расписание держатся на памяти", detail: "Запись, аренда, доступность, залоги, договоры и статусы." },
  { id: "documents", title: "Документы приходится собирать вручную", detail: "Договоры, акты, шаблоны, QR и документы из операционной карточки." },
  { id: "money", title: "Деньги и выплаты не сходятся", detail: "Касса, платежи, двойная книга, расчёты команды и сверка." },
  { id: "team", title: "Непонятно, кто что сделал и кому платить", detail: "Роли, смены, задачи, атрибуция операций и зарплатная аналитика." },
  { id: "stock", title: "Остатки и склад ведутся вручную", detail: "Ячейки хранения, перемещения, комплектация, инвентаризация." },
  { id: "analytics", title: "Нет честной картины бизнеса", detail: "Воронки, выручка, загрузка, аналитика операций и команды." },
  { id: "network", title: "Несколько точек — несколько хаосов", detail: "Филиалы, экипажи, общие правила и отдельные рабочие пространства." },
  { id: "automation", title: "Одни и те же действия повторяются каждый день", detail: "Автоматизация рутины, Telegram-сценарии и AI-подготовка рабочих модулей." },
] as const;

type GateEvent =
  | "visit"
  | "gate_1_passed"
  | "gate_2_passed"
  | "gate_3_role_passed"
  | "gate_4_readiness_passed"
  | "gate_5_budget_passed";

// Активность в воронку — best-effort, никогда не блокирует путь посетителя.
// notifyGateOnce дедуплицирует по инстансу гейта (как task240), notifyActivity
// шлёт всегда — «visit» звать напрямую.
function useGateActivity() {
  const notified = useRef(new Set<string>());
  const notifyActivity = useCallback((event: GateEvent) => {
    try {
      const initData = (window as any).Telegram?.WebApp?.initData || "";
      if (!initData) return;
      void fetch("/api/salavey13/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData, event, eventId: crypto.randomUUID() }),
        keepalive: true,
      });
    } catch {
      // Activity pings are best-effort and must never block the visitor's journey.
    }
  }, []);
  const notifyGateOnce = useCallback((event: Exclude<GateEvent, "visit">) => {
    if (notified.current.has(event)) return;
    notified.current.add(event);
    void notifyActivity(event);
  }, [notifyActivity]);
  return { notifyActivity, notifyGateOnce };
}

// ── Общая хромка гейтов ─────────────────────────────────────────────────────

function PassedStrip({ palette: p, label, note }: { palette: Palette; label: string; note: string }) {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="flex items-center gap-3 rounded-2xl border px-5 py-3" style={{ borderColor: `${p.accentMain}55`, background: `${p.accentMain}0A` }}>
        <ShieldCheck size={16} style={{ color: p.accentMain }} aria-hidden />
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: p.accentMain }}>{label}</span>
        <span className="ml-auto text-[11px]" style={{ color: p.textSecondary }}>{note}</span>
      </div>
    </div>
  );
}

function BandHeader({ palette: p, label, counter }: { palette: Palette; label: string; counter: string }) {
  return (
    <div className="mb-6 flex items-center justify-between">
      <span className="font-mono text-xs font-bold tracking-[.24em]" style={{ color: p.accentMain }}>{label}</span>
      <span className="font-mono text-[10px] tracking-widest" style={{ color: p.textSecondary }}>{counter}</span>
    </div>
  );
}

// Раскрытие содержимого гейта (та же механика, что у бюджетного блока).
function Expandable({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── GATE 01 · боль (открывает зону A: деньги · сценарии · ai-воркер) ───────

export function GatePainBand({ palette: p, level, onPass }: { palette: Palette; level: GateLevel; onPass: () => void }) {
  const { notifyActivity, notifyGateOnce } = useGateActivity();
  const [declined, setDeclined] = useState(false);
  const visitEventSent = useRef(false);

  useEffect(() => {
    if (visitEventSent.current) return;
    visitEventSent.current = true;
    notifyActivity("visit");
  }, [notifyActivity]);

  if (level >= 1) return <PassedStrip palette={p} label="GATE 01 · ПРОЙДЕН" note="контуры платформы открыты" />;

  const buttonStyle = { background: p.accentMain, color: p.bgBase };
  const secondaryStyle = { borderColor: p.borderSoft, color: p.textPrimary, background: p.bgCard };

  return (
    <div className="mx-auto w-full max-w-3xl rounded-3xl border p-6 sm:p-10" style={{ borderColor: p.borderSoft, background: p.bgCard }}>
      <BandHeader palette={p} label="SLY13 / CLIENT FILTER" counter="GATE 01 / 03" />
      <Expandable open={!declined}>
        <p className="font-mono text-xs uppercase tracking-[.2em]" style={{ color: p.accentMain }}>Сначала — честно</p>
        <h2 className="mt-4 text-3xl font-black leading-[1.08] sm:text-5xl">Тебя устраивает разгребать бумажки, таблицы и чаты вручную?</h2>
        <p className="mt-5 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: p.textSecondary }}>
          Если всё работает и менять ничего не хочется — правда, не трать время. Здесь не будут объяснять, почему автоматизация полезна.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <button onClick={() => { notifyGateOnce("gate_1_passed"); onPass(); }} className="flex min-h-16 items-center justify-center gap-3 rounded-2xl px-6 py-4 text-sm font-black uppercase tracking-wide transition hover:brightness-110" style={buttonStyle}>
            Бумажная возня заебала <ArrowRight size={18} />
          </button>
          <button type="button" onClick={() => setDeclined(true)} className="flex min-h-16 items-center justify-center rounded-2xl border px-6 py-4 text-center text-sm font-bold transition hover:brightness-125" style={secondaryStyle}>
            Всё устраивает — выйти
          </button>
        </div>
        <p className="mt-8 flex items-center gap-2 text-xs" style={{ color: p.textSecondary }}><LockKeyhole size={13} /> Дальше — только конкретные задачи и готовые решения.</p>
        <p className="mt-6 border-t pt-4 text-[10px] font-mono uppercase tracking-[.16em]" style={{ borderColor: p.borderSoft, color: p.textSecondary }}>No cold calls · No generic pitches · Only real operational problems</p>
      </Expandable>
      <Expandable open={declined}>
        <p className="flex items-center gap-3 text-sm" style={{ color: p.textSecondary }}>
          <LockKeyhole size={15} style={{ color: p.accentMain }} aria-hidden />
          Ок — витрина останется открытой: автор, кейс и вопросы ниже доступны. Остальные разделы откроются, когда передумаешь.
        </p>
        <button onClick={() => setDeclined(false)} className="mt-4 inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] transition hover:brightness-125" style={secondaryStyle}>
          Пройти фильтр заново <ArrowRight size={14} />
        </button>
      </Expandable>
    </div>
  );
}

// ── GATE 02 · чеклист болей (открывает зону B: услуги · метод · портфолио · франшиза) ──

export function GateChecklistBand({ palette: p, selected, onToggle, passed, onPass }: {
  palette: Palette;
  selected: string[];
  onToggle: (id: string) => void;
  passed: boolean;
  onPass: () => void;
}) {
  const { notifyGateOnce } = useGateActivity();
  const [open, setOpen] = useState(false);
  const selectedProblems = PROBLEMS.filter((item) => selected.includes(item.id));

  const toggle = (id: string) => onToggle(id);

  const buttonStyle = { background: p.accentMain, color: p.bgBase };

  if (passed) return <PassedStrip palette={p} label="GATE 02 · ПРОЙДЕН" note="услуги · метод · портфолио · франшиза открыты" />;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <Expandable open={!open}>
        <button type="button" onClick={() => setOpen(true)} className="group flex w-full items-center gap-4 rounded-2xl border p-5 text-left transition hover:brightness-110" style={{ borderColor: p.borderSoft, background: p.bgCard }}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: `${p.accentMain}14`, color: p.accentMain }}><LockKeyhole size={17} aria-hidden /></span>
          <span className="flex-1">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.24em]" style={{ color: p.accentMain }}>GATE 02 / 03 · узнай свою боль</span>
            <span className="mt-1 block text-sm font-bold" style={{ color: p.textPrimary }}>Отметь, что должно перестать быть ручным — откроются услуги, метод и портфолио</span>
          </span>
          <ArrowRight size={17} className="shrink-0 transition group-hover:translate-x-0.5" style={{ color: p.accentMain }} aria-hidden />
        </button>
      </Expandable>
      <Expandable open={open}>
        <div className="rounded-3xl border p-6 sm:p-10" style={{ borderColor: p.borderSoft, background: p.bgCard }}>
          <BandHeader palette={p} label="SLY13 / CLIENT FILTER" counter="GATE 02 / 03" />
          <p className="font-mono text-xs uppercase tracking-[.2em]" style={{ color: p.accentMain }}>Gate 02 · узнай свою боль</p>
          <h2 className="mt-4 text-3xl font-black sm:text-4xl">Что именно должно перестать быть ручным?</h2>
          <p className="mt-4" style={{ color: p.textSecondary }}>Отметь только реальные проблемы. Это не wishlist — ниже перечислены уже реализованные рабочие контуры.</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {PROBLEMS.map((item) => {
              const active = selected.includes(item.id);
              return <button key={item.id} type="button" onClick={() => toggle(item.id)}
                className="rounded-2xl border p-4 text-left transition"
                style={{ borderColor: active ? p.accentMain : p.borderSoft, background: active ? `${p.accentMain}12` : p.bgCard }}>
                <span className="flex items-start justify-between gap-3 text-sm font-bold">{item.title}{active && <Check size={17} style={{ color: p.accentMain }} />}</span>
                <span className="mt-2 block text-xs leading-relaxed" style={{ color: p.textSecondary }}>{item.detail}</span>
              </button>;
            })}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <button onClick={() => setOpen(false)} className="inline-flex items-center gap-2 text-sm" style={{ color: p.textSecondary }}><ArrowLeft size={16} /> Свернуть</button>
            <button disabled={!selected.length} onClick={() => { notifyGateOnce("gate_2_passed"); onPass(); }} className="inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-black disabled:cursor-not-allowed disabled:opacity-35" style={buttonStyle}>Да, это моя проблема <ArrowRight size={17} /></button>
          </div>
        </div>
      </Expandable>
      {selectedProblems.length > 0 && !open && <p className="mt-2 text-center text-[11px]" style={{ color: p.textSecondary }}>Отмечено болей: {selectedProblems.length}</p>}
    </div>
  );
}

// ── GATE 03 · квалификация (открывает финальный CTA / контакты) ────────────

export function GateQualificationBand({ palette: p, problems, onPass }: { palette: Palette; problems: string[]; onPass: () => void }) {
  const { notifyGateOnce } = useGateActivity();
  const [role, setRole] = useState("");
  const [readiness, setReadiness] = useState("");
  const [budget, setBudget] = useState("");
  const [budgetTier, setBudgetTier] = useState("");
  const [customBudget, setCustomBudget] = useState("");
  const parsedCustomBudget = customBudget.trim() ? Number(customBudget) : null;
  const hasBudgetAmount = parsedCustomBudget !== null && Number.isSafeInteger(parsedCustomBudget) && parsedCustomBudget >= 1000 && parsedCustomBudget <= 100000000;
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  // task247: web-режим — нет initData → гейт открывается напрямую с хендоффом
  // в Telegram (заявка в базу не пишется: личность неподписана).
  const [webHandoff, setWebHandoff] = useState(false);

  async function submit() {
    setError("");
    const initData = (window as any).Telegram?.WebApp?.initData || "";
    if (!initData) {
      // task247: было `throw` — гейт нельзя было пройти вне Telegram вообще.
      setWebHandoff(true);
      onPass();
      return;
    }
    setSending(true);
    try {
      const response = await fetch("/api/salavey13/qualification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initData,
          problems,
          role,
          readiness,
          budget,
          budgetTier: customBudget.trim() ? "custom" : budgetTier,
          budgetAmountRub: hasBudgetAmount ? parsedCustomBudget : null,
          details: details.trim(),
          landingPath: "/salavey13",
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.error || "Не удалось отправить заявку. Попробуйте ещё раз.");
      setSent(true);
      onPass();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка отправки");
    } finally {
      setSending(false);
    }
  }

  const buttonStyle = { background: p.accentMain, color: p.bgBase };
  const secondaryStyle = { borderColor: p.borderSoft, color: p.textPrimary, background: p.bgCard };
  const canSubmit = Boolean(role) && readiness === "ready" && (budget === "discuss" || (budget === "budget" && (Boolean(budgetTier) || hasBudgetAmount) && (!customBudget.trim() || hasBudgetAmount)));

  return (
    <div className="mx-auto w-full max-w-3xl rounded-3xl border p-6 sm:p-10" style={{ borderColor: sent || webHandoff ? p.accentMain : p.borderSoft, background: p.bgCard }}>
      <BandHeader palette={p} label="SLY13 / CLIENT FILTER" counter={sent ? "HANDOFF" : webHandoff ? "HANDOFF · WEB" : "GATE 03 / 03"} />

      {sent ? (
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full" style={{ background: p.accentMain, color: p.bgBase }}><Check /></div>
          <p className="font-mono text-xs uppercase tracking-[.2em]" style={{ color: p.accentMain }}>YOU MADE IT TO THE REVIEW</p>
          <h2 className="mt-4 text-3xl font-black sm:text-4xl">Поздравляем. У тебя есть шанс.</h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed" style={{ color: p.textSecondary }}>
            Ты прошёл все этапы отбора. Твоя заявка уже у Дjorudjov — теперь решение за ним. Если он подтвердит, что задача подходит, Павел получит весь контекст и свяжется с тобой. Пока ничего делать не нужно.
          </p>
          <div className="mt-8 rounded-2xl border px-5 py-4 text-sm" style={{ borderColor: p.borderSoft, background: p.bgBase, color: p.textSecondary }}>Заявка отправлена автоматически. От тебя больше ничего не требуется — следующее действие за проверяющим.</div>
        </motion.div>
      ) : webHandoff ? (
        /* task247: веб-хендофф — гейт пройден без Telegram-заявки, контакт вручную */
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full" style={{ background: p.accentMain, color: p.bgBase }}><Check /></div>
          <p className="font-mono text-xs uppercase tracking-[.2em]" style={{ color: p.accentMain }}>ПРОВЕРКА ПРОЙДЕНА</p>
          <h2 className="mt-4 text-3xl font-black sm:text-4xl">Дверь открыта — дальше лично.</h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed" style={{ color: p.textSecondary }}>
            Ты прошёл все три гейта. Анкеты с подписанной личностью собираются в Telegram Mini App — с сайта заявка без подписи не уходит, поэтому дальше прямой контакт: напиши @SALAVEY13, первые сообщения заменят всю анкету.
          </p>
          <a href="https://t.me/SALAVEY13" target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-black transition hover:brightness-110" style={buttonStyle}>Написать @SALAVEY13 <ArrowRight size={17} /></a>
        </motion.div>
      ) : (
        <>
          <p className="font-mono text-xs uppercase tracking-[.2em]" style={{ color: p.accentMain }}>Gate 03 · есть ли смысл знакомиться?</p>
          <h2 className="mt-4 text-3xl font-black sm:text-4xl">Последняя проверка. Без обид.</h2>
          <div className="mt-7 space-y-6 rounded-3xl border p-5 sm:p-7" style={{ borderColor: p.borderSoft, background: p.bgCard }}>
            <fieldset><legend className="mb-3 text-sm font-bold">Твоя роль в решении?</legend><div className="grid gap-2 sm:grid-cols-3">
              {[["owner","Владелец"],["decision","Принимаю решение"],["influence","Инициатор / влияю"]].map(([v,l]) => <button key={v} onClick={() => { setRole(v); notifyGateOnce("gate_3_role_passed"); }} className="rounded-xl border px-3 py-3 text-sm" style={{ borderColor: role === v ? p.accentMain : p.borderSoft, background: role === v ? `${p.accentMain}18` : "transparent" }}>{l}</button>)}
            </div></fieldset>
            <fieldset><legend className="mb-3 text-sm font-bold">Готовы что-то менять?</legend><div className="grid gap-2 sm:grid-cols-2">
              {[["ready","Да, хочу запустить решение"],["research","Изучаю варианты, без дедлайна"]].map(([v,l]) => <button key={v} onClick={() => { setReadiness(v); if (v === "ready") notifyGateOnce("gate_4_readiness_passed"); }} className="rounded-xl border px-3 py-3 text-sm" style={{ borderColor: readiness === v ? p.accentMain : p.borderSoft, background: readiness === v ? `${p.accentMain}18` : "transparent" }}>{l}</button>)}
            </div></fieldset>
            <fieldset>
              <legend className="mb-3 text-sm font-bold">Финансирование проекта?</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {[["budget","Бюджет предусмотрен"],["discuss","Обсудим после оценки"],["none","Пока ищу бесплатно"]].map(([v,l]) => <button key={v} type="button" onClick={() => { setBudget(v); if (v !== "budget") { setBudgetTier(""); setCustomBudget(""); } if (v === "budget" || v === "discuss") notifyGateOnce("gate_5_budget_passed"); }} className="rounded-xl border px-3 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5" style={{ borderColor: budget === v ? p.accentMain : p.borderSoft, background: budget === v ? `${p.accentMain}18` : "transparent", boxShadow: budget === v ? `0 0 24px ${p.accentMain}18` : "none" }}>{l}</button>)}
              </div>
              <AnimatePresence initial={false}>
                {budget === "budget" && <motion.div initial={{ opacity: 0, height: 0, y: -8 }} animate={{ opacity: 1, height: "auto", y: 0 }} exit={{ opacity: 0, height: 0, y: -8 }} transition={{ duration: .24, ease: "easeOut" }} className="overflow-hidden">
                  <div className="mt-4 rounded-2xl border p-4 sm:p-5" style={{ borderColor: `${p.accentMain}66`, background: `${p.accentMain}08` }}>
                    <p className="text-sm font-bold">На какой бюджет ориентируемся?</p>
                    <p className="mt-1 text-xs" style={{ color: p.textSecondary }}>Выбери диапазон или укажи свою сумму — это поможет сразу говорить предметно.</p>
                    <div className="mt-4 grid gap-2 sm:grid-cols-3">
                      {[{ value: "under_100k", label: "До 100 000 ₽" }, { value: "100_300k", label: "100–300 тыс. ₽" }, { value: "300k_plus", label: "От 300 000 ₽" }].map((tier) => <button key={tier.value} type="button" onClick={() => { setBudgetTier(tier.value); setCustomBudget(""); }} className="rounded-xl border px-3 py-3 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5" style={{ borderColor: budgetTier === tier.value && !customBudget ? p.accentMain : p.borderSoft, background: budgetTier === tier.value && !customBudget ? `${p.accentMain}20` : p.bgBase, color: p.textPrimary }}>{tier.label}{budgetTier === tier.value && !customBudget && <Check size={15} className="ml-2 inline" style={{ color: p.accentMain }} />}</button>)}
                    </div>
                    <label className="mt-4 block text-xs font-semibold" style={{ color: p.textSecondary }}>Или точная сумма, ₽
                      <input inputMode="numeric" type="text" value={customBudget} onChange={(e) => { const value = e.target.value.replace(/[^\d]/g, "").slice(0, 9); setCustomBudget(value); if (value) setBudgetTier("custom"); else if (budgetTier === "custom") setBudgetTier(""); }} placeholder="Например, 250000" className="mt-2 w-full rounded-xl border px-4 py-3 text-base font-bold outline-none transition focus:ring-2" style={{ borderColor: customBudget ? p.accentMain : p.borderSoft, background: p.bgBase, color: p.textPrimary }} />
                    </label>
                    {customBudget.trim() && !hasBudgetAmount && <p className="mt-2 text-xs text-red-400">Укажи сумму от 1 000 до 100 000 000 ₽.</p>}
                    {hasBudgetAmount && <p className="mt-2 text-xs font-semibold" style={{ color: p.accentMain }}>Точная сумма: {new Intl.NumberFormat("ru-RU").format(parsedCustomBudget!)} ₽</p>}
                  </div>
                </motion.div>}
              </AnimatePresence>
            </fieldset>
            <label className="block text-sm font-bold">Одна фраза о ситуации (необязательно)<textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3} maxLength={600} placeholder="Например: 4 менеджера ведут заявки в личных WhatsApp, теряем повторные продажи…" className="mt-2 w-full rounded-xl border bg-black/20 p-3 text-sm outline-none" style={{ borderColor: p.borderSoft, color: p.textPrimary }} /></label>
          </div>
          {error && <p role="alert" className="mt-4 text-sm text-red-400">{error}</p>}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2 text-sm" style={{ color: p.textSecondary }}><LockKeyhole size={15} /> После отправки откроются контакты и финальный CTA.</p>
            <button disabled={sending || !canSubmit} onClick={submit} className="inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-black disabled:cursor-not-allowed disabled:opacity-35" style={buttonStyle}>{sending ? "Отправляем…" : "Отправить на проверку"} <ArrowRight size={17} /></button>
          </div>
          {!canSubmit && <p className="mt-3 text-xs" style={{ color: p.textSecondary }}>Для отправки выбери роль, подтверди готовность к запуску и укажи бюджет или готовность обсудить его после оценки.</p>}
        </>
      )}
    </div>
  );
}

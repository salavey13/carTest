"use client";

// /app/franchize/components/CrewLeadModal.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Working CTA-форма лендингов зелёных экипажей (task205, 2026-11-23; босс:
// «polish landings once more, make working CTAs like moto-selection form»).
//
// Механика 1:1 с app/moto-selection/FeedbackModal.tsx (boss 2026-10-26:
// «reuse our existing mechanics») — POST в crew-generic эндпоинт
// /api/franchize/callback-lead, который валидирует телефон, пишет lead в
// franchize_intents (CRM экипажа), резолвит получателей через
// resolveLeadNotifyRecipients(slug) (владелец + админы + активные члены —
// future owner экипажа получит заявку сразу после настройки) и шлёт
// ADMIN_CHAT_ID (salavey13). Ноль нового серверного кода.
//
// Отличия от moto-selection-версии: палитра из crews.metadata (accent +
// accentSoft вместо фиксированного оранжевого), eyebrow — имя экипажа,
// formSource "crew-landing". Триггер тот же: клик-делегация на
// [data-lead-modal-open] — лендинг остаётся серверным компонентом.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Loader2, X } from "lucide-react";

type Phase = "idle" | "sending" | "success" | "error";

type CrewLeadModalCopy = {
  eyebrow?: string;
  title?: string;
  description?: string;
  successTitle?: string;
  successMessage?: string;
  submitLabel?: string;
  consentLabel?: string;
  telegramHint?: string;
};

export default function CrewLeadModal({
  slug,
  name,
  accent,
  accentSoft,
  copy,
  landingPath,
}: {
  /** Crew slug — из него резолвятся получатели заявки. */
  slug: string;
  /** Имя экипажа для eyebrow и fallback-заголовка. */
  name: string;
  /** Акцент палитры экипажа (кнопка/фокус/чекбокс). */
  accent: string;
  /** Мягкий стоп градиента кнопки (accentSoft лендинга). */
  accentSoft: string;
  /** Optional vertical-specific copy for the shared landing engine. */
  copy?: CrewLeadModalCopy;
  /** Canonical page path recorded with the lead; legacy callers keep their old default. */
  landingPath?: string;
}) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [user, setUser] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [vehicleMake, setVehicleMake] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleYear, setVehicleYear] = useState("");
  const [vehicleMileage, setVehicleMileage] = useState("");
  const [vehicleEngine, setVehicleEngine] = useState("");
  const [vehicleTransmission, setVehicleTransmission] = useState("");
  const [vehicleSymptoms, setVehicleSymptoms] = useState("");
  const isTechnoliga = slug === "technoliga";
  const nameRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const requestIdRef = useRef<string | null>(null);

  const close = useCallback(() => {
    if (phase === "sending") return;
    setOpen(false);
    setPhase("idle");
    setErrorMsg("");
    setUser("");
    setPhone("");
    setConsent(false);
    setVehicleMake("");
    setVehicleModel("");
    setVehicleYear("");
    setVehicleMileage("");
    setVehicleEngine("");
    setVehicleTransmission("");
    setVehicleSymptoms("");
    requestIdRef.current = null;
  }, [phase]);

  // Триггер открытия: клик-делегация на [data-lead-modal-open] (RSC-кнопки).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("[data-lead-modal-open]");
      if (!el) return;
      e.preventDefault();
      triggerRef.current = el instanceof HTMLElement ? el : null;
      setOpen(true);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Escape, keyboard focus trap, scroll lock and initial focus.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && phase !== "sending") {
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => nameRef.current?.focus(), 120);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      window.clearTimeout(t);
    };
  }, [open, close, phase]);

  useEffect(() => {
    if (!open) triggerRef.current?.focus();
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phase === "sending") return;
    setErrorMsg("");
    if (user.trim().length < 2) {
      setPhase("error");
      setErrorMsg("Укажите имя (минимум 2 буквы)");
      return;
    }
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setPhase("error");
      setErrorMsg("Укажите телефон — минимум 10 цифр");
      return;
    }
    if (isTechnoliga && (!vehicleMake.trim() || !vehicleModel.trim())) {
      setPhase("error");
      setErrorMsg("Укажите марку и модель автомобиля");
      return;
    }
    if (!consent) {
      setPhase("error");
      setErrorMsg("Нужно согласие на обработку персональных данных");
      return;
    }
    setPhase("sending");
    try {
      const requestId = requestIdRef.current ?? (
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : null
      );
      if (requestId) requestIdRef.current = requestId;
      const resp = await fetch("/api/franchize/callback-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(requestId ? { requestId } : {}),
          slug,
          name: user.trim(),
          phone: phone.trim(),
          consent: true,
          formSource: "crew-landing",
          landingPath: landingPath || `/${slug}`,
          ...(isTechnoliga ? {
            quiz: {
              vehicle_make: vehicleMake.trim(),
              vehicle_model: vehicleModel.trim(),
              ...(vehicleYear.trim() ? { vehicle_year: vehicleYear.trim() } : {}),
              ...(vehicleMileage.trim() ? { vehicle_mileage_km: vehicleMileage.trim() } : {}),
              ...(vehicleEngine.trim() ? { engine: vehicleEngine.trim() } : {}),
              ...(vehicleTransmission.trim() ? { transmission: vehicleTransmission.trim() } : {}),
              ...(vehicleSymptoms.trim() ? { symptoms: vehicleSymptoms.trim() } : {}),
            },
          } : {}),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
      };
      if (!resp.ok || data.success === false) {
        throw new Error(data.error || "Не удалось отправить заявку, попробуйте ещё раз");
      }
      setPhase("success");
      requestIdRef.current = null;
      setUser("");
      setPhone("");
      setConsent(false);
      setVehicleMake("");
      setVehicleModel("");
      setVehicleYear("");
      setVehicleMileage("");
      setVehicleEngine("");
      setVehicleTransmission("");
      setVehicleSymptoms("");
    } catch (err) {
      setPhase("error");
      setErrorMsg(err instanceof Error ? err.message : "Что-то пошло не так, попробуйте ещё раз");
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center p-3 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crew-lead-modal-title"
    >
      <style>{`
        @keyframes crewLeadFade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes crewLeadPop {
          from { opacity: 0; transform: translateY(14px) scale(.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      {/* backdrop */}
      <button
        aria-label="Закрыть"
        tabIndex={-1}
        onClick={close}
        className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-sm"
        style={{ animation: "crewLeadFade .18s ease-out" }}
      />

      <div
        ref={dialogRef}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#0c0c0c] shadow-[0_24px_80px_rgba(0,0,0,0.7)]"
        style={{ animation: "crewLeadPop .22s cubic-bezier(.2,.9,.3,1.2)" }}
      >
        {/* акцентная линия сверху */}
        <div
          className="h-1 w-full"
          style={{ background: `linear-gradient(90deg, ${accentSoft}, ${accent})` }}
          aria-hidden
        />

        <button
          ref={closeButtonRef}
          onClick={close}
          aria-label="Закрыть"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:text-white active:scale-95"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>

        <div className="p-6 sm:p-8">
          {phase === "success" ? (
            <div className="flex flex-col items-center py-6 text-center">
              <span
                className="inline-flex h-16 w-16 items-center justify-center rounded-full"
                style={{ background: `linear-gradient(135deg, ${accentSoft}, ${accent})` }}
              >
                <Check className="h-8 w-8 text-white" aria-hidden />
              </span>
              <h3 className="mt-5 text-xl font-black uppercase tracking-tight text-white">
                {copy?.successTitle || "Заявка отправлена!"}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">
                {copy?.successMessage || `${name} перезвонит Вам в течение дня. Если вопрос срочный — напишите в Telegram, отвечаем быстрее.`}
              </p>
              <button
                onClick={close}
                className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full border border-white/20 text-sm font-bold uppercase tracking-[0.08em] text-white transition hover:border-white/50 active:scale-95"
              >
                Отлично
              </button>
            </div>
          ) : (
            <>
              <p className="text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: accent }}>
                {copy?.eyebrow || `${name} · SLY13`}
              </p>
              <h3 id="crew-lead-modal-title" className="mt-2 text-2xl font-black uppercase leading-tight tracking-tight text-white">
                {copy?.title || "Оставить заявку"}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">
                {copy?.description || "Оставьте имя и телефон — перезвоним и подберём вариант под Ваши даты."}
              </p>

              <form onSubmit={submit} className="mt-6 max-h-[min(68vh,42rem)] space-y-4 overflow-y-auto pr-1" noValidate>
                <div>
                  <label htmlFor="crew-lead-name" className="mb-1.5 block text-xs font-bold uppercase tracking-[0.14em] text-white/50">
                    Имя
                  </label>
                  <input
                    id="crew-lead-name"
                    ref={nameRef}
                    type="text"
                    autoComplete="name"
                    maxLength={100}
                    placeholder="Как к Вам обращаться"
                    value={user}
                    onChange={(e) => setUser(e.target.value)}
                    className="h-12 w-full rounded-xl border border-white/12 bg-white/[0.05] px-4 text-base text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none focus:ring-2"
                    style={{ ["--tw-ring-color" as string]: `${accent}55` }}
                  />
                </div>

                <div>
                  <label htmlFor="crew-lead-phone" className="mb-1.5 block text-xs font-bold uppercase tracking-[0.14em] text-white/50">
                    Телефон
                  </label>
                  <input
                    id="crew-lead-phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength={40}
                    placeholder="+7 (___) ___-__-__"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-12 w-full rounded-xl border border-white/12 bg-white/[0.05] px-4 text-base text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none focus:ring-2"
                    style={{ ["--tw-ring-color" as string]: `${accent}55` }}
                  />
                </div>

                {isTechnoliga && (
                  <fieldset className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                    <legend className="px-1 text-xs font-bold uppercase tracking-[0.14em] text-white/75">Автомобиль</legend>
                    <p className="text-xs leading-relaxed text-white/45">Марка и модель обязательны для первичной оценки. Остальные сведения можно добавить, если они известны.</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="crew-lead-vehicle-make" className="mb-1 block text-[11px] font-semibold text-white/55">Марка *</label>
                        <input id="crew-lead-vehicle-make" required maxLength={80} value={vehicleMake} onChange={(e) => setVehicleMake(e.target.value)} placeholder="Например, Toyota" className="h-11 w-full rounded-xl border border-white/12 bg-white/[0.05] px-3 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none focus:ring-2" style={{ ["--tw-ring-color" as string]: `${accent}55` }} />
                      </div>
                      <div>
                        <label htmlFor="crew-lead-vehicle-model" className="mb-1 block text-[11px] font-semibold text-white/55">Модель *</label>
                        <input id="crew-lead-vehicle-model" required maxLength={100} value={vehicleModel} onChange={(e) => setVehicleModel(e.target.value)} placeholder="Например, Camry" className="h-11 w-full rounded-xl border border-white/12 bg-white/[0.05] px-3 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none focus:ring-2" style={{ ["--tw-ring-color" as string]: `${accent}55` }} />
                      </div>
                      <div>
                        <label htmlFor="crew-lead-vehicle-year" className="mb-1 block text-[11px] font-semibold text-white/55">Год выпуска</label>
                        <input id="crew-lead-vehicle-year" inputMode="numeric" maxLength={4} value={vehicleYear} onChange={(e) => setVehicleYear(e.target.value)} placeholder="2018" className="h-11 w-full rounded-xl border border-white/12 bg-white/[0.05] px-3 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none focus:ring-2" style={{ ["--tw-ring-color" as string]: `${accent}55` }} />
                      </div>
                      <div>
                        <label htmlFor="crew-lead-vehicle-mileage" className="mb-1 block text-[11px] font-semibold text-white/55">Пробег, км</label>
                        <input id="crew-lead-vehicle-mileage" inputMode="numeric" maxLength={12} value={vehicleMileage} onChange={(e) => setVehicleMileage(e.target.value)} placeholder="120 000" className="h-11 w-full rounded-xl border border-white/12 bg-white/[0.05] px-3 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none focus:ring-2" style={{ ["--tw-ring-color" as string]: `${accent}55` }} />
                      </div>
                      <div className="col-span-2">
                        <label htmlFor="crew-lead-vehicle-engine" className="mb-1 block text-[11px] font-semibold text-white/55">Двигатель / объём</label>
                        <input id="crew-lead-vehicle-engine" maxLength={100} value={vehicleEngine} onChange={(e) => setVehicleEngine(e.target.value)} placeholder="2.0 бензин" className="h-11 w-full rounded-xl border border-white/12 bg-white/[0.05] px-3 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none focus:ring-2" style={{ ["--tw-ring-color" as string]: `${accent}55` }} />
                      </div>
                      <div className="col-span-2">
                        <label htmlFor="crew-lead-vehicle-transmission" className="mb-1 block text-[11px] font-semibold text-white/55">Трансмиссия</label>
                        <input id="crew-lead-vehicle-transmission" maxLength={100} value={vehicleTransmission} onChange={(e) => setVehicleTransmission(e.target.value)} placeholder="АКПП, МКПП, CVT…" className="h-11 w-full rounded-xl border border-white/12 bg-white/[0.05] px-3 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none focus:ring-2" style={{ ["--tw-ring-color" as string]: `${accent}55` }} />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="crew-lead-vehicle-symptoms" className="mb-1 block text-[11px] font-semibold text-white/55">Что беспокоит</label>
                      <textarea id="crew-lead-vehicle-symptoms" rows={3} maxLength={1000} value={vehicleSymptoms} onChange={(e) => setVehicleSymptoms(e.target.value)} placeholder="Шум, вибрация, расход масла, потеря мощности…" className="w-full resize-y rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none focus:ring-2" style={{ ["--tw-ring-color" as string]: `${accent}55` }} />
                    </div>
                  </fieldset>
                )}

                <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-white/50">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-white/20 bg-white/10"
                    style={{ accentColor: accent }}
                  />
                  {copy?.consentLabel || "Соглашаюсь на обработку персональных данных для обратной связи"}
                </label>

                {phase === "error" && errorMsg && (
                  <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300" role="alert">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={phase === "sending"}
                  className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-black uppercase tracking-[0.1em] text-white transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
                  style={{ background: `linear-gradient(135deg, ${accentSoft} 0%, ${accent} 65%)` }}
                >
                  {phase === "sending" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      Отправляем…
                    </>
                  ) : (
                    copy?.submitLabel || "Оставить заявку"
                  )}
                </button>

                {(copy?.telegramHint ?? "Или сразу в Telegram — кнопка «Забронировать в Telegram» на странице") && (
                  <p className="text-center text-[11px] text-white/35">
                    {copy?.telegramHint ?? "Или сразу в Telegram — кнопка «Забронировать в Telegram» на странице"}
                  </p>
                )}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

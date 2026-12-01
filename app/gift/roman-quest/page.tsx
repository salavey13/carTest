"use client";

// /gift/roman-quest — the FEATURE TOUR hub (task154 iter3 → task164 BESTSELLER).
// ─────────────────────────────────────────────────────────────────────────────
// Boss audio «BESTSELLER» 29.10: the quest becomes a product. One page, two
// skins (useFeatureTourGate):
//   • birthday (Roman) — «Квест Романа», trail of 10 riddle-stops, finale =
//     the gift at /gift/roman;
//   • tour (everyone else) — «⭐ ФИЧА-ТУР VIP BIKE»: the same trail as a
//     feature showcase with per-card CTA. Crew owners get REAL activation
//     checkboxes for a selected owned crew (POST /api/roman-quest/activations →
//     crews.metadata.feature_tour); guests get ⭐ demo buttons that route to
//     the crew's Telegram; the finale card becomes the sales pitch («Хочу
//     такой экипаж» / owner bulk-activation), NOT the birthday letter.
// noindex. Progress lives in localStorage (roman-quest-progress, shared
// with the stop markers).

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  readRomanQuestProgress,
  useFeatureTourGate,
} from "@/components/roman-gift/RomanQuestCake";
import {
  TOUR_FEATURES,
  TOUR_MENU_FEATURES,
  TOUR_STOPS_TOTAL,
  tourFeatureHasCta,
  tourFeatureIsMenuFeature,
  tourFeatureSupportsCrew,
} from "@/components/roman-gift/tourFeatures";

const CREW_CONTACT_URL = "https://t.me/I_O_S_NN";

export default function RomanQuestOverviewPage() {
  const router = useRouter();
  const gate = useFeatureTourGate();
  const [progress, setProgress] = useState(0);

  // owner activation panel state
  const [ownCrewSlug, setOwnCrewSlug] = useState<string | null>(null);
  const [ownedCrews, setOwnedCrews] = useState<Array<{ slug: string }>>([]);
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [purchases, setPurchases] = useState<Record<string, { status?: string; applied?: boolean }>>({});
  const [flagsLoading, setFlagsLoading] = useState(false);
  const [flagSaving, setFlagSaving] = useState<string | null>(null);
  const [flagError, setFlagError] = useState(false);

  const isBirthday = gate.skin === "birthday" && gate.role === "roman";
  const isOwner = gate.role === "owner";

  useEffect(() => {
    setProgress(readRomanQuestProgress());
  }, []);

  useEffect(() => {
    // task165: purchases load for EVERY TG session (guest ⭐ receipts + owner
    // vouchers); flags still only matter to owners.
    if (gate.status !== "ready" || !gate.authenticated) return;
    let cancelled = false;
    setFlagsLoading(true);
    fetch("/api/roman-quest/activations", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((payload: { crews?: Array<{ slug: string }>; crewSlug: string | null; features: Record<string, boolean>; purchases?: Record<string, { status?: string; applied?: boolean }> }) => {
        if (cancelled) return;
        setOwnedCrews(payload.crews || []);
        setOwnCrewSlug(payload.crewSlug);
        setFlags(payload.features || {});
        setPurchases(payload.purchases || {});
      })
      .catch(() => {
        if (!cancelled) setOwnCrewSlug(null);
      })
      .finally(() => {
        if (!cancelled) setFlagsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [gate.status, gate.authenticated, isOwner]);

  const selectCrew = useCallback(async (crewSlug: string) => {
    setOwnCrewSlug(crewSlug);
    setFlags({});
    setFlagError(false);
    setFlagsLoading(true);
    try {
      const response = await fetch(`/api/roman-quest/activations?crewSlug=${encodeURIComponent(crewSlug)}`, { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      const payload = (await response.json()) as { crewSlug: string | null; features: Record<string, boolean>; purchases?: Record<string, { status?: string; applied?: boolean }> };
      if (payload.crewSlug !== crewSlug) throw new Error("crew-mismatch");
      setFlags(payload.features || {});
      setPurchases(payload.purchases || {});
    } catch {
      setFlagError(true);
      setFlags({});
    } finally {
      setFlagsLoading(false);
    }
  }, []);

  const toggleFlag = useCallback(
    async (featureKey: string, value: boolean) => {
      setFlagSaving(featureKey);
      setFlagError(false);
      try {
        const r = await fetch("/api/roman-quest/activations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ featureKey, value, crewSlug: ownCrewSlug }),
        });
        if (!r.ok) throw new Error(String(r.status));
        const payload = (await r.json()) as { features: Record<string, boolean> };
        setFlags(payload.features || {});
      } catch {
        setFlagError(true);
      } finally {
        setFlagSaving(null);
      }
    },
    [ownCrewSlug],
  );

  const nextStop = useMemo(
    () => TOUR_FEATURES.find((s) => s.stop > progress) ?? null,
    [progress],
  );
  const questDone = progress >= TOUR_STOPS_TOTAL;
  const supportedMenuFeatureCount = ownCrewSlug
    ? TOUR_MENU_FEATURES.filter((f) => tourFeatureSupportsCrew(f.key, ownCrewSlug)).length
    : 0;
  const activatedCount = ownCrewSlug
    ? TOUR_MENU_FEATURES.filter((f) => tourFeatureSupportsCrew(f.key, ownCrewSlug) && flags[f.key] === true).length
    : 0;

  const accent = isBirthday ? "amber" : "sky";
  const accentText = isBirthday ? "text-amber-400/85" : "text-sky-400/85";
  const accentGradient = isBirthday
    ? "from-amber-200 via-amber-400 to-amber-200"
    : "from-sky-200 via-sky-400 to-sky-200";
  const doneBorder = isBirthday ? "border-amber-400/40 bg-[#17130c]/90 hover:border-amber-300/70" : "border-sky-400/40 bg-[#0d1117]/90 hover:border-sky-300/70";
  const todoBorder = "border-stone-800 bg-[#12100d]/80 hover:border-sky-400/30";
  const nodeDone = isBirthday
    ? "border-amber-300/70 bg-amber-400/15 text-amber-200"
    : "border-sky-300/70 bg-sky-400/15 text-sky-200";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0c0b09] text-stone-100">
      <div
        className="pointer-events-none absolute inset-0 z-[-1]"
        style={{
          background: isBirthday
            ? "radial-gradient(ellipse 70% 45% at 50% -5%, rgba(212,175,55,0.16), transparent 60%), radial-gradient(ellipse 50% 40% at 85% 30%, rgba(255,154,60,0.07), transparent 60%), radial-gradient(ellipse 60% 50% at 10% 70%, rgba(212,175,55,0.06), transparent 60%)"
            : "radial-gradient(ellipse 70% 45% at 50% -5%, rgba(56,189,248,0.14), transparent 60%), radial-gradient(ellipse 50% 40% at 85% 30%, rgba(99,102,241,0.08), transparent 60%), radial-gradient(ellipse 60% 50% at 10% 70%, rgba(56,189,248,0.05), transparent 60%)",
        }}
      />

      <div className="mx-auto max-w-5xl px-5 pb-32 pt-14 sm:pt-16">
        {/* ── hero ── */}
        <div className="text-center">
          <p className={`font-serif text-[11px] uppercase tracking-[0.45em] ${accentText}`}>
            {isBirthday ? "VIP BIKE · карта квеста · октябрь 2026" : "VIP BIKE · фич-тур · 2026"}
          </p>
          <h1 className="mt-4 font-serif text-4xl font-bold leading-tight sm:text-5xl">
            {isBirthday ? (
              <>
                Квест{" "}
                <span className={`bg-gradient-to-r ${accentGradient} bg-clip-text text-transparent`}>
                  Романа
                </span>
              </>
            ) : (
              <>
                ФИЧА-ТУР{" "}
                <span className={`bg-gradient-to-r ${accentGradient} bg-clip-text text-transparent`}>
                  VIP BIKE
                </span>
              </>
            )}
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-stone-300">
            {isBirthday
              ? "Экипаж спрятал подарок и разложил его след по самым интересным страницам приложения. Каждая остановка — не просто страница, а штука, которая тебе пригодится."
              : `Самый богатый набор фич в проекте — ${TOUR_STOPS_TOTAL} остановок: всё главное меню экипажа плюс жемчужины платформы. Смотрите, пробуйте, а владельцы экипажей включают фичи для своей команды прямо здесь.`}
          </p>

          {/* progress */}
          <div className="mx-auto mt-7 max-w-md">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.25em] text-stone-500">
              <span>прогресс</span>
              <span className={isBirthday ? "text-amber-300" : "text-sky-300"}>
                {Math.min(progress, TOUR_STOPS_TOTAL)} / {TOUR_STOPS_TOTAL}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-800">
              <div
                className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ${
                  isBirthday ? "from-amber-600 via-amber-400 to-amber-200" : "from-sky-600 via-sky-400 to-sky-200"
                }`}
                style={{ width: `${Math.min(100, (Math.min(progress, TOUR_STOPS_TOTAL) / TOUR_STOPS_TOTAL) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* ── owner activation panel ── */}
        {isOwner && (
          <section className="mt-10 rounded-2xl border border-sky-400/30 bg-[#0d1117]/85 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-sky-400/75">Панель владельца</p>
                <h2 className="mt-1 font-serif text-lg font-semibold text-sky-100">
                  Активация для экипажа
                </h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-stone-400">
                  Выберите экипаж — настройки меню и переключатели ниже относятся только к нему.
                </p>
                {ownedCrews.length > 1 && (
                  <label className="mt-3 flex max-w-sm flex-col gap-1.5 text-xs text-stone-400">
                    <span>Активный экипаж · {ownedCrews.length} в собственности</span>
                    <select
                      value={ownCrewSlug || ""}
                      onChange={(event) => void selectCrew(event.target.value)}
                      disabled={flagsLoading || flagSaving !== null}
                      className="min-h-11 w-full rounded-xl border border-sky-400/30 bg-[#090d13] px-3 text-sm text-sky-100 outline-none transition focus:border-sky-300"
                    >
                      {ownedCrews.length > 1 && <option value="" disabled>Выберите экипаж…</option>}
                      {ownedCrews.map((crew) => (
                        <option key={crew.slug} value={crew.slug}>{crew.slug}</option>
                      ))}
                    </select>
                  </label>
                )}
                {ownedCrews.length > 1 && (
                  <p className="mt-2 text-[11px] text-stone-500">Переключение экипажа не меняет его настройки. Изменения сохраняются отдельно.</p>
                )}
              </div>
              {ownCrewSlug && !flagsLoading && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1.5 font-mono text-xs text-sky-200">
                    {ownCrewSlug} · {activatedCount} / {supportedMenuFeatureCount}
                  </span>
                  <a
                    href={`/franchize/${ownCrewSlug}`}
                    className="inline-flex min-h-8 items-center rounded-lg border border-stone-700 px-3 py-1.5 text-[11px] font-medium text-stone-200 transition hover:border-sky-400/50 hover:text-sky-200"
                  >
                    Посмотреть меню ↗
                  </a>
                </div>
              )}
            </div>
            {flagsLoading ? (
              <p className="mt-4 text-sm text-stone-500">Загружаю настройки меню…</p>
            ) : ownCrewSlug ? (
              <>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-stone-800">
                  <div className="h-full rounded-full bg-gradient-to-r from-sky-600 to-cyan-300 transition-all duration-500"
                    style={{ width: supportedMenuFeatureCount ? `${(activatedCount / supportedMenuFeatureCount) * 100}%` : "0%" }} />
                </div>
                {flagError && <p role="alert" className="mt-3 text-xs text-red-400">Не удалось сохранить изменение. Обновите страницу и попробуйте ещё раз.</p>}
              </>
            ) : ownedCrews.length > 1 ? (
              <p className="mt-4 text-sm text-sky-200/80">
                Выберите экипаж выше — пока он не выбран, переключатели отключены и ничего не изменится.
              </p>
            ) : (
              <p className="mt-4 text-sm text-stone-500">
                Не вижу экипажа, где вы владелец. Войдите через Telegram-аккаунт владельца.
              </p>
            )}
          </section>
        )}

        {/* ── trail ── */}
        <ol className="mt-12 grid gap-4 lg:grid-cols-2">
          {TOUR_FEATURES.map((feature) => {
            const done = progress >= feature.stop;
            const canActivate = Boolean(ownCrewSlug && tourFeatureSupportsCrew(feature.key, ownCrewSlug));
            return (
              <li key={feature.key} className="min-w-0">
                <article className={
                  "flex h-full gap-3 rounded-2xl border p-4 transition-all duration-300 " +
                  (done ? doneBorder : todoBorder)
                }>
                  <div className="w-[88px] shrink-0">
                    {feature.preview ? (
                      <img
                        src={feature.preview}
                        alt={`Скриншот: ${feature.title}`}
                        loading="lazy"
                        className="h-[156px] w-full rounded-xl border border-stone-800 bg-black object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-[156px] items-center justify-center rounded-xl border border-stone-800 bg-black text-3xl">{feature.icon}</div>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-stone-500">
                          {String(feature.stop).padStart(2, "0")} / {TOUR_STOPS_TOTAL}
                        </p>
                        <h2 className={"mt-1 font-serif text-base font-semibold leading-snug " + (done ? (isBirthday ? "text-amber-200" : "text-sky-200") : "text-stone-200")}>
                          <span className="mr-1.5" aria-hidden>{feature.icon}</span>
                          {feature.title}
                        </h2>
                      </div>
                      {done && <span className="shrink-0 text-sm text-emerald-400" aria-label="Пройдено">✓</span>}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-stone-400">{feature.pitch}</p>
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                      <Link
                        href={feature.href}
                        className="inline-flex min-h-8 items-center rounded-lg border border-sky-400/30 bg-sky-400/10 px-3 py-1.5 text-[11px] font-medium text-sky-200 transition hover:border-sky-300/60 hover:bg-sky-400/15"
                      >
                        Открыть страницу →
                      </Link>
                      {!isBirthday && isOwner && tourFeatureIsMenuFeature(feature.key) && (
                        canActivate ? (
                          <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-lg border border-sky-400/25 px-2.5 py-1.5 text-[10px] text-sky-200">
                            <input
                              type="checkbox"
                              checked={flags[feature.key] === true}
                              disabled={flagSaving !== null || flagsLoading}
                              onChange={() => void toggleFlag(feature.key, flags[feature.key] !== true)}
                              className="h-4 w-4 cursor-pointer accent-sky-400"
                            />
                            {flagSaving === feature.key ? "Сохраняю…" : "В меню"}
                          </label>
                        ) : (
                          <span className="rounded-lg border border-stone-700 px-2.5 py-1.5 text-[10px] text-stone-500">
                            {ownCrewSlug ? "Только VIP BIKE" : flagsLoading ? "Загрузка…" : ownedCrews.length > 1 ? "Выберите экипаж выше" : "Нет экипажа владельца"}
                          </span>
                        )
                      )}
                      {!isBirthday && !isOwner && tourFeatureHasCta(feature.key) && (
                        <span className="rounded-lg border border-sky-400/30 bg-sky-400/10 px-2.5 py-1.5 text-[10px] text-sky-200">
                          ⭐ {feature.priceStars}
                        </span>
                      )}
                      {!isBirthday && !isOwner && feature.key === "configurator" && (
                        <span className="rounded-lg border border-stone-700 px-2.5 py-1.5 text-[10px] text-stone-400">
                          Включено в VIP BIKE
                        </span>
                      )}
                      {!isBirthday && feature.key === "storefront" && (
                        <span className="rounded-lg border border-emerald-400/25 bg-emerald-400/5 px-2.5 py-1.5 text-[10px] text-emerald-300">
                          Базовая витрина
                        </span>
                      )}
                      {!isBirthday && feature.key === "discovery" && (
                        <span className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1.5 text-[10px] text-amber-200">
                          🎬 Финал · не продаётся — продаёт
                        </span>
                      )}
                      {purchases[feature.key]?.status === "active" && (
                        <span className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1.5 text-[10px] text-emerald-300">
                          ✓ Оплачено{purchases[feature.key]?.applied ? " · включено" : " · ваучер"}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}

          {/* ── final card: split finale ── */}
          <li className="relative">
            {isBirthday ? (
              <button
                type="button"
                onClick={() => router.push("/gift/roman")}
                className={
                  "group w-full rounded-2xl border p-6 text-center transition-all duration-300 " +
                  (questDone
                    ? "border-amber-300/70 bg-gradient-to-b from-amber-400/15 to-amber-600/10 shadow-[0_0_50px_rgba(212,175,55,0.18)] hover:border-amber-200"
                    : "border-stone-800 bg-[#0f0d0a]/80")
                }
              >
                <div className={"text-4xl " + (questDone ? "" : "opacity-50 grayscale")}>🎁</div>
                <h2 className={"mt-2 font-serif text-xl font-semibold " + (questDone ? "text-amber-100" : "text-stone-500")}>
                  Твой подарок
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-stone-400">
                  {questDone
                    ? `Все ${TOUR_STOPS_TOTAL} следов собраны — подарок твой. Заходи.`
                    : `Собери все ${TOUR_STOPS_TOTAL} следов — и он откроется.`}
                </p>
              </button>
            ) : (
              <div className="w-full rounded-2xl border border-sky-400/40 bg-gradient-to-b from-sky-400/10 to-sky-600/5 p-6 text-center">
                <div className="text-4xl">⭐</div>
                <h2 className="mt-2 font-serif text-xl font-semibold text-sky-100">
                  {isOwner ? "Соберите свой набор" : "Хочу такой экипаж"}
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-stone-400">
                  {isOwner
                    ? ownCrewSlug
                      ? `Переключателями на карточках выше включите фичи для экипажа ${ownCrewSlug} — набор собирается под вас.`
                      : "Зайдите через Telegram — галочки активации появятся автоматически."
                    : "Всё, что вы видели на этом туре, работает у экипажа VIP BIKE прямо сейчас. Хотите так же — напишите экипажу, развернём и для вашей команды."}
                </p>
                {!isOwner && (
                  <a
                    href={CREW_CONTACT_URL}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-4 inline-block rounded-xl border border-sky-400/60 bg-sky-400/10 px-6 py-3 font-serif text-sky-200 transition hover:bg-sky-400/20 hover:text-sky-100"
                  >
                    Написать экипажу в Telegram →
                  </a>
                )}
                {questDone && (
                  <p className="mt-3 text-xs text-stone-500">
                    Тур пройден: {TOUR_STOPS_TOTAL} из {TOUR_STOPS_TOTAL} — вы видели всё.
                  </p>
                )}
              </div>
            )}
          </li>
        </ol>

        {/* ── footer ── */}
        <footer className="mt-12 text-center">
          <div className="font-serif text-2xl font-bold tracking-[0.3em] text-stone-100">
            VIP<span className={isBirthday ? "text-amber-400" : "text-sky-400"}>BIKE</span>
          </div>
          <p className="mt-3 text-[11px] uppercase tracking-[0.3em] text-stone-600">
            {isBirthday ? "спрятано экипажем · найдено тобой · 2026" : `${TOUR_STOPS_TOTAL} фич · один тур · 2026`}
          </p>
        </footer>
      </div>

      {/* ── sticky continue CTA ── */}
      {!questDone && nextStop && (
        <div className="fixed inset-x-0 bottom-0 z-[80] border-t border-stone-700/60 bg-[#0c0b09]/95 px-5 py-4 backdrop-blur">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.3em] text-stone-500">
                {isBirthday ? "следующий след" : "следующая фича"}
              </p>
              <p className="truncate font-serif text-sm text-stone-100">
                {nextStop.icon} {nextStop.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push(nextStop.href)}
              className={
                "shrink-0 rounded-xl border px-6 py-3 font-serif text-base transition-all duration-300 " +
                (isBirthday
                  ? "border-amber-400/60 bg-gradient-to-b from-amber-400/15 to-amber-600/10 text-amber-200 hover:from-amber-400/25 hover:text-amber-100"
                  : "border-sky-400/60 bg-gradient-to-b from-sky-400/15 to-sky-600/10 text-sky-200 hover:from-sky-400/25 hover:text-sky-100")
              }
            >
              {isBirthday ? "Продолжить квест →" : "Следующая фича →"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

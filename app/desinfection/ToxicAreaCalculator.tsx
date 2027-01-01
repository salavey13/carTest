"use client";

import { useId, useState } from "react";
import { ArrowUpRight, CalendarDays, Calculator, X } from "lucide-react";
import { DesinfectionTelegramCta } from "./DesinfectionTelegramCta";
import { upsertFranchizeLead } from "@/app/franchize/lib/leads";
import { todayISO } from "@/app/franchize/lib/date-utils";

type Props = {
  itemTitle: string;
  description?: string;
  pricePerSqm?: number;
  minimumPrice?: number;
  onClose?: () => void;
  /** Catalog item id of the service (carpix row), when opened from the crew catalogue modal. */
  itemId?: string;
};

/** Area estimate shared by the crew item modal and public service detail page.
 * It only calculates when the operator has entered an explicit positive rate.
 */
export function ToxicAreaCalculator({ itemTitle, description, pricePerSqm, minimumPrice, onClose, itemId }: Props) {
  const inputId = useId();
  const [area, setArea] = useState("");
  // 2027-01-01 (P0 reels prerequisite): preferred-date input. booking_mode is
  // "consultation" and booking_enabled is false, so this is a WISH, not a
  // booking: it is carried into the genuine service enquiry (franchize lead
  // metadata) when the visitor continues to Telegram, the same established
  // web-lead pattern as trackContinueInTgLead in the item modal.
  const [desiredDate, setDesiredDate] = useState("");
  const sqm = Number(area);
  const validArea = Number.isFinite(sqm) && sqm >= 1 && sqm <= 100000;
  const hasRate = typeof pricePerSqm === "number" && Number.isFinite(pricePerSqm) && pricePerSqm > 0;
  const min = typeof minimumPrice === "number" && Number.isFinite(minimumPrice) && minimumPrice > 0 ? minimumPrice : 0;
  const total = hasRate && validArea ? Math.max(sqm * pricePerSqm, min) : null;
  const formatRub = (value: number) => Math.round(value).toLocaleString("ru-RU") + " ₽";
  const minDate = todayISO();

  // Fire-and-forget service enquiry enrichment: only when the visitor picked a
  // concrete preferred date. No date → behaviour unchanged (plain Telegram link).
  const handleTelegramCtaClick = () => {
    if (!desiredDate) return;
    void upsertFranchizeLead({
      slug: "desinfection",
      userId: `service-${itemId || "desinfection"}-${Date.now()}`,
      intentType: "service",
      stage: "enquiry",
      bikeId: itemId || undefined,
      bikeTitle: itemTitle,
      sourceRoute: typeof window !== "undefined" ? window.location.pathname : undefined,
      contactChannel: "web_app",
      urgencyScore: 65,
      metadata: {
        flowType: "service",
        serviceTitle: itemTitle,
        desiredDate,
        areaSqm: validArea ? sqm : undefined,
        priceState: hasRate ? "calculated" : "by_agreement",
      },
      ensureUser: true,
    }).catch(() => {
      // Best-effort enrichment: the Telegram conversation stays the source of
      // truth even if the lead write fails.
    });
  };

  return (
    <section className="toxic-calc" aria-labelledby={`${inputId}-title`}>
      <div className="toxic-calc__heading">
        {onClose && <button type="button" data-modal-close="true" onClick={onClose} aria-label="Закрыть расчёт" className="toxic-calc__close"><X size={22}/></button>}
        <span className="toxic-calc__eyebrow"><Calculator size={15}/> ЧИСТО. / РАСЧЁТ</span>
        <h2 id={`${inputId}-title`}>{itemTitle}</h2>
        {description && <p>{description}</p>}
      </div>
      <label htmlFor={inputId}>Площадь помещения, м²</label>
      <input
        id={inputId}
        type="number"
        inputMode="decimal"
        min="1"
        max="100000"
        step="any"
        value={area}
        onChange={(event) => setArea(event.target.value)}
        placeholder="Например, 45"
      />
      <label htmlFor={`${inputId}-date`}><CalendarDays size={14} style={{ verticalAlign: "-2px", marginRight: 6 }}/>Желаемая дата</label>
      <input
        id={`${inputId}-date`}
        type="date"
        min={minDate}
        value={desiredDate}
        onChange={(event) => setDesiredDate(event.target.value)}
        aria-describedby={`${inputId}-date-hint`}
      />
      <p id={`${inputId}-date-hint`} style={{ margin: "-6px 0 0", color: "color-mix(in srgb, currentColor 62%, transparent)", fontSize: ".78rem", lineHeight: 1.5 }}>Предпочтение, не запись — передадим пожелание специалисту.</p>
      <div className="toxic-calc__result" aria-live="polite" role="status">
        {total !== null ? (
          <>
            <span>Предварительный расчёт</span>
            <strong>{formatRub(total)}</strong>
            <p>Окончательная стоимость согласовывается после уточнения задачи и объёма работ.</p>
          </>
        ) : validArea ? (
          <>
            <span>Стоимость по согласованию</span>
            <p>Тариф для автоматического расчёта не указан. Обсудите стоимость со специалистом.</p>
          </>
        ) : (
          <>
            <span>Укажите площадь</span>
            <p>Введите значение от 1 до 100 000 м², чтобы перейти к обсуждению объёма работ.</p>
          </>
        )}
      </div>
      <DesinfectionTelegramCta className="toxic-calc__cta" onClick={handleTelegramCtaClick}>
        Обсудить в Telegram <ArrowUpRight size={18}/>
      </DesinfectionTelegramCta>
      <p className="toxic-calc__note">Расчёт предварительный и не является записью или гарантией цены.</p>
    </section>
  );
}

"use client";

import { useId, useState } from "react";
import { ArrowUpRight, Calculator, X } from "lucide-react";
import { DesinfectionTelegramCta } from "./DesinfectionTelegramCta";

type Props = {
  itemTitle: string;
  description?: string;
  pricePerSqm?: number;
  minimumPrice?: number;
  onClose?: () => void;
};

/** Area estimate shared by the crew item modal and public service detail page.
 * It only calculates when the operator has entered an explicit positive rate.
 */
export function ToxicAreaCalculator({ itemTitle, description, pricePerSqm, minimumPrice, onClose }: Props) {
  const inputId = useId();
  const [area, setArea] = useState("");
  const sqm = Number(area);
  const validArea = Number.isFinite(sqm) && sqm >= 1 && sqm <= 100000;
  const hasRate = typeof pricePerSqm === "number" && Number.isFinite(pricePerSqm) && pricePerSqm > 0;
  const min = typeof minimumPrice === "number" && Number.isFinite(minimumPrice) && minimumPrice > 0 ? minimumPrice : 0;
  const total = hasRate && validArea ? Math.max(sqm * pricePerSqm, min) : null;
  const formatRub = (value: number) => Math.round(value).toLocaleString("ru-RU") + " ₽";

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
      <DesinfectionTelegramCta className="toxic-calc__cta">
        Обсудить в Telegram <ArrowUpRight size={18}/>
      </DesinfectionTelegramCta>
      <p className="toxic-calc__note">Расчёт предварительный и не является записью или гарантией цены.</p>
    </section>
  );
}

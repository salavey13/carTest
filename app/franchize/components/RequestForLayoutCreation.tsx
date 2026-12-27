"use client";

import { useMemo, useState } from "react";

type Props = {
  eventTitle: string;
  eventDescription?: string | null;
  venue?: string | null;
  currentLayout?: unknown;
};

export function RequestForLayoutCreation({ eventTitle, eventDescription, venue, currentLayout }: Props) {
  const [copied, setCopied] = useState(false);
  const requestForLayoutCreation = useMemo(() => [
    `Подготовь мобильную схему зала для события «${eventTitle}».`,
    venue ? `Площадка: ${venue}.` : "Сначала установи площадку из данных события; если её нет — отметь это как неизвестное.",
    eventDescription ? `Описание события: ${eventDescription}` : "",
    currentLayout ? `Текущая конфигурация (для анализа и корректировки, не считать инвентарём): ${JSON.stringify(currentLayout)}` : "Существующей схемы в контексте нет — предложи первоначальную концепцию.",
    "",
    "Изучи реальные occurrence и inventory. Преобразуй пожелания в cars.specs.event_floor: сцена, зоны, форма/поворот/позиции столов, понятные подписи и проходы. Сначала подготовь концепцию и покажи допущения.",
    "Не создавай фиктивные bookable tables, UUID, места или вместимость. Визуальная metadata только оформляет существующий инвентарь. Если inventory отсутствует, подготовь концепт и перечисли только недостающие реальные данные (вместимость и места). При наличии этих данных используй авторизованный workflow создания inventory и проверь результат.",
    "Оптимизируй для мобильного экрана 320–390 px: никаких пересечений, подписи читаемы, цели нажатия не меньше 44 px. Затем проверь desktop.",
    "Сохрани все остальные event specs и occurrence overrides. Не включай booking_enabled без проверенной вместимости и инвентаря. Сохрани текущий статус события; платные билеты отложены.",
    "Верни готовый JSON event_floor, краткую схему размещения, список допущений и точные изменения."
  ].filter(Boolean).join("\n"), [eventTitle, eventDescription, venue, currentLayout]);

  async function copyRequest() {
    try {
      await navigator.clipboard.writeText(requestForLayoutCreation);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" onClick={() => void copyRequest()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--franchize-border-soft,#52525b)] px-4 py-2 text-sm font-semibold text-[var(--franchize-text-primary,#f2f2f3)] transition hover:border-[var(--franchize-accent-main,#d99a00)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--franchize-accent-main,#d99a00)]" aria-label="Скопировать запрос агенту на создание схемы зала">
      <span aria-hidden="true">✦</span>{copied ? "Запрос скопирован" : "Подготовить запрос агенту"}
    </button>
  );
}

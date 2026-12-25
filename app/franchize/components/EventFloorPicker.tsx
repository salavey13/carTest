"use client";
import { useId, useState } from "react";
import type { FloorDecoration, FloorShape } from "../lib/event-floor-config";
export type EventTable = { id: string; label: string; x: number; y: number; seats: number; remaining: number; shape?: FloorShape; rotation?: number; zone?: string };
type Floor = { title?: string; subtitle?: string; stage?: FloorDecoration | null };
const clamp = (n: number) => Number.isFinite(n) ? Math.max(12, Math.min(88, n)) : 50;
export function EventFloorPicker({ tables, value, onChange, floor }: { tables: EventTable[]; value: string | null; onChange: (id: string | null) => void; floor?: Floor }) {
  const [focused, setFocused] = useState<string | null>(null);
  const titleId = useId();
  const active = tables.find(t => t.id === (focused ?? value));
  const choose = (t: EventTable) => { if (t.remaining > 0) onChange(value === t.id ? null : t.id); };
  const status = (t: EventTable) => t.remaining <= 0 ? "Занято" : `${t.remaining} из ${t.seats} свободно`;
  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <div>
        <h3 id={titleId} className="text-xl font-bold text-[var(--franchize-text-primary,#f2f2f3)]">{floor?.title ?? "Выберите столик"}</h3>
        <p className="mt-1 text-sm text-[var(--franchize-text-secondary,#a7abb4)]">{floor?.subtitle ?? "Схема зала · выберите столик или регистрацию без столика."}</p>
      </div>
      <div className="relative isolate h-80 overflow-hidden rounded-3xl border border-[var(--franchize-border-soft,#52525b)] bg-[var(--franchize-bg-card,#111217)] sm:h-96">
        <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-2xl border border-dashed border-current opacity-10" />
        {floor?.stage !== null && <div aria-hidden="true" className="absolute -translate-x-1/2 -translate-y-1/2 rounded-t-full border border-current bg-[var(--franchize-accent-main,#d99a00)]/10 px-2 py-2 text-center text-xs font-bold tracking-widest text-[var(--franchize-text-primary,#f2f2f3)]" style={{ left: `${floor?.stage?.x ?? 50}%`, top: `${floor?.stage?.y ?? 10}%`, width: `${floor?.stage?.width ?? 45}%` }}>{floor?.stage?.label ?? "СЦЕНА"}</div>}
        {tables.map(t => {
          const selected = value === t.id, full = t.remaining <= 0;
          return <button key={t.id} type="button" disabled={full} aria-pressed={selected} aria-label={`${t.label}${t.zone ? `, ${t.zone}` : ""}, ${status(t)}`} onFocus={() => setFocused(t.id)} onBlur={() => setFocused(null)} onClick={() => choose(t)} style={{ left: `${clamp(t.x)}%`, top: `${clamp(t.y)}%` }} className="group absolute z-10 grid min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 place-items-center focus-visible:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--franchize-accent-main,#d99a00)] disabled:cursor-not-allowed">
            <span aria-hidden="true" className={`absolute inset-0 border-2 transition-transform group-hover:scale-110 ${t.shape === "square" ? "rounded-lg" : t.shape === "long" ? "rounded-xl" : "rounded-full"} ${full ? "border-[var(--franchize-border-soft,#52525b)] bg-[var(--franchize-bg-base,#18181b)] opacity-40" : selected ? "border-[var(--franchize-accent-main,#d99a00)] bg-[var(--franchize-accent-main,#d99a00)] shadow-lg" : "border-[var(--franchize-accent-main,#d99a00)] bg-[var(--franchize-bg-base,#18181b)]"}`} style={{ transform: `rotate(${t.rotation ?? 0}deg)` }} />
            <span className={`relative px-1 text-center text-xs font-bold leading-tight ${selected ? "text-[var(--franchize-shell-primary-contrast,#111)]" : "text-[var(--franchize-text-primary,#f2f2f3)]"} ${full ? "opacity-50" : ""}`}>{t.label}<span className="block text-[10px]">{t.remaining}/{t.seats}</span></span>
          </button>;
        })}
      </div>
      <div aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--franchize-text-secondary,#a7abb4)]"><span>● Свободно</span><span className="text-[var(--franchize-accent-main,#d99a00)]">● Выбрано</span><span>◌ Занято</span></div>
      <p aria-live="polite" className="min-h-12 rounded-xl border border-[var(--franchize-border-soft,#52525b)] p-3 text-sm text-[var(--franchize-text-primary,#f2f2f3)]">{active ? `${active.label}${active.zone ? ` · ${active.zone}` : ""} · ${status(active)}` : "Без столика · выберите место на схеме или в списке."}</p>
      <details className="rounded-xl border border-[var(--franchize-border-soft,#52525b)] p-3"><summary className="cursor-pointer text-sm font-semibold">Список столиков</summary><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{tables.map(t => <button key={t.id} type="button" disabled={t.remaining <= 0} aria-pressed={value === t.id} onClick={() => choose(t)} className="min-h-11 rounded-lg border border-[var(--franchize-border-soft,#52525b)] p-2 text-left text-sm text-[var(--franchize-text-primary,#f2f2f3)] aria-pressed:border-[var(--franchize-accent-main,#d99a00)] disabled:opacity-40">{t.label}<span className="block text-xs">{status(t)}</span></button>)}</div></details>
      <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className="min-h-11 w-full rounded-xl border border-[var(--franchize-border-soft,#52525b)] p-3 text-sm font-semibold text-[var(--franchize-text-primary,#f2f2f3)] aria-pressed:border-[var(--franchize-accent-main,#d99a00)]">Без столика</button>
    </section>
  );
}

"use client";

import { useId, useMemo, useState } from "react";
import type { FloorDecoration, FloorShape } from "../lib/event-floor-config";

export type EventTable = {
  id: string;
  label: string;
  x: number;
  y: number;
  seats: number;
  remaining: number;
  shape?: FloorShape;
  rotation?: number;
  zone?: string;
};

type Floor = { title?: string; subtitle?: string; stage?: FloorDecoration | null };
const clamp = (n: number) => Number.isFinite(n) ? Math.max(8, Math.min(92, n)) : 50;

function TableGlyph({ shape, selected, full }: { shape?: FloorShape; selected: boolean; full: boolean }) {
  const shell = selected
    ? "border-[#f2c879] bg-[#d49a3d] text-[#17120a] shadow-[0_0_0_3px_rgba(212,154,61,.2),0_8px_24px_rgba(0,0,0,.35)]"
    : full
      ? "border-white/10 bg-white/[.035] text-white/35"
      : "border-[#9f8153]/75 bg-[#29241d] text-[#f4e7d0] shadow-[0_5px_18px_rgba(0,0,0,.22)]";
  const shapeClass = shape === "long" ? "h-12 w-[4.7rem] rounded-xl" : shape === "square" ? "h-12 w-12 rounded-xl" : "h-12 w-12 rounded-full";
  return <span aria-hidden="true" className={`grid ${shapeClass} place-items-center border transition-all duration-200 ${shell}`}>
    <span className="flex items-center gap-1">
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-65" />
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-65" />
    </span>
  </span>;
}

export function EventFloorPicker({ tables, value, onChange, floor }: {
  tables: EventTable[];
  value: string | null;
  onChange: (id: string | null) => void;
  floor?: Floor;
}) {
  const [listOpen, setListOpen] = useState(false);
  const titleId = useId();
  const selected = tables.find(t => t.id === value) ?? null;
  const zones = useMemo(() => Array.from(new Set(tables.map(t => t.zone).filter((z): z is string => Boolean(z)))), [tables]);
  const status = (t: EventTable) => t.remaining <= 0 ? "Мест нет" : `${t.remaining} из ${t.seats} свободно`;
  const choose = (t: EventTable) => { if (t.remaining > 0) onChange(value === t.id ? null : t.id); };

  return (
    <section aria-labelledby={titleId} className="space-y-3 text-[#fff8ed]">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h3 id={titleId} className="text-lg font-bold tracking-tight sm:text-xl">{floor?.title ?? "Выберите столик"}</h3>
          <p className="mt-1 text-xs leading-relaxed text-white/55 sm:text-sm">{floor?.subtitle ?? "Коснитесь свободного столика на плане или выберите его из списка."}</p>
        </div>
        <span className="shrink-0 rounded-full border border-white/10 bg-white/[.04] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/55">{tables.filter(t => t.remaining > 0).length} свободно</span>
      </div>

      <div className="relative overflow-hidden rounded-[1.35rem] border border-[#8e7047]/35 bg-[radial-gradient(ellipse_at_50%_0%,rgba(141,102,49,.16),transparent_58%),linear-gradient(155deg,#1c1916,#100f0e_72%)] p-2.5 shadow-inner sm:p-4">
        <div className="relative aspect-[.88/1] w-full overflow-hidden rounded-[1rem] border border-dashed border-[#b69a70]/20 bg-[linear-gradient(rgba(255,255,255,.018)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.018)_1px,transparent_1px)] bg-[size:24px_24px] sm:aspect-[1.45/1]">
          <div aria-hidden="true" className="absolute inset-x-[5%] top-[3%] h-[94%] rounded-[42%_42%_18%_18%] border border-[#b69a70]/10" />
          {floor?.stage !== null && <div aria-hidden="true" className="absolute z-[1] -translate-x-1/2 -translate-y-1/2 rounded-t-[50%] border border-[#d6b477]/65 bg-[linear-gradient(180deg,rgba(171,126,60,.35),rgba(92,58,27,.16))] px-2 py-2 text-center shadow-[0_0_35px_rgba(181,129,57,.12)]" style={{ left: `${floor?.stage?.x ?? 50}%`, top: `${Math.max(7, floor?.stage?.y ?? 10)}%`, width: `${floor?.stage?.width ?? 45}%` }}>
            <span className="block text-[9px] font-black tracking-[.28em] text-[#f0d7a8] sm:text-[11px]">{floor?.stage?.label ?? "СЦЕНА"}</span>
          </div>}
          {tables.map(t => {
            const isSelected = value === t.id;
            const full = t.remaining <= 0;
            return <button key={t.id} type="button" disabled={full} aria-pressed={isSelected}
              aria-label={`${t.label}${t.zone ? `, ${t.zone}` : ""}, ${status(t)}`}
              onClick={() => choose(t)}
              className="group absolute z-10 flex min-h-12 min-w-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1 rounded-xl p-0.5 outline-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-[#f2c879] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17130f] disabled:cursor-not-allowed"
              style={{ left: `${clamp(t.x)}%`, top: `${clamp(t.y)}%` }}>
              <span style={{ transform: `rotate(${t.rotation ?? 0}deg)` }} className="transition-transform group-hover:scale-105">
                <TableGlyph shape={t.shape} selected={isSelected} full={full} />
              </span>
              <span className={`max-w-[5.5rem] truncate rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none shadow-sm ${isSelected ? "bg-[#f0c77e] text-[#24190b]" : full ? "bg-black/40 text-white/40" : "bg-black/65 text-white/90"}`}>{t.label}</span>
            </button>;
          })}
          <div aria-hidden="true" className="absolute bottom-[3%] left-1/2 -translate-x-1/2 text-[8px] font-semibold tracking-[.24em] text-white/25">ВХОД</div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[10px] text-white/55 sm:text-xs">
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-[#9f8153] bg-[#29241d]" /> Свободно</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-[#f2c879] bg-[#d49a3d]" /> Выбрано</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-white/15 bg-white/10" /> Нет мест</span>
        </div>
      </div>

      <div className="rounded-2xl border border-[#a8834d]/35 bg-[linear-gradient(110deg,rgba(164,117,53,.13),rgba(255,255,255,.025))] p-3.5 sm:p-4" aria-live="polite">
        {selected ? <div className="flex items-center justify-between gap-3">
          <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#d9b77d]">Ваш выбор</p><p className="mt-1 truncate text-base font-bold">{selected.label}{selected.zone ? ` · ${selected.zone}` : ""}</p><p className="mt-0.5 text-xs text-white/55">{status(selected)}</p></div>
          <button type="button" onClick={() => onChange(null)} className="min-h-11 shrink-0 rounded-xl border border-white/15 px-3 text-xs font-semibold text-white/75 transition hover:border-white/35">Снять выбор</button>
        </div> : <div><p className="text-sm font-semibold">Пока без столика</p><p className="mt-1 text-xs text-white/55">Можно выбрать столик на схеме или оставить регистрацию без привязки к столу.</p></div>}
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-white/55">{zones.length ? zones.join(" · ") : "Все доступные места"}</span>
        <button type="button" aria-expanded={listOpen} onClick={() => setListOpen(v => !v)} className="min-h-11 rounded-xl border border-white/15 px-3 text-xs font-semibold text-white/80 transition hover:border-[#c49a5b]/70">
          {listOpen ? "Скрыть список" : "Список столиков"}
        </button>
      </div>
      {listOpen && <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tables.map(t => <li key={t.id}><button type="button" disabled={t.remaining <= 0} aria-pressed={value === t.id} onClick={() => choose(t)} className="min-h-14 w-full rounded-xl border border-white/10 bg-white/[.035] p-2.5 text-left transition aria-pressed:border-[#d7ad6c] aria-pressed:bg-[#9b713b]/20 disabled:opacity-40">
          <span className="block truncate text-xs font-bold">{t.label}</span><span className="mt-1 block text-[10px] text-white/55">{t.zone ? `${t.zone} · ` : ""}{status(t)}</span>
        </button></li>)}
      </ul>}
    </section>
  );
}

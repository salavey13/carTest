"use client";

import { useState } from "react";

export type EventTable = {
  id: string;
  label: string;
  x: number;
  y: number;
  seats: number;
  remaining: number;
};

export function EventFloorPicker({
  tables,
  value,
  onChange,
}: {
  tables: EventTable[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const [focusedTable, setFocusedTable] = useState<string | null>(null);
  const activeTable = tables.find((table) => table.id === (value || focusedTable));

  return (
    <section aria-label="Выбор столика" className="space-y-3">
      <h3 className="text-lg font-semibold text-[var(--franchize-text-primary,#f2f2f3)]">
        Выберите столик
      </h3>
      <p className="text-sm text-[var(--franchize-text-secondary,#a7abb4)]">
        Схема зала · выберите свободное место или регистрацию без столика.
      </p>

      <div
        className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[var(--franchize-border-soft,#24262e)] bg-[var(--franchize-bg-card,#111217)] text-[var(--franchize-text-primary,#f2f2f3)]"
        aria-label="Схема расположения столиков"
      >
        <div
          className="absolute left-[25%] top-3 w-1/2 rounded py-2 text-center text-xs font-semibold"
          style={{
            background: "color-mix(in srgb, var(--franchize-accent-main,#d99a00) 18%, transparent)",
            color: "var(--franchize-text-primary,#f2f2f3)",
          }}
        >
          СЦЕНА
        </div>

        {tables.map((table) => {
          const selected = value === table.id;
          const unavailable = table.remaining <= 0;
          return (
            <button
              key={table.id}
              type="button"
              disabled={unavailable}
              aria-pressed={selected}
              aria-label={`${table.label}, свободно ${table.remaining} из ${table.seats}`}
              onFocus={() => setFocusedTable(table.id)}
              onBlur={() => setFocusedTable(null)}
              onClick={() => onChange(selected ? null : table.id)}
              style={{
                left: `${table.x}%`,
                top: `${table.y}%`,
                backgroundColor: selected
                  ? "var(--franchize-accent-main,#d99a00)"
                  : "var(--franchize-bg-base,#18181b)",
                borderColor: selected
                  ? "var(--franchize-accent-hover,#ffc125)"
                  : "var(--franchize-border-soft,#52525b)",
                color: selected
                  ? "var(--franchize-shell-primary-contrast,#111111)"
                  : "var(--franchize-text-primary,#f2f2f3)",
                opacity: unavailable ? 0.4 : 1,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border px-3 py-2 text-xs font-bold shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--franchize-accent-main,#d99a00)]"
            >
              {table.label}
              <span className="block">{table.remaining}/{table.seats}</span>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[var(--franchize-text-secondary,#a7abb4)]" aria-live="polite">
        {activeTable
          ? `${activeTable.label} · свободно ${activeTable.remaining} из ${activeTable.seats}`
          : "Без столика"}
      </p>
      <button
        type="button"
        aria-pressed={value === null}
        onClick={() => onChange(null)}
        className="rounded border px-4 py-2 text-sm"
        style={{
          borderColor: "var(--franchize-border-soft,#52525b)",
          color: "var(--franchize-text-primary,#f2f2f3)",
        }}
      >
        Без столика
      </button>
    </section>
  );
}

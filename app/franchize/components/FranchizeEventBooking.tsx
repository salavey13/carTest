"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { EventFloorPicker, type EventTable } from "./EventFloorPicker";
import { getTelegramInitData } from "@/lib/telegram-webapp-init-data";

type Occ = { id: string; starts_at: string; remaining: number | null; timezone: string | null; tables: EventTable[]; floor?: { title?: string; subtitle?: string; stage?: { label: string; x: number; y: number; width: number } | null } };

// Round 8 (UX review U2): format every date with the occurrence's own
// timezone — the landing already honors occurrence.timezone, the booking
// select used to hardcode Europe/Moscow.
const fmt = (o: Pick<Occ, "starts_at" | "timezone">) =>
  new Date(o.starts_at).toLocaleString("ru-RU", { dateStyle: "long", timeStyle: "short", timeZone: o.timezone || "Europe/Moscow" });

export function FranchizeEventBooking({ carId }: { carId: string }) {
  const [occ, setOcc] = useState<Occ[]>([]);
  const [id, setId] = useState("");
  const [table, setTable] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [registered, setRegistered] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    let active = true;
    fetch(`/api/franchize/events/tickets?action=layout&carId=${encodeURIComponent(carId)}`)
      // r.ok check: a 5xx outage must surface as a message, not silently
      // render an empty «Регистрация пока не открыта» state.
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw Error(d.error || "Не удалось загрузить места");
        return d;
      })
      .then((d) => {
        if (active) {
          setOcc(d.occurrences || []);
          setId(d.occurrences?.[0]?.id || "");
        }
      })
      .catch(() => {
        if (active) setMessage("Не удалось загрузить места");
      });
    return () => {
      active = false;
    };
  }, [carId]);

  const selected = occ.find((o) => o.id === id);

  async function register() {
    const initData = getTelegramInitData();
    if (!initData) {
      setMessage("Откройте событие через Telegram, чтобы получить билет");
      return;
    }
    setBusy(true);
    try {
      const r = await fetch("/api/franchize/events/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "register", occurrenceId: id, tableId: table, initData }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || "Не удалось зарегистрироваться");
      // 2026-12-26 audit #5: say the truth on a repeat click and freeze the
      // button — the layout is not refetched, but the stale counter can no
      // longer lure the user into a phantom second ticket.
      setMessage(d.ticket?.existing ? "Вы уже зарегистрированы — билет в профиле" : "Билет получен!");
      // Round 8 (UX review U4): the ticket is one tap away — no profile hunt.
      setRegistered(true);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  if (!selected) return <p role="status" className="text-[var(--franchize-text-secondary,#a7abb4)]">{message || "Регистрация пока не открыта"}</p>;
  return (
    <section className="space-y-4 text-[var(--franchize-text-primary,#f2f2f3)]">
      {/* Round 8 (UX review U5): the selected date stays visible without
          opening the dropdown — the 8-second decision rule. */}
      <p className="text-lg font-bold leading-tight">{fmt(selected)}</p>
      <label className="block text-sm text-[var(--franchize-text-secondary,#a7abb4)]">
        Дата события
        <select
          value={id}
          onChange={(e) => {
            setId(e.target.value);
            setTable(null);
            setRegistered(false);
            setMessage("");
          }}
          className="block w-full rounded border p-3 text-[var(--franchize-text-primary,#f2f2f3)]"
          style={{ backgroundColor: "var(--franchize-bg-card,#111217)", borderColor: "var(--franchize-border-soft,#52525b)" }}
        >
          {occ.map((o) => (
            <option key={o.id} value={o.id}>
              {fmt(o)}
            </option>
          ))}
        </select>
      </label>
      {selected.tables.length > 0 && <EventFloorPicker key={selected.id} tables={selected.tables} value={table} onChange={setTable} floor={selected.floor} />}
      <p className="text-sm text-[var(--franchize-text-secondary,#a7abb4)]">{selected.remaining === null ? "Бесплатная регистрация" : `Свободно билетов: ${selected.remaining}`}</p>
      <button
        type="button"
        disabled={busy || registered || selected.remaining === 0}
        onClick={() => void register()}
        className="w-full rounded-xl p-3 font-bold disabled:opacity-50"
        style={{ backgroundColor: "var(--franchize-accent-main,#d99a00)", color: "var(--franchize-shell-primary-contrast,#111111)" }}
      >
        {busy ? "Регистрируем…" : registered ? "Билет получен ✓" : "Получить бесплатный билет"}
      </button>
      <p role="status" className="text-sm text-[var(--franchize-text-secondary,#a7abb4)]">{message}</p>
      {registered && (
        <Link href={`${pathname}/profile`} className="block rounded-xl border p-3 text-center font-bold"
          style={{ borderColor: "var(--franchize-accent-main,#d99a00)", color: "var(--franchize-text-primary,#f2f2f3)" }}>
          Мои билеты и QR
        </Link>
      )}
    </section>
  );
}

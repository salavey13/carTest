"use client";
import { useEffect, useState } from "react";
import { EventFloorPicker, type EventTable } from "./EventFloorPicker";
import { getTelegramInitData } from "@/lib/telegram-webapp-init-data";

type Occ = { id: string; starts_at: string; remaining: number | null; tables: EventTable[] };

export function FranchizeEventBooking({ carId }: { carId: string }) {
  const [occ, setOcc] = useState<Occ[]>([]);
  const [id, setId] = useState("");
  const [table, setTable] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/franchize/events/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "layout", carId }),
    })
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
      setMessage("Билет получен! Откройте профиль, чтобы показать QR.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  if (!selected) return <p role="status">{message || "Регистрация пока не открыта"}</p>;
  return (
    <section className="space-y-4">
      <label className="block">
        Дата события
        <select
          value={id}
          onChange={(e) => {
            setId(e.target.value);
            setTable(null);
          }}
          className="block w-full rounded border p-3"
        >
          {occ.map((o) => (
            <option key={o.id} value={o.id}>
              {new Date(o.starts_at).toLocaleString("ru-RU", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Moscow" })}
            </option>
          ))}
        </select>
      </label>
      {selected.tables.length > 0 && <EventFloorPicker tables={selected.tables} value={table} onChange={setTable} />}
      <p>{selected.remaining === null ? "Бесплатная регистрация" : `Свободно билетов: ${selected.remaining}`}</p>
      <button
        type="button"
        disabled={busy || selected.remaining === 0}
        onClick={() => void register()}
        className="w-full rounded-xl bg-orange-500 p-3 font-bold text-black disabled:opacity-50"
      >
        {busy ? "Регистрируем…" : "Получить бесплатный билет"}
      </button>
      <p role="status">{message}</p>
    </section>
  );
}

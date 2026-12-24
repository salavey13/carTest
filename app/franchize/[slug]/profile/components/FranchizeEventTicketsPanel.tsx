"use client";
import { useEffect, useState } from "react";
import { getTelegramInitData } from "@/lib/telegram-webapp-init-data";

type Ticket = {
  id: string;
  status: string;
  qr: string | null;
  /** Server-rendered PNG data-URL (Round 3, worklog TODO #2) — null when the
   * QR rendering failed, in which case the payload blob below stays usable. */
  qrImage?: string | null;
  table_id: string | null;
  title: string;
  starts_at: string;
  table_label: string | null;
};

export function FranchizeEventTicketsPanel({ crewId }: { crewId: string }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const initData = getTelegramInitData();
    if (!initData || !crewId) return;
    fetch("/api/franchize/events/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mine", initData, crewId }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw Error(d.error || "Ошибка");
        return d;
      })
      .then((d) => {
        if (active && d.tickets) setTickets(d.tickets);
      })
      .catch(() => {
        if (active) setError("Не удалось загрузить билеты");
      });
    return () => {
      active = false;
    };
  }, [crewId]);

  if (!tickets.length && !error) return null;

  return (
    <section className="space-y-3 rounded-2xl border p-4">
      <h2 className="text-xl font-bold">Мои билеты</h2>
      {error && <p role="alert">{error}</p>}
      {tickets.map((t) => (
        <article key={t.id} className="space-y-2 rounded-xl border p-3">
          <h3 className="font-semibold">{t.title}</h3>
          <p>
            {t.starts_at ? new Date(t.starts_at).toLocaleString("ru-RU", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Moscow" }) : ""}
            {t.table_label ? " · " + t.table_label : ""}
          </p>
          <p>{t.status === "ok" ? "Билет активен" : t.status === "checked_in" ? "Вход подтверждён" : "Билет отменён"}</p>
          {t.qr && (
            <>
              {t.qrImage ? (
                /* White tray keeps scanner contrast on dark profile themes. */
                <div className="mx-auto w-fit rounded-xl bg-white p-3">
                  <img src={t.qrImage} alt={`QR-код билета: ${t.title}`} className="h-48 w-48" />
                </div>
              ) : (
                <code className="block break-all text-xs">{t.qr}</code>
              )}
              <button type="button" onClick={() => navigator.clipboard.writeText(t.qr!)} className="rounded border px-3 py-2">
                Скопировать код
              </button>
            </>
          )}
        </article>
      ))}
    </section>
  );
}

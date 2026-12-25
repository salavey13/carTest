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
  ends_at: string | null;
  timezone: string | null;
  table_label: string | null;
};

// Round 9 (UX review F2): one-tap add-to-calendar. A Google Calendar template
// deep-link — no download dialogs inside Telegram's WebView, works everywhere.
function gcalUrl(t: Ticket): string {
  const gFmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const start = t.starts_at ? gFmt(t.starts_at) : "";
  const end = t.ends_at
    ? gFmt(t.ends_at)
    : t.starts_at
      ? gFmt(new Date(new Date(t.starts_at).getTime() + 2 * 3600 * 1000).toISOString())
      : "";
  const details = `Билет на событие «${t.title}»${t.table_label ? " · " + t.table_label : ""}`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(t.title)}&dates=${start}/${end}&details=${encodeURIComponent(details)}`;
}

export function FranchizeEventTicketsPanel({ crewId }: { crewId: string }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [error, setError] = useState("");
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

  /** Self-service cancellation (worklog TODO #4). Two-step confirm, then the
   * server flips the ticket to revoked; we mirror it locally so the QR/copy
   * block disappears without a refetch — the server's `mine` would return
   * qr:null for a revoked ticket, so this matches that shape. */
  async function cancelTicket(id: string) {
    const initData = getTelegramInitData();
    if (!initData || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/franchize/events/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", initData, ticketId: id }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || "Ошибка");
      setTickets((ts) => ts.map((t) => (t.id === id ? { ...t, status: "revoked" } : t)));
      setConfirmingId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отменить билет");
      setConfirmingId(null);
    } finally {
      setBusy(false);
    }
  }

  if (!tickets.length && !error) return null;

  return (
    <section className="space-y-3 rounded-2xl border p-4">
      <h2 className="text-xl font-bold">Мои билеты</h2>
      {error && <p role="alert">{error}</p>}
      {tickets.map((t) => (
        <article key={t.id} className="space-y-2 rounded-xl border p-3">
          <h3 className="font-semibold">{t.title}</h3>
          <p>
            {t.starts_at
              ? new Date(t.starts_at).toLocaleString("ru-RU", { dateStyle: "long", timeStyle: "short", timeZone: t.timezone || "Europe/Moscow" })
              : ""}
            {t.table_label ? " · " + t.table_label : ""}
          </p>
          {/* Round 9 (F2): the hardcoded Europe/Moscow is gone — every date
              label follows the occurrence's own timezone. */}
          {t.status !== "revoked" && t.starts_at && (
            <a href={gcalUrl(t)} target="_blank" rel="noreferrer" className="inline-block rounded border px-3 py-2 text-sm">
              Добавить в календарь
            </a>
          )}
          <p>{t.status === "ok" ? "Билет активен" : t.status === "checked_in" ? "Вход подтверждён" : "Билет отменён"}</p>
          {t.status === "ok" && t.qr && (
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
          {t.status === "ok" && (
            <div className="flex flex-wrap items-center gap-2">
              {confirmingId === t.id ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => cancelTicket(t.id)}
                    className="rounded border border-red-400 px-3 py-2 text-red-600 disabled:opacity-50"
                  >
                    Точно отменить билет
                  </button>
                  <button type="button" disabled={busy} onClick={() => setConfirmingId(null)} className="rounded border px-3 py-2 disabled:opacity-50">
                    Оставить
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setConfirmingId(t.id)} className="rounded border px-3 py-2 text-red-600">
                  Отменить регистрацию
                </button>
              )}
            </div>
          )}
        </article>
      ))}
    </section>
  );
}

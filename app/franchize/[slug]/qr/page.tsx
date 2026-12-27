"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getTelegramInitData } from "@/lib/telegram-webapp-init-data";

/**
 * Staff ticket scanner (Bike City event ticket foundation, PR #1430).
 * The page probes the `staff` action BEFORE rendering the scanner, so a
 * customer who opens the link sees a friendly refusal instead of a scanner
 * that 403s on every attempt. The server-side truth still lives in the
 * checkin RPC — this gate is UX, not the security boundary.
 * Round 8 (UX review U3): RPC status keys are mapped to door-readable RU
 * verdicts with haptic feedback per the Telegram Mini Apps guidelines.
 */

// Door-readable verdicts per RPC status, with a color tone and the matching
// HapticFeedback.notificationOccurred type (success/error/warning).
const VERDICT: Record<string, { text: string; tone: string; haptic: "success" | "error" | "warning" }> = {
  checked_in: { text: "✓ Билет принят — проход разрешён", tone: "text-green-400", haptic: "success" },
  // 2026-12-26 audit #2: repeat scans get their own verdict (QA checklist
  // item 4) instead of a second green — the door staff must SEE the double.
  already_checked_in: { text: "⚠ Билет уже был отмечен ранее", tone: "text-amber-400", haptic: "warning" },
  wrong_crew: { text: "✗ Билет другого экипажа", tone: "text-red-400", haptic: "error" },
  revoked: { text: "✗ Билет отозван или недействителен", tone: "text-red-400", haptic: "error" },
  unknown: { text: "Билет не найден — проверьте код", tone: "text-orange-400", haptic: "warning" },
};

// Round 9 (UX review F4): door dashboard rows — issued vs checked-in per
// upcoming/recent occurrence of THIS crew (server-side staff-gated stats).
type Stat = { occurrenceId: string; title: string; starts_at: string; timezone: string | null; issued: number; checkedIn: number };

export default function EventScanner() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === "string" ? params.slug : "";
  const [code, setCode] = useState("");
  const [result, setResult] = useState("");
  const [tone, setTone] = useState("");
  const [busy, setBusy] = useState(false);
  const [gate, setGate] = useState<"checking" | "ok" | "denied">("checking");
  const [stats, setStats] = useState<Stat[]>([]);

  useEffect(() => {
    let active = true;
    const initData = getTelegramInitData();
    if (!initData || !slug) {
      setGate("denied");
      return;
    }
    fetch("/api/franchize/events/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "staff", slug, initData }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw Error(d.error || "Ошибка");
        return d;
      })
      .then((d) => {
        if (!active) return;
        setGate(d.staff ? "ok" : "denied");
        // F4: staff passes the gate → load the door counters. A stats outage
        // never blocks scanning — the section just stays hidden.
        if (d.staff) {
          fetch("/api/franchize/events/tickets", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "stats", slug, initData }),
          })
            .then(async (r) => {
              const s = await r.json();
              if (!r.ok) throw Error(s.error || "Ошибка");
              return s;
            })
            .then((s) => {
              if (active) setStats(Array.isArray(s.stats) ? s.stats : []);
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        if (active) setGate("denied");
      });
    return () => {
      active = false;
    };
  }, [slug]);

  async function scan(value: string) {
    if (!value || busy) return;
    setBusy(true);
    setTone("");
    try {
      const r = await fetch("/api/franchize/events/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "scan", code: value, slug, initData: getTelegramInitData() }),
      });
      const d = await r.json();
      const v = VERDICT[d.result?.status as string];
      if (v) {
        (window as any).Telegram?.WebApp?.HapticFeedback?.notificationOccurred(v.haptic);
        setTone(v.tone);
        setResult(v.text);
      } else {
        setTone("text-orange-400");
        setResult(d.error || "Билет не найден");
      }
    } catch {
      setTone("text-orange-400");
      setResult("Ошибка сети");
    } finally {
      setBusy(false);
    }
  }

  function camera() {
    const tg = (window as any).Telegram?.WebApp;
    if (!tg?.showScanQrPopup) {
      setResult("Используйте ручной ввод");
      return;
    }
    tg.showScanQrPopup({ text: "Сканируйте билет" }, (value: string) => {
      tg.closeScanQrPopup();
      void scan(value);
      return true;
    });
  }

  if (gate !== "ok") {
    return (
      <main className="mx-auto max-w-lg space-y-4 p-6">
        <h1 className="text-2xl font-bold">Проверка билетов</h1>
        <p role="status">
          {gate === "checking"
            ? "Проверяем доступ…"
            : "Раздел доступен только команде экипажа. Откройте приложение через Telegram под аккаунтом сотрудника."}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg space-y-4 p-6">
      <h1 className="text-2xl font-bold">Проверка билетов</h1>
      {stats.length > 0 && (
        <section aria-label="Счётчик входов" className="space-y-1 rounded border p-3 text-sm">
          {stats.map((s) => (
            <p key={s.occurrenceId}>
              {new Date(s.starts_at).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short", timeZone: s.timezone || "Europe/Moscow" })}
              {s.title ? ` · ${s.title}` : ""}: <b>{s.checkedIn}</b> прошли / {s.issued} билетов
            </p>
          ))}
        </section>
      )}
      <button onClick={camera} className="w-full rounded bg-orange-500 p-4 text-black">
        Сканировать QR
      </button>
      <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Код билета" className="w-full rounded border p-3" />
      <button disabled={busy} onClick={() => void scan(code)} className="rounded border p-3">
        Проверить
      </button>
      <p role="status" className={`min-h-6 font-semibold ${tone}`}>{result}</p>
    </main>
  );
}

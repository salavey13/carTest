"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, BarChart3, RefreshCw, Target, Trophy, Users } from "lucide-react";
import {
  getReelsLeagueDashboardAction,
  type ReelsLeagueDashboardResult,
} from "@/app/franchize/server-actions/community-wall";

function compactNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU").format(value);
}

function facultyLabel(slug: string): string {
  if (slug === "reels-ugc") return "UGC";
  if (slug === "reels-ai-factory") return "НЕЙРО";
  if (slug === "reels-mama") return "МАМА";
  return slug;
}

export function ReelsLeagueDashboard({ slug }: { slug: string }) {
  const [data, setData] = useState<Extract<ReelsLeagueDashboardResult, { ok: true }> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getReelsLeagueDashboardAction({ slug });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setData(result);
    } catch {
      setError("Не удалось обновить показатели. Попробуй ещё раз.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const progress = data?.totals.weeklyTarget
    ? Math.min(100, Math.round((data.totals.dailyDone / data.totals.weeklyTarget) * 100))
    : 0;

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-7" aria-labelledby="reels-league-dashboard-title">
      <div className="overflow-hidden rounded-3xl border border-[var(--community-border)] bg-[var(--community-card)] shadow-[0_18px_60px_-34px_var(--community-accent)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--community-border)] p-5 md:p-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--community-accent)]">REELS LEAGUE · штаб</p>
            <h2 id="reels-league-dashboard-title" className="mt-1 flex items-center gap-2 text-xl font-black md:text-2xl">
              <BarChart3 className="h-5 w-5 text-[var(--community-accent)]" /> Пульс лиги
            </h2>
            <p className="mt-1 text-sm text-[var(--community-muted)]">Общая картина по факультетам за последние 7 дней</p>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--community-border)] px-4 py-2 text-sm font-semibold transition hover:border-[var(--community-accent)] disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Обновить
          </button>
        </div>

        {error && (
          <div role="alert" className="mx-5 mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="grid gap-3 p-5 md:grid-cols-3">
            {[0, 1, 2].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl bg-[var(--community-base-soft)]" />)}
          </div>
        ) : data ? (
          <div className="space-y-5 p-5 md:p-6">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { icon: Users, label: "Активных участников", value: data.totals.members },
                { icon: Activity, label: "Публикаций", value: data.totals.posts },
                { icon: Trophy, label: "Реакций на стене", value: data.totals.reactions },
                { icon: Target, label: "Ежедневок принято", value: data.totals.dailyDone },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-2xl border border-[var(--community-border)] bg-[var(--community-base-soft)] p-3 md:p-4">
                    <Icon className="h-4 w-4 text-[var(--community-accent)]" />
                    <div className="mt-2 text-2xl font-black tabular-nums">{compactNumber(item.value)}</div>
                    <div className="mt-1 text-xs text-[var(--community-muted)]">{item.label}</div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl border border-[var(--community-border)] p-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="text-sm font-bold">Недельная цель по ежедневкам</div>
                  <p className="mt-1 text-xs text-[var(--community-muted)]">7 дней × дневная норма × активные участники факультетов</p>
                </div>
                <div className="text-lg font-black tabular-nums">{compactNumber(data.totals.dailyDone)} / {compactNumber(data.totals.weeklyTarget)}</div>
              </div>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--community-base-soft)]">
                <div className="h-full rounded-full bg-[var(--community-accent)] transition-all" style={{ width: `${progress}%` }} />
              </div>
              <div className="mt-2 text-right text-xs font-semibold text-[var(--community-muted)]">{progress}% от расчётной цели</div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
              <div>
                <h3 className="mb-3 text-sm font-black uppercase tracking-wider">Факультеты</h3>
                <div className="space-y-2">
                  {data.faculties.map((faculty) => {
                    const pct = faculty.weeklyTarget ? Math.min(100, Math.round(faculty.dailyDone / faculty.weeklyTarget * 100)) : 0;
                    return (
                      <Link key={faculty.slug} href={`/franchize/${faculty.slug}/community`} className="block rounded-2xl border border-[var(--community-border)] p-3 transition hover:border-[var(--community-accent)]">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-bold">{faculty.name}</div>
                            <div className="mt-0.5 text-xs text-[var(--community-muted)]">{facultyLabel(faculty.slug)} · {faculty.activeMembers} участников · {faculty.posts} постов</div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="font-black tabular-nums">{faculty.dailyDone}/{faculty.weeklyTarget}</div>
                            <div className="text-[11px] text-[var(--community-muted)]">ежедневки · {pct}%</div>
                          </div>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--community-base-soft)]">
                          <div className="h-full rounded-full bg-[var(--community-accent)]" style={{ width: `${pct}%` }} />
                        </div>
                      </Link>
                    );
                  })}
                  {data.faculties.length === 0 && <p className="rounded-xl border border-dashed border-[var(--community-border)] p-4 text-sm text-[var(--community-muted)]">Факультеты пока не подключены.</p>}
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-black uppercase tracking-wider">Топ участников недели</h3>
                <div className="space-y-2">
                  {data.leaderboard.map((person, index) => (
                    <Link key={person.userId + person.facultySlug} href={`/franchize/${person.facultySlug}/rider/${encodeURIComponent(person.userId)}`} className="flex items-center gap-3 rounded-2xl border border-[var(--community-border)] p-3 transition hover:border-[var(--community-accent)]">
                      <span className="w-6 shrink-0 text-center text-sm font-black text-[var(--community-accent)]">{index + 1}</span>
                      {person.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={person.avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--community-base-soft)] text-xs font-bold">{person.name.slice(0, 1).toUpperCase()}</span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">{person.name}</span>
                        <span className="block text-[11px] text-[var(--community-muted)]">{facultyLabel(person.facultySlug)} · {person.posts} пост. · {person.dailyDone} ежедневок</span>
                      </span>
                      <span className="shrink-0 text-sm font-black tabular-nums">{person.score} очк.</span>
                    </Link>
                  ))}
                  {data.leaderboard.length === 0 && <p className="rounded-xl border border-dashed border-[var(--community-border)] p-4 text-sm text-[var(--community-muted)]">Активность появится здесь после первых публикаций и принятых ежедневок.</p>}
                </div>
                <p className="mt-3 text-[11px] text-[var(--community-muted)]">Зачёт: пост +5 · реакция +1 · подтверждённая ежедневка +3. Учитывается активность внутри своего факультета.</p>
                <Link href="/franchize/reels-league/profile" className="mt-3 block rounded-xl border border-[var(--community-border)] p-3 text-sm font-semibold transition hover:border-[var(--community-accent)]">
                  ✨ Заполни соцсети в своём профиле — система рассчитает blogger-уровень и покажет аудиторию.
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 text-sm text-[var(--community-muted)]">Показатели пока недоступны.</div>
        )}
      </div>
    </section>
  );
}

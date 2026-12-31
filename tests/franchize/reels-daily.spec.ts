// tests/franchize/reels-daily.spec.ts
//
// Ежедневки REELS LEAGUE: чистые хелперы lib/reels-daily (окна суток МСК,
// выбор закрываемой задачи, маркер-доказательство) + source-контракт:
// createCommunityPostAction вызывает авто-верификацию после вставки поста,
// ручной seed-роут закрыт секретом; расписание намеренно выключено.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  appendProofMarker,
  buildProofMarker,
  mskDateWindowUtc,
  mskDayWindowUtc,
  pickDailyTodo,
  resolveReelsDailyLeadershipRecipients,
  REELS_DAILY_CATEGORY,
  type ReelsDailyCandidateRow,
} from "@/app/franchize/lib/reels-daily";

const ACTION = "app/franchize/server-actions/community-wall.ts";
const ROUTE = "app/api/cron/reels-daily-seed/route.ts";

describe("mskDayWindowUtc / mskDateWindowUtc", () => {
  it("winter date: MSK midnight = 21:00 UTC of previous day", () => {
    const w = mskDateWindowUtc("2026-12-18");
    expect(w.start.toISOString()).toBe("2026-12-17T21:00:00.000Z");
    expect(w.end.toISOString()).toBe("2026-12-18T21:00:00.000Z");
    expect(w.day).toBe("2026-12-18");
  });

  it("today window derived from an arbitrary moment", () => {
    // 2026-12-18T10:00:00Z = 13:00 МСК → сутки 18-го по МСК.
    const w = mskDayWindowUtc(new Date("2026-12-18T10:00:00Z"));
    expect(w.day).toBe("2026-12-18");
    expect(w.start.toISOString()).toBe("2026-12-17T21:00:00.000Z");
    // Тот же момент лежит внутри окна.
    expect(new Date("2026-12-18T10:00:00Z") >= w.start).toBe(true);
    expect(new Date("2026-12-18T10:00:00Z") < w.end).toBe(true);
  });

  it("boundary: 21:00 UTC belongs to the NEXT MSK day", () => {
    const w = mskDayWindowUtc(new Date("2026-12-18T21:00:00Z"));
    expect(w.day).toBe("2026-12-19");
  });

  it("rejects garbage dates and overflow (32.01)", () => {
    expect(() => mskDateWindowUtc("2026-13-40")).toThrow();
    expect(() => mskDateWindowUtc("2026-02-30")).toThrow();
    expect(() => mskDateWindowUtc("not-a-date")).toThrow();
    expect(() => mskDateWindowUtc("2026-12-18T00:00:00Z")).toThrow();
  });
});

describe("pickDailyTodo", () => {
  const w = mskDateWindowUtc("2026-12-18");
  const row = (over: Partial<ReelsDailyCandidateRow>): ReelsDailyCandidateRow => ({
    id: "t",
    description: null,
    due_date: null,
    created_at: "2026-12-18T08:00:00Z",
    ...over,
  });

  it("empty candidates → null", () => {
    expect(pickDailyTodo([], w)).toBeNull();
  });

  it("prefers the OLDEST dated task due exactly today over undated ones", () => {
    const rows = [
      row({ id: "undated-new", created_at: "2026-12-18T09:00:00Z" }),
      row({ id: "dated-new", due_date: "2026-12-18T21:00:00Z", created_at: "2026-12-18T09:00:00Z" }),
      row({ id: "dated-old", due_date: "2026-12-18T21:00:00Z", created_at: "2026-12-18T07:00:00Z" }),
    ];
    expect(pickDailyTodo(rows, w)?.id).toBe("dated-old");
  });

  it("falls back to undated (oldest first) when nothing is due today", () => {
    const rows = [
      row({ id: "undated-new", created_at: "2026-12-18T10:00:00Z" }),
      row({ id: "undated-old", created_at: "2026-12-17T10:00:00Z" }),
      row({ id: "dated-yesterday", due_date: "2026-12-17T21:00:00Z", created_at: "2026-12-17T06:00:00Z" }),
    ];
    expect(pickDailyTodo(rows, w)?.id).toBe("undated-old");
  });

  it("overdue tasks NEVER win: expired daily is not resurrected by today's proof", () => {
    const rows = [row({ id: "expired", due_date: "2026-12-17T21:00:00Z", created_at: "2026-12-16T06:00:00Z" })];
    expect(pickDailyTodo(rows, w)).toBeNull();
  });
});

describe("resolveReelsDailyLeadershipRecipients", () => {
  it("deduplicates faculty/parent leads and excludes the task author", () => {
    expect(resolveReelsDailyLeadershipRecipients({
      authorId: "author-1",
      facultyOwnerId: "faculty-owner",
      parentOwnerId: "shared-owner",
      facultyLeadUserIds: ["faculty-admin", "shared-owner", "author-1", null, "  "],
    })).toEqual(["faculty-owner", "shared-owner", "faculty-admin"]);
  });

  it("trims recipient IDs and ignores blank or author-only entries", () => {
    expect(resolveReelsDailyLeadershipRecipients({
      authorId: " author-1 ",
      facultyOwnerId: " author-1 ",
      parentOwnerId: "   ",
      facultyLeadUserIds: [null, undefined, ""],
    })).toEqual([]);
  });
});

describe("proof marker", () => {
  it("marker carries post id and readable UTC stamp", () => {
    const m = buildProofMarker("post-uuid-1", new Date("2026-12-18T13:45:00Z"));
    expect(m).toContain("пост post-uuid-1");
    expect(m).toContain("2026-12-18 13:45 UTC");
  });

  it("append is additive and null-safe", () => {
    expect(appendProofMarker(null, "p1", new Date("2026-12-18T13:45:00Z"))).toContain("Авто-верификация");
    const twice = appendProofMarker(appendProofMarker("задача", "p1", new Date("2026-12-18T10:00:00Z")), "p2", new Date("2026-12-18T12:00:00Z"));
    expect(twice).toContain("p1");
    expect(twice).toContain("p2");
    expect(twice.startsWith("задача")).toBe(true);
  });
});

describe("source contracts", () => {
  it("wall action calls autoVerifyReelsDaily with IG shortcodes after insert", () => {
    const src = readFileSync(ACTION, "utf8");
    expect(src).toContain('from "@/app/franchize/lib/reels-daily-verify"');
    expect(src).toMatch(/if \(igShortcodes\.length > 0\) \{[\s\S]*?autoVerifyReelsDaily\(/);
    expect(src).toMatch(/await autoVerifyReelsDaily\(/);
  });

  it("seed route is secret-gated without accepting the Supabase service-role key", () => {
    const src = readFileSync(ROUTE, "utf8");
    expect(src).toContain("REELS_BOSS_TRIGGER_SECRET");
    expect(src).not.toContain("process.env.CRON_SECRET");
    expect(src).not.toContain("process.env.CODEX_BRIDGE_CALLBACK_SECRET");
    expect(src).not.toContain("process.env.SUPABASE_SERVICE_ROLE_KEY");
    expect(src).toContain("category: REELS_DAILY_CATEGORY");
    expect(src).toContain("metadata->league->>parent");
    expect(src).toContain("membership_status");
    expect(src).toContain("claim_reels_daily_seed_lease");
    expect(src).toContain("release_reels_daily_seed_lease");
    expect(src).toContain("status: 409");
    expect(src).toContain('"reels-league"');
    // Граница окна «уже существует» — (start, end]: сев ставит due РОВНО на
    // конец суток, поэтому gt/lte (gte/lt не видел бы утренний сев →
    // каждый 2h-слот плодил бы дубликат).
    expect(src).toContain('.gt("due_date", startIso)');
    expect(src).toContain('.lte("due_date", window.end.toISOString())');
    expect(src).not.toContain('.gte("due_date", startIso)');
  });

  it("verify update is compare-and-set so concurrent proof posts cannot claim the same task", () => {
    const src = readFileSync("app/franchize/lib/reels-daily-verify.ts", "utf8");
    expect(src).toContain('.neq("status", "done")');
    expect(src).toContain('.select("id")');
    expect(src).toContain(".maybeSingle()");
    expect(src).toContain("if (!claimed)");
    expect(src).toContain("claimAttempt < 9");
  });

  it("notifies active faculty and parent leads only after the compare-and-set winner", () => {
    const src = readFileSync("app/franchize/lib/reels-daily-verify.ts", "utf8");
    const casGuard = src.indexOf("if (!claimed)");
    const recipientResolution = src.indexOf("const recipients = resolveReelsDailyLeadershipRecipients(");
    expect(casGuard).toBeGreaterThanOrEqual(0);
    expect(recipientResolution).toBeGreaterThan(casGuard);
    expect(src).toContain('from("crews").select("id, slug, name, owner_id")');
    expect(src).toContain('from("crews").select("owner_id").eq("slug", "reels-league")');
    expect(src).toContain('from("crew_members").select("user_id, role")');
    expect(src).toContain('.eq("membership_status", "active")');
    expect(src).toContain('.in("role", ["owner", "admin", "co_owner"])');
    expect(src).toContain("facultyLeadUserIds:");
    expect(src).toContain("Promise.allSettled(recipients.map");
    expect(src).toContain("completion notification failed (task remains done)");
  });

  it("verify query uses the same (start, end] due-window as pickDailyTodo", () => {
    // Сев ставит due РОВНО на конец суток: gte/lt в кандидат-запросе не
    // увидел бы задачу, и пост-доказательство закрывал бы только недатированные.
    const src = readFileSync("app/franchize/lib/reels-daily-verify.ts", "utf8");
    expect(src).toContain("due_date.gt.${startIso}");
    expect(src).toContain("due_date.lte.${endIso}");
    expect(src).not.toContain("due_date.gte.");
    expect(src).not.toContain("due_date.lt.${endIso}");
  });

  it("daily seed is manual/agent-triggered and absent from every scheduler", () => {
    const wf = readFileSync(".github/workflows/vip-bike-cron.yml", "utf8");
    // Ignore comments: the manual endpoint is documented there, but must not be executable in this scheduler.
    const executableWorkflow = wf.split(/\r?\n/).filter((line) => !line.trimStart().startsWith("#")).join("\n");
    expect(executableWorkflow).not.toContain("/api/cron/reels-daily-seed");
    expect(wf).toContain("снят с расписания");
    // vercel.json НЕ должен получить третий cron (Hobby cap = 2).
    const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
    expect(vercel.crons.length).toBeLessThanOrEqual(2);
    expect(vercel.crons.some((c: { path: string }) => c.path.includes("reels-daily-seed"))).toBe(false);
    const docs = readFileSync("docs/REELS_LEAGUE_DAILY_AUTOMATION_RU.md", "utf8");
    expect(docs).toContain("Крон снят с расписания");
    expect(docs).toContain("основной путь");
  });
});


describe("REELS LEAGUE parent dashboard contracts", () => {
  it("uses the agreed league scoring and derives the weekly goal from daily_count", () => {
    const src = readFileSync("app/franchize/server-actions/community-wall.ts", "utf8");
    expect(src).toContain('z.literal("reels-league")');
    expect(src).toContain('eq("metadata->league->>parent", "reels-league")');
    expect(src).toContain('eq("membership_status", "active")');
    expect(src).toContain('eq("category", REELS_DAILY_CATEGORY)');
    expect(src).toContain('eq("status", "done")');
    expect(src).toContain('gte("completed_at", weekStart)');
    expect(src).toContain("activeMembers * dailyCount * 7");
    expect(src).toContain("stats.posts * 5 + stats.reactions + stats.dailyDone * 3");
    expect(src).not.toContain('select("total_cost');
  });

  it("mounts the dashboard only on the REELS LEAGUE parent and links to existing blogger profile", () => {
    const page = readFileSync("app/franchize/[slug]/community/page.tsx", "utf8");
    const dashboard = readFileSync("app/franchize/[slug]/community/ReelsLeagueDashboard.tsx", "utf8");
    expect(page).toContain('crewSlug === "reels-league"');
    expect(page).toContain("<ReelsLeagueDashboard");
    expect(dashboard).toContain("/franchize/reels-league/profile");
    expect(dashboard).toContain("blogger-уровень");
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { getTodayContent } from "../../convex/dailyContent";
import { getLearningStreak } from "../../convex/studentProgress";
import { formatDateHebrew } from "@/lib/utils";
import { formatCommentTime } from "@/lib/comment-utils";

type HandlerFn = (ctx: unknown, args: unknown) => Promise<unknown>;

afterEach(() => {
  vi.useRealTimers();
});

describe("Repair 09: dates, daily content, and streaks use Asia/Jerusalem timezone", () => {
  // 2026-06-15T22:30:00Z is 2026-06-16 01:30 in Asia/Jerusalem (UTC+3 in summer).
  const ISRAEL_JUNE_16_0130 = Date.UTC(2026, 5, 15, 22, 30, 0);

  it("formatDateHebrew and formatCommentTime format timestamps in Asia/Jerusalem (June 16, not UTC June 15)", () => {
    const formatted = formatDateHebrew(ISRAEL_JUNE_16_0130);
    expect(formatted).toContain("16");

    // 40 days later so formatCommentTime falls back to date string
    const fortyDaysLater = ISRAEL_JUNE_16_0130 + 40 * 86_400_000;
    const commentDate = formatCommentTime(ISRAEL_JUNE_16_0130, fortyDaysLater);
    expect(commentDate).toContain("16");
  });

  it("dailyContent.getTodayContent computes Israel dayOfYear (167 for June 16, not UTC 166)", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(ISRAEL_JUNE_16_0130);

    const ctx = {
      db: {
        query: () => ({
          withIndex: () => ({
            collect: async () => [
              { _id: "t1", dayOfYear: 167, type: "tip", content: "טיפ", category: "general" },
            ],
          }),
          collect: async () => [],
        }),
      },
    };

    const handler = (getTodayContent as unknown as { _handler: HandlerFn })._handler;
    const result = (await handler(ctx, {})) as { dayOfYear: number; year: number } | null;
    expect(result?.year).toBe(2026);
    expect(result?.dayOfYear).toBe(167);
  });

  it("studentProgress.getLearningStreak attributes 01:30 Israel time to 2026-06-16 (not UTC 2026-06-15)", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(Date.UTC(2026, 5, 16, 10, 0, 0)); // 2026-06-16 13:00 Israel time

    const user = { _id: "u1", clerkId: "c1", role: "student" };
    const ctx = {
      auth: { getUserIdentity: async () => ({ subject: "c1" }) },
      db: {
        query: (table: string) => ({
          withIndex: () => ({
            unique: async () => (table === "users" ? user : null),
            collect: async () =>
              table === "progress"
                ? [{ userId: "u1", lastWatchedAt: ISRAEL_JUNE_16_0130 }]
                : [],
          }),
        }),
      },
    };

    const handler = (getLearningStreak as unknown as { _handler: HandlerFn })._handler;
    const streak = (await handler(ctx, {})) as {
      isActiveToday: boolean;
      currentStreak: number;
    };
    expect(streak.isActiveToday).toBe(true);
    expect(streak.currentStreak).toBe(1);
  });
});

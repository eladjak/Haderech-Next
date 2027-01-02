import { afterEach, describe, expect, it, vi } from "vitest";
import { getWeeklyChallengeStatus, getChallengeStreak } from "../../convex/dailyContent";

type HandlerFn = (ctx: unknown, args: unknown) => Promise<unknown>;

afterEach(() => {
  vi.useRealTimers();
});

describe("Review 07: dailyContent leap-year weekly view and New Year midnight streak", () => {
  it("getWeeklyChallengeStatus includes Dec 31 (day 366) after a leap year", async () => {
    vi.useFakeTimers();
    // 2025-01-02 12:00 UTC -> 2025-01-02 14:00 Asia/Jerusalem (dayOfYear 2 of 2025; 2024 was a leap year with 366 days)
    vi.setSystemTime(Date.UTC(2025, 0, 2, 12, 0, 0));

    const ctx = {
      auth: { getUserIdentity: async () => ({ subject: "clerk_1" }) },
      db: {
        query: () => ({
          withIndex: () => ({
            first: async () => null,
          }),
        }),
      },
    };

    const handler = (getWeeklyChallengeStatus as unknown as { _handler: HandlerFn })._handler;
    const week = (await handler(ctx, {})) as Array<{
      dayOfYear: number;
      year: number;
      completed: boolean;
    }>;

    expect(week).toHaveLength(7);
    expect(week.map((d) => `${d.year}-${d.dayOfYear}`)).toEqual([
      "2025-2",
      "2025-1",
      "2024-366",
      "2024-365",
      "2024-364",
      "2024-363",
      "2024-362",
    ]);
  });

  it("getChallengeStreak uses Jerusalem year at New Year's midnight (not UTC server year)", async () => {
    vi.useFakeTimers();
    // 2026-12-31T22:30:00Z is 2027-01-01 00:30 in Asia/Jerusalem (year 2027, day 1),
    // while server UTC year is still 2026.
    vi.setSystemTime(Date.UTC(2026, 11, 31, 22, 30, 0));

    const ctx = {
      auth: { getUserIdentity: async () => ({ subject: "clerk_1" }) },
      db: {
        query: () => ({
          withIndex: () => ({
            collect: async () => [
              { userId: "clerk_1", year: 2027, dayOfYear: 1 },
              { userId: "clerk_1", year: 2026, dayOfYear: 365 },
            ],
          }),
        }),
      },
    };

    const handler = (getChallengeStreak as unknown as { _handler: HandlerFn })._handler;
    const result = (await handler(ctx, {})) as {
      currentStreak: number;
      longestStreak: number;
      totalCompleted: number;
    };

    expect(result.currentStreak).toBe(2);
    expect(result.longestStreak).toBe(2);
    expect(result.totalCompleted).toBe(2);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { getEngagementMetrics } from "../../convex/adminAnalytics";

type HandlerFn = (ctx: unknown, args: unknown) => Promise<unknown>;

afterEach(() => {
  vi.useRealTimers();
});

describe("Review 08: adminAnalytics.getEngagementMetrics buckets daily active users by Asia/Jerusalem day", () => {
  it("counts early-morning Israeli activity (01:15 IDT = 22:15 UTC prev day) under the Jerusalem date", async () => {
    vi.useFakeTimers();
    // Server UTC time: 2026-06-15T22:30:00Z -> Asia/Jerusalem: 2026-06-16 01:30
    vi.setSystemTime(Date.UTC(2026, 5, 15, 22, 30, 0));

    const admin = { _id: "admin_1", clerkId: "clerk_admin", role: "admin" };
    // Activity at 2026-06-15T22:15:00Z -> 2026-06-16 01:15 Asia/Jerusalem
    const earlyMorningIsraelTs = Date.UTC(2026, 5, 15, 22, 15, 0);

    const ctx = {
      auth: { getUserIdentity: async () => ({ subject: "clerk_admin" }) },
      db: {
        query: (table: string) => ({
          withIndex: () => ({
            unique: async () => (table === "users" ? admin : null),
          }),
          collect: async () => {
            if (table === "progress") {
              return [
                {
                  userId: "learner_1",
                  lastWatchedAt: earlyMorningIsraelTs,
                  completed: false,
                },
              ];
            }
            return [];
          },
        }),
      },
    };

    const handler = (getEngagementMetrics as unknown as { _handler: HandlerFn })._handler;
    const metrics = (await handler(ctx, {})) as {
      dailyActive: Array<{ date: string; count: number }>;
    };

    const june16 = metrics.dailyActive.find((d) => d.date === "2026-06-16");
    const june15 = metrics.dailyActive.find((d) => d.date === "2026-06-15");

    expect(june16).toEqual({ date: "2026-06-16", count: 1 });
    expect(june15).toEqual({ date: "2026-06-15", count: 0 });
  });
});

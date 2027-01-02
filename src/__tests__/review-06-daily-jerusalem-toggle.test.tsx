import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const markCompletedMock = vi.fn(async () => ({ completed: true }));

vi.mock("@clerk/nextjs", () => ({
  useUser: () => ({ isSignedIn: true, user: { id: "clerk_1" } }),
}));

vi.mock("@/components/layout/header", () => ({
  Header: () => <div data-testid="header" />,
}));

vi.mock("convex/react", () => ({
  useQuery: (fnRef: unknown) => {
    const name = String(fnRef);
    if (name.includes("getTodayContent")) {
      return {
        dayOfYear: 167,
        year: 2026,
        tip: { _id: "t1", content: "טיפ יומי", category: "communication" },
        quote: { _id: "q1", content: "ציטוט יומי", author: "מחבר", category: "mindfulness" },
        challenge: { _id: "c1", content: "אתגר של 16 ביוני", category: "empathy" },
      };
    }
    if (name.includes("getTodayChallengeStatus")) {
      return { completed: false, dayOfYear: 167, year: 2026 };
    }
    if (name.includes("getWeeklyChallengeStatus")) {
      return [{ dayOfYear: 167, year: 2026, completed: false }];
    }
    if (name.includes("getChallengeStreak")) {
      return { currentStreak: 0, longestStreak: 0, totalCompleted: 0 };
    }
    return null;
  },
  useMutation: () => markCompletedMock,
}));

vi.mock("@/../convex/_generated/api", () => ({
  api: {
    dailyContent: {
      getTodayContent: "dailyContent.getTodayContent",
      getTodayChallengeStatus: "dailyContent.getTodayChallengeStatus",
      getWeeklyChallengeStatus: "dailyContent.getWeeklyChallengeStatus",
      getChallengeStreak: "dailyContent.getChallengeStreak",
      getContentByDate: "dailyContent.getContentByDate",
      markChallengeCompleted: "dailyContent.markChallengeCompleted",
      seedDailyContent: "dailyContent.seedDailyContent",
    },
  },
}));

import DailyPage from "@/app/daily/page";

beforeEach(() => {
  vi.useFakeTimers();
  // 2026-06-15T22:30:00Z is 2026-06-16 01:30 in Asia/Jerusalem (DOY 167),
  // but still 2026-06-15 (DOY 166) in UTC / browser timezones west of Israel.
  vi.setSystemTime(new Date(Date.UTC(2026, 5, 15, 22, 30, 0)));
  markCompletedMock.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Review 06: DailyPage sends Jerusalem date when toggling today's challenge", () => {
  it("sends Jerusalem dayOfYear (167) instead of UTC/browser local dayOfYear (166)", () => {
    render(<DailyPage />);

    const button = screen.getByRole("button", { name: /סיימתי את האתגר היום/u });
    fireEvent.click(button);

    expect(markCompletedMock).toHaveBeenCalledTimes(1);
    expect(markCompletedMock).toHaveBeenCalledWith({
      dayOfYear: 167,
      year: 2026,
    });
  });
});

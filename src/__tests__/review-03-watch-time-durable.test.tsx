import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Id } from "../../convex/_generated/dataModel";

const updateWatchTimeMock = vi.fn();

vi.mock("convex/react", () => ({
  useMutation: () => updateWatchTimeMock,
}));

import { useWatchTime } from "@/hooks/useWatchTime";

function Harness({
  lessonId,
  courseId,
  userId,
  onReady,
}: {
  lessonId: Id<"lessons">;
  courseId: Id<"courses">;
  userId?: Id<"users"> | null;
  onReady: (api: ReturnType<typeof useWatchTime>) => void;
}) {
  const api = useWatchTime(lessonId, courseId, userId);
  onReady(api);
  return null;
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  updateWatchTimeMock.mockReset();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

describe("Review 03: useWatchTime persists unsent watch time to localStorage per user and lesson", () => {
  it("keeps watch segment in localStorage if page closes mid-save and sends it on next opening, clearing only after confirmation", async () => {
    // Unresolved save simulates tab closing mid-request
    updateWatchTimeMock.mockImplementation(() => new Promise(() => {}));

    let hookApi!: ReturnType<typeof useWatchTime>;
    const first = render(
      <Harness
        lessonId={"lesson_7" as Id<"lessons">}
        courseId={"course_2" as Id<"courses">}
        userId={"user_b" as Id<"users">}
        onReady={(api) => {
          hookApi = api;
        }}
      />
    );

    act(() => {
      hookApi.startTracking();
      hookApi.setProgress(55);
      vi.advanceTimersByTime(7_000);
    });

    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    first.unmount();

    const storedKeys = Object.keys(localStorage).filter(
      (k) => k.includes("user_b") && k.includes("lesson_7")
    );
    expect(storedKeys.length).toBeGreaterThan(0);

    // Next opening: server confirms
    let resolveConfirm!: () => void;
    updateWatchTimeMock.mockReset();
    updateWatchTimeMock.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveConfirm = resolve;
        })
    );

    render(
      <Harness
        lessonId={"lesson_7" as Id<"lessons">}
        courseId={"course_2" as Id<"courses">}
        userId={"user_b" as Id<"users">}
        onReady={() => {}}
      />
    );

    expect(updateWatchTimeMock).toHaveBeenCalledTimes(1);
    expect(updateWatchTimeMock).toHaveBeenCalledWith({
      lessonId: "lesson_7",
      courseId: "course_2",
      watchTimeSeconds: 7,
      progressPercent: 55,
    });

    // Not cleared before confirmation
    expect(localStorage.getItem(storedKeys[0]!)).not.toBeNull();

    await act(async () => {
      resolveConfirm();
      await Promise.resolve();
    });

    expect(localStorage.getItem(storedKeys[0]!)).toBeNull();
  });

  it("retains failed watch-time write in localStorage across page close and sends it on next opening", async () => {
    updateWatchTimeMock.mockRejectedValueOnce(new Error("offline"));

    let hookApi!: ReturnType<typeof useWatchTime>;
    const first = render(
      <Harness
        lessonId={"lesson_8" as Id<"lessons">}
        courseId={"course_2" as Id<"courses">}
        userId={"user_c" as Id<"users">}
        onReady={(api) => {
          hookApi = api;
        }}
      />
    );

    act(() => {
      hookApi.startTracking();
      hookApi.setProgress(30);
      vi.advanceTimersByTime(10_000);
    });

    await act(async () => {
      await Promise.resolve();
    });

    // Close page without another tick
    first.unmount();

    // Next opening: server succeeds
    updateWatchTimeMock.mockReset();
    updateWatchTimeMock.mockResolvedValue(undefined);

    render(
      <Harness
        lessonId={"lesson_8" as Id<"lessons">}
        courseId={"course_2" as Id<"courses">}
        userId={"user_c" as Id<"users">}
        onReady={() => {}}
      />
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(updateWatchTimeMock).toHaveBeenCalledWith({
      lessonId: "lesson_8",
      courseId: "course_2",
      watchTimeSeconds: 10,
      progressPercent: 30,
    });
  });
});

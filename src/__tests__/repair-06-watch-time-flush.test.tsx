import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Id } from "../../convex/_generated/dataModel";

const updateWatchTimeMock = vi.fn(async () => undefined);

vi.mock("convex/react", () => ({
  useMutation: () => updateWatchTimeMock,
}));

import { useWatchTime } from "@/hooks/useWatchTime";

function Harness({
  lessonId,
  courseId,
  onReady,
}: {
  lessonId: Id<"lessons">;
  courseId: Id<"courses">;
  onReady: (api: ReturnType<typeof useWatchTime>) => void;
}) {
  const api = useWatchTime(lessonId, courseId);
  onReady(api);
  return null;
}

beforeEach(() => {
  vi.useFakeTimers();
  updateWatchTimeMock.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Repair 06: useWatchTime flushes elapsed watch time and progress on unmount and page hide", () => {
  it("flushes elapsed seconds and latest progress when unmounting before the 10-second tick", () => {
    let hookApi!: ReturnType<typeof useWatchTime>;
    const { unmount } = render(
      <Harness
        lessonId={"lesson_1" as Id<"lessons">}
        courseId={"course_1" as Id<"courses">}
        onReady={(api) => {
          hookApi = api;
        }}
      />
    );

    act(() => {
      hookApi.startTracking();
      hookApi.setProgress(42);
      vi.advanceTimersByTime(6_000);
    });

    // Learner switches lesson / closes page after 6 seconds (before 10s interval)
    unmount();

    expect(updateWatchTimeMock).toHaveBeenCalledTimes(1);
    expect(updateWatchTimeMock).toHaveBeenCalledWith({
      lessonId: "lesson_1",
      courseId: "course_1",
      watchTimeSeconds: 6,
      progressPercent: 42,
    });
  });

  it("flushes elapsed seconds when the phone browser hides the tab (visibilitychange)", () => {
    let hookApi!: ReturnType<typeof useWatchTime>;
    render(
      <Harness
        lessonId={"lesson_1" as Id<"lessons">}
        courseId={"course_1" as Id<"courses">}
        onReady={(api) => {
          hookApi = api;
        }}
      />
    );

    act(() => {
      hookApi.startTracking();
      hookApi.setProgress(65);
      vi.advanceTimersByTime(5_000);
    });

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(updateWatchTimeMock).toHaveBeenCalledTimes(1);
    expect(updateWatchTimeMock).toHaveBeenCalledWith({
      lessonId: "lesson_1",
      courseId: "course_1",
      watchTimeSeconds: 5,
      progressPercent: 65,
    });
  });
});

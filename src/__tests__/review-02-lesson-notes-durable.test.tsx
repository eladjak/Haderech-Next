import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Id } from "../../convex/_generated/dataModel";

const saveNoteMock = vi.fn();
const useQueryMock = vi.fn(() => null as { content: string } | null);

vi.mock("convex/react", () => ({
  useQuery: (...args: unknown[]) => useQueryMock(...(args as [])),
  useMutation: () => saveNoteMock,
}));

import { LessonNotes } from "@/components/lesson/lesson-notes";

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  saveNoteMock.mockReset();
  useQueryMock.mockReset();
  useQueryMock.mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

describe("Review 02: LessonNotes durable localStorage outbox and race-safe failed saves", () => {
  it("keeps unsent note in localStorage on interrupted pagehide save and sends it on next opening, clearing only after server confirms", async () => {
    // First opening: server never confirms before tab closes (unresolved promise)
    saveNoteMock.mockImplementation(() => new Promise(() => {}));

    const first = render(
      <LessonNotes
        lessonId={"lesson_1" as Id<"lessons">}
        courseId={"course_1" as Id<"courses">}
        userId={"user_a" as Id<"users">}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /ההערות שלי/u }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "הערה לפני סגירת הטאב" },
    });

    // Tab closes before server confirms
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    first.unmount();

    // Unsent copy must still be in localStorage
    const storedKeys = Object.keys(localStorage).filter((k) =>
      k.includes("user_a") && k.includes("lesson_1")
    );
    expect(storedKeys.length).toBeGreaterThan(0);

    // Next opening: server confirms the save
    let resolveConfirm!: (v: string) => void;
    saveNoteMock.mockReset();
    saveNoteMock.mockImplementation(
      () =>
        new Promise<string>((resolve) => {
          resolveConfirm = resolve;
        })
    );

    render(
      <LessonNotes
        lessonId={"lesson_1" as Id<"lessons">}
        courseId={"course_1" as Id<"courses">}
        userId={"user_a" as Id<"users">}
      />
    );

    // Should send the unsent note on next opening
    expect(saveNoteMock).toHaveBeenCalledTimes(1);
    expect(saveNoteMock).toHaveBeenCalledWith({
      lessonId: "lesson_1",
      courseId: "course_1",
      content: "הערה לפני סגירת הטאב",
    });

    // Still in localStorage until server confirms
    expect(localStorage.getItem(storedKeys[0]!)).not.toBeNull();

    // Server confirms -> now cleared from localStorage
    await act(async () => {
      resolveConfirm("note_1");
      await Promise.resolve();
    });
    expect(localStorage.getItem(storedKeys[0]!)).toBeNull();
  });

  it("never lets an older failed autosave replace a newer pending draft", async () => {
    let rejectFirst!: (err: Error) => void;
    saveNoteMock.mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectFirst = reject;
        })
    );
    saveNoteMock.mockResolvedValue("note_2");

    render(
      <LessonNotes
        lessonId={"lesson_1" as Id<"lessons">}
        courseId={"course_1" as Id<"courses">}
        userId={"user_a" as Id<"users">}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /ההערות שלי/u }));
    const textarea = screen.getByRole("textbox");

    // Learner types v1 and waits 2s so autosave #1 starts in flight
    fireEvent.change(textarea, { target: { value: "גרסה ראשונה" } });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(saveNoteMock).toHaveBeenCalledTimes(1);
    expect(saveNoteMock).toHaveBeenLastCalledWith({
      lessonId: "lesson_1",
      courseId: "course_1",
      content: "גרסה ראשונה",
    });

    // While autosave #1 is still in flight, learner types newer text v2
    fireEvent.change(textarea, { target: { value: "גרסה שנייה וחדשה" } });

    // Autosave #1 now fails
    await act(async () => {
      rejectFirst(new Error("network error"));
      await Promise.resolve();
    });

    // Wait 2s for autosave #2 -> must save v2, NOT v1!
    await act(async () => {
      vi.advanceTimersByTime(2000);
      await Promise.resolve();
    });

    expect(saveNoteMock).toHaveBeenCalledTimes(2);
    expect(saveNoteMock).toHaveBeenLastCalledWith({
      lessonId: "lesson_1",
      courseId: "course_1",
      content: "גרסה שנייה וחדשה",
    });
  });
});

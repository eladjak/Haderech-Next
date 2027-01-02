import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Id } from "../../convex/_generated/dataModel";

const saveNoteMock = vi.fn(async () => "note_1");
const useQueryMock = vi.fn<(...args: unknown[]) => { content: string } | null>(
  () => null
);

vi.mock("convex/react", () => ({
  useQuery: (...args: unknown[]) => useQueryMock(...args),
  useMutation: () => saveNoteMock,
}));

import { LessonNotes } from "@/components/lesson/lesson-notes";

afterEach(() => {
  cleanup();
  saveNoteMock.mockClear();
  useQueryMock.mockReset();
  useQueryMock.mockReturnValue(null);
});

describe("Repair 05: LessonNotes must not lose unsaved notes on quick navigation or leak drafts across lessons", () => {
  it("flushes a pending unsaved note when unmounting before the 2-second autosave timer fires", () => {
    const { unmount } = render(
      <LessonNotes
        lessonId={"lesson_1" as Id<"lessons">}
        courseId={"course_1" as Id<"courses">}
        userId={"user_1" as Id<"users">}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /ההערות שלי/u }));
    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, { target: { value: "תובנה חשובה לפני המעבר" } });

    // Learner navigates away immediately (before 2s debounce)
    unmount();

    expect(saveNoteMock).toHaveBeenCalledTimes(1);
    expect(saveNoteMock).toHaveBeenCalledWith({
      lessonId: "lesson_1",
      courseId: "course_1",
      content: "תובנה חשובה לפני המעבר",
    });
  });

  it("resets the draft and flushes the previous lesson note when lessonId prop changes", () => {
    const { rerender } = render(
      <LessonNotes
        lessonId={"lesson_1" as Id<"lessons">}
        courseId={"course_1" as Id<"courses">}
        userId={"user_1" as Id<"users">}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /ההערות שלי/u }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "הערה לשיעור 1" },
    });

    // Switch to lesson 2 while component stays mounted
    rerender(
      <LessonNotes
        lessonId={"lesson_2" as Id<"lessons">}
        courseId={"course_1" as Id<"courses">}
        userId={"user_1" as Id<"users">}
      />
    );

    expect(saveNoteMock).toHaveBeenCalledWith({
      lessonId: "lesson_1",
      courseId: "course_1",
      content: "הערה לשיעור 1",
    });
    expect(screen.getByRole("textbox")).toHaveValue("");
  });
});

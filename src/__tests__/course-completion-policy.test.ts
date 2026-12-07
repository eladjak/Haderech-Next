import { describe, expect, it } from "vitest";
import { courseCompletion } from "../../convex/lib/courseCompletion";

describe("course completion", () => {
  it("ignores optional, unpublished, unknown and duplicate completions", () => {
    const lessons = [
      { _id: "one", published: true },
      { _id: "two", published: true },
      { _id: "optional", published: true, completionAffectsProgress: false },
      { _id: "draft", published: false },
    ];
    const result = courseCompletion(lessons, [
      { lessonId: "one", completed: true }, { lessonId: "one", completed: true },
      { lessonId: "optional", completed: true }, { lessonId: "draft", completed: true },
      { lessonId: "unknown", completed: true }, { lessonId: "two", completed: false },
    ]);
    expect(result.required.map((lesson) => lesson._id)).toEqual(["one", "two"]);
    expect(result.completed).toBe(1);
    expect(result.percent).toBe(50);
  });
});

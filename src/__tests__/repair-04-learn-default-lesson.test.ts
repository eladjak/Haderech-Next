import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("Repair 04: /courses/[courseId]/learn loads full first lesson without ?lesson= and resets per-lesson state", () => {
  const source = readFileSync(
    path.join(process.cwd(), "src/app/courses/[courseId]/learn/page.tsx"),
    "utf8"
  );

  it("queries lessons.getById, progress.getLessonProgress, and quizzes.getByLesson using resolved activeLessonId (not raw search param lessonId)", () => {
    expect(source).toMatch(
      /useQuery\(\s*api\.lessons\.getById,\s*activeLessonId\s*\?\s*\{\s*id:\s*activeLessonId\s*\}\s*:\s*"skip"/
    );
    expect(source).toMatch(
      /useQuery\(\s*api\.progress\.getLessonProgress,\s*activeLessonId\s*\?\s*\{\s*lessonId:\s*activeLessonId\s*\}\s*:\s*"skip"/
    );
    expect(source).toMatch(
      /useQuery\(\s*api\.quizzes\.getByLesson,\s*activeLessonId\s*\?\s*\{\s*lessonId:\s*activeLessonId\s*\}\s*:\s*"skip"/
    );
  });

  it("keys LessonNotes and QuizPlayer by lesson/quiz id so switching lessons never carries stale state", () => {
    expect(source).toMatch(/<LessonNotes[\s\S]*?key=\{activeLessonId\}/);
    expect(source).toMatch(/<QuizPlayer[\s\S]*?key=\{quiz\._id\}/);
  });
});

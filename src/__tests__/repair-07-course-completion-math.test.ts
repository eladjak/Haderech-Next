import { describe, expect, it } from "vitest";
import { getCourseCompletion } from "../../convex/progress";
import { getDetailedProgress } from "../../convex/studentProgress";
import { getContinueLearning } from "../../convex/studentAnalytics";

type HandlerFn = (ctx: unknown, args: unknown) => Promise<unknown>;

describe("Repair 07: course completion ignores unpublished/optional lessons and Continue Learning prioritizes partially-watched courses", () => {
  it("progress.getCourseCompletion ignores unpublished draft lessons", async () => {
    const user = { _id: "u1", clerkId: "c1", role: "student" };
    const ctx = {
      auth: { getUserIdentity: async () => ({ subject: "c1" }) },
      db: {
        query: (table: string) => ({
          withIndex: () => ({
            unique: async () => {
              if (table === "users") return user;
              if (table === "enrollments") return { userId: "u1", courseId: "course_1" };
              return null;
            },
            collect: async () => {
              if (table === "courseEntitlements") {
                return [{ userId: "u1", courseId: "course_1", status: "active" }];
              }
              if (table === "lessons") {
                return [
                  { _id: "l1", courseId: "course_1", published: true, order: 1 },
                  { _id: "l2_draft", courseId: "course_1", published: false, order: 2 },
                ];
              }
              if (table === "progress") {
                return [{ userId: "u1", courseId: "course_1", lessonId: "l1", completed: true, progressPercent: 100 }];
              }
              return [];
            },
          }),
        }),
      },
    };

    const handler = (getCourseCompletion as unknown as { _handler: HandlerFn })._handler;
    const pct = await handler(ctx, { userId: "u1", courseId: "course_1" });
    expect(pct).toBe(100);
  });

  it("studentProgress.getDetailedProgress never exceeds 100% when an archived/unpublished lesson was previously completed", async () => {
    const user = { _id: "u1", clerkId: "c1", role: "student" };
    const ctx = {
      auth: { getUserIdentity: async () => ({ subject: "c1" }) },
      db: {
        get: async () => ({ _id: "course_1", title: "הדרך", published: true }),
        query: (table: string) => ({
          withIndex: () => ({
            unique: async () => (table === "users" ? user : null),
            collect: async () => {
              if (table === "enrollments") {
                return [{ userId: "u1", courseId: "course_1", enrolledAt: 1000 }];
              }
              if (table === "lessons") {
                return [
                  { _id: "l1", courseId: "course_1", title: "שיעור 1", published: true, order: 1 },
                  { _id: "l_old", courseId: "course_1", title: "שיעור ישן", published: false, order: 2 },
                ];
              }
              if (table === "progress") {
                return [
                  { userId: "u1", courseId: "course_1", lessonId: "l1", completed: true, watchTimeSeconds: 60, lastWatchedAt: 2000 },
                  { userId: "u1", courseId: "course_1", lessonId: "l_old", completed: true, watchTimeSeconds: 60, lastWatchedAt: 1500 },
                ];
              }
              if (table === "quizAttempts") return [];
              return [];
            },
          }),
        }),
      },
    };

    const handler = (getDetailedProgress as unknown as { _handler: HandlerFn })._handler;
    const rows = (await handler(ctx, {})) as Array<{ percent: number; completedLessons: number; totalLessons: number }>;
    expect(rows[0].percent).toBe(100);
    expect(rows[0].completedLessons).toBe(1);
    expect(rows[0].totalLessons).toBe(1);
  });

  it("studentAnalytics.getContinueLearning prioritizes a course with a partially watched lesson over an untouched newer enrollment", async () => {
    const user = { _id: "u1", clerkId: "c1", role: "student" };
    const ctx = {
      auth: { getUserIdentity: async () => ({ subject: "c1" }) },
      db: {
        get: async (id: string) => {
          if (id === "c_started") return { _id: "c_started", title: "קורס שהתחלתי", published: true };
          if (id === "c_untouched") return { _id: "c_untouched", title: "קורס חדש", published: true };
          return null;
        },
        query: (table: string) => ({
          withIndex: (_index: string, cb?: (q: unknown) => unknown) => {
            const filters: Record<string, unknown> = {};
            const q = {
              eq(field: string, val: unknown) {
                filters[field] = val;
                return q;
              },
            };
            if (cb) cb(q);
            return {
              unique: async () => {
                if (table === "users") return user;
                if (table === "enrollments") return { userId: "u1", courseId: filters.courseId };
                return null;
              },
              order: () => ({
                collect: async () => {
                  if (table === "lessons") {
                    return [
                      {
                        _id: `${filters.courseId}_l1`,
                        courseId: filters.courseId,
                        title: `שיעור 1 של ${filters.courseId}`,
                        published: true,
                        order: 1,
                      },
                    ];
                  }
                  return [];
                },
              }),
              collect: async () => {
                if (table === "enrollments") {
                  return [
                    { userId: "u1", courseId: "c_started", enrolledAt: 1000 },
                    { userId: "u1", courseId: "c_untouched", enrolledAt: 5000 },
                  ];
                }
                if (table === "courseEntitlements") {
                  return [{ userId: "u1", courseId: filters.courseId, status: "active" }];
                }
                if (table === "progress") {
                  if (filters.courseId === "c_started") {
                    return [
                      {
                        userId: "u1",
                        courseId: "c_started",
                        lessonId: "c_started_l1",
                        completed: false,
                        progressPercent: 55,
                        lastWatchedAt: 2000,
                      },
                    ];
                  }
                  return [];
                }
                return [];
              },
            };
          },
        }),
      },
    };

    const handler = (getContinueLearning as unknown as { _handler: HandlerFn })._handler;
    const result = (await handler(ctx, {})) as { courseId: string } | null;
    expect(result?.courseId).toBe("c_started");
  });
});

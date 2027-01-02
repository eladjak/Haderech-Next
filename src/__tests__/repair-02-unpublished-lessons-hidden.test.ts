import { describe, expect, it } from "vitest";
import { getById, listByCourse } from "../../convex/lessons";
import { globalSearch } from "../../convex/search";

type HandlerFn = (ctx: unknown, args: unknown) => Promise<unknown>;

function makeConvexCtx(opts: {
  role: "student" | "admin";
  courses: Record<string, { _id: string; title: string; description: string; published: boolean }>;
  lessons: Array<{ _id: string; courseId: string; title: string; published: boolean; order: number }>;
}) {
  const user = { _id: "user_1", clerkId: "clerk_1", role: opts.role, name: "אורי" };
  const entitlement = { userId: "user_1", courseId: "course_1", status: "active" };

  return {
    auth: {
      getUserIdentity: async () => ({ subject: "clerk_1" }),
    },
    db: {
      get: async (id: string) => {
        if (opts.courses[id]) return opts.courses[id];
        return opts.lessons.find((l) => l._id === id) ?? null;
      },
      query: (table: string) => ({
        withIndex: () => ({
          unique: async () => {
            if (table === "users") return user;
            if (table === "enrollments") return { userId: "user_1", courseId: "course_1" };
            return null;
          },
          order: () => ({
            collect: async () => {
              if (table === "lessons") return opts.lessons;
              return [];
            },
          }),
          collect: async () => {
            if (table === "courseEntitlements") return [entitlement];
            if (table === "courses") return Object.values(opts.courses).filter((c) => c.published);
            if (table === "blogPosts") return [];
            return [];
          },
        }),
        collect: async () => {
          if (table === "lessons") return opts.lessons;
          return [];
        },
      }),
    },
  };
}

describe("Repair 02: unpublished lessons and lessons of unpublished courses stay hidden from learners", () => {
  it("hides an unpublished draft lesson from an entitled student in lessons.getById and lessons.listByCourse", async () => {
    const ctx = makeConvexCtx({
      role: "student",
      courses: {
        course_1: { _id: "course_1", title: "הדרך", description: "תיאור", published: true },
      },
      lessons: [
        { _id: "lesson_pub", courseId: "course_1", title: "שיעור פתוח", published: true, order: 1 },
        { _id: "lesson_draft", courseId: "course_1", title: "טיוטה פנימית", published: false, order: 2 },
      ],
    });

    const getByIdHandler = (getById as unknown as { _handler: HandlerFn })._handler;
    const listByCourseHandler = (listByCourse as unknown as { _handler: HandlerFn })._handler;

    const draftResult = await getByIdHandler(ctx, { id: "lesson_draft" });
    expect(draftResult).toBeNull();

    const listResult = (await listByCourseHandler(ctx, { courseId: "course_1" })) as Array<{ _id: string }>;
    expect(listResult.map((l) => l._id)).toEqual(["lesson_pub"]);
  });

  it("excludes lessons belonging to unpublished courses from globalSearch", async () => {
    const ctx = makeConvexCtx({
      role: "student",
      courses: {
        course_pub: { _id: "course_pub", title: "קורס ציבורי", description: "תיאור", published: true },
        course_draft: { _id: "course_draft", title: "קורס טיוטה", description: "סודי", published: false },
      },
      lessons: [
        { _id: "l1", courseId: "course_pub", title: "תקשורת פתוחה", published: true, order: 1 },
        { _id: "l2", courseId: "course_draft", title: "תקשורת בטיוטה", published: true, order: 1 },
      ],
    });

    const searchHandler = (globalSearch as unknown as { _handler: HandlerFn })._handler;
    const res = (await searchHandler(ctx, { query: "תקשורת" })) as {
      lessons: Array<{ _id: string }>;
    };
    expect(res.lessons.map((l) => l._id)).toEqual(["l1"]);
  });
});

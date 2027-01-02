import { describe, expect, it } from "vitest";
import { issue } from "../../convex/certificates";

type HandlerFn = (ctx: unknown, args: unknown) => Promise<unknown>;

describe("Review 05: certificates.issue ignores optional lessons in its completion denominator", () => {
  it("issues a certificate at 100% when the only core lesson is completed and an optional lesson is not", async () => {
    const user = {
      _id: "user_1",
      clerkId: "clerk_1",
      role: "student",
      name: "נועה לוי",
    };
    const course = {
      _id: "course_1",
      title: "מבוא לתקשורת מקרבת",
      published: true,
    };
    const inserted: Record<string, unknown>[] = [];

    const ctx = {
      auth: { getUserIdentity: async () => ({ subject: "clerk_1" }) },
      db: {
        get: async (id: string) => {
          if (id === "user_1") return user;
          if (id === "course_1") return course;
          return null;
        },
        insert: async (_table: string, doc: Record<string, unknown>) => {
          inserted.push(doc);
          return "cert_new_1";
        },
        query: (table: string) => ({
          withIndex: () => ({
            unique: async () => {
              if (table === "users") return user;
              if (table === "enrollments") return { userId: "user_1", courseId: "course_1" };
              return null;
            },
            first: async () => null,
            collect: async () => {
              if (table === "courseEntitlements") {
                return [{ userId: "user_1", courseId: "course_1", status: "active" }];
              }
              if (table === "lessons") {
                return [
                  { _id: "l_core", courseId: "course_1", published: true, order: 1 },
                  {
                    _id: "l_opt",
                    courseId: "course_1",
                    published: true,
                    completionAffectsProgress: false,
                    order: 2,
                  },
                ];
              }
              if (table === "progress") {
                return [
                  {
                    userId: "user_1",
                    courseId: "course_1",
                    lessonId: "l_core",
                    completed: true,
                  },
                ];
              }
              return [];
            },
          }),
        }),
      },
    };

    const handler = (issue as unknown as { _handler: HandlerFn })._handler;
    const certId = await handler(ctx, { userId: "user_1", courseId: "course_1" });

    expect(certId).toBe("cert_new_1");
    expect(inserted).toHaveLength(1);
    expect(inserted[0]!.completionPercent).toBe(100);
  });
});

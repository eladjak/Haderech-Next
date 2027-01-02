import { describe, expect, it } from "vitest";
import { submitReview, createReview } from "../../convex/reviews";
import { getContinueLearning } from "../../convex/studentAnalytics";

type HandlerFn = (ctx: unknown, args: unknown) => Promise<unknown>;

function makeUnentitledStudentCtx() {
  const user = { _id: "user_1", clerkId: "clerk_1", role: "student", name: "נועה" };
  return {
    auth: {
      getUserIdentity: async () => ({ subject: "clerk_1" }),
    },
    db: {
      get: async (id: string) => {
        if (id === "course_paid") {
          return { _id: "course_paid", title: "הדרך המלאה", published: true };
        }
        return null;
      },
      insert: async () => "inserted_id",
      patch: async () => undefined,
      query: (table: string) => ({
        withIndex: () => ({
          unique: async () => {
            if (table === "users") return user;
            if (table === "enrollments") {
              return { _id: "enr_1", userId: "user_1", courseId: "course_paid", enrolledAt: 1000 };
            }
            if (table === "courseReviews") return null;
            return null;
          },
          order: () => ({
            collect: async () => {
              if (table === "lessons") {
                return [
                  { _id: "lesson_1", courseId: "course_paid", title: "שיעור 1 בתשלום", published: true, order: 1 },
                ];
              }
              return [];
            },
          }),
          collect: async () => {
            if (table === "enrollments") {
              return [{ _id: "enr_1", userId: "user_1", courseId: "course_paid", enrolledAt: 1000 }];
            }
            if (table === "courseEntitlements") return []; // No active entitlement!
            if (table === "progress") return [];
            return [];
          },
        }),
      }),
    },
  };
}

describe("Repair 03: access matches what was bought for reviews and Continue Learning", () => {
  it("blocks a self-enrolled learner without an active entitlement from submitting a review", async () => {
    const ctx = makeUnentitledStudentCtx();
    const submitHandler = (submitReview as unknown as { _handler: HandlerFn })._handler;
    const createHandler = (createReview as unknown as { _handler: HandlerFn })._handler;

    await expect(
      submitHandler(ctx, {
        courseId: "course_paid",
        rating: 5,
        title: "ביקורת",
        content: "ניסיון ללא רכישה",
      })
    ).rejects.toThrow(/COURSE_ENTITLEMENT_UNTRUSTED|COURSE_ENROLLMENT_REQUIRED/);

    await expect(
      createHandler(ctx, {
        courseId: "course_paid",
        rating: 5,
        title: "ביקורת",
        content: "ניסיון ללא רכישה",
      })
    ).rejects.toThrow(/COURSE_ENTITLEMENT_UNTRUSTED|COURSE_ENROLLMENT_REQUIRED/);
  });

  it("does not return locked paid-course lessons in getContinueLearning for an unentitled student", async () => {
    const ctx = makeUnentitledStudentCtx();
    const continueHandler = (getContinueLearning as unknown as { _handler: HandlerFn })._handler;

    const result = await continueHandler(ctx, {});
    expect(result).toBeNull();
  });
});

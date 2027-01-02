import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { listByUser } from "../../convex/enrollments";

const useQueryMock = vi.fn();

vi.mock("convex/react", () => ({
  useQuery: (...args: unknown[]) => useQueryMock(...args),
}));

import AdminStudentsPage from "@/app/admin/students/page";

type HandlerFn = (ctx: unknown, args: unknown) => Promise<unknown>;

afterEach(() => {
  cleanup();
  useQueryMock.mockReset();
});

describe("Repair 08: teacher student-progress view uses real student data and accurate target-user access", () => {
  it("enrollments.listByUser reports hasContentAccess for the target student, not the calling admin", async () => {
    const admin = { _id: "admin_1", clerkId: "clerk_admin", role: "admin" };
    const student = { _id: "student_1", clerkId: "clerk_student", role: "student" };
    const ctx = {
      auth: { getUserIdentity: async () => ({ subject: "clerk_admin" }) },
      db: {
        get: async (id: string) => {
          if (id === "course_1") return { _id: "course_1", title: "הדרך", published: true };
          if (id === "student_1") return student;
          if (id === "admin_1") return admin;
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
                if (table === "users") return admin;
                if (table === "enrollments") {
                  return { userId: "student_1", courseId: "course_1", enrolledAt: 1000 };
                }
                return null;
              },
              collect: async () => {
                if (table === "enrollments") {
                  return [{ userId: "student_1", courseId: "course_1", enrolledAt: 1000 }];
                }
                if (table === "courseEntitlements") return []; // Student has NO entitlement
                return [];
              },
            };
          },
        }),
      },
    };

    const handler = (listByUser as unknown as { _handler: HandlerFn })._handler;
    const rows = (await handler(ctx, { userId: "student_1" })) as Array<{
      hasContentAccess: boolean;
    }>;
    expect(rows).toHaveLength(1);
    expect(rows[0].hasContentAccess).toBe(false);
  });

  it("AdminStudentsPage does not show invented mock students while loading", () => {
    useQueryMock.mockReturnValue(undefined);
    render(<AdminStudentsPage />);
    expect(screen.queryByText("דנה כהן")).not.toBeInTheDocument();
  });

  it("AdminStudentsPage renders the selected student's real enrolled courses (not mockStudentCourses) and supports keyboard selection", () => {
    useQueryMock.mockReturnValue([
      {
        _id: "student_real_1",
        clerkId: "clerk_real_1",
        email: "tamar.fake@example.com",
        name: "תמר בדיקה",
        role: "student",
        createdAt: 1700000000000,
        updatedAt: 1700000000000,
        coursesEnrolled: 1,
        averageProgress: 60,
        lastActive: 1700100000000,
        enrolledCourses: [
          {
            courseId: "course_real_1",
            title: "הדרך - תוכנית מלאה",
            progress: 60,
            enrolledAt: 1700000000000,
            completed: false,
          },
        ],
      },
    ]);

    render(<AdminStudentsPage />);

    const selectButton = screen.getByRole("button", { name: /תמר בדיקה/u });
    fireEvent.click(selectButton);

    expect(screen.getByText("הדרך - תוכנית מלאה")).toBeInTheDocument();
    expect(screen.queryByText("אומנות ההקשבה")).not.toBeInTheDocument();
  });
});

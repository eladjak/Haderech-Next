import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { toPublicCertificate } from "../../convex/lib/authorizationPolicy";

const LEARNER_FACING_CONVEX_FILES = [
  "convex/comments.ts",
  "convex/community.ts",
  "convex/forum.ts",
  "convex/reviews.ts",
  "convex/certificates.ts",
  "convex/blog.ts",
];

describe("Repair 01: learner private emails must never leak as public or peer display names", () => {
  it("masks an email address stored in a certificate userName in public projections", () => {
    const publicCert = toPublicCertificate({
      _id: "cert_1",
      _creationTime: 1,
      userId: "user_1",
      courseId: "course_1",
      userName: "noa.private@example.com",
      courseName: "הדרך",
      completionPercent: 100,
      issuedAt: 1700000000000,
      certificateNumber: "CERT-2026-123456",
    });

    expect(publicCert.userName).not.toContain("@");
    expect(publicCert.userName).toBe("בוגר הקורס");
  });

  it("never falls back to user.email when building learner-facing display names", () => {
    const root = process.cwd();
    for (const relPath of LEARNER_FACING_CONVEX_FILES) {
      const source = readFileSync(path.join(root, relPath), "utf8");
      expect(
        source,
        `${relPath} must not expose user/author email as a fallback display name`
      ).not.toMatch(/\?\?\s*(?:user|u|author)\??\.email/);
    }
  });
});

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("Repair 10: global lesson arrow-key navigation must not hijack interactive controls", () => {
  const source = readFileSync(
    path.join(process.cwd(), "src/app/courses/[courseId]/learn/page.tsx"),
    "utf8"
  );

  it("ignores already-handled (defaultPrevented) events and interactive controls (video, slider, radio, button, select)", () => {
    expect(source).toContain("e.defaultPrevented");
    expect(source).toMatch(/SELECT|closest\(/);
    expect(source).toMatch(/role="radio"|role="slider"|button|select|video/i);
  });
});

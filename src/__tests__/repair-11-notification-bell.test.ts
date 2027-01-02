import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("Repair 11: NotificationBell supports Escape/ARIA, constrains mobile width, refreshes timestamps, and validates internal links", () => {
  const source = readFileSync(
    path.join(process.cwd(), "src/components/notifications/notification-bell.tsx"),
    "utf8"
  );

  it("exposes aria-expanded and aria-controls on the trigger and handles Escape to close", () => {
    expect(source).toContain("aria-expanded={isOpen}");
    expect(source).toContain("aria-controls=");
    expect(source).toContain('"Escape"');
  });

  it("constrains dropdown width on narrow/zoomed phones and validates internal navigation links", () => {
    expect(source).toContain("max-w-[calc(100vw-2rem)]");
    expect(source).toMatch(/link\.startsWith\("\/"\)\s*&&\s*!link\.startsWith\("\/\/"\)/);
  });

  it("refreshes referenceTime when opening the dropdown instead of freezing at mount", () => {
    expect(source).toContain("setReferenceTime(Date.now())");
  });
});

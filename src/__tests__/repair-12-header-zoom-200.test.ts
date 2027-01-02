import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("Repair 12: Header expands vertically instead of clipping when text is enlarged to 200%", () => {
  const source = readFileSync(
    path.join(process.cwd(), "src/components/layout/header.tsx"),
    "utf8"
  );

  it("uses min-h-16 with wrapping instead of fixed h-16 on the header inner bar", () => {
    expect(source).toContain("min-h-16");
    expect(source).not.toMatch(/container mx-auto flex h-16 items-center/);
  });
});

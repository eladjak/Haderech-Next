import { describe, expect, it } from "vitest";
import { listMyBlocks } from "../../convex/communityModeration";

type HandlerFn = (ctx: unknown, args: unknown) => Promise<unknown>;

describe("Review 01: listMyBlocks masks legacy email addresses in blocked user names", () => {
  it("never exposes a blocked user's private email address as displayName", async () => {
    const blocker = { _id: "user_blocker", clerkId: "clerk_blocker", role: "student", name: "תמר" };
    const blocked = {
      _id: "user_blocked",
      clerkId: "clerk_blocked",
      role: "student",
      name: "dani.private@example.com",
    };

    const ctx = {
      auth: { getUserIdentity: async () => ({ subject: "clerk_blocker" }) },
      db: {
        get: async (id: string) => (id === "user_blocked" ? blocked : null),
        query: (table: string) => ({
          withIndex: () => ({
            unique: async () => (table === "users" ? blocker : null),
            collect: async () => {
              if (table === "communityEntitlements") {
                return [
                  {
                    _id: "ent_1",
                    userId: "user_blocker",
                    status: "active",
                    accessBasis: "active_member",
                  },
                ];
              }
              if (table === "communityBlocks") {
                return [
                  {
                    _id: "block_1",
                    blockerUserId: "user_blocker",
                    blockedUserId: "user_blocked",
                    status: "active",
                    createdAt: 1700000000000,
                  },
                ];
              }
              return [];
            },
          }),
        }),
      },
    };

    const handler = (listMyBlocks as unknown as { _handler: HandlerFn })._handler;
    const rows = (await handler(ctx, {})) as Array<{
      blockedUserId: string;
      displayName: string;
      blockedAt: number;
    }>;

    expect(rows).toHaveLength(1);
    expect(rows[0]!.displayName).not.toContain("@");
    expect(rows[0]!.displayName).toBe("משתמש/ת בקהילה");
  });
});

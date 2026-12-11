import { describe, expect, it } from "vitest";
import { createPgEnquiryRepo } from "./enquiry-repo";
import type { DbPool } from "./catalog-repo";

describe("createPgEnquiryRepo", () => {
  it("sends an empty products array (never null) when there are no products", async () => {
    // enquiries.products is `text[] not null default '{}'`; an explicit null fails the insert.
    const calls: unknown[][] = [];
    const pool = {
      query: async (_sql: string, params: unknown[]) => {
        calls.push(params);
        return { rows: [] };
      },
    } as unknown as DbPool;

    await createPgEnquiryRepo(pool).insertEnquiry({
      kind: "contact",
      name: "A",
      email: "a@example.com",
      message: "hi",
      ipHash: "x".repeat(64),
    });

    expect(calls[0][8]).toEqual([]);
  });
});

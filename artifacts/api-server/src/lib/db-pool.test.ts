import { describe, expect, it } from "vitest";
import { poolOptions } from "@workspace/db";

describe("db pool options", () => {
  it("bound connect, statement and query time so a hung catalog refresh rejects", () => {
    expect(poolOptions("postgres://x")).toEqual({
      connectionString: "postgres://x",
      connectionTimeoutMillis: 5000,
      statement_timeout: 5000,
      query_timeout: 6000,
    });
  });
});

import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createPgEnquiryRepo, type EnquiryInput, type EnquiryRepo } from "../lib/enquiry-repo";
import type { DbPool } from "../lib/catalog-repo";
import { createEnquiriesRouter, hashIp } from "./enquiries";

function makeApp(repo: EnquiryRepo) {
  const app = express();
  app.use(express.json());
  app.use("/api", createEnquiriesRouter(repo));
  return app;
}

function recordingRepo() {
  const rows: EnquiryInput[] = [];
  const repo: EnquiryRepo = {
    insertEnquiry: vi.fn(async (e: EnquiryInput) => {
      rows.push(e);
    }),
  };
  return { repo, rows };
}

const contact = {
  kind: "contact",
  name: "Asha",
  email: "asha@example.com",
  subject: "Listing correction",
  message: "The FTMO price changed.",
  page: "/contact",
};

describe("POST /api/enquiries", () => {
  it("stores a contact enquiry and answers 201", async () => {
    const { repo, rows } = recordingRepo();
    const res = await request(makeApp(repo))
      .post("/api/enquiries")
      .set("User-Agent", "x".repeat(400))
      .send(contact);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ ok: true });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      kind: "contact",
      name: "Asha",
      email: "asha@example.com",
      subject: "Listing correction",
      message: "The FTMO price changed.",
      page: "/contact",
    });
    expect(rows[0].ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(rows[0].userAgent).toHaveLength(300);
    expect(rows[0]).not.toHaveProperty("hp");
  });

  it("stores an advertise enquiry with products, trimming and dropping blank optionals", async () => {
    const { repo, rows } = recordingRepo();
    const res = await request(makeApp(repo))
      .post("/api/enquiries")
      .send({
        kind: "advertise",
        name: "  Ravi ",
        email: "ravi@firm.example",
        message: "Interested in banners",
        company: "Firm Ltd",
        phone: "",
        website: "https://firm.example",
        products: ["Homepage banner", "Featured firm listing"],
        budget: "",
        hp: "",
      });
    expect(res.status).toBe(201);
    expect(rows[0]).toMatchObject({
      kind: "advertise",
      name: "Ravi",
      company: "Firm Ltd",
      website: "https://firm.example",
      products: ["Homepage banner", "Featured firm listing"],
    });
    expect(rows[0].phone).toBeUndefined();
    expect(rows[0].budget).toBeUndefined();
  });

  it("answers 204 and stores nothing when the honeypot is filled", async () => {
    const { repo, rows } = recordingRepo();
    const res = await request(makeApp(repo))
      .post("/api/enquiries")
      .send({ ...contact, hp: "http://spam.example" });
    expect(res.status).toBe(204);
    expect(rows).toHaveLength(0);
  });

  it.each([
    ["unknown kind", { ...contact, kind: "other" }],
    ["missing name", { ...contact, name: "" }],
    ["bad email", { ...contact, email: "not-an-email" }],
    ["long name", { ...contact, name: "n".repeat(121) }],
    ["long message", { ...contact, message: "m".repeat(5001) }],
    ["long subject", { ...contact, subject: "s".repeat(201) }],
    ["long phone", { ...contact, phone: "1".repeat(41) }],
    ["long website", { ...contact, website: "w".repeat(301) }],
    ["long budget", { ...contact, budget: "b".repeat(101) }],
    ["too many products", { ...contact, products: Array.from({ length: 11 }, (_, i) => `p${i}`) }],
    ["long product", { ...contact, products: ["p".repeat(61)] }],
  ])("rejects %s with 400", async (_label, body) => {
    const { repo, rows } = recordingRepo();
    const res = await request(makeApp(repo)).post("/api/enquiries").send(body);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "invalid_enquiry" });
    expect(rows).toHaveLength(0);
  });

  it("answers 503 without leaking the error when the insert fails", async () => {
    const repo: EnquiryRepo = {
      insertEnquiry: vi.fn(async () => {
        throw new Error('relation "public.enquiries" does not exist');
      }),
    };
    const res = await request(makeApp(repo)).post("/api/enquiries").send(contact);
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ error: "unavailable" });
    expect(JSON.stringify(res.body)).not.toContain("relation");
  });

  it("answers 503 when no database is configured", async () => {
    const res = await request(makeApp(createPgEnquiryRepo(null))).post("/api/enquiries").send(contact);
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ error: "unavailable" });
  });

  it("rate-limits to 5 enquiries per 10 minutes per IP", async () => {
    const { repo } = recordingRepo();
    const app = makeApp(repo);
    for (let i = 0; i < 5; i++) {
      expect((await request(app).post("/api/enquiries").send(contact)).status).toBe(201);
    }
    const res = await request(app).post("/api/enquiries").send(contact);
    expect(res.status).toBe(429);
    expect(repo.insertEnquiry).toHaveBeenCalledTimes(5);
  });
});

describe("hashIp", () => {
  it("is a sha256 hex of ip + salt", () => {
    expect(hashIp("1.2.3.4", "")).toBe(hashIp("1.2.3.4", ""));
    expect(hashIp("1.2.3.4", "salt")).not.toBe(hashIp("1.2.3.4", ""));
    expect(hashIp("1.2.3.4", "")).toBe("6694f83c9f476da31f5df6bcc520034e7e57d421d247b9d34f49edbfc84a764c");
  });
});

describe("createPgEnquiryRepo", () => {
  it("inserts every column into public.enquiries", async () => {
    const query = vi.fn(async () => ({ rows: [] }));
    const repo = createPgEnquiryRepo({ query } as unknown as DbPool);
    await repo.insertEnquiry({
      kind: "advertise",
      name: "Ravi",
      email: "ravi@firm.example",
      message: "Hi",
      company: "Firm",
      products: ["Homepage banner"],
      ipHash: "abc",
      userAgent: "ua",
    });
    const [sql, params] = query.mock.calls[0] as unknown as [string, unknown[]];
    expect(sql).toContain("insert into public.enquiries");
    expect(sql).toContain("$9::text[]");
    expect(params).toEqual([
      "advertise",
      "Ravi",
      "ravi@firm.example",
      null,
      "Hi",
      "Firm",
      null,
      null,
      ["Homepage banner"],
      null,
      null,
      "abc",
      "ua",
    ]);
  });
});

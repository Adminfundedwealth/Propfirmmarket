import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import {
  buildCatalog,
  createPgCatalogRepo,
  type DbPool,
  type Catalog,
  type CatalogRepo,
  type ChallengeRow,
  type ClickInput,
  type CodeRow,
  type FirmRow,
} from "../lib/catalog-repo";
import { createCatalogRouter, createGoRouter, isGlobalRateLimitExempt } from "./catalog";

function firmRow(overrides: Partial<FirmRow> = {}): FirmRow {
  return {
    id: "uuid-ftmo",
    legacy_id: 1,
    slug: "ftmo",
    name: "FTMO",
    logo_abbr: "FT",
    brand_color: "#1a3c5e",
    logo_path: null,
    market: "forex",
    founded_year: 2015,
    max_account: "$200K",
    max_allocation: "$400K",
    profit_split: "90",
    payout_days: 2,
    payment_methods: ["card", "crypto"],
    platforms: ["mt5"],
    features: ["ea"],
    countries: ["india"],
    tags: ["2-Step"],
    profile_tags: ["swing"],
    strategies: ["swing"],
    risk_profile: "conservative",
    experience_level: "intermediate",
    free_demo: true,
    scaling_plan: "Scale up",
    india_banned: false,
    step_type: "2step",
    price_usd: "155",
    price_inr: "12900",
    account_size: "$100K",
    featured: false,
    ...overrides,
  };
}

function challengeRow(overrides: Partial<ChallengeRow> = {}): ChallengeRow {
  return {
    firm_legacy_id: 1,
    profit_target_1: "10",
    profit_target_2: "5",
    daily_drawdown: "5",
    max_drawdown: "10",
    min_trade_days: 4,
    max_trade_days: null,
    leverage: "1:100",
    news_trading: true,
    weekend_hold: true,
    reset_fee: "49",
    refundable: true,
    activation_fee: "0",
    is_headline: true,
    ...overrides,
  };
}

function sampleCatalog(): Catalog {
  return buildCatalog(
    {
      firms: [firmRow(), firmRow({ id: "uuid-b", legacy_id: 2, slug: "b", name: "B" })],
      challenges: [challengeRow()],
      codes: [{ firm_legacy_id: 1, code: "MARKET50" }],
    },
    { now: () => new Date("2026-12-11T00:00:00Z") },
  );
}

function fakeRepo(overrides: Partial<CatalogRepo> = {}): CatalogRepo {
  return {
    getCatalog: vi.fn(async () => sampleCatalog()),
    findRedirect: vi.fn(async (slug: string) =>
      slug === "fundingpips" ? { firmId: "uuid-fp", url: "https://x.com/?ref=1" } : null,
    ),
    insertClick: vi.fn(async (_c: ClickInput) => {}),
    ...overrides,
  };
}

function apiApp(repo: CatalogRepo, now: () => number = Date.now) {
  const app = express();
  app.use(express.json());
  app.use("/api", createCatalogRouter(repo, now));
  return app;
}

function goApp(repo: CatalogRepo) {
  const app = express();
  app.use("/go", createGoRouter(repo));
  return app;
}

describe("buildCatalog", () => {
  it("maps a firm row to the frontend Firm shape", () => {
    const catalog = sampleCatalog();
    const ftmo = catalog.firms[0];
    expect(ftmo).toEqual({
      id: 1,
      name: "FTMO",
      logo: "FT",
      color: "#1a3c5e",
      market: "forex",
      ctype: "2step",
      price: 155,
      inrPrice: 12900,
      split: 90,
      maxAccount: "$100K",
      code: "MARKET50",
      aff: "/go/ftmo",
      tags: ["2-Step"],
      features: ["ea"],
      payment: ["card", "crypto"],
      indiaBanned: false,
      payoutDays: 2,
      founded: 2015,
      profileTags: ["swing"],
      riskProfile: "conservative",
      strategies: ["swing"],
      experienceLevel: "intermediate",
      platforms: ["mt5"],
      freeDemo: true,
      scalingPlan: "Scale up",
      countries: ["india"],
      maxAllocation: "$400K",
      slug: "ftmo",
      logoUrl: undefined,
      featured: false,
    });
    expect(catalog.firms[1].code).toBe("");
    expect(catalog.generatedAt).toBe("2026-12-11T00:00:00.000Z");
  });

  it("marks featured firms only when the view says so, without reordering", () => {
    const catalog = buildCatalog({
      firms: [
        firmRow(),
        firmRow({ id: "uuid-b", legacy_id: 2, slug: "b", name: "B", featured: true }),
        firmRow({ id: "uuid-c", legacy_id: 3, slug: "c", name: "C", featured: null }),
      ],
      challenges: [],
      codes: [],
    });
    expect(catalog.firms.map((f) => [f.slug, f.featured])).toEqual([
      ["ftmo", false],
      ["b", true],
      ["c", false],
    ]);
  });

  it("falls back to max_account and builds the storage logo url", () => {
    const catalog = buildCatalog(
      {
        firms: [firmRow({ account_size: null, logo_path: "ftmo.png" })],
        challenges: [],
        codes: [],
      },
      { supabaseUrl: "https://supabase.example.com/" },
    );
    expect(catalog.firms[0].maxAccount).toBe("$200K");
    expect(catalog.firms[0].logoUrl).toBe(
      "https://supabase.example.com/storage/v1/object/public/firm-logos/ftmo.png",
    );
  });

  it("skips firms without a published headline or legacy id and reports them", () => {
    const onSkip = vi.fn();
    const catalog = buildCatalog(
      {
        firms: [
          firmRow(),
          firmRow({ id: "u2", legacy_id: 2, slug: "no-headline", step_type: null, price_usd: null }),
          firmRow({ id: "u3", legacy_id: 3, slug: "no-price", price_usd: null }),
          firmRow({ id: "u4", legacy_id: null, slug: "no-legacy" }),
        ],
        challenges: [challengeRow({ firm_legacy_id: 2 })],
        codes: [],
      },
      { onSkip },
    );
    expect(catalog.firms.map((f) => f.slug)).toEqual(["ftmo"]);
    expect(catalog.profiles.map((p) => p.firmId)).toEqual([]);
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onSkip).toHaveBeenCalledWith({
      missingLegacyId: ["no-legacy"],
      missingHeadline: ["no-headline", "no-price"],
    });
  });

  it("does not report when nothing is skipped", () => {
    const onSkip = vi.fn();
    buildCatalog({ firms: [firmRow()], challenges: [], codes: [] }, { onSkip });
    expect(onSkip).not.toHaveBeenCalled();
  });

  it("maps the headline challenge to a rule profile keyed by legacy id", () => {
    const catalog = buildCatalog({
      firms: [firmRow()],
      challenges: [
        challengeRow({ is_headline: false, profit_target_1: "8" }),
        challengeRow(),
      ],
      codes: [],
    });
    expect(catalog.profiles).toEqual([
      {
        firmId: 1,
        profitTarget1: 10,
        profitTarget2: 5,
        dailyDrawdown: 5,
        maxDrawdown: 10,
        minTradeDays: 4,
        maxTradeDays: null,
        leverageFx: "1:100",
        newsTrading: true,
        weekendHold: true,
        resetFee: 49,
        refundable: true,
        activationFee: 0,
      },
    ]);
  });

  it("gives no rule profile for a placeholder challenge without a maximum loss", () => {
    const catalog = buildCatalog({
      firms: [firmRow(), firmRow({ id: "u2", legacy_id: 2, slug: "b", name: "B" })],
      challenges: [
        challengeRow({ max_drawdown: null, profit_target_1: null }),
        challengeRow({ firm_legacy_id: 2, is_headline: true, max_drawdown: "0" }),
        challengeRow({ firm_legacy_id: 2, is_headline: false, max_drawdown: "8" }),
      ],
      codes: [],
    });
    expect(catalog.profiles.map((p) => [p.firmId, p.maxDrawdown])).toEqual([[2, 8]]);
  });

  it("aff is empty for a firm with no usable affiliate or website url", () => {
    const catalog = buildCatalog({
      firms: [
        firmRow(),
        firmRow({ id: "u2", legacy_id: 2, slug: "site-only", name: "Site Only" }),
        firmRow({ id: "u3", legacy_id: 101, slug: "india-a", name: "India A" }),
        firmRow({ id: "u4", legacy_id: 102, slug: "india-b", name: "India B" }),
      ],
      challenges: [],
      codes: [],
      links: [
        { slug: "ftmo", affiliate_url: "https://aff.example/?ref=1", website_url: null },
        { slug: "site-only", affiliate_url: null, website_url: "https://site.example" },
        { slug: "india-a", affiliate_url: "javascript:alert(1)", website_url: "" },
      ],
    });
    expect(catalog.firms.map((f) => [f.slug, f.aff])).toEqual([
      ["ftmo", "/go/ftmo"],
      ["site-only", "/go/site-only"],
      ["india-a", ""],
      ["india-b", ""],
    ]);
    expect(JSON.stringify(catalog)).not.toContain("aff.example");
    expect(JSON.stringify(catalog)).not.toContain("site.example");
  });

  it("never exposes the raw affiliate url", () => {
    const row = { ...firmRow(), affiliate_url: "https://secret.example/?aff=9" } as FirmRow;
    const json = JSON.stringify(buildCatalog({ firms: [row], challenges: [], codes: [] }));
    expect(json).not.toContain("secret.example");
  });
});

describe("GET /api/catalog", () => {
  it("catalog returns published firms", async () => {
    const res = await request(apiApp(fakeRepo())).get("/api/catalog");
    expect(res.status).toBe(200);
    expect(res.body.firms.length).toBe(2);
    expect(res.headers["cache-control"]).toBe("public, max-age=60");
  });

  it("catalog never contains hidden codes", async () => {
    const codes: CodeRow[] = [
      { firm_legacy_id: 1, code: "SECRETHIDDEN", visibility: "hidden" },
      { firm_legacy_id: 1, code: "PUBLIC10", visibility: "public" },
    ];
    const repo = fakeRepo({
      getCatalog: vi.fn(async () =>
        buildCatalog({ firms: [firmRow()], challenges: [], codes }),
      ),
    });
    const res = await request(apiApp(repo)).get("/api/catalog");
    expect(res.status).toBe(200);
    expect(res.text).not.toContain("SECRETHIDDEN");
    expect(res.body.firms[0].code).toBe("PUBLIC10");
  });

  it("catalog cached for 60s", async () => {
    let t = 1_000_000;
    const repo = fakeRepo();
    const app = apiApp(repo, () => t);
    await request(app).get("/api/catalog");
    t += 30_000;
    await request(app).get("/api/catalog");
    expect(repo.getCatalog).toHaveBeenCalledTimes(1);
    t += 31_000;
    await request(app).get("/api/catalog");
    expect(repo.getCatalog).toHaveBeenCalledTimes(2);
  });

  it("concurrent requests after expiry share one refresh", async () => {
    let t = 1_000_000;
    const repo = fakeRepo();
    const app = apiApp(repo, () => t);
    await request(app).get("/api/catalog");
    t += 61_000;
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    (repo.getCatalog as ReturnType<typeof vi.fn>).mockImplementation(async () => {
      await gate;
      return sampleCatalog();
    });
    const a = request(app).get("/api/catalog").then((r) => r);
    const b = request(app).get("/api/catalog").then((r) => r);
    await new Promise((r) => setTimeout(r, 50));
    release();
    const [ra, rb] = await Promise.all([a, b]);
    expect(ra.status).toBe(200);
    expect(rb.status).toBe(200);
    expect(repo.getCatalog).toHaveBeenCalledTimes(2);
  });

  it("backs off ~15s after a failed refresh when serving stale", async () => {
    let t = 1_000_000;
    const getCatalog = vi
      .fn<() => Promise<Catalog>>()
      .mockResolvedValueOnce(sampleCatalog())
      .mockRejectedValue(new Error("db down"));
    const app = apiApp(fakeRepo({ getCatalog }), () => t);
    await request(app).get("/api/catalog");
    t += 61_000;
    await request(app).get("/api/catalog");
    expect(getCatalog).toHaveBeenCalledTimes(2);
    t += 10_000;
    const res = await request(app).get("/api/catalog");
    expect(res.status).toBe(200);
    expect(getCatalog).toHaveBeenCalledTimes(2);
    t += 6_000;
    await request(app).get("/api/catalog");
    expect(getCatalog).toHaveBeenCalledTimes(3);
  });

  it("catalog returns 503 when repo throws", async () => {
    const repo = fakeRepo({
      getCatalog: vi.fn(async () => {
        throw new Error("db down");
      }),
    });
    const res = await request(apiApp(repo)).get("/api/catalog");
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ error: "catalog_unavailable" });
  });

  it("serves stale cache when repo throws", async () => {
    let t = 1_000_000;
    const getCatalog = vi
      .fn<() => Promise<Catalog>>()
      .mockResolvedValueOnce(sampleCatalog())
      .mockRejectedValue(new Error("db down"));
    const app = apiApp(fakeRepo({ getCatalog }), () => t);
    await request(app).get("/api/catalog");
    t += 120_000;
    const res = await request(app).get("/api/catalog");
    expect(getCatalog).toHaveBeenCalledTimes(2);
    expect(res.status).toBe(200);
    expect(res.body.firms.length).toBe(2);
  });
});

describe("POST /api/clicks", () => {
  it("records a copy_code click", async () => {
    const repo = fakeRepo();
    const res = await request(apiApp(repo))
      .post("/api/clicks")
      .send({ slug: "ftmo", kind: "copy_code", code: "MARKET50", page: "/firms/ftmo" });
    expect(res.status).toBe(204);
    expect(repo.insertClick).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "ftmo",
        kind: "copy_code",
        code: "MARKET50",
        pagePath: "/firms/ftmo",
      }),
    );
  });

  it("clicks rejects a bad slug", async () => {
    const repo = fakeRepo();
    const res = await request(apiApp(repo))
      .post("/api/clicks")
      .send({ slug: "../FTMO", kind: "copy_code" });
    expect(res.status).toBe(400);
    expect(repo.insertClick).not.toHaveBeenCalled();
  });

  it("clicks rejects bad kind", async () => {
    const repo = fakeRepo();
    const res = await request(apiApp(repo))
      .post("/api/clicks")
      .send({ slug: "ftmo", kind: "visit" });
    expect(res.status).toBe(400);
    expect(repo.insertClick).not.toHaveBeenCalled();
  });
});

describe("GET /go/:slug", () => {
  it("go redirects to affiliate url with utm", async () => {
    const repo = fakeRepo();
    const res = await request(goApp(repo))
      .get("/go/fundingpips?utm_source=yt&other=1")
      .set("Referer", "https://propfirmmarket.in/compare?x=1");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("https://x.com/?ref=1&utm_source=yt");
    expect(repo.insertClick).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "fundingpips",
        firmId: "uuid-fp",
        kind: "visit",
        pagePath: "/compare",
        utmSource: "yt",
      }),
    );
  });

  it("go records from as the page path and does not forward it", async () => {
    const repo = fakeRepo();
    const res = await request(goApp(repo))
      .get("/go/fundingpips?from=%2Ffirm%2Fftmo-1&utm_source=yt")
      .set("Referer", "https://propfirmmarket.in/compare");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("https://x.com/?ref=1&utm_source=yt");
    expect(repo.insertClick).toHaveBeenCalledWith(
      expect.objectContaining({ pagePath: "/firm/ftmo-1", utmSource: "yt" }),
    );
  });

  it("go ignores an invalid from and falls back to the referer path", async () => {
    for (const from of ["https://evil.example/x", "firm/ftmo", `/${"a".repeat(200)}`]) {
      const repo = fakeRepo();
      const res = await request(goApp(repo))
        .get(`/go/fundingpips?from=${encodeURIComponent(from)}`)
        .set("Referer", "https://propfirmmarket.in/compare");
      expect(res.headers.location).toBe("https://x.com/?ref=1");
      expect(repo.insertClick).toHaveBeenCalledWith(expect.objectContaining({ pagePath: "/compare" }));
    }
  });

  it("go accepts a from of exactly 200 chars", async () => {
    const repo = fakeRepo();
    const from = `/${"a".repeat(199)}`;
    await request(goApp(repo)).get(`/go/fundingpips?from=${encodeURIComponent(from)}`);
    expect(repo.insertClick).toHaveBeenCalledWith(expect.objectContaining({ pagePath: from }));
  });

  it("go unknown slug redirects home", async () => {
    const repo = fakeRepo();
    const res = await request(goApp(repo)).get("/go/nope");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/#firms");
    expect(repo.insertClick).not.toHaveBeenCalled();
  });

  it("go sets no-store on the redirect", async () => {
    const res = await request(goApp(fakeRepo())).get("/go/fundingpips");
    expect(res.headers["cache-control"]).toBe("no-store");
  });

  it("go rejects a bad slug without touching the repo", async () => {
    const repo = fakeRepo();
    const res = await request(goApp(repo)).get("/go/FTMO%20x");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/#firms");
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(repo.findRedirect).not.toHaveBeenCalled();
    expect(repo.insertClick).not.toHaveBeenCalled();
  });

  it("go refuses non-http urls but still records the visit", async () => {
    const repo = fakeRepo({
      findRedirect: vi.fn(async () => ({ firmId: "u", url: "javascript:alert(1)" })),
    });
    const res = await request(goApp(repo)).get("/go/fundingpips");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/#firms");
    expect(repo.insertClick).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "fundingpips", firmId: "u", kind: "visit" }),
    );
  });

  it("go records the visit and sends a firm with no url to /#firms", async () => {
    const repo = fakeRepo({
      findRedirect: vi.fn(async () => ({ firmId: "uuid-fw", url: null })),
    });
    const res = await request(goApp(repo)).get("/go/fundedwealth?utm_source=yt");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/#firms");
    expect(repo.insertClick).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "fundedwealth",
        firmId: "uuid-fw",
        kind: "visit",
        utmSource: "yt",
      }),
    );
  });

  it("go redirects to the firm website when the repo resolves one", async () => {
    const repo = fakeRepo({
      findRedirect: vi.fn(async () => ({ firmId: "uuid-fp", url: "https://fundingpips.com" })),
    });
    const res = await request(goApp(repo)).get("/go/fundingpips?utm_source=yt");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("https://fundingpips.com/?utm_source=yt");
    expect(repo.insertClick).toHaveBeenCalledTimes(1);
  });

  it("go sends firms tied to the RBI Alert List to their profile, not their website", async () => {
    const repo = fakeRepo({
      findRedirect: vi.fn(async () => ({ firmId: "uuid", url: "https://example.com" })),
    });
    for (const [slug, path] of [
      ["ftmo", "/firm/ftmo-1"],
      ["funded-next", "/firm/funded-next-4"],
      ["fundednext-futures", "/firm/fundednext-futures-62"],
    ]) {
      const res = await request(goApp(repo)).get(`/go/${slug}`);
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe(path);
    }
    expect(repo.insertClick).not.toHaveBeenCalled();
  });
});

describe("pg getCatalog", () => {
  it("reads link availability from public.firms and empties aff when there is none", async () => {
    const query = vi.fn(async (sql: string) => {
      if (/from public\.public_firms/.test(sql)) {
        return { rows: [firmRow(), firmRow({ id: "u2", legacy_id: 101, slug: "india-a", name: "India A" })] };
      }
      if (/from public\.firms/.test(sql)) {
        return {
          rows: [
            { slug: "ftmo", affiliate_url: null, website_url: "https://ftmo.com" },
            { slug: "india-a", affiliate_url: null, website_url: null },
          ],
        };
      }
      return { rows: [] };
    });
    const repo = createPgCatalogRepo({ query } as unknown as DbPool);
    const catalog = await repo.getCatalog();
    expect(catalog.firms.map((f) => [f.slug, f.aff])).toEqual([
      ["ftmo", "/go/ftmo"],
      ["india-a", ""],
    ]);
    const linkSql = query.mock.calls.map((c) => c[0]).find((sql) => /from public\.firms\b/.test(sql));
    expect(linkSql).toMatch(/affiliate_url/);
    expect(linkSql).toMatch(/website_url/);
    expect(linkSql).toMatch(/status = 'published'/);
    const firmSql = query.mock.calls.map((c) => c[0]).find((sql) => /from public\.public_firms/.test(sql));
    expect(firmSql).toMatch(/\bfeatured\b/);
  });
});

describe("pg findRedirect", () => {
  function repoWithRow(row: Record<string, unknown> | undefined) {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: row ? [row] : [] }));
    const repo = createPgCatalogRepo({ query } as unknown as DbPool);
    return { repo, query };
  }

  it("selects both affiliate_url and website_url for a published firm", async () => {
    const { repo, query } = repoWithRow(undefined);
    await expect(repo.findRedirect("nope")).resolves.toBeNull();
    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/affiliate_url/);
    expect(sql).toMatch(/website_url/);
    expect(sql).toMatch(/status = 'published'/);
    expect(params).toEqual(["nope"]);
  });

  it("prefers the affiliate url", async () => {
    const { repo } = repoWithRow({
      id: "u1",
      affiliate_url: "https://aff.example/?ref=1",
      website_url: "https://ftmo.com",
    });
    await expect(repo.findRedirect("ftmo")).resolves.toEqual({
      firmId: "u1",
      url: "https://aff.example/?ref=1",
    });
  });

  it("uses the website url when there is no affiliate url", async () => {
    const { repo } = repoWithRow({ id: "u1", affiliate_url: null, website_url: "https://ftmo.com" });
    await expect(repo.findRedirect("ftmo")).resolves.toEqual({ firmId: "u1", url: "https://ftmo.com" });
  });

  it("skips a non-http affiliate url in favour of the website", async () => {
    const { repo } = repoWithRow({
      id: "u1",
      affiliate_url: "javascript:alert(1)",
      website_url: "https://ftmo.com",
    });
    await expect(repo.findRedirect("ftmo")).resolves.toEqual({ firmId: "u1", url: "https://ftmo.com" });
  });

  it("returns the firm with a null url when neither is usable", async () => {
    const { repo } = repoWithRow({ id: "u1", affiliate_url: "", website_url: "not a url" });
    await expect(repo.findRedirect("ftmo")).resolves.toEqual({ firmId: "u1", url: null });
  });

  it("go redirects even if click insert fails", async () => {
    const repo = fakeRepo({
      insertClick: vi.fn(async () => {
        throw new Error("insert failed");
      }),
    });
    const res = await request(goApp(repo)).get("/go/fundingpips");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("https://x.com/?ref=1");
  });
});

describe("global rate limit exemption", () => {
  it("exempts /go and /api/catalog but not /api/clicks or other routes", () => {
    expect(isGlobalRateLimitExempt("/go/ftmo")).toBe(true);
    expect(isGlobalRateLimitExempt("/go")).toBe(true);
    expect(isGlobalRateLimitExempt("/api/catalog")).toBe(true);
    expect(isGlobalRateLimitExempt("/api/clicks")).toBe(false);
    expect(isGlobalRateLimitExempt("/api/blog")).toBe(false);
    expect(isGlobalRateLimitExempt("/goal")).toBe(true); // pages are never API-limited
    expect(isGlobalRateLimitExempt("/")).toBe(true);
  });
});

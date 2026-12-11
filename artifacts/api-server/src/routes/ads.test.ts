import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import {
  createPgAdsRepo,
  toPublicBanner,
  type AdEventInput,
  type AdsRepo,
  type BannerRow,
  type PublicBanner,
} from "../lib/ads-repo";
import type { DbPool } from "../lib/catalog-repo";
import { createAdRedirectRouter, createAdsRouter } from "./ads";
import { isGlobalRateLimitExempt } from "./catalog";

const ID = "5f0c2d64-8a3e-4c51-9b7a-0d2f3e4a5b6c";
const OTHER_ID = "00000000-0000-4000-8000-000000000000";

function banner(overrides: Partial<PublicBanner> = {}): PublicBanner {
  return {
    id: ID,
    slot: "home_top",
    advertiser: "Acme",
    imageUrl: "https://cdn.example.com/a.png",
    linkUrl: "https://acme.example.com/?ref=pfm",
    alt: "Acme banner",
    width: 970,
    height: 250,
    ...overrides,
  };
}

function fakeRepo(overrides: Partial<AdsRepo> = {}) {
  const events: AdEventInput[] = [];
  const repo: AdsRepo = {
    listBanners: vi.fn(async () => [banner()]),
    findBanner: vi.fn(async (id: string) => (id === ID ? banner() : null)),
    insertEvent: vi.fn(async (e: AdEventInput) => {
      events.push(e);
    }),
    ...overrides,
  };
  return { repo, events };
}

function apiApp(repo: AdsRepo, now: () => number = Date.now, eventsPerMinute?: number) {
  const app = express();
  app.use(express.json());
  app.use("/api", createAdsRouter(repo, { now, eventsPerMinute }));
  return app;
}

function adApp(repo: AdsRepo) {
  const app = express();
  app.use("/ad", createAdRedirectRouter(repo));
  return app;
}

describe("toPublicBanner", () => {
  const row: BannerRow = {
    id: ID,
    slot: "sidebar",
    advertiser: "Acme",
    image_url: "https://cdn.example.com/a.png",
    link_url: "http://acme.example.com/",
    alt: "Acme",
    width: "300",
    height: 250,
  };

  it("maps a view row", () => {
    expect(toPublicBanner(row)).toEqual({
      id: ID,
      slot: "sidebar",
      advertiser: "Acme",
      imageUrl: "https://cdn.example.com/a.png",
      linkUrl: "http://acme.example.com/",
      alt: "Acme",
      width: 300,
      height: 250,
    });
  });

  it("drops unknown slots, non-http urls and bad sizes", () => {
    expect(toPublicBanner({ ...row, slot: "popup" })).toBeNull();
    expect(toPublicBanner({ ...row, link_url: "javascript:alert(1)" })).toBeNull();
    expect(toPublicBanner({ ...row, image_url: "data:image/png;base64,xx" })).toBeNull();
    expect(toPublicBanner({ ...row, width: 0 })).toBeNull();
    expect(toPublicBanner({ ...row, height: "abc" })).toBeNull();
  });
});

describe("GET /api/ads", () => {
  it("returns running banners with a 60s public cache header", async () => {
    const { repo } = fakeRepo();
    const res = await request(apiApp(repo)).get("/api/ads");
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("public, max-age=60");
    expect(res.body).toEqual({ banners: [banner()] });
  });

  it("is cached for 60s", async () => {
    let t = 1_000_000;
    const { repo } = fakeRepo();
    const app = apiApp(repo, () => t);
    await request(app).get("/api/ads");
    t += 59_000;
    await request(app).get("/api/ads");
    expect(repo.listBanners).toHaveBeenCalledTimes(1);
    t += 2_000;
    await request(app).get("/api/ads");
    expect(repo.listBanners).toHaveBeenCalledTimes(2);
  });

  it("concurrent requests share one refresh", async () => {
    let resolve!: (b: PublicBanner[]) => void;
    const { repo } = fakeRepo({
      listBanners: vi.fn(() => new Promise<PublicBanner[]>((r) => (resolve = r))),
    });
    const app = apiApp(repo);
    const a = request(app).get("/api/ads").then((r) => r);
    const b = request(app).get("/api/ads").then((r) => r);
    await vi.waitFor(() => expect(repo.listBanners).toHaveBeenCalledTimes(1));
    resolve([banner()]);
    const [ra, rb] = await Promise.all([a, b]);
    expect(ra.status).toBe(200);
    expect(rb.status).toBe(200);
    expect(repo.listBanners).toHaveBeenCalledTimes(1);
  });

  it("returns 503 when the repo throws and nothing is cached", async () => {
    const { repo } = fakeRepo({
      listBanners: vi.fn(async () => {
        throw new Error("no db");
      }),
    });
    const res = await request(apiApp(repo)).get("/api/ads");
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ error: "ads_unavailable" });
  });

  it("serves stale banners when the repo fails, backing off before retrying", async () => {
    let t = 1_000_000;
    let fail = false;
    const { repo } = fakeRepo({
      listBanners: vi.fn(async () => {
        if (fail) throw new Error("db down");
        return [banner()];
      }),
    });
    const app = apiApp(repo, () => t);
    await request(app).get("/api/ads");
    fail = true;
    t += 61_000;
    const stale = await request(app).get("/api/ads");
    expect(stale.status).toBe(200);
    expect(stale.body.banners).toHaveLength(1);
    expect(repo.listBanners).toHaveBeenCalledTimes(2);
    t += 10_000;
    await request(app).get("/api/ads");
    expect(repo.listBanners).toHaveBeenCalledTimes(2);
    t += 6_000;
    await request(app).get("/api/ads");
    expect(repo.listBanners).toHaveBeenCalledTimes(3);
  });
});

describe("POST /api/ad-events", () => {
  it("records an impression with its page and answers 204", async () => {
    const { repo, events } = fakeRepo();
    const res = await request(apiApp(repo))
      .post("/api/ad-events")
      .send({ id: ID, kind: "impression", page: "/firms" });
    expect(res.status).toBe(204);
    expect(events).toEqual([{ bannerId: ID, kind: "impression", page: "/firms" }]);
  });

  it("accepts an impression without a page", async () => {
    const { repo, events } = fakeRepo();
    const res = await request(apiApp(repo)).post("/api/ad-events").send({ id: ID, kind: "impression" });
    expect(res.status).toBe(204);
    expect(events[0].page).toBeUndefined();
  });

  it.each([
    ["a non-uuid id", { id: "abc", kind: "impression" }],
    ["a missing id", { kind: "impression" }],
    ["a click kind (clicks only via /ad/:id)", { id: ID, kind: "click" }],
    ["an unknown kind", { id: ID, kind: "view" }],
    ["a page that is not a site path", { id: ID, kind: "impression", page: "https://evil.example" }],
    ["a page over 300 chars", { id: ID, kind: "impression", page: "/" + "a".repeat(300) }],
  ])("rejects %s with 400", async (_label, body) => {
    const { repo } = fakeRepo();
    const res = await request(apiApp(repo)).post("/api/ad-events").send(body);
    expect(res.status).toBe(400);
    expect(repo.insertEvent).not.toHaveBeenCalled();
  });

  it("returns 503 when the insert fails (no DB)", async () => {
    const { repo } = fakeRepo({
      insertEvent: vi.fn(async () => {
        throw new Error("no db");
      }),
    });
    const res = await request(apiApp(repo)).post("/api/ad-events").send({ id: ID, kind: "impression" });
    expect(res.status).toBe(503);
  });

  it("is rate limited per IP", async () => {
    const { repo } = fakeRepo();
    const app = apiApp(repo, Date.now, 3);
    for (let i = 0; i < 3; i++) {
      const ok = await request(app).post("/api/ad-events").send({ id: ID, kind: "impression" });
      expect(ok.status).toBe(204);
    }
    const limited = await request(app).post("/api/ad-events").send({ id: ID, kind: "impression" });
    expect(limited.status).toBe(429);
    expect(repo.insertEvent).toHaveBeenCalledTimes(3);
  });
});

describe("GET /ad/:id", () => {
  it("records a click with the from page and redirects to the advertiser", async () => {
    const { repo, events } = fakeRepo();
    const res = await request(adApp(repo)).get(`/ad/${ID}?from=%2Fblog%2Fx`);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("https://acme.example.com/?ref=pfm");
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(events).toEqual([{ bannerId: ID, kind: "click", page: "/blog/x" }]);
  });

  it("ignores a from that is not a site path", async () => {
    const { repo, events } = fakeRepo();
    await request(adApp(repo)).get(`/ad/${ID}?from=https%3A%2F%2Fevil.example`);
    expect(events[0].page).toBeUndefined();
  });

  it("rejects a non-uuid id without touching the repo", async () => {
    const { repo } = fakeRepo();
    const res = await request(adApp(repo)).get("/ad/not-a-uuid");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/");
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(repo.findBanner).not.toHaveBeenCalled();
  });

  it("sends an inactive / expired / unknown banner home and records nothing", async () => {
    const { repo, events } = fakeRepo();
    const res = await request(adApp(repo)).get(`/ad/${OTHER_ID}`);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/");
    expect(events).toEqual([]);
  });

  it("never redirects to a non-http(s) link", async () => {
    const { repo, events } = fakeRepo({
      findBanner: vi.fn(async () => banner({ linkUrl: "javascript:alert(1)" })),
    });
    const res = await request(adApp(repo)).get(`/ad/${ID}`);
    expect(res.headers.location).toBe("/");
    expect(events).toEqual([]);
  });

  it("goes home when the lookup fails", async () => {
    const { repo } = fakeRepo({
      findBanner: vi.fn(async () => {
        throw new Error("no db");
      }),
    });
    const res = await request(adApp(repo)).get(`/ad/${ID}`);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/");
  });

  it("still redirects when the click insert fails", async () => {
    const { repo } = fakeRepo({
      insertEvent: vi.fn(async () => {
        throw new Error("insert failed");
      }),
    });
    const res = await request(adApp(repo)).get(`/ad/${ID}`);
    expect(res.headers.location).toBe("https://acme.example.com/?ref=pfm");
  });
});

describe("pg ads repo", () => {
  function fakePool(rows: unknown[] = []) {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows }));
    return { pool: { query } as unknown as DbPool, query };
  }

  it("throws without a pool so routes answer 503 / redirect home", async () => {
    const repo = createPgAdsRepo(null);
    await expect(repo.listBanners()).rejects.toThrow(/not configured/);
    await expect(repo.findBanner(ID)).rejects.toThrow(/not configured/);
    await expect(repo.insertEvent({ bannerId: ID, kind: "impression" })).rejects.toThrow(
      /not configured/,
    );
  });

  it("reads only the public_ad_banners view and drops unsafe rows", async () => {
    const { pool, query } = fakePool([
      {
        id: ID,
        slot: "home_top",
        advertiser: "Acme",
        image_url: "https://cdn.example.com/a.png",
        link_url: "https://acme.example.com/",
        alt: "Acme",
        width: 970,
        height: 250,
      },
      {
        id: OTHER_ID,
        slot: "home_top",
        advertiser: "Bad",
        image_url: "https://cdn.example.com/b.png",
        link_url: "ftp://bad.example.com/",
        alt: "Bad",
        width: 970,
        height: 250,
      },
    ]);
    const banners = await createPgAdsRepo(pool).listBanners();
    expect(banners.map((b) => b.id)).toEqual([ID]);
    expect(query.mock.calls[0][0]).toMatch(/from public\.public_ad_banners/);
  });

  it("inserts an event only for a running banner, with its page", async () => {
    const { pool, query } = fakePool();
    await createPgAdsRepo(pool).insertEvent({ bannerId: ID, kind: "click", page: "/firms" });
    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/insert into public\.ad_events \(banner_id, kind, page\)/);
    expect(sql).toMatch(/from public\.public_ad_banners b/);
    expect(params).toEqual([ID, "click", "/firms"]);
  });
});

describe("global rate limit exemption for ads", () => {
  it("exempts /ad, /api/ads and /api/ad-events (own limiter)", () => {
    expect(isGlobalRateLimitExempt(`/ad/${ID}`)).toBe(true);
    expect(isGlobalRateLimitExempt("/api/ads")).toBe(true);
    expect(isGlobalRateLimitExempt("/assets/index-abc.js")).toBe(true);
    expect(isGlobalRateLimitExempt("/logos/ftmo.png")).toBe(true);
    expect(isGlobalRateLimitExempt("/firm/ftmo-1")).toBe(true);
    expect(isGlobalRateLimitExempt("/api/enquiries")).toBe(false);
    expect(isGlobalRateLimitExempt("/api/blog")).toBe(false);
    expect(isGlobalRateLimitExempt("/api/ad-events")).toBe(true);
    expect(isGlobalRateLimitExempt("/advertise")).toBe(true);
    expect(isGlobalRateLimitExempt("/api/enquiries")).toBe(false);
  });
});

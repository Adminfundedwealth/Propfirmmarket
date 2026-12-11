import { Router, type IRouter, type Request } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import type { Catalog, CatalogRepo } from "../lib/catalog-repo";
import { logger } from "../lib/logger";

const CACHE_TTL_MS = 60_000;
const FALLBACK_LOCATION = "/#firms";

const clickBody = z.object({
  slug: z.string().min(1).max(120),
  kind: z.literal("copy_code"),
  code: z.string().max(120).optional(),
  page: z.string().max(500).optional(),
});

/** GET /catalog (60 s in-memory cache, stale on error) and POST /clicks. */
export function createCatalogRouter(
  repo: CatalogRepo,
  now: () => number = Date.now,
): IRouter {
  const router = Router();
  let cache: { value: Catalog; at: number } | null = null;

  router.get("/catalog", async (_req, res) => {
    if (cache && now() - cache.at < CACHE_TTL_MS) {
      res.set("Cache-Control", "public, max-age=60").json(cache.value);
      return;
    }
    try {
      const value = await repo.getCatalog();
      cache = { value, at: now() };
      res.set("Cache-Control", "public, max-age=60").json(value);
    } catch (err) {
      logger.error({ err }, "catalog: repo failed");
      if (cache) {
        res.set("Cache-Control", "public, max-age=60").json(cache.value);
        return;
      }
      res.status(503).json({ error: "catalog_unavailable" });
    }
  });

  router.post(
    "/clicks",
    rateLimit({
      windowMs: 60 * 1000,
      max: 30,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Too many requests, please try again later" },
    }),
    async (req, res) => {
      const parsed = clickBody.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "invalid_click" });
        return;
      }
      const { slug, kind, code, page } = parsed.data;
      try {
        await repo.insertClick({
          slug,
          kind,
          code,
          pagePath: page,
          referrer: req.get("referer") ?? undefined,
        });
        res.status(204).end();
      } catch (err) {
        logger.error({ err, slug }, "clicks: insert failed");
        res.status(503).json({ error: "click_unavailable" });
      }
    },
  );

  return router;
}

function queryString(req: Request, key: string): string | undefined {
  const v = req.query[key];
  return typeof v === "string" && v.length > 0 ? v.slice(0, 200) : undefined;
}

function refererPath(referer: string | undefined): string | undefined {
  if (!referer) return undefined;
  try {
    return new URL(referer).pathname;
  } catch {
    return undefined;
  }
}

/** GET /:slug → record a visit, then 302 to the firm's affiliate URL with utm_* appended. */
export function createGoRouter(repo: CatalogRepo): IRouter {
  const router = Router();

  router.get("/:slug", async (req, res) => {
    const slug = String(req.params.slug ?? "");
    let target: { firmId: string; url: string } | null = null;
    try {
      target = await repo.findRedirect(slug);
    } catch (err) {
      logger.error({ err, slug }, "go: redirect lookup failed");
    }

    let location: URL | null = null;
    if (target) {
      try {
        location = new URL(target.url);
      } catch {
        logger.warn({ slug }, "go: affiliate url is not a valid URL");
      }
    }
    if (!target || !location) {
      res.redirect(302, FALLBACK_LOCATION);
      return;
    }

    const utm: Record<string, string> = {};
    for (const key of Object.keys(req.query)) {
      if (!key.startsWith("utm_")) continue;
      const v = queryString(req, key);
      if (v !== undefined) {
        utm[key] = v;
        location.searchParams.set(key, v);
      }
    }

    const referer = req.get("referer") ?? undefined;
    try {
      await repo.insertClick({
        slug,
        firmId: target.firmId,
        kind: "visit",
        pagePath: refererPath(referer),
        utmSource: utm.utm_source,
        utmMedium: utm.utm_medium,
        utmCampaign: utm.utm_campaign,
        referrer: referer,
      });
    } catch (err) {
      logger.error({ err, slug }, "go: click insert failed");
    }

    res.redirect(302, location.toString());
  });

  return router;
}

import { Router, type IRouter, type Request } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import type { Catalog, CatalogRepo } from "../lib/catalog-repo";
import { createCachedLoader } from "../lib/cached-loader";
import { logger } from "../lib/logger";
import { findFirmBySlug, getFirmPath } from "../../../propfirmmarket/src/lib/firmService";
import { isPromotionPaused } from "../../../propfirmmarket/src/lib/rbiAlert";

const CACHE_TTL_MS = 60_000;
/** After a failed refresh with a stale cache, wait this long before retrying the DB. */
const RETRY_BACKOFF_MS = 15_000;
const FALLBACK_LOCATION = "/#firms";
const SLUG_RE = /^[a-z0-9-]{1,120}$/;

/**
 * Paths the app-wide limiter skips: /go, /ad, /api/catalog and /api/ads are hit by every visitor
 * and are cheap (cached / single lookup). /api/clicks keeps its own limiter, as does /api/ad-events.
 */
export function isGlobalRateLimitExempt(path: string): boolean {
  // The global limiter protects the API only. Pages, static assets (JS, CSS,
  // ~75 firm logos per page) and redirects must never count against it, or a
  // couple of page loads would exhaust a visitor's budget.
  if (path !== "/api" && !path.startsWith("/api/")) return true;
  return (
    path === "/go" ||
    path.startsWith("/go/") ||
    path === "/api/catalog" ||
    path === "/ad" ||
    path.startsWith("/ad/") ||
    path === "/api/ads" ||
    // Has its own limiter (impressions: up to 3 per page view).
    path === "/api/ad-events"
  );
}

const clickBody = z.object({
  slug: z.string().regex(SLUG_RE),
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
  const catalog = createCachedLoader<Catalog>(() => repo.getCatalog(), {
    ttlMs: CACHE_TTL_MS,
    retryBackoffMs: RETRY_BACKOFF_MS,
    now,
    onError: (err) => logger.error({ err }, "catalog: repo failed"),
  });

  router.get("/catalog", async (_req, res) => {
    try {
      const value = await catalog.get();
      res.set("Cache-Control", "public, max-age=60").json(value);
    } catch {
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

/** `from` (set by the frontend's goUrl) when it is a site path of at most 200 chars. */
function fromPath(req: Request): string | undefined {
  const v = req.query.from;
  return typeof v === "string" && v.startsWith("/") && v.length <= 200 ? v : undefined;
}

function refererPath(referer: string | undefined): string | undefined {
  if (!referer) return undefined;
  try {
    return new URL(referer).pathname;
  } catch {
    return undefined;
  }
}

/**
 * GET /:slug → record a visit for any published firm, then 302 to its affiliate URL (else its
 * website) with utm_* appended; /#firms when the slug is unknown or the firm has no usable URL.
 * `?from=` is recorded as the page path and never forwarded.
 */
export function createGoRouter(repo: CatalogRepo): IRouter {
  const router = Router();

  router.get("/:slug", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const slug = String(req.params.slug ?? "");
    if (!SLUG_RE.test(slug)) {
      res.redirect(302, FALLBACK_LOCATION);
      return;
    }
    // Old shared links to a firm we no longer promote go to its profile, which carries the warning.
    const listed = findFirmBySlug(slug);
    if (listed && isPromotionPaused(listed)) {
      res.redirect(302, getFirmPath(listed));
      return;
    }
    let target: { firmId: string; url: string | null } | null = null;
    try {
      target = await repo.findRedirect(slug);
    } catch (err) {
      logger.error({ err, slug }, "go: redirect lookup failed");
    }

    if (!target) {
      res.redirect(302, FALLBACK_LOCATION);
      return;
    }

    let location: URL | null = null;
    if (target.url) {
      try {
        const parsed = new URL(target.url);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          location = parsed;
        } else {
          logger.warn({ slug }, "go: redirect url is not http(s)");
        }
      } catch {
        logger.warn({ slug }, "go: redirect url is not a valid URL");
      }
    }

    const utm: Record<string, string> = {};
    for (const key of Object.keys(req.query)) {
      if (!key.startsWith("utm_")) continue;
      const v = queryString(req, key);
      if (v !== undefined) {
        utm[key] = v;
        location?.searchParams.set(key, v);
      }
    }

    const referer = req.get("referer") ?? undefined;
    try {
      await repo.insertClick({
        slug,
        firmId: target.firmId,
        kind: "visit",
        pagePath: fromPath(req) ?? refererPath(referer),
        utmSource: utm.utm_source,
        utmMedium: utm.utm_medium,
        utmCampaign: utm.utm_campaign,
        referrer: referer,
      });
    } catch (err) {
      logger.error({ err, slug }, "go: click insert failed");
    }

    res.redirect(302, location ? location.toString() : FALLBACK_LOCATION);
  });

  return router;
}

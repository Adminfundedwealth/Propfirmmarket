import { Router, type IRouter, type Request } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { isHttpUrl, type AdsRepo, type PublicBanner } from "../lib/ads-repo";
import { createCachedLoader } from "../lib/cached-loader";
import { logger } from "../lib/logger";

const CACHE_TTL_MS = 60_000;
/** After a failed refresh with a stale cache, wait this long before retrying the DB. */
const RETRY_BACKOFF_MS = 15_000;
const FALLBACK_LOCATION = "/";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PAGE = 300;

const adEventBody = z.object({
  id: z.string().regex(UUID_RE),
  kind: z.literal("impression"),
  page: z.string().startsWith("/").max(MAX_PAGE).optional(),
});

export type AdsRouterOptions = {
  now?: () => number;
  /** Requests per minute per IP for POST /ad-events. */
  eventsPerMinute?: number;
};

/** GET /ads (60 s in-memory cache, stale on error) and POST /ad-events (impressions). */
export function createAdsRouter(repo: AdsRepo, opts: AdsRouterOptions = {}): IRouter {
  const router = Router();
  const banners = createCachedLoader<PublicBanner[]>(() => repo.listBanners(), {
    ttlMs: CACHE_TTL_MS,
    retryBackoffMs: RETRY_BACKOFF_MS,
    now: opts.now,
    onError: (err) => logger.error({ err }, "ads: repo failed"),
  });

  router.get("/ads", async (_req, res) => {
    try {
      const value = await banners.get();
      res.set("Cache-Control", "public, max-age=60").json({ banners: value });
    } catch {
      res.status(503).json({ error: "ads_unavailable" });
    }
  });

  router.post(
    "/ad-events",
    rateLimit({
      windowMs: 60 * 1000,
      max: opts.eventsPerMinute ?? 120,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Too many requests, please try again later" },
    }),
    async (req, res) => {
      const parsed = adEventBody.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "invalid_ad_event" });
        return;
      }
      const { id, kind, page } = parsed.data;
      try {
        await repo.insertEvent({ bannerId: id.toLowerCase(), kind, page });
        res.status(204).end();
      } catch (err) {
        logger.error({ err, id }, "ad-events: insert failed");
        res.status(503).json({ error: "ad_events_unavailable" });
      }
    },
  );

  return router;
}

/** `from` (set by the frontend) when it is a site path of at most 300 chars. */
function fromPath(req: Request): string | undefined {
  const v = req.query.from;
  return typeof v === "string" && v.startsWith("/") && v.length <= MAX_PAGE ? v : undefined;
}

/**
 * GET /:id → look the banner up in public_ad_banners, record a click, 302 to its link URL
 * (http/https only). Unknown, expired or inactive banners, or any lookup failure, go to "/"
 * without recording anything.
 */
export function createAdRedirectRouter(repo: AdsRepo): IRouter {
  const router = Router();

  router.get("/:id", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const id = String(req.params.id ?? "");
    if (!UUID_RE.test(id)) {
      res.redirect(302, FALLBACK_LOCATION);
      return;
    }

    let banner: PublicBanner | null = null;
    try {
      banner = await repo.findBanner(id.toLowerCase());
    } catch (err) {
      logger.error({ err, id }, "ad: banner lookup failed");
    }
    if (!banner || !isHttpUrl(banner.linkUrl)) {
      if (banner) logger.warn({ id }, "ad: link url is not http(s)");
      res.redirect(302, FALLBACK_LOCATION);
      return;
    }

    try {
      await repo.insertEvent({ bannerId: banner.id, kind: "click", page: fromPath(req) });
    } catch (err) {
      logger.error({ err, id }, "ad: click insert failed");
    }

    res.redirect(302, new URL(banner.linkUrl).toString());
  });

  return router;
}

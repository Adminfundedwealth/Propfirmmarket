import express, { type Express } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import rateLimit from "express-rate-limit";
import router from "./routes";
import { renderSitemapXml } from "./routes/sitemap.js";
import { renderLlmsTxt } from "./lib/llmsTxt.js";
import { REPORT_CSV_PATH, feesCsv } from "../../propfirmmarket/src/lib/feesReport";
import { prerender } from "./lib/prerender.js";
import { logger } from "./lib/logger";
import { startCronJobs } from "./lib/cron.js";
import { createGoRouter, isGlobalRateLimitExempt } from "./routes/catalog";
import { catalogRepo } from "./lib/catalog-instance";
import { createAdRedirectRouter } from "./routes/ads";
import { adsRepo } from "./lib/ads-instance";
import { REPLACED_POSTS } from "../../propfirmmarket/src/lib/blogGuides";

const app: Express = express();
const publicDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../propfirmmarket/dist/public",
);

app.use(helmet({ contentSecurityPolicy: false }));

const allowedHostnames = new Set([
  "propfirmmarket.in",
  "terminal.propfirmmarket.in",
  "championships.propfirmmarket.in",
]);
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || process.env.NODE_ENV === "development") {
        cb(null, true);
        return;
      }
      try {
        const hostname = new URL(origin).hostname;
        if (
          allowedHostnames.has(hostname) ||
          hostname.endsWith(".replit.dev") ||
          hostname.endsWith(".replit.app")
        ) {
          cb(null, true);
          return;
        }
      } catch {}
      cb(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);

app.set("trust proxy", 1);

// Hantec Trader became RZR Funded in October 2026; keep its old profile link working.
app.get("/firm/hantec-trader-52", (_req, res) => res.redirect(301, "/firm/rzr-funded-52"));

// The first template posts were replaced by researched guides on the same topics.
app.get("/blog/:slug", (req, res, next) => {
  const slug = Object.hasOwn(REPLACED_POSTS, req.params.slug) ? REPLACED_POSTS[req.params.slug] : undefined;
  if (slug) res.redirect(301, `/blog/${slug}`);
  else next();
});

// One canonical host for Google: send www.propfirmmarket.in to the apex with a 301.
app.use((req, res, next) => {
  const host = req.hostname;
  if (host && host.startsWith("www.")) {
    res.redirect(301, `https://${host.slice(4)}${req.originalUrl}`);
    return;
  }
  next();
});

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later" },
    skip: (req) => isGlobalRateLimitExempt(req.path),
  }),
);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);
app.use("/go", createGoRouter(catalogRepo));
app.use("/ad", createAdRedirectRouter(adsRepo));
app.get("/sitemap.xml", async (_req, res) => {
  res.set("Content-Type", "application/xml");
  res.set("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.send(await renderSitemapXml());
});
app.get(REPORT_CSV_PATH, (_req, res) => {
  res.set("Content-Type", "text/csv; charset=utf-8");
  res.set("Content-Disposition", 'inline; filename="prop-firm-fees-india.csv"');
  res.set("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.send(feesCsv());
});
app.get("/llms.txt", (_req, res) => {
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.set("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.send(renderLlmsTxt());
});
app.use(express.static(publicDirectory, { index: false }));
app.use((req, res, next) => {
  if (
    (req.method !== "GET" && req.method !== "HEAD") ||
    req.path.startsWith("/api") ||
    !req.accepts("html")
  ) {
    next();
    return;
  }

  const indexPath = path.join(publicDirectory, "index.html");
  prerender(req.hostname, req.path, indexPath).then(
    (page) => {
      if (!page) {
        res.sendFile(indexPath);
        return;
      }
      res.status(page.status).type("html").send(page.html);
    },
    next,
  );
});

if (process.env.NODE_ENV !== "test") {
  startCronJobs();
}

export default app;

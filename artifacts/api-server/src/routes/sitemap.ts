import { Router, type IRouter } from "express";
import { db, isDbConfigured } from "@workspace/db";
import { blogsTable } from "@workspace/db/schema";
import { firms } from "../../../propfirmmarket/src/data/firms";
import { getFirmSlug } from "../../../propfirmmarket/src/lib/firmService";
import { guidePages } from "../../../propfirmmarket/src/lib/guidePages";
import { hindiPages } from "../../../propfirmmarket/src/lib/hindiPages";
import { toolPages } from "../../../propfirmmarket/src/lib/toolPages";
import { REPORT_PATH } from "../../../propfirmmarket/src/lib/feesReport";
import { blogGuides } from "../../../propfirmmarket/src/lib/blogGuides";
import { challengeService } from "../../../propfirmmarket/src/lib/challengeService";
import { logger } from "../lib/logger.js";

const router: IRouter = Router();

const SITE = "https://propfirmmarket.in";

export interface SitemapEntry {
  loc: string;
  lastmod: string;
  changefreq: string;
  priority: string;
}

const STATIC_PAGES = [
  { loc: "/", priority: "1.0", changefreq: "daily" },
  { loc: "/firms", priority: "0.9", changefreq: "daily" },
  { loc: "/challenges", priority: "0.9", changefreq: "daily" },
  { loc: "/cheapest-prop-firms", priority: "0.9", changefreq: "weekly" },
  { loc: "/best-prop-firms-india", priority: "0.9", changefreq: "weekly" },
  ...[...guidePages, ...hindiPages].map((p) => ({ loc: p.path, priority: p.path.startsWith("/compare/") ? "0.7" : "0.9", changefreq: "weekly" })),
  ...toolPages.map((p) => ({ loc: p.path, priority: "0.9", changefreq: "weekly" })),
  { loc: REPORT_PATH, priority: "0.8", changefreq: "monthly" },
  { loc: "/blog", priority: "0.8", changefreq: "daily" },
  { loc: "/reviews", priority: "0.5", changefreq: "monthly" },
  { loc: "/about", priority: "0.5", changefreq: "monthly" },
  { loc: "/advertise", priority: "0.4", changefreq: "monthly" },
  { loc: "/contact", priority: "0.4", changefreq: "yearly" },
  { loc: "/disclaimer", priority: "0.3", changefreq: "yearly" },
  { loc: "/privacy-policy", priority: "0.3", changefreq: "yearly" },
  { loc: "/terms", priority: "0.3", changefreq: "yearly" },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toW3CDate(date: Date | string | null | undefined): string {
  const d = date ? new Date(date) : new Date();
  return Number.isNaN(d.getTime())
    ? new Date().toISOString().split("T")[0]
    : d.toISOString().split("T")[0];
}

async function loadBlogs(): Promise<Array<{ slug: string; date: Date | string | null }>> {
  if (!isDbConfigured) return [];
  const rows = (await db
    .select({
      slug: blogsTable.slug,
      publishedAt: blogsTable.publishedAt,
      createdAt: blogsTable.createdAt,
    })
    .from(blogsTable)) as Array<{
    slug: string;
    publishedAt: Date | string | null;
    createdAt: Date | string | null;
  }>;
  return rows.map((b) => ({ slug: b.slug, date: b.publishedAt || b.createdAt }));
}

/** Every public, indexable URL path. Each source is isolated so one failure can't empty the sitemap. */
export async function getSitemapEntries(): Promise<SitemapEntry[]> {
  const today = toW3CDate(null);
  const entries: SitemapEntry[] = STATIC_PAGES.map((p) => ({ ...p, lastmod: today }));

  for (const guide of blogGuides) {
    entries.push({ loc: guide.path, lastmod: guide.checked, priority: "0.8", changefreq: "monthly" });
  }

  try {
    for (const firm of firms) {
      entries.push({ loc: `/firm/${getFirmSlug(firm)}`, lastmod: today, priority: "0.8", changefreq: "weekly" });
    }
  } catch (err) {
    logger.error({ err }, "sitemap: failed to list firms");
  }

  try {
    for (const challenge of await challengeService.list()) {
      entries.push({ loc: `/challenge/${challenge.slug}`, lastmod: today, priority: "0.7", changefreq: "weekly" });
    }
  } catch (err) {
    logger.error({ err }, "sitemap: failed to list challenges");
  }

  try {
    for (const blog of await loadBlogs()) {
      entries.push({ loc: `/blog/${blog.slug}`, lastmod: toW3CDate(blog.date), priority: "0.7", changefreq: "weekly" });
    }
  } catch (err) {
    logger.error({ err }, "sitemap: failed to list blogs");
  }

  const seen = new Set<string>();
  return entries.filter((e) => (seen.has(e.loc) ? false : (seen.add(e.loc), true)));
}

export async function renderSitemapXml(): Promise<string> {
  const entries = await getSitemapEntries();
  const urls = entries
    .map(
      (e) => `  <url>
    <loc>${escapeXml(SITE + e.loc)}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
}

router.get("/sitemap.xml", async (_req, res) => {
  const xml = await renderSitemapXml();
  res.set("Content-Type", "application/xml");
  res.set("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.send(xml);
});

export default router;

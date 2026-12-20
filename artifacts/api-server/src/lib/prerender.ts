/**
 * Server-side prerendering for public pages.
 *
 * The frontend is a client-rendered SPA, so the HTML shell has no content or links for crawlers.
 * For each public route this fills the shell with the page's real metadata (title, description,
 * canonical, Open Graph, JSON-LD) and a semantic HTML version of its content inside #root.
 * React's createRoot replaces #root on load, so visitors still get the normal app.
 */
import { readFile } from "node:fs/promises";
import { db, isDbConfigured } from "@workspace/db";
import { blogsTable } from "@workspace/db/schema";
import { desc, eq } from "drizzle-orm";
import { firms, type Firm } from "../../../propfirmmarket/src/data/firms";
import { findFirmBySlug, getFirmPath } from "../../../propfirmmarket/src/lib/firmService";
import { getIndianFirmProfile } from "../../../propfirmmarket/src/data/indianFirmProfiles";
import { getFirmSeo } from "../../../propfirmmarket/src/lib/firmSeo";
import { challengeService, getChallengeDescription, type PublicChallenge } from "../../../propfirmmarket/src/lib/challengeService";
import {
  FX_DATE,
  LOSS_TYPE_LABELS,
  STEP_LABELS,
  buildFirmFaq,
  faqJsonLd,
  formatAccountSize,
  formatMoney,
  formatTargets,
  formatVerified,
  getProgramsByFirmId,
  getVerifiedFirmIds,
  programRuleFacts,
  toRows,
  type ChallengeProgram,
} from "../../../propfirmmarket/src/lib/challengeData";
import {
  CHEAPEST_COLUMNS,
  CHEAPEST_DESCRIPTION,
  CHEAPEST_H1,
  CHEAPEST_PATH,
  CHEAPEST_TITLE,
  buildCheapestPage,
  rowFirm,
  type CheapestSection,
} from "../../../propfirmmarket/src/lib/cheapestPage";
import {
  INDIA_COLUMNS,
  INDIA_DESCRIPTION,
  INDIA_H1,
  INDIA_MORE_LINKS,
  INDIA_PATH,
  INDIA_TITLE,
  buildIndiaPage,
} from "../../../propfirmmarket/src/lib/indiaPage";
import { GUIDE_AUTHOR, blogGuides, getBlogGuide, guideArticleJsonLd, type BlogGuide } from "../../../propfirmmarket/src/lib/blogGuides";
import {
  STOCK_MARKET_PATH,
  buildFirmReview,
  getGuidePage,
  getIntlComparisonLinks,
  type GuideCell,
  type GuidePage,
  type GuideSection,
} from "../../../propfirmmarket/src/lib/guidePages";
import { getHindiPage, hreflangLinks } from "../../../propfirmmarket/src/lib/hindiPages";
import { buildFuturesFaq, buildFuturesSections, getFuturesProgramsByFirmId } from "../../../propfirmmarket/src/lib/futuresData";
import { FINDER_PATH, POSITION_PATH, getToolPage, type ToolPage } from "../../../propfirmmarket/src/lib/toolPages";
import { REPORT_CSV_PATH, REPORT_PATH, buildFeesReport } from "../../../propfirmmarket/src/lib/feesReport";
import { directorySummary, getAboutPage, siteSummary } from "../../../propfirmmarket/src/lib/siteFacts";
import { RBI_ALERT_LIST_URL, getRbiWarning } from "../../../propfirmmarket/src/lib/rbiAlert";
import { BLOG_INTRO, BLOG_START_LINKS, BLOG_TITLE, FIRM_CHECKLIST, TRUST_CHECKS, getFeatureLabels, getFirmAboutParagraphs, hasCheckedData } from "../../../propfirmmarket/src/lib/firmContent";
import {
  AD_PRODUCTS,
  INFO_PAGES,
  INFO_PAGE_LINKS,
  PARTNER_EMAIL,
  RATE_PLACEHOLDER,
  SUPPORT_EMAIL,
  parseInline,
  type InfoPage,
} from "../../../propfirmmarket/src/lib/sitePages";
import { logger } from "./logger.js";

const SITE = "https://propfirmmarket.in";
const DEFAULT_IMAGE = `${SITE}/opengraph.jpg`;

/** Hosts that serve the main public site. Other hosts (terminal, championships) get the plain shell. */
const MAIN_SITE_HOSTS = new Set(["propfirmmarket.in", "www.propfirmmarket.in", "localhost", "127.0.0.1"]);

/** Paths the SPA handles itself that should not be prerendered or 404'd. */
const PASSTHROUGH_PATHS = new Set(["/seo-dashboard", "/terminal"]);

interface PageData {
  status: number;
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  /** Page language; English when unset. */
  lang?: string;
  jsonLd?: object[];
  body: string;
}

export interface PrerenderResult {
  status: number;
  html: string;
}

// ---------- helpers ----------

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const TYPE_LABELS: Record<Firm["ctype"], string> = {
  "1step": "1-Step",
  "2step": "2-Step",
  instant: "Instant",
  "24h": "24-Hour",
};

const MARKET_LABELS: Record<Firm["market"], string> = {
  forex: "Forex",
  futures: "Futures",
  crypto: "Crypto",
  india: "Indian market",
};

function link(href: string, text: string): string {
  return `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>`;
}

function facts(rows: Array<[string, string | number | null | undefined]>): string {
  const items = rows
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`)
    .join("");
  return `<dl>${items}</dl>`;
}

function bullets(items: string[]): string {
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function nav(): string {
  // One scrollable line: its height cannot change when the web font loads, so the page below does not shift.
  return `<nav aria-label="Main" style="white-space:nowrap;overflow-x:auto">${[
    link("/", "Home"),
    link("/firms", "Prop firms"),
    link("/challenges", "Challenges"),
    link(INDIA_PATH, "Best in India"),
    link(STOCK_MARKET_PATH, "Indian stock market"),
    link(CHEAPEST_PATH, "Cheapest"),
    link("/one-step-prop-firms", "One-step firms"),
    link("/futures-prop-firms", "Futures firms"),
    link(FINDER_PATH, "Firm finder"),
    link(POSITION_PATH, "Position size calculator"),
    link("/blog", "Guides"),
    link("/reviews", "Reviews policy"),
  ].join(" · ")}</nav>`;
}

/** Site-wide footer links (about, contact, advertise, legal) so crawlers reach them from every page. */
function footerNav(): string {
  return `<nav aria-label="Site information">${[
    ...INFO_PAGE_LINKS.map((key) => link(INFO_PAGES[key].path, INFO_PAGES[key].label)),
    link("/privacy-policy#cookies", "Cookie settings"),
  ].join(" · ")}</nav>`;
}

function organization(): object {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "PropFirmMarket",
    url: SITE,
    logo: `${SITE}/favicon.png`,
    email: SUPPORT_EMAIL,
    contactPoint: [
      { "@type": "ContactPoint", contactType: "customer support", email: SUPPORT_EMAIL },
      { "@type": "ContactPoint", contactType: "sales", email: PARTNER_EMAIL },
    ],
  };
}

/** Escapes a content string and turns its `[label](href)` links into anchors. */
function inlineHtml(value: string): string {
  return parseInline(value)
    .map((part) => ("href" in part ? link(part.href, part.text) : escapeHtml(part.text)))
    .join("");
}

function breadcrumb(items: Array<[string, string]>): object {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: SITE + path,
    })),
  };
}

/** Minimal, escape-first markdown → HTML for blog bodies (headings, lists, paragraphs, bold, links). */
export function markdownToSafeHtml(md: string): string {
  const inline = (text: string) =>
    escapeHtml(text)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((\/[^)\s]*|https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');

  const out: string[] = [];
  let list: string[] = [];
  const flushList = () => {
    if (list.length) out.push(`<ul>${list.map((li) => `<li>${inline(li)}</li>`).join("")}</ul>`);
    list = [];
  };

  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    const item = line.match(/^[-*]\s+(.*)$/) ?? line.match(/^\d+\.\s+(.*)$/);
    if (item) {
      list.push(item[1]);
      continue;
    }
    flushList();
    if (!line) continue;
    if (heading) {
      // The page already has its own h1, so body headings start at h2.
      const level = Math.min(Math.max(heading[1].length, 2), 4);
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    } else {
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  flushList();
  return out.join("\n");
}

// ---------- data access ----------

interface BlogSummary {
  title: string;
  slug: string;
  metaDescription: string;
  publishedAt: Date | string | null;
}

interface BlogFull extends BlogSummary {
  content: string;
  category: string;
}

/** The guides kept in code first, then any posts in the database. */
async function listBlogs(): Promise<BlogSummary[]> {
  const guides: BlogSummary[] = blogGuides.map((g) => ({ title: g.title, slug: g.slug, metaDescription: g.description, publishedAt: g.published }));
  try {
    if (!isDbConfigured) return guides;
    const posts = (await db
      .select({
        title: blogsTable.title,
        slug: blogsTable.slug,
        metaDescription: blogsTable.metaDescription,
        publishedAt: blogsTable.publishedAt,
      })
      .from(blogsTable)
      .orderBy(desc(blogsTable.publishedAt))
      .limit(50)) as BlogSummary[];
    return [...guides, ...posts.filter((p) => !getBlogGuide(p.slug))];
  } catch (err) {
    logger.error({ err }, "prerender: failed to list blogs");
    return guides;
  }
}

async function getBlog(slug: string): Promise<BlogFull | null> {
  try {
    if (isDbConfigured) {
      const [row] = (await db.select().from(blogsTable).where(eq(blogsTable.slug, slug)).limit(1)) as BlogFull[];
      if (row) return row;
    }
  } catch (err) {
    logger.error({ err }, "prerender: failed to load blog");
  }
  return null;
}

function formatDate(value: Date | string | null): string {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().split("T")[0];
}

// ---------- page builders ----------

function challengeTitle(c: PublicChallenge): string {
  return `${c.firmName} ${TYPE_LABELS[c.challengeType]}`;
}

function challengeListItems(challenges: PublicChallenge[]): string {
  return `<ul>${challenges
    .map(
      (c) =>
        `<li>${link(`/challenge/${c.slug}`, `${challengeTitle(c)} challenge rules`)} – from $${escapeHtml(
          c.firmListedPrice.usd,
        )}, max drawdown ${escapeHtml(c.maximumDrawdownPercent)}%, profit split ${escapeHtml(c.profitSplitPercent)}%</li>`,
    )
    .join("")}</ul>`;
}

function firmListItems(list: Firm[]): string {
  return `<ul>${list
    .map(
      (f) =>
        `<li>${link(getFirmPath(f), f.name)} – ${escapeHtml(MARKET_LABELS[f.market])}, ${escapeHtml(
          TYPE_LABELS[f.ctype],
        )} challenge ${priceText(f)}, ${escapeHtml(f.split)}% profit split</li>`,
    )
    .join("")}</ul>`;
}

function priceText(f: Firm): string {
  return f.price === 0 ? "with no challenge fee" : escapeHtml(`from $${f.price} (₹${f.inrPrice})`);
}

function blogListItems(blogs: BlogSummary[]): string {
  return `<ul>${blogs
    .map((b) => `<li>${link(`/blog/${b.slug}`, b.title)} – ${escapeHtml(b.metaDescription)}</li>`)
    .join("")}</ul>`;
}

async function homePage(): Promise<PageData> {
  const blogs = (await listBlogs()).slice(0, 6);
  const challenges = await challengeService.list();
  return {
    status: 200,
    path: "/",
    title: "Compare Prop Firms in India: ₹ Fees, Rules & UPI | PropFirmMarket",
    description:
      "Compare prop firms by challenge fee in rupees, loss limits, profit split and UPI payment. Every rule is read on the firm's site, with the date we checked it.",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        "@id": `${SITE}/#organization`,
        name: "PropFirmMarket",
        url: `${SITE}/`,
        logo: `${SITE}/logo.png`,
        email: "support@propfirmmarket.in",
      },
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${SITE}/#website`,
        name: "PropFirmMarket",
        url: `${SITE}/`,
        inLanguage: "en-IN",
        description: "Prop firm directory with challenge fees in rupees and rules checked on each firm's own website.",
        publisher: { "@id": `${SITE}/#organization` },
      },
    ],
    body: `<h1>PropFirmMarket – Prop Firm Directory, Challenges &amp; Trading Guides</h1>
<p>Compare ${firms.length} listed prop trading firms and ${challenges.length} challenge rule profiles: prices in USD and INR, profit targets, drawdown limits, profit splits, payout timing and platforms. Confirm current terms with each firm before you buy.</p>
<p>${escapeHtml(siteSummary())}</p>
<section><h2>Listed prop firms</h2>${firmListItems(firms.slice(0, 30))}<p>${link("/firms", `See all ${firms.length} prop firms`)}</p></section>
<section><h2>Challenge rule profiles</h2>${challengeListItems(challenges.slice(0, 12))}<p>${link("/challenges", "Browse all challenge rules")} · ${link(CHEAPEST_PATH, "Cheapest prop firms")} · ${link(INDIA_PATH, "Best prop firms in India")}</p></section>
${blogs.length ? `<section><h2>Latest trading guides</h2>${blogListItems(blogs)}<p>${link("/blog", "Read all guides")}</p></section>` : ""}`,
  };
}

function firmsPage(): PageData {
  return {
    status: 200,
    path: "/firms",
    title: "Prop Trading Firm Directory | PropFirmMarket",
    description:
      "Browse the PropFirmMarket firm directory. Search and filter listed firms by market, challenge type, platform and price.",
    jsonLd: [breadcrumb([["Home", "/"], ["Prop firms", "/firms"]])],
    body: `<h1>Prop Trading Firm Directory</h1>
<p>${firms.length} listed prop firms with market, challenge type, listed price and profit split. ${escapeHtml(directorySummary())}</p>
${firmListItems(firms)}`,
  };
}

// ---------- per-account-size challenge data ----------

function sizeTable(programs?: ChallengeProgram[], withFirm = false): string {
  const rows = toRows(programs).sort((a, b) => a.priceInr - b.priceInr);
  if (!rows.length) return "";
  const firmNames = new Map(firms.map((f) => [f.id, f]));
  const body = rows
    .map((r) => {
      const p = r.program;
      const firm = firmNames.get(p.firmId);
      const name = withFirm && firm ? `${link(getFirmPath(firm), firm.name)} ` : "";
      return `<tr><th scope="row">${name}${escapeHtml(p.program)}</th><td>${escapeHtml(formatAccountSize(r.size.accountSize, p.accountCurrency))}</td><td>${escapeHtml(STEP_LABELS[p.stepType])}</td><td>${escapeHtml(formatTargets(p))}</td><td>${p.dailyLossPct === null ? "None" : `${p.dailyLossPct}%`}</td><td>${p.maxLossPct === null ? "-" : `${p.maxLossPct}%`}${p.maxLossType ? ` ${escapeHtml(LOSS_TYPE_LABELS[p.maxLossType])}` : ""}</td><td>${r.ptDdRatio ?? "-"}</td><td>${p.profitSplitPct === null ? "-" : `${p.profitSplitPct}%`}</td><td>${escapeHtml(formatMoney(r.size.price, p.priceCurrency))}${p.priceCurrency !== "INR" ? ` (about ${escapeHtml(formatMoney(r.priceInr, "INR"))})` : ""}</td><td>${r.feePctOfAccount}%</td><td>${escapeHtml(formatVerified(p.verifiedAt))}</td></tr>`;
    })
    .join("");
  return `<table><thead><tr><th>Program</th><th>Account</th><th>Steps</th><th>Target</th><th>Daily loss</th><th>Max loss</th><th>PT:DD</th><th>Split</th><th>Fee</th><th>Fee % of account</th><th>Checked</th></tr></thead><tbody>${body}</tbody></table>
<p>Fees are list prices before discount codes. Rupee amounts use ECB reference rates from ${escapeHtml(formatVerified(FX_DATE))}.</p>`;
}

function firmVerifiedSections(firmName: string, programs: ChallengeProgram[]): string {
  if (!programs.length) return "";
  const rules = programs
    .map(
      (p) => `<h3>${escapeHtml(p.program)} (${escapeHtml(STEP_LABELS[p.stepType])})</h3>
<p>Checked ${escapeHtml(formatVerified(p.verifiedAt))} against <a href="${escapeHtml(p.sourceUrl)}" rel="nofollow noopener">${escapeHtml(firmName)}'s official page</a>.</p>
${facts(programRuleFacts(p))}
${(p.notes ?? []).map((n) => `<p>${escapeHtml(n)}</p>`).join("\n")}`,
    )
    .join("\n");
  const faq = buildFirmFaq(firmName, programs);
  const compare = getIntlComparisonLinks(programs[0].firmId);
  return `<h2>${escapeHtml(firmName)} challenges and account sizes</h2>
${sizeTable(programs)}
${compare.length ? `<p>${compare.map((l) => link(l.href, `${l.label}: fees and rules side by side`)).join(" · ")}</p>` : ""}
<h2>${escapeHtml(firmName)} rules by program</h2>
${rules}
<h2>${escapeHtml(firmName)} FAQ</h2>
<dl>${faq.map((f) => `<dt>${escapeHtml(f.q)}</dt><dd>${escapeHtml(f.a)}</dd>`).join("")}</dl>`;
}

async function firmPage(slug: string): Promise<PageData | null> {
  const firm = findFirmBySlug(slug);
  if (!firm) return null;
  const challenges = await challengeService.listByFirmId(firm.id);
  const path = getFirmPath(firm);
  const programs = getProgramsByFirmId(firm.id);
  const futures = programs.length ? [] : getFuturesProgramsByFirmId(firm.id);
  const faq = programs.length ? buildFirmFaq(firm.name, programs) : buildFuturesFaq(firm.name, futures);
  const rbiWarning = getRbiWarning(firm);
  const checked = hasCheckedData(firm.id);
  const seo = getFirmSeo(firm);
  const review = buildFirmReview(firm);
  return {
    status: 200,
    path,
    title: seo.title,
    description: seo.description,
    jsonLd: [
      breadcrumb([["Home", "/"], ["Prop firms", "/firms"], [firm.name, path]]),
      ...(faq.length ? [faqJsonLd(faq)] : []),
    ],
    body: `<h1>${escapeHtml(seo.heading)}</h1>
<p>${escapeHtml(seo.description)}</p>
${rbiWarning ? `<p>${escapeHtml(rbiWarning)} ${link(RBI_ALERT_LIST_URL, "See the RBI Alert List")} · ${link(INDIA_PATH, "Prop firms and Indian law")}</p>` : ""}
${
  review.length
    ? review.map(guideSection).join("\n")
    : `<h2>About ${escapeHtml(firm.name)}</h2>
${paragraphs(getFirmAboutParagraphs(firm))}`
}
<h2>Overview</h2>
${facts([
  ["Market", checked ? null : MARKET_LABELS[firm.market]],
  ["Challenge type", checked ? null : TYPE_LABELS[firm.ctype]],
  ["Listed price", checked ? null : firm.price === 0 ? "No challenge fee" : `$${firm.price} (₹${firm.inrPrice})`],
  ["Profit split", checked ? null : `${firm.split}%`],
  ["Maximum account", firm.maxAccount],
  ["Maximum allocation", firm.maxAllocation],
  ["Payout interval", !checked && firm.payoutDays ? `${firm.payoutDays} days` : null],
  ["Founded", getIndianFirmProfile(firm.id)?.registered ?? (firm.founded || null)],
  ["Platforms", checked ? null : firm.platforms.join(", ")],
  ["Payment methods", firm.payment.map((p) => p.toUpperCase()).join(", ")],
  ["Free demo", firm.freeDemo ? "Yes" : "No"],
])}
${!checked && firm.tags.length ? `<p>Listed attributes: ${escapeHtml(firm.tags.join(", "))}</p>` : ""}
${!checked && getFeatureLabels(firm).length ? `<p>Listed features: ${escapeHtml(getFeatureLabels(firm).join(", "))}</p>` : ""}
${firmVerifiedSections(firm.name, programs)}
${futures.length ? `<h2>${escapeHtml(firm.name)} futures accounts and fees</h2>\n${buildFuturesSections(firm.name, futures).map(guideSection).join("\n")}\n<h2>${escapeHtml(firm.name)} FAQ</h2>\n<dl>${faq.map((f) => `<dt>${escapeHtml(f.q)}</dt><dd>${escapeHtml(f.a)}</dd>`).join("")}</dl>` : ""}
<h2>Program notes</h2>
<p>${escapeHtml(firm.scalingPlan || "No scaling plan is listed.")}</p>
<h2>Before you buy from ${escapeHtml(firm.name)}</h2>
${bullets(FIRM_CHECKLIST)}
<h2>Reviews &amp; trust status</h2>
<p>No verified user reviews are currently available in the public repository for this firm. ${link("/reviews", "Read the review policy")}.</p>
${challenges.length && !futures.length ? `<h2>${escapeHtml(firm.name)} challenge rules</h2>${challengeListItems(challenges)}` : ""}
<p>${link(INDIA_PATH, "Best prop firms in India")} · ${link(CHEAPEST_PATH, "Cheapest prop firms")} · ${link("/firms", "Back to all prop firms")}</p>`,
  };
}

async function challengesPage(): Promise<PageData> {
  const challenges = await challengeService.list();
  return {
    status: 200,
    path: "/challenges",
    title: "Prop Firm Challenges: Prices, Sizes & Rules | PropFirmMarket",
    description:
      "Compare prop firm challenges by account size: fees in ₹ and $, profit targets, daily and max loss, PT:DD ratio and splits, checked against official sites.",
    jsonLd: [breadcrumb([["Home", "/"], ["Challenges", "/challenges"]])],
    body: `<h1>Prop firm challenges compared</h1>
<h2>Every account size, fee and rule</h2>
<p>${toRows().length} account sizes from ${getVerifiedFirmIds().length} firms, each read from the firm's own website. PT:DD is the phase-1 profit target divided by the maximum loss; lower is easier. On a budget? See the ${link(CHEAPEST_PATH, "cheapest prop firms")}. Trading from India? See the ${link(INDIA_PATH, "best prop firms in India")}.</p>
${sizeTable(undefined, true)}
<h2>Rule profiles for all listed firms</h2>
<p>${challenges.length} headline rule profiles, one per listed firm.</p>
${challengeListItems(challenges)}`,
  };
}

const paragraphs = (items: string[]) => items.map((text) => `<p>${escapeHtml(text)}</p>`).join("\n");
const faqList = (faq: Array<{ q: string; a: string }>) =>
  `<dl>${faq.map((f) => `<dt>${escapeHtml(f.q)}</dt><dd>${escapeHtml(f.a)}</dd>`).join("")}</dl>`;

function feeSection(section: CheapestSection): string {
  const head = CHEAPEST_COLUMNS.map((c) => `<th scope="col">${escapeHtml(c.label)}</th>`).join("");
  const rows = section.rows
    .map((row) => {
      const firm = rowFirm(row);
      const name = firm ? `${link(getFirmPath(firm), firm.name)} ` : "";
      const cells = CHEAPEST_COLUMNS.map((c) => `<td>${escapeHtml(c.get(row))}</td>`).join("");
      return `<tr><th scope="row">${name}${escapeHtml(row.program.program)}</th>${cells}<td>${escapeHtml(formatVerified(row.program.verifiedAt))}</td></tr>`;
    })
    .join("");
  return `<section id="${section.id}"><h2>${escapeHtml(section.heading)}</h2><p>${escapeHtml(section.intro)}</p>
<table><thead><tr><th scope="col">Firm / program</th>${head}<th scope="col">Checked</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}

function guideCell(cell: GuideCell): string {
  const text = cell.href ? guideLink(cell.href, cell.text) : escapeHtml(cell.text);
  return `${text}${cell.small ? ` (${escapeHtml(cell.small)})` : ""}`;
}

/** Links to firms' own sites are sources, not endorsements, so they carry nofollow. */
function guideLink(href: string, text: string): string {
  return href.startsWith("/") ? link(href, text) : `<a href="${escapeHtml(href)}" rel="nofollow noopener">${escapeHtml(text)}</a>`;
}

function guideSection(s: GuideSection): string {
  const table = s.table
    ? `<table><thead><tr>${s.table.columns.map((c) => (c ? `<th scope="col">${escapeHtml(c)}</th>` : "<td></td>")).join("")}</tr></thead><tbody>${s.table.rows
        .map((row) => `<tr>${row.map((c, i) => (i === 0 ? `<th scope="row">${guideCell(c)}</th>` : `<td>${guideCell(c)}</td>`)).join("")}</tr>`)
        .join("")}</tbody></table>${s.table.note ? `<p>${escapeHtml(s.table.note)}</p>` : ""}`
    : "";
  return `<section id="${escapeHtml(s.id)}"><h2>${escapeHtml(s.heading)}</h2>
${paragraphs(s.paragraphs ?? [])}${table}${s.items ? bullets(s.items) : ""}${
    s.sources ? `<p>${s.sources.map((l) => guideLink(l.href, l.label)).join(" · ")}</p>` : ""
  }</section>`;
}

function reportPage(): PageData {
  const page = buildFeesReport();
  const base = guidePage(page);
  return {
    ...base,
    jsonLd: [
      breadcrumb([["Home", "/"], [page.label, page.path]]),
      {
        "@context": "https://schema.org",
        "@type": "Dataset",
        name: page.h1,
        description: page.description,
        url: SITE + page.path,
        isAccessibleForFree: true,
        license: "https://creativecommons.org/licenses/by/4.0/",
        creator: { "@type": "Organization", name: "PropFirmMarket", url: SITE },
        spatialCoverage: "India",
        variableMeasured: ["Challenge fee", "Account size", "Profit target", "Daily loss limit", "Maximum loss limit", "Profit split"],
        distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: SITE + REPORT_CSV_PATH }],
      },
      faqJsonLd(page.faq),
    ],
  };
}

function toolPage(page: ToolPage): PageData {
  const base = guidePage(page);
  return {
    ...base,
    jsonLd: [
      breadcrumb([["Home", "/"], [page.label, page.path]]),
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: page.h1,
        url: SITE + page.path,
        description: page.description,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      },
      faqJsonLd(page.faq),
    ],
  };
}

function guidePage(page: GuidePage): PageData {
  return {
    status: 200,
    path: page.path,
    title: page.title,
    description: page.description,
    lang: page.lang,
    jsonLd: [breadcrumb([[page.lang === "hi" ? "होम" : "Home", "/"], [page.lang === "hi" ? "फर्में" : "Firms", "/firms"], [page.label, page.path]]), faqJsonLd(page.faq)],
    body: `<h1>${escapeHtml(page.h1)}</h1>
${paragraphs(page.intro)}
${page.sections.map(guideSection).join("\n")}
<h2>${escapeHtml(page.faqHeading)}</h2>
${faqList(page.faq)}
<p>${page.links.map((l) => link(l.href, l.label)).join(" · ")}</p>`,
  };
}

function indiaPage(): PageData {
  const c = buildIndiaPage();
  const firmRows = (c?.firmTable.rows ?? [])
    .map((row) => {
      const cells = INDIA_COLUMNS.map((col) => `<td>${escapeHtml(col.get(row))}</td>`).join("");
      return `<tr><th scope="row">${link(getFirmPath(row.firm), row.firm.name)}</th>${cells}</tr>`;
    })
    .join("");
  return {
    status: 200,
    path: INDIA_PATH,
    title: INDIA_TITLE,
    description: INDIA_DESCRIPTION,
    jsonLd: [
      breadcrumb([["Home", "/"], ["Firms", "/firms"], ["Best prop firms in India", INDIA_PATH]]),
      ...(c ? [faqJsonLd(c.faq)] : []),
    ],
    body: `<h1>${escapeHtml(INDIA_H1)}</h1>
${
  c
    ? `${paragraphs(c.intro)}
<h2>${escapeHtml(c.firmTable.heading)}</h2><p>${escapeHtml(c.firmTable.intro)}</p>
<table><thead><tr><th scope="col">Firm</th>${INDIA_COLUMNS.map((col) => `<th scope="col">${escapeHtml(col.label)}</th>`).join("")}</tr></thead><tbody>${firmRows}</tbody></table>
<p>${escapeHtml(c.firmTable.note)}</p>
<h2>${escapeHtml(c.picks.heading)}</h2><p>${escapeHtml(c.picks.intro)}</p>
${bullets(c.picks.items)}
${feeSection(c.budget)}
<h2>${escapeHtml(c.law.heading)}</h2>
${paragraphs(c.law.paragraphs)}
<p>Sources: ${c.law.sources.map((s) => link(s.href, s.label)).join(" · ")}</p>
${c.indian ? `<h2>${escapeHtml(c.indian.heading)}</h2><p>${escapeHtml(c.indian.intro)}</p>
<ul>${c.indian.firms.map((f) => `<li>${link(getFirmPath(f), f.name)}</li>`).join("")}</ul>` : ""}
<h2>${escapeHtml(c.checklist.heading)}</h2>
${bullets(c.checklist.items)}
<h2>Prop firms in India FAQ</h2>
${faqList(c.faq)}`
    : ""
}
<p>${INDIA_MORE_LINKS.map((l) => link(l.href, l.label)).join(" · ")}</p>`,
  };
}

function cheapestPage(): PageData {
  const content = buildCheapestPage();
  const sections = (content?.sections ?? []).map(feeSection);
  return {
    status: 200,
    path: CHEAPEST_PATH,
    title: CHEAPEST_TITLE,
    description: CHEAPEST_DESCRIPTION,
    jsonLd: [
      breadcrumb([["Home", "/"], ["Challenges", "/challenges"], ["Cheapest prop firms", CHEAPEST_PATH]]),
      ...(content ? [faqJsonLd(content.faq)] : []),
    ],
    body: `<h1>${escapeHtml(CHEAPEST_H1)}</h1>
${
  content
    ? `${paragraphs(content.intro)}
${sections.join("\n")}
<p>${escapeHtml(content.tableNote)}</p>
<h2>${escapeHtml(content.hidden.heading)}</h2>
${bullets(content.hidden.items)}
<h2>Cheapest prop firm FAQ</h2>
${faqList(content.faq)}`
    : ""
}
<p>${link("/challenges", "Filter and compare every account size")} · ${link(INDIA_PATH, "Best prop firms in India")}</p>`,
  };
}

async function challengePage(slug: string): Promise<PageData | null> {
  const c = await challengeService.getBySlug(slug);
  if (!c) return null;
  const name = challengeTitle(c);
  const path = `/challenge/${c.slug}`;
  const target = c.profitTarget.kind === "phased" ? c.profitTarget.percentages.map((p) => `${p}%`).join(" / ") : "None";
  const daily = c.dailyDrawdown.kind === "percent" ? `${c.dailyDrawdown.value}%` : "None";
  return {
    status: 200,
    path,
    title: `${name} rules | PropFirmMarket`,
    description: getChallengeDescription(c),
    jsonLd: [breadcrumb([["Home", "/"], ["Challenges", "/challenges"], [name, path]])],
    body: `<h1>${escapeHtml(name)} challenge rules</h1>
${facts([
  ["Firm", c.firmName],
  ["Challenge type", TYPE_LABELS[c.challengeType]],
  ["Listed price", `$${c.firmListedPrice.usd} (₹${c.firmListedPrice.inr})`],
  ["Profit target", target],
  ["Maximum drawdown", `${c.maximumDrawdownPercent}%`],
  ["Daily drawdown", daily],
  ["Profit split", `${c.profitSplitPercent}%`],
  ["Payout interval", `${c.payoutIntervalDays} days`],
  ["Leverage", c.leverage],
  ["Minimum trading days", c.minimumTradingDays],
  ["Maximum trading days", c.maximumTradingDays],
  ["Platforms", c.platforms.join(", ")],
  ["News trading", c.rules.newsTradingAllowed ? "Allowed" : "Not allowed"],
  ["Weekend holding", c.rules.weekendHoldingAllowed ? "Allowed" : "Not allowed"],
  ["Refundable fee", c.rules.refundable ? "Yes" : "No"],
])}
<p>${link(c.firmProfilePath, `${c.firmName} firm profile`)} · ${link("/challenges", "All challenge rules")}</p>`,
  };
}

async function blogListPage(): Promise<PageData> {
  const blogs = await listBlogs();
  return {
    status: 200,
    path: "/blog",
    title: "Prop Trading Guides & News | PropFirmMarket",
    description:
      "Read published prop trading guides, firm comparison notes, and practical funding strategy articles on PropFirmMarket.",
    jsonLd: [breadcrumb([["Home", "/"], ["Guides", "/blog"]])],
    body: `<h1>${escapeHtml(BLOG_TITLE)}</h1>
${BLOG_INTRO.map((text) => `<p>${escapeHtml(text)}</p>`).join("\n")}
<h2>Start here</h2>
<ul>${BLOG_START_LINKS.map((item) => `<li>${link(item.href, item.label)}: ${escapeHtml(item.text)}</li>`).join("")}</ul>
<h2>Latest guides</h2>
${blogListItems(blogs)}`,
  };
}

function blogGuidePage(guide: BlogGuide): PageData {
  return {
    status: 200,
    path: guide.path,
    title: `${guide.seoTitle} | PropFirmMarket`,
    description: guide.description,
    jsonLd: [breadcrumb([["Home", "/"], ["Guides", "/blog"], [guide.title, guide.path]]), { ...guideArticleJsonLd(guide), image: DEFAULT_IMAGE }, faqJsonLd(guide.faq)],
    body: `<article><h1>${escapeHtml(guide.title)}</h1>
<p>By ${link("/about", GUIDE_AUTHOR)} · Last checked <time datetime="${guide.checked}">${escapeHtml(formatVerified(guide.checked))}</time> · ${guide.readTime} min read</p>
${paragraphs(guide.intro)}
${guide.disclosure ? `<p>${escapeHtml(guide.disclosure)}</p>` : ""}
${guide.sections.map(guideSection).join("\n")}
<h2>Common questions</h2>
${faqList(guide.faq)}</article>
<p>${guide.links.map((l) => link(l.href, l.label)).join(" · ")}</p>
<p>${link("/blog", "All guides")}</p>`,
  };
}

async function blogPostPage(slug: string): Promise<PageData | null> {
  const guide = getBlogGuide(slug);
  if (guide) return blogGuidePage(guide);
  const blog = await getBlog(slug);
  if (!blog) return null;
  const path = `/blog/${blog.slug}`;
  const published = formatDate(blog.publishedAt);
  return {
    status: 200,
    path,
    title: `${blog.title} | PropFirmMarket`,
    description: blog.metaDescription,
    jsonLd: [
      breadcrumb([["Home", "/"], ["Guides", "/blog"], [blog.title, path]]),
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: blog.title,
        description: blog.metaDescription,
        ...(published ? { datePublished: published } : {}),
        mainEntityOfPage: SITE + path,
        image: DEFAULT_IMAGE,
        publisher: { "@type": "Organization", name: "PropFirmMarket", logo: { "@type": "ImageObject", url: `${SITE}/favicon.png` } },
      },
    ],
    // Body markdown carries its own "# Title" heading; drop it since the page renders the h1.
    body: `<article><h1>${escapeHtml(blog.title)}</h1>${published ? `<p><time datetime="${published}">${published}</time></p>` : ""}
${markdownToSafeHtml(blog.content.replace(/^\s*#\s+.*\n/, ""))}</article>
<p>${link("/blog", "All guides")}</p>`,
  };
}

function reviewsPage(): PageData {
  return {
    status: 200,
    path: "/reviews",
    title: "Reviews & Trust Policy | PropFirmMarket",
    description: "Review and trust data status for PropFirmMarket's public firm directory.",
    body: `<h1>Reviews and trust policy</h1>
<p>No verified user reviews, review submissions, or authoritative firm trust assessments are available in the current public site.</p>
<h2>Current data status</h2>
<p>PropFirmMarket does not currently operate an authenticated review-submission or moderation system. Firm ratings, review counts, payout reports, and scam classifications are not published as verified evidence.</p>
<p>Public firm profile details are informational. Confirm current rules, prices, and terms directly with each firm before making a decision.</p>
<h2>How to check a prop firm yourself</h2>
${bullets(TRUST_CHECKS)}
<p>${link("/firms", "Browse firm profiles")} · ${link("/challenges", "Browse challenge profiles")}</p>`,
  };
}

function comparePage(): PageData {
  return {
    status: 200,
    path: "/compare",
    title: "Challenge Comparison | PropFirmMarket",
    description: "Compare selected PropFirmMarket challenge rule profiles side by side: price, profit target, drawdown and profit split.",
    noIndex: true,
    body: `<h1>Challenge Comparison</h1><p>${link("/challenges", "Choose challenges to compare")}</p>`,
  };
}

function rateCardTable(): string {
  const rows = AD_PRODUCTS.map(
    (p) => `<tr><th scope="row">${escapeHtml(p.name)}</th><td>${escapeHtml(p.description)}</td><td>${escapeHtml(RATE_PLACEHOLDER)}</td></tr>`,
  ).join("");
  return `<table><thead><tr><th scope="col">Placement</th><th scope="col">Details</th><th scope="col">Rate</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function infoPage(page: InfoPage): PageData {
  const sections = page.sections.map(
    (section) =>
      `<section id="${escapeHtml(section.id)}"><h2>${escapeHtml(section.heading)}</h2>${section.blocks
        .map((block) =>
          "p" in block
            ? `<p>${inlineHtml(block.p)}</p>`
            : `<ul>${block.ul.map((item) => `<li>${inlineHtml(item)}</li>`).join("")}</ul>`,
        )
        .join("")}</section>`,
  );
  if (page.key === "advertise") {
    sections.splice(
      1,
      0,
      `<section id="rate-card"><h2>Ad products and rate card</h2>${rateCardTable()}<p>Media kit on request. Email ${link(
        `mailto:${PARTNER_EMAIL}`,
        PARTNER_EMAIL,
      )}.</p></section>`,
    );
  }
  return {
    status: 200,
    path: page.path,
    title: page.title,
    description: page.description,
    jsonLd: [
      organization(),
      breadcrumb([["Home", "/"], [page.label, page.path]]),
      {
        "@context": "https://schema.org",
        "@type": page.schemaType,
        name: page.h1,
        description: page.description,
        url: SITE + page.path,
        ...(page.effectiveDateIso ? { dateModified: page.effectiveDateIso } : {}),
        isPartOf: { "@type": "WebSite", name: "PropFirmMarket", url: SITE },
        publisher: { "@type": "Organization", name: "PropFirmMarket", url: SITE },
      },
    ],
    body: `<h1>${escapeHtml(page.h1)}</h1>
<p>${escapeHtml(page.intro)}</p>
${page.effectiveDate ? `<p>Effective date: ${escapeHtml(page.effectiveDate)}</p>` : ""}
${sections.join("\n")}`,
  };
}

const INFO_PAGE_BY_PATH = new Map(INFO_PAGE_LINKS.map((key) => [INFO_PAGES[key].path, key === "about" ? getAboutPage() : INFO_PAGES[key]]));

function notFoundPage(path: string): PageData {
  return {
    status: 404,
    path,
    title: "Page Not Found | PropFirmMarket",
    description: "The page you requested could not be found on PropFirmMarket.",
    noIndex: true,
    body: `<h1>Page not found</h1><p>${link("/", "Go to the PropFirmMarket homepage")}</p>`,
  };
}

async function resolvePage(pathname: string): Promise<PageData> {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return notFoundPage(path);
  }

  if (decoded === "/") return homePage();
  if (decoded === "/firms") return firmsPage();
  if (decoded === "/challenges") return challengesPage();
  if (decoded === CHEAPEST_PATH) return cheapestPage();
  if (decoded === INDIA_PATH) return indiaPage();
  if (decoded === "/blog") return blogListPage();
  if (decoded === "/reviews") return reviewsPage();
  if (decoded === "/compare") return comparePage();
  if (decoded === "/compare/challenges") return { ...comparePage(), path: "/compare/challenges", title: "Compare Prop Firm Challenges Side by Side | PropFirmMarket" };
  const guide = getGuidePage(decoded) ?? getHindiPage(decoded);
  if (guide) return guidePage(guide);
  if (decoded === REPORT_PATH) return reportPage();
  const tool = getToolPage(decoded);
  if (tool) return toolPage(tool);
  const info = INFO_PAGE_BY_PATH.get(decoded);
  if (info) return infoPage(info);

  const detail = decoded.match(/^\/(firm|challenge|blog)\/([^/]+)$/);
  if (detail) {
    const [, kind, slug] = detail;
    const page =
      kind === "firm" ? await firmPage(slug) : kind === "challenge" ? await challengePage(slug) : await blogPostPage(slug);
    if (page) return page;
  }
  return notFoundPage(path);
}

// ---------- shell injection ----------

function setTag(html: string, pattern: RegExp, replacement: string): string {
  return pattern.test(html) ? html.replace(pattern, replacement) : html.replace("</head>", `${replacement}\n</head>`);
}

export function injectPage(template: string, page: PageData): string {
  const url = SITE + page.path;
  const t = escapeHtml(page.title);
  const d = escapeHtml(page.description);
  let html = template;

  html = setTag(html, /<title>[\s\S]*?<\/title>/, `<title>${t}</title>`);
  html = setTag(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${d}" />`);
  html = setTag(
    html,
    /<meta name="robots"[^>]*>/,
    `<meta name="robots" content="${page.noIndex ? "noindex, follow" : "index, follow"}" />`,
  );
  html = setTag(html, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${escapeHtml(url)}" />`);
  html = setTag(html, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${escapeHtml(url)}" />`);
  html = setTag(html, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${t}" />`);
  html = setTag(html, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${d}" />`);
  html = setTag(html, /<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${t}" />`);
  html = setTag(html, /<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${d}" />`);

  html = html.replace(/<html(?:\s+lang="[^"]*")?/, `<html lang="${page.lang ?? "en"}"`);
  const alternates = hreflangLinks(page.path)
    .map((l) => `<link rel="alternate" hreflang="${l.hreflang}" href="${escapeHtml(SITE + l.href)}" />`)
    .join("\n");
  if (alternates) html = html.replace("</head>", `${alternates}\n</head>`);

  if (page.jsonLd?.length) {
    const scripts = page.jsonLd
      .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`)
      .join("\n");
    html = html.replace("</head>", `${scripts}\n</head>`);
  }

  const content = `<div class="pfm-prerender" style="max-width:960px;margin:0 auto;padding:24px 16px">${nav()}<main>${page.body}</main><footer>${footerNav()}</footer></div>`;
  return html.replace(/<div id="root">\s*<\/div>/, `<div id="root">${content}</div>`);
}

let templateCache: string | null = null;

async function loadTemplate(indexPath: string): Promise<string> {
  if (templateCache && process.env.NODE_ENV === "production") return templateCache;
  templateCache = await readFile(indexPath, "utf8");
  return templateCache;
}

/** Returns prerendered HTML for a main-site page, or null to fall back to the plain SPA shell. */
export async function prerender(hostname: string, pathname: string, indexPath: string): Promise<PrerenderResult | null> {
  if (!MAIN_SITE_HOSTS.has(hostname.toLowerCase())) return null;
  if (PASSTHROUGH_PATHS.has(pathname.replace(/\/+$/, "") || "/")) return null;
  try {
    const [template, page] = await Promise.all([loadTemplate(indexPath), resolvePage(pathname)]);
    return { status: page.status, html: injectPage(template, page) };
  } catch (err) {
    logger.error({ err, pathname }, "prerender failed; serving plain shell");
    return null;
  }
}

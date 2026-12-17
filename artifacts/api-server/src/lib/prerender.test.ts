import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { prerender } from "./prerender";
import { getSitemapEntries } from "../routes/sitemap";
import { blogGuides } from "../../../propfirmmarket/src/lib/blogGuides";
import { guidePages } from "../../../propfirmmarket/src/lib/guidePages";
import { hindiPages } from "../../../propfirmmarket/src/lib/hindiPages";
import { toolPages } from "../../../propfirmmarket/src/lib/toolPages";

const TEMPLATE = `<!doctype html><html><head>
<title>PropFirmMarket</title>
<meta name="description" content="default" />
<link rel="canonical" href="https://propfirmmarket.in/" />
<meta property="og:url" content="https://propfirmmarket.in/" />
<meta property="og:title" content="default" />
<meta property="og:description" content="default" />
</head><body><div id="root"></div></body></html>`;

let indexPath = "";

beforeAll(async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "pfm-prerender-"));
  indexPath = path.join(dir, "index.html");
  await writeFile(indexPath, TEMPLATE, "utf8");
});

function jsonLd(html: string): Array<Record<string, unknown>> {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
}

const INFO_PAGES: Array<[string, string, string, string]> = [
  ["/privacy-policy", "Privacy Policy | PropFirmMarket", "Third-party vendors, including Google, use cookies to serve ads", "WebPage"],
  ["/terms", "Terms of Use | PropFirmMarket", "governed by the laws of India", "WebPage"],
  ["/disclaimer", "Disclaimer &amp; Affiliate Disclosure | PropFirmMarket", "NOT registered with the Securities and Exchange Board of India", "WebPage"],
  ["/about", "About PropFirmMarket &amp; How We Review Prop Firms", "How we review firms", "AboutPage"],
  ["/contact", "Contact PropFirmMarket", "support@propfirmmarket.in", "ContactPage"],
  ["/advertise", "Advertise on PropFirmMarket | Prop Firm Advertising", "₹____ / month", "WebPage"],
];

describe("prerender info pages", () => {
  it.each(INFO_PAGES)("%s renders 200 with its own metadata, content and JSON-LD", async (route, title, text, type) => {
    const page = await prerender("localhost", route, indexPath);
    expect(page?.status).toBe(200);
    const html = page!.html;
    expect(html).toContain(`<title>${title}</title>`);
    expect(html).toContain(`<link rel="canonical" href="https://propfirmmarket.in${route}" />`);
    expect(html).toContain(`<meta property="og:url" content="https://propfirmmarket.in${route}" />`);
    expect(html).toContain('<meta name="robots" content="index, follow" />');
    expect(html).toContain(text);
    const types = jsonLd(html).map((o) => o["@type"]);
    expect(types).toEqual(expect.arrayContaining(["Organization", "BreadcrumbList", type]));
  });

  it("privacy policy carries the Google ad cookie notice, opt-out links and effective date", async () => {
    const html = (await prerender("localhost", "/privacy-policy", indexPath))!.html;
    expect(html).toContain(
      "Google&#39;s use of advertising cookies enables it and its partners to serve ads to users based on their visit to this site and/or other sites on the Internet.",
    );
    expect(html).toContain('href="https://www.google.com/settings/ads"');
    expect(html).toContain('href="https://www.aboutads.info/choices/"');
    expect(html).toContain('href="https://youronlinechoices.eu"');
    expect(html).toContain("Effective date: 12 December 2026");
    expect(html).toContain('<section id="cookies">');
    expect(html).toContain("pfm_consent");
  });

  it("advertise lists every ad product and the partner email, without traffic numbers", async () => {
    const html = (await prerender("localhost", "/advertise", indexPath))!.html;
    for (const name of ["Homepage banner", "Featured firm listing", "Sponsored comparison placement"]) {
      expect(html).toContain(name);
    }
    expect(html).toContain("Media kit on request");
    expect(html).toContain("partner@propfirmmarket.in");
  });

  it("links every info page from the footer of other pages", async () => {
    const html = (await prerender("localhost", "/reviews", indexPath))!.html;
    for (const href of ["/about", "/contact", "/advertise", "/privacy-policy", "/terms", "/disclaimer"]) {
      expect(html).toContain(`<a href="${href}">`);
    }
    expect(html).toContain('<a href="/privacy-policy#cookies">Cookie settings</a>');
  });

  it("still answers 404 for unknown paths", async () => {
    for (const route of ["/privacy", "/about-us", "/terms/extra", "/does-not-exist"]) {
      const page = await prerender("localhost", route, indexPath);
      expect(page?.status).toBe(404);
      expect(page?.html).toContain('content="noindex, follow"');
    }
  });

  it("accepts a trailing slash", async () => {
    expect((await prerender("localhost", "/terms/", indexPath))?.status).toBe(200);
  });
});

describe("sitemap", () => {
  it("includes the info and legal pages", async () => {
    const locs = (await getSitemapEntries()).map((e) => e.loc);
    expect(locs).toEqual(
      expect.arrayContaining(["/about", "/contact", "/advertise", "/privacy-policy", "/terms", "/disclaimer"]),
    );
  });
});

describe("cheapest prop firms page", () => {
  it("renders tables, FAQ data and metadata, and is in the sitemap", async () => {
    const page = await prerender("localhost", "/cheapest-prop-firms", indexPath);
    expect(page?.status).toBe(200);
    expect(page!.html).toContain('<link rel="canonical" href="https://propfirmmarket.in/cheapest-prop-firms" />');
    expect(page!.html).toContain('<meta name="robots" content="index, follow" />');
    expect(page!.html).toContain("Cheapest by account size");
    expect(jsonLd(page!.html).map((o) => o["@type"])).toEqual(["BreadcrumbList", "FAQPage"]);
    const locs = (await getSitemapEntries()).map((e) => e.loc);
    expect(locs.some((loc) => loc.endsWith("/cheapest-prop-firms"))).toBe(true);
  });

  it("is linked from the homepage and the challenges page", async () => {
    for (const route of ["/", "/challenges"]) {
      const page = await prerender("localhost", route, indexPath);
      expect(page!.html).toContain('href="/cheapest-prop-firms"');
    }
  });
});

describe("best prop firms in India page", () => {
  it("renders RBI status, sources, FAQ data and metadata, and is in the sitemap", async () => {
    const page = await prerender("localhost", "/best-prop-firms-india", indexPath);
    expect(page?.status).toBe(200);
    expect(page!.html).toContain('<link rel="canonical" href="https://propfirmmarket.in/best-prop-firms-india" />');
    expect(page!.html).toContain('<meta name="robots" content="index, follow" />');
    expect(page!.html).toContain("https://rbi.org.in/Scripts/Bs_viewcontent.aspx?Id=4235");
    expect(page!.html).toContain("not legal advice");
    expect(jsonLd(page!.html).map((o) => o["@type"])).toEqual(["BreadcrumbList", "FAQPage"]);
    const locs = (await getSitemapEntries()).map((e) => e.loc);
    expect(locs.some((loc) => loc.endsWith("/best-prop-firms-india"))).toBe(true);
  });

  it("is linked from the homepage, challenges and cheapest pages", async () => {
    for (const route of ["/", "/challenges", "/cheapest-prop-firms"]) {
      const page = await prerender("localhost", route, indexPath);
      expect(page!.html).toContain('href="/best-prop-firms-india"');
    }
  });
});

describe("guide pages", () => {
  it.each([...guidePages, ...toolPages].map((p) => [p.path, p] as const))("%s renders its own metadata, FAQ data and tables, and is in the sitemap", async (route, guide) => {
    const page = await prerender("localhost", route, indexPath);
    expect(page?.status).toBe(200);
    expect(page!.html).toContain(`<link rel="canonical" href="https://propfirmmarket.in${route}" />`);
    expect(page!.html).toContain('<meta name="robots" content="index, follow" />');
    expect(page!.html).toContain("<table>");
    expect(jsonLd(page!.html).map((o) => o["@type"])).toEqual("tool" in guide ? ["BreadcrumbList", "WebApplication", "FAQPage"] : ["BreadcrumbList", "FAQPage"]);
    const locs = (await getSitemapEntries()).map((e) => e.loc);
    expect(locs.filter((loc) => new URL(loc, "https://propfirmmarket.in").pathname === guide.path)).toHaveLength(1);
  });

  it.each(hindiPages.map((p) => [p.path, p] as const))("%s renders in Hindi with hreflang links both ways", async (route, hi) => {
    const page = await prerender("localhost", route, indexPath);
    expect(page?.status).toBe(200);
    expect(page!.html).toContain('<html lang="hi"');
    expect(page!.html).toContain("<table>");
    expect(page!.html).toContain(`<link rel="alternate" hreflang="hi-IN" href="https://propfirmmarket.in${route}" />`);
    expect(page!.html).toContain(`<link rel="alternate" hreflang="en-IN" href="https://propfirmmarket.in${hi.englishPath}" />`);
    const en = await prerender("localhost", hi.englishPath!, indexPath);
    expect(en!.html).toContain('<html lang="en"');
    expect(en!.html).toContain(`hreflang="hi-IN" href="https://propfirmmarket.in${route}"`);
    expect((await getSitemapEntries()).map((e) => new URL(e.loc, "https://propfirmmarket.in").pathname)).toContain(route);
  });

  it("keeps the old compare pages and returns 404 for an unknown pair", async () => {
    expect((await prerender("localhost", "/compare/challenges", indexPath))?.status).toBe(200);
    expect((await prerender("localhost", "/compare/not-a-real-pair", indexPath))?.status).toBe(404);
  });

  it("gives Indian firm pages a verdict, the company name and nofollow sources", async () => {
    const page = await prerender("localhost", "/firm/propatrade-108", indexPath);
    expect(page!.html).toContain("Our verdict on PropaTrade");
    expect(page!.html).toContain("PropaTrade Education Private Limited");
    expect(page!.html).toContain('href="https://propatrade.com/legal/refund-policy" rel="nofollow noopener"');
    expect(page!.html).not.toContain("<h2>About PropaTrade</h2>");
  });
});

describe("RBI warning on firm pages", () => {
  it("shows on listed firms only, with a link to the official list", async () => {
    for (const path of ["/firm/ftmo-1", "/firm/funded-next-4", "/firm/fundednext-futures-62"]) {
      const page = await prerender("localhost", path, indexPath);
      expect(page?.status).toBe(200);
      expect(page!.html).toContain("Alert List of unauthorised forex trading platforms");
      expect(page!.html).toContain('href="https://rbi.org.in/Scripts/Bs_viewcontent.aspx?Id=4235"');
    }
    const other = await prerender("localhost", "/firm/fundingpips-11", indexPath);
    expect(other!.html).not.toContain("Alert List");
  });
});

describe("blog guides", () => {
  it("are listed on the blog page and in the sitemap", async () => {
    const html = (await prerender("localhost", "/blog", indexPath))!.html;
    const locs = (await getSitemapEntries()).map((e) => e.loc);
    for (const g of blogGuides) {
      expect(html).toContain(`href="${g.path}"`);
      expect(locs).toContain(g.path);
    }
  });

  it.each(blogGuides.map((g) => [g.slug, g] as const))("%s renders with author, date and one of each schema", async (_slug, g) => {
    const page = await prerender("localhost", g.path, indexPath);
    expect(page?.status).toBe(200);
    expect(page!.html).toContain(`<link rel="canonical" href="https://propfirmmarket.in${g.path}" />`);
    expect(page!.html).toContain("PropFirmMarket team");
    expect(page!.html).toContain(`<time datetime="${g.checked}">`);
    const types = jsonLd(page!.html).map((o) => o["@type"]);
    for (const type of ["Article", "FAQPage", "BreadcrumbList"]) expect(types.filter((t) => t === type)).toHaveLength(1);
  });

  it("no longer serves the template posts", async () => {
    const page = await prerender("localhost", "/blog/how-to-choose-a-prop-firm-with-best-payout-structure", indexPath);
    expect(page?.status).toBe(404);
  });
});

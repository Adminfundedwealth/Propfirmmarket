import type { PageFacts } from './collect';

export type Severity = 'error' | 'warning' | 'notice';

export interface Issue {
  severity: Severity;
  code: string;
  message: string;
  url: string;
}

export interface PageResult {
  url: string;
  finalUrl: string;
  status: number | null;
  redirects: string[];
  xRobotsTag: string | null;
  loadMs: number | null;
  facts: PageFacts | null;
  consoleErrors: string[];
  failedRequests: string[];
  error: string | null;
}

export const LIMITS = { titleMax: 65, titleMin: 15, descMax: 160, descMin: 70, minMainText: 400, slowLoadMs: 5000, lcpMs: 2500, cls: 0.1 };

export function normalise(url: string): string {
  const u = new URL(url);
  u.hash = '';
  let s = u.toString();
  if (s.endsWith('/') && u.pathname !== '/') s = s.slice(0, -1);
  return s;
}

/** Checks on one page. Cross-page checks (duplicates, broken links) live in siteChecks. */
export function pageChecks(r: PageResult, origin: string): Issue[] {
  const out: Issue[] = [];
  const add = (severity: Severity, code: string, message: string) => out.push({ severity, code, message, url: r.url });

  if (r.error) add('error', 'load-failed', r.error);
  if (r.status !== null && r.status !== 200) add('error', 'status', `HTTP ${r.status}`);
  if (r.redirects.length) add('warning', 'sitemap-redirect', `Sitemap URL redirects: ${[...r.redirects, r.finalUrl].join(' → ')}`);
  if (r.xRobotsTag && /noindex/i.test(r.xRobotsTag)) add('error', 'noindex-header', `X-Robots-Tag: ${r.xRobotsTag} on a sitemap URL`);
  for (const c of r.consoleErrors) add('warning', 'console-error', c);
  for (const f of r.failedRequests) add('warning', 'request-failed', f);
  if (r.loadMs !== null && r.loadMs > LIMITS.slowLoadMs) add('warning', 'slow-load', `Load event after ${r.loadMs} ms`);

  const f = r.facts;
  if (!f) return out;

  const title = f.title.trim();
  const titleLen = `${title}`.length;
  if (!title) add('error', 'title-missing', 'No <title>');
  else if (titleLen > LIMITS.titleMax) add('warning', 'title-long', `Title is ${titleLen} characters (Google shows about ${LIMITS.titleMax}): "${title}"`);
  else if (titleLen < LIMITS.titleMin) add('warning', 'title-short', `Title is ${titleLen} characters: "${title}"`);

  if (!f.description) add('error', 'description-missing', 'No meta description');
  else if (f.description.length > LIMITS.descMax) add('notice', 'description-long', `Description is ${f.description.length} characters`);
  else if (f.description.length < LIMITS.descMin) add('notice', 'description-short', `Description is ${f.description.length} characters`);

  if (f.canonical.length === 0) add('error', 'canonical-missing', 'No canonical link');
  else if (f.canonical.length > 1) add('error', 'canonical-multiple', `${f.canonical.length} canonical links`);
  else if (normalise(f.canonical[0]) !== normalise(r.finalUrl)) add('warning', 'canonical-mismatch', `Canonical points to ${f.canonical[0]}`);

  if (f.robotsMeta && /noindex/i.test(f.robotsMeta)) add('error', 'noindex-meta', `meta robots "${f.robotsMeta}" on a sitemap URL`);
  if (!f.viewport || !/width=device-width/.test(f.viewport)) add('error', 'viewport', 'No responsive viewport meta');
  if (!f.lang) add('warning', 'lang-missing', 'No <html lang>');

  if (f.h1.length === 0) add('error', 'h1-missing', 'No <h1>');
  else if (f.h1.length > 1) add('warning', 'h1-multiple', `${f.h1.length} <h1> elements: ${f.h1.map((h) => `"${h.slice(0, 40)}"`).join(', ')}`);
  for (const s of f.headingSkips.slice(0, 3)) add('notice', 'heading-skip', `Heading level skipped: ${s}`);

  if (f.imagesMissingAlt.length) add('warning', 'img-alt', `${f.imagesMissingAlt.length} image(s) without alt: ${f.imagesMissingAlt.slice(0, 3).join(', ')}`);

  for (const k of ['og:title', 'og:description', 'og:image', 'og:url']) if (!f.og[k]) add('warning', 'og-missing', `No ${k}`);
  if (!f.twitterCard) add('notice', 'twitter-missing', 'No twitter:card');

  if (f.jsonLd.length === 0) add('warning', 'schema-missing', 'No JSON-LD structured data');
  for (const j of f.jsonLd) if (j.error) add('error', 'schema-invalid', `JSON-LD does not parse: ${j.error}`);
  for (const j of f.jsonLd) if (!j.error && j.types.length === 0) add('warning', 'schema-no-type', 'JSON-LD block without @type');

  for (const h of f.hreflang) {
    if (!h.href.startsWith(origin)) add('warning', 'hreflang-external', `hreflang ${h.lang} points off-site: ${h.href}`);
  }

  if (!f.mainVisible) add('error', 'main-hidden', 'Main content has no size (not rendered)');
  else if (f.mainTextLength < LIMITS.minMainText) add('notice', 'thin-content', `Only ${f.mainTextLength} characters of text in the main content`);

  if (f.scrollWidth > f.viewportWidth + 1) add('error', 'horizontal-overflow', `Page is ${f.scrollWidth}px wide on a ${f.viewportWidth}px phone screen`);
  if (f.lcpMs !== null && f.lcpMs > LIMITS.lcpMs) add('notice', 'lcp-slow', `Largest paint at ${f.lcpMs} ms (lab, one run)`);
  if (f.cls > LIMITS.cls) add('warning', 'cls', `Layout shift ${f.cls}`);

  return out;
}

/** Title and description duplicates across pages. */
export function duplicateChecks(results: PageResult[]): Issue[] {
  const out: Issue[] = [];
  for (const key of ['title', 'description'] as const) {
    const seen = new Map<string, string[]>();
    for (const r of results) {
      const v = r.facts?.[key]?.trim();
      if (!v) continue;
      seen.set(v, [...(seen.get(v) ?? []), r.url]);
    }
    for (const [v, urls] of seen) {
      if (urls.length < 2) continue;
      for (const url of urls) {
        out.push({ severity: 'warning', code: `${key}-duplicate`, message: `Same ${key} on ${urls.length} pages: "${v.slice(0, 70)}"`, url });
      }
    }
  }
  return out;
}

/**
 * Playwright SEO and quality audit.
 *
 *   pnpm --filter @workspace/scripts run seo-audit                 # live site, every sitemap URL
 *   pnpm --filter @workspace/scripts run seo-audit -- --limit 10   # first 10 sitemap URLs
 *   pnpm --filter @workspace/scripts run seo-audit -- --base http://localhost:3000 --external
 *
 * Polite by design: 2 pages at a time, GET only, and it blocks analytics, ad-impression and click
 * beacons so a run never adds page views or clicks to the site's own stats. Links to /go/ and /api/
 * are never followed. External links are only checked with --external.
 *
 * Writes reports/playwright-seo-report.json and reports/playwright-seo-report.html at the repo root.
 */
import { chromium, type Browser, type BrowserContext } from 'playwright';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { collectPageFacts } from './collect';
import { duplicateChecks, normalise, pageChecks, type Issue, type PageResult } from './checks';
import { renderHtml, type AuditReport } from './report';

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const option = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const BASE = (option('base') ?? process.env.SEO_AUDIT_BASE ?? 'https://propfirmmarket.in').replace(/\/$/, '');
const ORIGIN = new URL(BASE).origin;
const LIMIT = Number(option('limit') ?? 0);
const CONCURRENCY = 2;
const PAGE_TIMEOUT = 30_000;
const SKIP_PATHS = [/^\/go\//, /^\/api\//];
const BLOCKED_HOSTS = /googletagmanager\.com|google-analytics\.com|doubleclick\.net|clarity\.ms/;
const REPORT_DIR = resolve(import.meta.dirname, '../../../reports');

function chromiumPath(): string | undefined {
  if (process.env.PW_CHROMIUM) return process.env.PW_CHROMIUM;
  const root = join(process.env.LOCALAPPDATA ?? join(process.env.HOME ?? '', '.cache'), 'ms-playwright');
  if (!existsSync(root)) return undefined;
  const dirs = readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse();
  for (const d of dirs) {
    for (const exe of ['chrome-win64/chrome.exe', 'chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']) {
      const p = join(root, d, exe);
      if (existsSync(p)) return p;
    }
  }
  return undefined;
}

async function launch(): Promise<Browser> {
  try {
    return await chromium.launch();
  } catch {
    const executablePath = chromiumPath();
    if (!executablePath) throw new Error('No Chromium found. Run `npx playwright install chromium` or set PW_CHROMIUM.');
    return chromium.launch({ executablePath });
  }
}

/** fetch with retries: the server can be slow to accept connections. */
async function http(url: string, init: RequestInit = {}, attempts = 3): Promise<Response> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fetch(url, { ...init, signal: AbortSignal.timeout(30_000), headers: { 'user-agent': 'PropFirmMarket-SEO-Audit', ...(init.headers ?? {}) } });
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
  throw last;
}

async function fetchText(url: string): Promise<{ status: number; text: string }> {
  const res = await http(url);
  return { status: res.status, text: await res.text() };
}

/** Follows redirects by hand so every hop is recorded. */
async function redirectChain(url: string): Promise<{ hops: { url: string; status: number }[]; final: number; finalUrl: string; error?: string }> {
  const hops: { url: string; status: number }[] = [];
  let current = url;
  try {
    for (let i = 0; i < 6; i++) {
      const res = await http(current, { redirect: 'manual' });
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        hops.push({ url: current, status: res.status });
        current = new URL(res.headers.get('location')!, current).toString();
        continue;
      }
      return { hops, final: res.status, finalUrl: current };
    }
    return { hops, final: 0, finalUrl: current, error: 'More than 5 redirects' };
  } catch (e) {
    return { hops, final: 0, finalUrl: current, error: String(e) };
  }
}

async function auditPage(context: BrowserContext, url: string): Promise<PageResult> {
  const page = await context.newPage();
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  page.on('console', (m) => {
    // Our own blocked analytics and beacon requests log ERR_BLOCKED_BY_CLIENT; they are not site errors.
    if (m.type() === 'error' && !m.text().includes('ERR_BLOCKED_BY_CLIENT')) consoleErrors.push(m.text().slice(0, 200));
  });
  page.on('pageerror', (e) => consoleErrors.push(`Uncaught: ${e.message.slice(0, 200)}`));
  page.on('requestfailed', (req) => {
    const reason = req.failure()?.errorText ?? '';
    if (reason.includes('ERR_BLOCKED_BY_CLIENT') || reason.includes('ERR_ABORTED') || reason.includes('ERR_FAILED')) return;
    failedRequests.push(`${req.method()} ${req.url().slice(0, 150)} (${reason})`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && res.url().startsWith(ORIGIN)) failedRequests.push(`${res.status()} ${res.url().slice(0, 150)}`);
  });

  const result: PageResult = { url, finalUrl: url, status: null, redirects: [], xRobotsTag: null, loadMs: null, facts: null, consoleErrors, failedRequests, error: null };
  try {
    const started = Date.now();
    const res = await page.goto(url, { waitUntil: 'load', timeout: PAGE_TIMEOUT }).catch(() => page.goto(url, { waitUntil: 'load', timeout: PAGE_TIMEOUT }));
    result.loadMs = Date.now() - started;
    await page.waitForLoadState('networkidle', { timeout: 8_000 }).catch(() => undefined);
    if (res) {
      result.status = res.status();
      result.finalUrl = res.url();
      result.xRobotsTag = res.headers()['x-robots-tag'] ?? null;
      let prev = res.request().redirectedFrom();
      while (prev) {
        result.redirects.unshift(prev.url());
        prev = prev.redirectedFrom();
      }
    }
    result.facts = await page.evaluate(collectPageFacts);
  } catch (e) {
    result.error = String(e).split('\n')[0].slice(0, 200);
  } finally {
    await page.close();
  }
  return result;
}

async function pool<T, R>(items: T[], size: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

async function main() {
  const startedAt = new Date();
  const siteIssues: Issue[] = [];
  const siteIssue = (severity: Issue['severity'], code: string, message: string, url = BASE) => siteIssues.push({ severity, code, message, url });

  // robots.txt and sitemap
  const robots = await fetchText(`${BASE}/robots.txt`);
  if (robots.status !== 200) siteIssue('error', 'robots', `robots.txt returned ${robots.status}`, `${BASE}/robots.txt`);
  const disallow = robots.text
    .split('\n')
    .filter((l) => /^disallow:/i.test(l.trim()))
    .map((l) => l.split(':')[1].trim())
    .filter(Boolean);
  if (!/sitemap:\s*\S+/i.test(robots.text)) siteIssue('warning', 'robots-sitemap', 'robots.txt does not list the sitemap', `${BASE}/robots.txt`);

  const sitemap = await fetchText(`${BASE}/sitemap.xml`);
  if (sitemap.status !== 200) throw new Error(`sitemap.xml returned ${sitemap.status}`);
  let urls = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  // When auditing a local build, map the production origin onto it.
  urls = urls.map((u) => u.replace(/^https:\/\/propfirmmarket\.in/, ORIGIN));
  const dupLocs = urls.length - new Set(urls).size;
  if (dupLocs) siteIssue('warning', 'sitemap-duplicates', `${dupLocs} duplicate <loc> entries`, `${BASE}/sitemap.xml`);
  urls = [...new Set(urls)];
  for (const u of urls) {
    const path = new URL(u).pathname;
    if (disallow.some((d) => path.startsWith(d))) siteIssue('error', 'sitemap-blocked', `In the sitemap but blocked by robots.txt (${path})`, u);
  }
  const total = urls.length;
  if (LIMIT > 0) urls = urls.slice(0, LIMIT);

  // Canonical host and protocol redirects (production only).
  if (ORIGIN === 'https://propfirmmarket.in') {
    for (const variant of ['http://propfirmmarket.in/', 'http://www.propfirmmarket.in/', 'https://www.propfirmmarket.in/', `${ORIGIN}/firms/`]) {
      const chain = await redirectChain(variant);
      const finalUrl = chain.finalUrl;
      if (chain.error) siteIssue('warning', 'redirect-error', `${variant}: ${chain.error}`, variant);
      else if (chain.hops.length > 1) siteIssue('warning', 'redirect-chain', `${chain.hops.length} hops: ${chain.hops.map((h) => `${h.status} ${h.url}`).join(' → ')} → ${finalUrl}`, variant);
      else if (chain.hops.length === 1 && chain.hops[0].status !== 301 && chain.hops[0].status !== 308) siteIssue('warning', 'redirect-temporary', `${variant} redirects with ${chain.hops[0].status}, not a permanent 301/308`, variant);
      else if (chain.hops.length === 0 && variant !== `${ORIGIN}/firms/`) siteIssue('warning', 'redirect-missing', `${variant} answers ${chain.final} without redirecting to ${ORIGIN}/`, variant);
    }
  }

  console.log(`Auditing ${urls.length} of ${total} sitemap URLs on ${ORIGIN}`);
  const browser = await launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 PropFirmMarket-SEO-Audit',
  });
  // tsx keeps function names with a __name helper that does not exist in the page.
  await context.addInitScript('window.__name = (f) => f;');
  await context.route('**/*', (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (BLOCKED_HOSTS.test(u.hostname)) return route.abort('blockedbyclient');
    if (u.origin === ORIGIN && req.method() !== 'GET' && req.method() !== 'HEAD') return route.abort('blockedbyclient');
    return route.continue();
  });

  let done = 0;
  const results = await pool(urls, CONCURRENCY, async (u) => {
    const r = await auditPage(context, u);
    done++;
    if (done % 10 === 0 || done === urls.length) console.log(`  ${done}/${urls.length}`);
    return r;
  });

  // The server sometimes stops answering for a few seconds. Retry failed pages once after a
  // pause, so a brief outage is reported as an outage rather than as a broken page.
  const outages: string[] = [];
  const failed = results.map((r, i) => [r, i] as const).filter(([r]) => r.error || (r.status ?? 0) >= 500);
  if (failed.length) {
    console.log(`  retrying ${failed.length} page(s) that did not load`);
    await new Promise((r) => setTimeout(r, 15_000));
    for (const [first, i] of failed) {
      const again = await auditPage(context, first.url);
      if (!again.error && (again.status ?? 0) < 500) {
        outages.push(`${first.url} (${first.error ?? `HTTP ${first.status}`})`);
        results[i] = again;
      }
    }
  }
  await browser.close();
  for (const o of outages) siteIssue('warning', 'intermittent', `Failed on the first try, loaded on the retry: ${o}`, o.split(' ')[0]);

  // Internal links that are not themselves sitemap URLs.
  const crawled = new Set(results.map((r) => normalise(r.finalUrl)));
  const sitemapSet = new Set(urls.map(normalise));
  const internal = new Map<string, string>(); // link -> first page linking to it
  const external = new Map<string, string>();
  for (const r of results) {
    for (const l of r.facts?.links ?? []) {
      let u: URL;
      try {
        u = new URL(l.href);
      } catch {
        continue;
      }
      if (!/^https?:$/.test(u.protocol)) continue;
      if (u.origin === ORIGIN) {
        if (SKIP_PATHS.some((p) => p.test(u.pathname))) continue;
        const n = normalise(u.toString());
        if (!crawled.has(n) && !internal.has(n)) internal.set(n, r.url);
      } else if (!external.has(u.toString())) external.set(u.toString(), r.url);
    }
  }

  const linkIssues: Issue[] = [];
  const notInSitemap: string[] = [];
  await pool([...internal.entries()], 4, async ([link, from]) => {
    const chain = await redirectChain(link);
    if (chain.error || chain.final >= 400 || chain.final === 0) {
      linkIssues.push({ severity: 'error', code: 'broken-link', message: `Links to ${link} (${chain.error ?? chain.final})`, url: from });
    } else if (chain.hops.length) {
      linkIssues.push({ severity: 'notice', code: 'link-redirects', message: `Links to ${link}, which redirects (${chain.hops.map((h) => h.status).join(', ')})`, url: from });
    } else if (!sitemapSet.has(link) && LIMIT === 0) {
      notInSitemap.push(link);
    }
  });
  for (const link of notInSitemap) {
    linkIssues.push({ severity: 'notice', code: 'not-in-sitemap', message: `${link} is linked and answers 200 but is not in the sitemap`, url: internal.get(link)! });
  }

  if (flag('external')) {
    await pool([...external.entries()], 4, async ([link, from]) => {
      try {
        const res = await http(link, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 PropFirmMarket-SEO-Audit' } }, 1);
        if (res.status === 404 || res.status === 410 || res.status >= 500) {
          linkIssues.push({ severity: 'warning', code: 'external-broken', message: `External link ${link} answers ${res.status}`, url: from });
        }
        await res.body?.cancel();
      } catch (e) {
        linkIssues.push({ severity: 'notice', code: 'external-unreachable', message: `External link ${link}: ${String(e).slice(0, 80)}`, url: from });
      }
    });
  }

  const issues = [...siteIssues, ...results.flatMap((r) => pageChecks(r, ORIGIN)), ...duplicateChecks(results), ...linkIssues];
  const order = { error: 0, warning: 1, notice: 2 } as const;
  issues.sort((a, b) => order[a.severity] - order[b.severity] || a.code.localeCompare(b.code) || a.url.localeCompare(b.url));

  const report: AuditReport = {
    site: ORIGIN,
    startedAt: startedAt.toISOString(),
    finishedAt: new Date().toISOString(),
    pagesInSitemap: total,
    pagesAudited: results.length,
    internalLinksChecked: internal.size,
    externalLinksFound: external.size,
    externalLinksChecked: flag('external'),
    counts: {
      error: issues.filter((i) => i.severity === 'error').length,
      warning: issues.filter((i) => i.severity === 'warning').length,
      notice: issues.filter((i) => i.severity === 'notice').length,
    },
    issues,
    pages: results.map((r) => ({
      url: r.url,
      status: r.status,
      loadMs: r.loadMs,
      lcpMs: r.facts?.lcpMs ?? null,
      cls: r.facts?.cls ?? null,
      title: r.facts?.title ?? null,
      description: r.facts?.description ?? null,
      canonical: r.facts?.canonical ?? [],
      h1: r.facts?.h1 ?? [],
      schemaTypes: [...new Set((r.facts?.jsonLd ?? []).flatMap((j) => j.types))],
      textLength: r.facts?.mainTextLength ?? null,
      issues: issues.filter((i) => i.url === r.url).length,
    })),
  };

  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(join(REPORT_DIR, 'playwright-seo-report.json'), JSON.stringify(report, null, 2));
  writeFileSync(join(REPORT_DIR, 'playwright-seo-report.html'), renderHtml(report));
  console.log(`Errors ${report.counts.error}, warnings ${report.counts.warning}, notices ${report.counts.notice}`);
  console.log(`Report: ${join(REPORT_DIR, 'playwright-seo-report.html')}`);
  if (flag('fail-on-error') && report.counts.error > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

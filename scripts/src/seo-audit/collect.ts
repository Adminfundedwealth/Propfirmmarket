// Runs inside the page (page.evaluate). Keep it self-contained: no imports, no closures.
export interface PageFacts {
  title: string;
  description: string | null;
  canonical: string[];
  robotsMeta: string | null;
  viewport: string | null;
  lang: string | null;
  h1: string[];
  headingSkips: string[];
  imagesMissingAlt: string[];
  imageCount: number;
  og: Record<string, string>;
  twitterCard: string | null;
  hreflang: { lang: string; href: string }[];
  jsonLd: { types: string[]; error: string | null }[];
  links: { href: string; text: string; nofollow: boolean }[];
  mainTextLength: number;
  mainVisible: boolean;
  scrollWidth: number;
  viewportWidth: number;
  lcpMs: number | null;
  cls: number;
}

export function collectPageFacts(): Promise<PageFacts> {
  const meta = (sel: string) => document.querySelector<HTMLMetaElement>(sel)?.content ?? null;

  const og: Record<string, string> = {};
  document.querySelectorAll<HTMLMetaElement>('meta[property^="og:"]').forEach((m) => {
    og[m.getAttribute('property') ?? ''] = m.content;
  });

  const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6'));
  const headingSkips: string[] = [];
  let last = 0;
  for (const h of headings) {
    const level = Number(h.tagName[1]);
    if (last && level > last + 1) headingSkips.push(`h${last} → h${level} ("${(h.textContent ?? '').trim().slice(0, 50)}")`);
    last = level;
  }

  const typesOf = (node: unknown, out: string[]) => {
    if (Array.isArray(node)) node.forEach((n) => typesOf(n, out));
    else if (node && typeof node === 'object') {
      const o = node as Record<string, unknown>;
      const t = o['@type'];
      if (typeof t === 'string') out.push(t);
      else if (Array.isArray(t)) t.forEach((x) => typeof x === 'string' && out.push(x));
      if (o['@graph']) typesOf(o['@graph'], out);
    }
  };
  const jsonLd = Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((s) => {
    try {
      const types: string[] = [];
      typesOf(JSON.parse(s.textContent ?? ''), types);
      return { types, error: null };
    } catch (e) {
      return { types: [], error: String(e).slice(0, 120) };
    }
  });

  const main = document.querySelector('main') ?? document.body;
  const rect = main.getBoundingClientRect();

  const images = Array.from(document.querySelectorAll('img'));

  return new Promise((resolve) => {
    let lcpMs: number | null = null;
    let cls = 0;
    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        if (lastEntry) lcpMs = Math.round(lastEntry.startTime);
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
          if (!e.hadRecentInput) cls += e.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {
      /* observers unsupported */
    }
    setTimeout(() => {
      resolve({
        title: document.title,
        description: meta('meta[name="description"]'),
        canonical: Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]')).map((l) => l.href),
        robotsMeta: meta('meta[name="robots"]'),
        viewport: meta('meta[name="viewport"]'),
        lang: document.documentElement.getAttribute('lang'),
        h1: Array.from(document.querySelectorAll('h1')).map((h) => (h.textContent ?? '').trim()),
        headingSkips,
        imagesMissingAlt: images.filter((i) => !i.hasAttribute('alt')).map((i) => i.currentSrc || i.src).slice(0, 10),
        imageCount: images.length,
        og,
        twitterCard: meta('meta[name="twitter:card"]'),
        hreflang: Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]')).map((l) => ({
          lang: l.hreflang,
          href: l.href,
        })),
        jsonLd,
        links: Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href]')).map((a) => ({
          href: a.href,
          text: (a.textContent ?? '').trim().slice(0, 60),
          nofollow: /nofollow|sponsored/.test(a.rel),
        })),
        mainTextLength: (main.textContent ?? '').replace(/\s+/g, ' ').trim().length,
        mainVisible: rect.height > 0 && rect.width > 0,
        scrollWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        lcpMs,
        cls: Math.round(cls * 1000) / 1000,
      });
    }, 300);
  });
}

import type { Issue } from './checks';

export interface AuditReport {
  site: string;
  startedAt: string;
  finishedAt: string;
  pagesInSitemap: number;
  pagesAudited: number;
  internalLinksChecked: number;
  externalLinksFound: number;
  externalLinksChecked: boolean;
  counts: { error: number; warning: number; notice: number };
  issues: Issue[];
  pages: {
    url: string;
    status: number | null;
    loadMs: number | null;
    lcpMs: number | null;
    cls: number | null;
    title: string | null;
    description: string | null;
    canonical: string[];
    h1: string[];
    schemaTypes: string[];
    textLength: number | null;
    issues: number;
  }[];
}

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const path = (url: string, site: string) => (url.startsWith(site) ? url.slice(site.length) || '/' : url);

export function renderHtml(r: AuditReport): string {
  const byCode = new Map<string, Issue[]>();
  for (const i of r.issues) byCode.set(i.code, [...(byCode.get(i.code) ?? []), i]);

  const groups = [...byCode.entries()]
    .map(([code, list]) => {
      const sev = list[0].severity;
      const rows = list
        .map((i) => `<tr><td><a href="${esc(i.url)}">${esc(path(i.url, r.site))}</a></td><td>${esc(i.message)}</td></tr>`)
        .join('');
      return `<details${sev === 'error' ? ' open' : ''}><summary><span class="sev ${sev}">${sev}</span> <code>${esc(code)}</code> · ${list.length}</summary><div class="scroll"><table><thead><tr><th>Page</th><th>Detail</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
    })
    .join('');

  const pages = r.pages
    .map(
      (p) =>
        `<tr><td><a href="${esc(p.url)}">${esc(path(p.url, r.site))}</a></td><td>${esc(p.status)}</td><td>${esc(p.loadMs)}</td><td>${esc(p.lcpMs)}</td><td>${esc(p.cls)}</td><td>${esc(p.title)} <small>(${(p.title ?? '').length})</small></td><td>${esc(p.h1.length)}</td><td>${esc(p.schemaTypes.join(', '))}</td><td>${esc(p.textLength)}</td><td>${p.issues}</td></tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>SEO audit · ${esc(r.site)}</title>
<style>
:root{--bg:#fff;--fg:#1a1a1a;--muted:#666;--line:#e5e5e5;--err:#b42318;--warn:#b54708;--note:#475467}
@media (prefers-color-scheme:dark){:root{--bg:#141414;--fg:#eee;--muted:#999;--line:#333;--err:#f97066;--warn:#fdb022;--note:#98a2b3}}
body{margin:0;padding:24px 16px;background:var(--bg);color:var(--fg);font:14px/1.5 system-ui,sans-serif}
main{max-width:1200px;margin:auto}h1{font-size:22px;margin:0 0 4px}p.meta{color:var(--muted);margin:0 0 20px}
.cards{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:24px}.card{border:1px solid var(--line);border-radius:8px;padding:12px 16px;min-width:120px}
.card b{display:block;font-size:24px}.sev{font-size:11px;text-transform:uppercase;font-weight:600}.sev.error,.card.error b{color:var(--err)}
.sev.warning,.card.warning b{color:var(--warn)}.sev.notice,.card.notice b{color:var(--note)}
details{border:1px solid var(--line);border-radius:8px;margin-bottom:8px;padding:8px 12px}summary{cursor:pointer}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;margin-top:8px}th,td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
th{font-size:12px;color:var(--muted)}a{color:inherit}small{color:var(--muted)}h2{font-size:17px;margin:28px 0 8px}
</style></head><body><main>
<h1>SEO and quality audit</h1>
<p class="meta">${esc(r.site)} · ${esc(r.finishedAt.replace('T', ' ').slice(0, 16))} UTC · ${r.pagesAudited} of ${r.pagesInSitemap} sitemap pages, phone screen (390px) · ${r.internalLinksChecked} other internal links checked · ${r.externalLinksFound} external links ${r.externalLinksChecked ? 'checked' : 'found (not checked)'}</p>
<div class="cards"><div class="card error"><b>${r.counts.error}</b>errors</div><div class="card warning"><b>${r.counts.warning}</b>warnings</div><div class="card notice"><b>${r.counts.notice}</b>notices</div></div>
<h2>Issues by type</h2>${groups || '<p>No issues found.</p>'}
<h2>Pages</h2><div class="scroll"><table><thead><tr><th>Page</th><th>Status</th><th>Load ms</th><th>LCP ms</th><th>CLS</th><th>Title (length)</th><th>H1s</th><th>Schema</th><th>Text chars</th><th>Issues</th></tr></thead><tbody>${pages}</tbody></table></div>
<p class="meta">Timings are one lab run from one machine, not Google's field data.</p>
</main></body></html>`;
}

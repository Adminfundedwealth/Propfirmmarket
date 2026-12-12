import { getCatalogMode } from '../data/catalogStore';
import { firmDomains } from '../data/firmDomains';
import { isPromotionPaused } from './rbiAlert';

/** Anything with a name and, when it came from the catalog, a slug. */
export interface Trackable {
  name: string;
  slug?: string;
}

/** Same rule as the OS import: lowercase, non-alphanumeric runs → '-', trimmed. */
export function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function slugOf(firm: Trackable): string {
  return firm.slug ?? slugify(firm.name);
}

/**
 * Outbound link through the tracked redirect. Carries the current page as `from` because
 * helmet's no-referrer policy means /go never sees a Referer.
 */
export function goUrl(firm: Trackable): string {
  const base = `/go/${slugOf(firm)}`;
  const path = typeof location === 'undefined' || !location ? '' : location.pathname;
  return path ? `${base}?from=${encodeURIComponent(path)}` : base;
}

/**
 * "Visit firm" link. With the live catalog every firm with a usable affiliate URL or website
 * goes through /go, which records the visit and resolves it; the catalog sends `aff: ''` for
 * a firm with neither, which gets '' (no link). On the bundled fallback (API/DB down,
 * so /go cannot resolve) it links directly: the bundled affiliate URL, else the firm's
 * domain, else '' (no link). Firms tied to the RBI Alert List never get a link.
 */
export function visitUrl(firm: Trackable & { id: number; aff: string }): string {
  if (isPromotionPaused(firm)) return '';
  if (getCatalogMode() === 'remote') return firm.aff === '' ? '' : goUrl(firm);
  if (/^https?:\/\//.test(firm.aff)) return firm.aff;
  const domain = firmDomains[firm.id];
  return domain ? `https://${domain}` : '';
}

/** Records a promo-code copy. Fire-and-forget; never throws. */
export function trackCopy(firm: Trackable, code: string): void {
  try {
    const body = JSON.stringify({
      slug: slugOf(firm),
      kind: 'copy_code',
      code,
      page: typeof location === 'undefined' ? undefined : location.pathname,
    });
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon('/api/clicks', new Blob([body], { type: 'application/json' }));
      return;
    }
    if (typeof fetch === 'function') {
      void fetch('/api/clicks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Tracking must never break the copy action.
  }
}

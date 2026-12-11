import type { AdBanner } from '../data/adStore';
import { hasConsent } from './consent';

/** Pages that never show ads (legal, contact and advertising pages). */
export const AD_FREE_PATHS: readonly string[] = [
  '/privacy-policy',
  '/terms',
  '/contact',
  '/advertise',
  '/disclaimer',
  '/about',
];

/** Upper bound on ad slots placed on one page (pages place at most this many <AdSlot>s). */
export const MAX_AD_SLOTS_PER_PAGE = 3;

function normalizePath(path: string): string {
  const clean = path.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return clean || '/';
}

export function isAdFreePath(path: string): boolean {
  return AD_FREE_PATHS.includes(normalizePath(path));
}

function currentPath(): string {
  return typeof location === 'undefined' || !location ? '' : location.pathname;
}

/** Tracked click-through: /ad/<id> records the click and redirects to the advertiser. */
export function adClickUrl(banner: Pick<AdBanner, 'id'>, path: string = currentPath()): string {
  const base = `/ad/${encodeURIComponent(banner.id)}`;
  return path && path.startsWith('/') && path.length <= 300 ? `${base}?from=${encodeURIComponent(path)}` : base;
}

/** Records one impression. Fire-and-forget; never throws. */
export function trackAdImpression(banner: Pick<AdBanner, 'id'>, path: string = currentPath()): void {
  try {
    const body = JSON.stringify({
      id: banner.id,
      kind: 'impression',
      page: path && path.startsWith('/') && path.length <= 300 ? path : undefined,
    });
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon('/api/ad-events', new Blob([body], { type: 'application/json' }));
      return;
    }
    if (typeof fetch === 'function') {
      void fetch('/api/ad-events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Tracking must never break the page.
  }
}

// ---------- AdSense fallback hook (inactive) ----------

/** Publisher ID for a future AdSense fallback (e.g. "ca-pub-…"). Unset today. */
export function adSensePublisherId(): string {
  return (import.meta.env.VITE_ADSENSE_CLIENT ?? '').trim();
}

/**
 * HOOK: whether an empty slot may fall back to AdSense. True only when a publisher ID is
 * configured AND the visitor granted ads consent. No AdSense script is loaded anywhere yet;
 * see AdSenseFallback in components/AdSlot.tsx.
 */
export function adSenseFallbackEnabled(): boolean {
  return adSensePublisherId() !== '' && hasConsent('ads');
}

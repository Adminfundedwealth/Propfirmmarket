import { useEffect, useRef, useState } from 'react';
import { pickBanner, type AdBanner, type AdSlotName } from '@/data/adStore';
import { analytics } from '@/lib/analytics';
import { adClickUrl, adSenseFallbackEnabled, isAdFreePath, trackAdImpression } from '@/lib/ads';

/**
 * HOOK for a future AdSense fallback. Renders nothing today and loads no script. To enable it,
 * implement it here (load adsbygoogle once with VITE_ADSENSE_CLIENT, reserve the slot's size to
 * avoid layout shift). AdSlot only mounts it when adSenseFallbackEnabled() (publisher ID set AND
 * ads consent granted).
 */
function AdSenseFallback(_props: { slot: AdSlotName; className?: string }) {
  return null;
}

/** Sends one impression when at least half of the banner has been visible. */
function useImpression(banner: AdBanner | null) {
  const ref = useRef<HTMLAnchorElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!banner || !el || typeof IntersectionObserver === 'undefined') return;
    let sent = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (sent) return;
        if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5)) {
          sent = true;
          observer.disconnect();
          trackAdImpression(banner);
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [banner]);
  return ref;
}

/**
 * A direct-sold banner for `slot`, chosen once per page view (random when several run).
 * Banners are loaded before the first render, so with none for the slot this renders nothing
 * (no empty box, no layout shift). Never renders on the ad-free pages.
 */
export function AdSlot({ slot, className }: { slot: AdSlotName; className?: string }) {
  const [banner] = useState<AdBanner | null>(() => pickBanner(slot));
  const ref = useImpression(banner);
  const path = typeof location === 'undefined' ? '/' : location.pathname;

  if (isAdFreePath(path)) return null;
  if (!banner) return adSenseFallbackEnabled() ? <AdSenseFallback slot={slot} className={className} /> : null;

  return (
    <aside
      className={`pf-ad-slot${className ? ` ${className}` : ''}`}
      aria-label="Advertisement"
      data-ad-slot={slot}
      style={{ maxWidth: banner.width }}
    >
      <span className="pf-ad-label">Sponsored</span>
      <a
        ref={ref}
        className="pf-ad-link"
        href={adClickUrl(banner, path)}
        target="_blank"
        rel="sponsored noopener"
        onClick={() => analytics.track('ad_click', { banner_id: banner.id, slot })}
      >
        <img
          src={banner.imageUrl}
          alt={banner.alt}
          width={banner.width}
          height={banner.height}
          loading="lazy"
          decoding="async"
          style={{ aspectRatio: `${banner.width} / ${banner.height}` }}
        />
      </a>
    </aside>
  );
}

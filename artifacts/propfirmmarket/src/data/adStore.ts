/** Direct-sold banner slots (mirrors the ad_banners.slot check in the back office). */
export const AD_SLOTS = ['home_top', 'directory_top', 'sidebar', 'in_content_1', 'in_content_2'] as const;
export type AdSlotName = (typeof AD_SLOTS)[number];

/** A banner from GET /api/ads. */
export interface AdBanner {
  id: string;
  slot: AdSlotName;
  advertiser: string;
  imageUrl: string;
  linkUrl: string;
  alt: string;
  width: number;
  height: number;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isHttpUrl(v: unknown): v is string {
  if (typeof v !== 'string') return false;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isPositiveInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v > 0;
}

/** Keeps only well-formed banners from an /api/ads payload; anything else yields []. */
export function parseAdsPayload(payload: unknown): AdBanner[] {
  if (!payload || typeof payload !== 'object') return [];
  const list = (payload as { banners?: unknown }).banners;
  if (!Array.isArray(list)) return [];
  const out: AdBanner[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const b = item as Record<string, unknown>;
    if (
      typeof b.id !== 'string' || !UUID_RE.test(b.id) ||
      typeof b.slot !== 'string' || !(AD_SLOTS as readonly string[]).includes(b.slot) ||
      !isHttpUrl(b.imageUrl) || !isHttpUrl(b.linkUrl) ||
      !isPositiveInt(b.width) || !isPositiveInt(b.height)
    ) continue;
    out.push({
      id: b.id,
      slot: b.slot as AdSlotName,
      advertiser: typeof b.advertiser === 'string' ? b.advertiser : '',
      imageUrl: b.imageUrl,
      linkUrl: b.linkUrl,
      alt: typeof b.alt === 'string' ? b.alt : '',
      width: b.width,
      height: b.height,
    });
  }
  return out;
}

/** Banners loaded by hydrateAds() before the first render; empty when /api/ads failed. */
let banners: AdBanner[] = [];

export function setBanners(next: AdBanner[]): void {
  banners = next;
}

export function getBanners(): AdBanner[] {
  return banners;
}

/** One banner for the slot, chosen at random when several run (rotation per page view). */
export function pickBanner(slot: AdSlotName, random: () => number = Math.random): AdBanner | null {
  const candidates = banners.filter((b) => b.slot === slot);
  if (candidates.length === 0) return null;
  const index = Math.min(candidates.length - 1, Math.floor(random() * candidates.length));
  return candidates[index];
}

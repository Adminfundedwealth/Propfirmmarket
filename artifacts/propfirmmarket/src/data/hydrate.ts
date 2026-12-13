import { firms, type Firm } from './firms';
import { setCatalogMode, setRemoteProfiles, type CatalogMode } from './catalogStore';
import { parseAdsPayload, setBanners } from './adStore';
import type { ChallengeRuleProfileSource } from '../lib/challengeService';
import { withoutIndiaTags } from '../lib/rbiAlert';

interface CatalogPayload {
  firms?: Firm[];
  profiles?: ChallengeRuleProfileSource[];
}

/**
 * Firms that have shut down, kept off the site even if the live catalog still has them.
 * 8: True Forex Funds (closed May 2024). 30: My Flash Funding (taken over by Sway Funded, July 2024).
 * 51: ATFunded (paused and refunding since June 2026).
 */
const CLOSED_FIRM_IDS = new Set([8, 30, 51]);

/**
 * Frozen snapshot of the bundled firms, taken at module load (before hydrateCatalog splices
 * the shared array). Lets lookups fall back to a bundled entry the live catalog lacks.
 */
export const bundledFirms: readonly Firm[] = Object.freeze(firms.slice());

// Bundled position of each firm id, captured before any hydration. Components rely on
// array order (e.g. FundedWealth first), so remote firms are kept in this order.
const bundledIndex = new Map(bundledFirms.map((firm, index) => [firm.id, index]));

/** Bundled ids keep their bundled order; unknown ids follow in catalog order. */
export function orderLikeBundled(remote: Firm[]): Firm[] {
  const known = remote.filter((firm) => bundledIndex.has(firm.id));
  const unknown = remote.filter((firm) => !bundledIndex.has(firm.id));
  known.sort((a, b) => bundledIndex.get(a.id)! - bundledIndex.get(b.id)!);
  return [...known, ...unknown];
}

/**
 * Loads the live catalog and swaps it into the shared `firms` array in place, so every
 * module that imported `firms` sees it. Any failure (timeout, non-200, bad or empty
 * payload) keeps the bundled data. The result is also recorded via setCatalogMode.
 */
export async function hydrateCatalog(
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 3000,
): Promise<CatalogMode> {
  const mode = await loadCatalog(fetchImpl, timeoutMs);
  setCatalogMode(mode);
  return mode;
}

/**
 * GETs a JSON endpoint, giving up after timeoutMs. Resolves null on timeout, non-2xx or any
 * error; never rejects.
 */
async function fetchJsonWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  timeoutMs: number,
): Promise<unknown> {
  const controller = typeof AbortController === 'undefined' ? undefined : new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      controller?.abort();
      resolve(null);
    }, timeoutMs);
  });

  try {
    const load = (async (): Promise<unknown> => {
      const res = await fetchImpl(url, {
        headers: { Accept: 'application/json' },
        signal: controller?.signal,
      });
      if (!res.ok) return null;
      return (await res.json()) as unknown;
    })();
    return await Promise.race([load, timeout]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function loadCatalog(fetchImpl: typeof fetch, timeoutMs: number): Promise<CatalogMode> {
  try {
    const payload = (await fetchJsonWithTimeout(fetchImpl, '/api/catalog', timeoutMs)) as CatalogPayload | null;
    if (!payload || !Array.isArray(payload.firms) || payload.firms.length === 0) return 'fallback';

    firms.splice(0, firms.length, ...orderLikeBundled(payload.firms.filter((f) => !CLOSED_FIRM_IDS.has(f.id))).map(withoutIndiaTags));
    setRemoteProfiles(Array.isArray(payload.profiles) ? payload.profiles : []);
    return 'remote';
  } catch {
    return 'fallback';
  }
}

/**
 * Loads the running ad banners into the ad store (same timeout as the catalog, run in
 * parallel with it). Any failure leaves no banners, so no ad slot renders. Returns the count.
 */
export async function hydrateAds(fetchImpl: typeof fetch = fetch, timeoutMs = 3000): Promise<number> {
  try {
    const banners = parseAdsPayload(await fetchJsonWithTimeout(fetchImpl, '/api/ads', timeoutMs));
    setBanners(banners);
    return banners.length;
  } catch {
    setBanners([]);
    return 0;
  }
}

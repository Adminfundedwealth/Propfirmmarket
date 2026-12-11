import { firms, type Firm } from './firms';
import { setRemoteProfiles } from './catalogStore';
import type { ChallengeRuleProfileSource } from '../lib/challengeService';

interface CatalogPayload {
  firms?: Firm[];
  profiles?: ChallengeRuleProfileSource[];
}

// Bundled position of each firm id, captured before any hydration. Components rely on
// array order (e.g. FundedWealth first), so remote firms are kept in this order.
const bundledIndex = new Map(firms.map((firm, index) => [firm.id, index]));

// Firms whose bundled data has a real affiliate URL. Only these are sent through /go:
// /go redirects firms without an affiliate URL to the homepage, which would replace a
// working firm-website link. Captured before hydration so both modes agree.
const affiliateIds = new Set(firms.filter((firm) => /^https?:\/\//.test(firm.aff)).map((firm) => firm.id));

export function hasAffiliateLink(firm: Pick<Firm, 'id'>): boolean {
  return affiliateIds.has(firm.id);
}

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
 * payload) keeps the bundled data.
 */
export async function hydrateCatalog(
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 3000,
): Promise<'remote' | 'fallback'> {
  const controller = typeof AbortController === 'undefined' ? undefined : new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      controller?.abort();
      resolve(null);
    }, timeoutMs);
  });

  try {
    const load = (async (): Promise<CatalogPayload | null> => {
      const res = await fetchImpl('/api/catalog', {
        headers: { Accept: 'application/json' },
        signal: controller?.signal,
      });
      if (!res.ok) return null;
      return (await res.json()) as CatalogPayload;
    })();
    const payload = await Promise.race([load, timeout]);
    if (!payload || !Array.isArray(payload.firms) || payload.firms.length === 0) return 'fallback';

    firms.splice(0, firms.length, ...orderLikeBundled(payload.firms));
    setRemoteProfiles(Array.isArray(payload.profiles) ? payload.profiles : []);
    return 'remote';
  } catch {
    return 'fallback';
  } finally {
    clearTimeout(timer);
  }
}

import { firms, type Firm } from './firms';
import { setCatalogMode, setRemoteProfiles, type CatalogMode } from './catalogStore';
import type { ChallengeRuleProfileSource } from '../lib/challengeService';

interface CatalogPayload {
  firms?: Firm[];
  profiles?: ChallengeRuleProfileSource[];
}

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

async function loadCatalog(fetchImpl: typeof fetch, timeoutMs: number): Promise<CatalogMode> {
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

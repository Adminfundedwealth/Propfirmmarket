export type CachedLoaderOptions = {
  ttlMs: number;
  /** After a failed refresh with a stale cache, wait this long before retrying the source. */
  retryBackoffMs: number;
  now?: () => number;
  onError?: (err: unknown) => void;
};

export interface CachedLoader<T> {
  /** Fresh cached value, else a refresh. Rejects only when the source fails and nothing is cached. */
  get(): Promise<T>;
}

/**
 * In-memory cache in front of an async source: values are reused for `ttlMs`, concurrent
 * refreshes share one in-flight promise, and a failed refresh serves the stale value (retrying
 * the source after `retryBackoffMs` instead of on every request).
 */
export function createCachedLoader<T>(
  load: () => Promise<T>,
  opts: CachedLoaderOptions,
): CachedLoader<T> {
  const now = opts.now ?? Date.now;
  let cache: { value: T; at: number } | null = null;
  let inFlight: Promise<T> | null = null;

  function refresh(): Promise<T> {
    if (!inFlight) {
      inFlight = load()
        .then(
          (value) => {
            cache = { value, at: now() };
            return value;
          },
          (err: unknown) => {
            opts.onError?.(err);
            if (cache) {
              // Keep serving stale, but don't hit a down source on every request.
              cache.at = now() - opts.ttlMs + opts.retryBackoffMs;
              return cache.value;
            }
            throw err;
          },
        )
        .finally(() => {
          inFlight = null;
        });
    }
    return inFlight;
  }

  return {
    get() {
      if (cache && now() - cache.at < opts.ttlMs) return Promise.resolve(cache.value);
      return refresh();
    },
  };
}

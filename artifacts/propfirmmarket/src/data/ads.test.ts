import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AdBanner } from './adStore';
import type { Firm } from './firms';

const ID_A = '5f0c2d64-8a3e-4c51-9b7a-0d2f3e4a5b6c';
const ID_B = '00000000-0000-4000-8000-000000000000';

function banner(patch: Partial<AdBanner> = {}): AdBanner {
  return {
    id: ID_A,
    slot: 'home_top',
    advertiser: 'Acme',
    imageUrl: 'https://cdn.example.com/a.png',
    linkUrl: 'https://acme.example.com/',
    alt: 'Acme banner',
    width: 970,
    height: 250,
    ...patch,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

async function load() {
  vi.resetModules();
  const store = await import('./adStore');
  const hydrate = await import('./hydrate');
  return { ...store, ...hydrate };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('parseAdsPayload', () => {
  it('keeps well-formed banners only', async () => {
    const { parseAdsPayload } = await load();
    const good = banner();
    const parsed = parseAdsPayload({
      banners: [
        good,
        banner({ id: 'not-a-uuid' }),
        banner({ slot: 'popup' as AdBanner['slot'] }),
        banner({ linkUrl: 'javascript:alert(1)' }),
        banner({ imageUrl: 'data:image/png;base64,xx' }),
        banner({ width: 0 }),
        banner({ height: 1.5 }),
        null,
      ],
    });
    expect(parsed).toEqual([good]);
  });

  it('returns [] for anything that is not a banners payload', async () => {
    const { parseAdsPayload } = await load();
    expect(parseAdsPayload(null)).toEqual([]);
    expect(parseAdsPayload({ error: 'ads_unavailable' })).toEqual([]);
    expect(parseAdsPayload({ banners: 'x' })).toEqual([]);
  });
});

describe('hydrateAds', () => {
  it('loads banners from /api/ads', async () => {
    const { hydrateAds, getBanners } = await load();
    const fetchImpl = vi.fn(async () => jsonResponse({ banners: [banner()] }));
    await expect(hydrateAds(fetchImpl as unknown as typeof fetch)).resolves.toBe(1);
    expect(fetchImpl).toHaveBeenCalledWith('/api/ads', expect.anything());
    expect(getBanners()).toEqual([banner()]);
  });

  it('leaves no banners on 503', async () => {
    const { hydrateAds, getBanners } = await load();
    const fetchImpl = vi.fn(async () => jsonResponse({ error: 'ads_unavailable' }, 503));
    await expect(hydrateAds(fetchImpl as unknown as typeof fetch)).resolves.toBe(0);
    expect(getBanners()).toEqual([]);
  });

  it('leaves no banners on network error', async () => {
    const { hydrateAds, getBanners } = await load();
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('network');
    });
    await expect(hydrateAds(fetchImpl as unknown as typeof fetch)).resolves.toBe(0);
    expect(getBanners()).toEqual([]);
  });

  it('gives up after the timeout', async () => {
    vi.useFakeTimers();
    const { hydrateAds, getBanners } = await load();
    const fetchImpl = vi.fn(() => new Promise<Response>(() => {}));
    const pending = hydrateAds(fetchImpl as unknown as typeof fetch, 3000);
    await vi.advanceTimersByTimeAsync(3000);
    await expect(pending).resolves.toBe(0);
    expect(getBanners()).toEqual([]);
  });
});

describe('pickBanner', () => {
  it('returns null when the slot has no banner', async () => {
    const { pickBanner, setBanners } = await load();
    setBanners([banner({ slot: 'sidebar' })]);
    expect(pickBanner('home_top')).toBeNull();
  });

  it('rotates randomly between banners of the same slot', async () => {
    const { pickBanner, setBanners } = await load();
    const a = banner();
    const b = banner({ id: ID_B });
    setBanners([a, banner({ slot: 'sidebar', id: ID_B }), b]);
    expect(pickBanner('home_top', () => 0)).toBe(a);
    expect(pickBanner('home_top', () => 0.99)).toBe(b);
    expect(pickBanner('home_top', () => 1)).toBe(b);
  });
});

describe('ad helpers', () => {
  it('isAdFreePath covers legal, contact and advertise pages', async () => {
    const { isAdFreePath } = await import('../lib/ads');
    for (const path of ['/privacy-policy', '/terms', '/contact', '/advertise', '/disclaimer', '/about', '/about/']) {
      expect(isAdFreePath(path)).toBe(true);
    }
    for (const path of ['/', '/firms', '/challenges', '/firm/ftmo', '/blog/x']) {
      expect(isAdFreePath(path)).toBe(false);
    }
  });

  it('adClickUrl goes through /ad/<id> with the page as from', async () => {
    const { adClickUrl } = await import('../lib/ads');
    expect(adClickUrl({ id: ID_A }, '/blog/x')).toBe(`/ad/${ID_A}?from=%2Fblog%2Fx`);
    expect(adClickUrl({ id: ID_A }, '')).toBe(`/ad/${ID_A}`);
  });

  it('trackAdImpression beacons the impression to /api/ad-events', async () => {
    const sendBeacon = vi.fn(() => true);
    vi.stubGlobal('navigator', { sendBeacon });
    const { trackAdImpression } = await import('../lib/ads');
    trackAdImpression({ id: ID_A }, '/firms');
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, blob] = sendBeacon.mock.calls[0] as unknown as [string, Blob];
    expect(url).toBe('/api/ad-events');
    expect(JSON.parse(await blob.text())).toEqual({ id: ID_A, kind: 'impression', page: '/firms' });
  });

  it('the AdSense fallback stays off without a publisher id', async () => {
    const { adSenseFallbackEnabled } = await import('../lib/ads');
    expect(adSenseFallbackEnabled()).toBe(false);
  });
});

describe('getFeaturedFirms', () => {
  it('keeps featured firms in list order and ignores bundled ones', async () => {
    const { getFeaturedFirms } = await import('../components/SponsoredFirms');
    const { firms } = await import('./firms');
    const list: Firm[] = [
      { ...firms[0], featured: false },
      { ...firms[1], featured: true },
      firms[2],
      { ...firms[3], featured: true },
    ];
    expect(getFeaturedFirms(list).map((f) => f.id)).toEqual([firms[1].id, firms[3].id]);
    expect(getFeaturedFirms(firms)).toEqual([]);
  });
});

describe('splitHtmlAfterBlocks', () => {
  it('cuts after the 2nd and 5th top-level blocks', async () => {
    const { splitHtmlAfterBlocks } = await import('../lib/htmlBlocks');
    const html = '<h2>A</h2>\n<p>1 <strong>b</strong></p>\n<ul><li>x</li><li>y</li></ul>\n<p>2<br>3</p>\n<table><tr><td>t</td></tr></table>\n<p>end</p>';
    const { segments, cutAt } = splitHtmlAfterBlocks(html, [2, 5]);
    expect(cutAt).toEqual([2, 5]);
    expect(segments).toEqual([
      '<h2>A</h2>\n<p>1 <strong>b</strong></p>',
      '\n<ul><li>x</li><li>y</li></ul>\n<p>2<br>3</p>\n<table><tr><td>t</td></tr></table>',
      '\n<p>end</p>',
    ]);
    expect(segments.join('')).toBe(html);
  });

  it('skips cuts that would leave nothing after them', async () => {
    const { splitHtmlAfterBlocks } = await import('../lib/htmlBlocks');
    const html = '<p>1</p><p>2</p><p>3</p>';
    expect(splitHtmlAfterBlocks(html, [2, 5])).toEqual({ segments: ['<p>1</p><p>2</p>', '<p>3</p>'], cutAt: [2] });
    expect(splitHtmlAfterBlocks('<p>1</p><p>2</p>', [2, 5])).toEqual({ segments: ['<p>1</p><p>2</p>'], cutAt: [] });
  });
});

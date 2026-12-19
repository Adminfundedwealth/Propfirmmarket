import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Firm } from './firms';
import type { ChallengeRuleProfileSource } from '../lib/challengeService';

// Each test gets fresh module instances: hydration mutates the shared `firms` array.
async function load() {
  vi.resetModules();
  const firmsMod = await import('./firms');
  const hydrateMod = await import('./hydrate');
  const store = await import('./catalogStore');
  return { ...firmsMod, ...hydrateMod, ...store };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function remoteFirm(base: Firm, patch: Partial<Firm> = {}): Firm {
  return { ...base, slug: base.name.toLowerCase(), aff: `/go/${base.name.toLowerCase()}`, ...patch };
}

const profile = (firmId: number): ChallengeRuleProfileSource => ({
  firmId, profitTarget1: 9, profitTarget2: 4, dailyDrawdown: 5, maxDrawdown: 10,
  minTradeDays: 3, maxTradeDays: null, leverageFx: '1:50', newsTrading: true,
  weekendHold: false, resetFee: null, refundable: true, activationFee: 0,
});

describe('bundled data', () => {
  it('has a website for every firm outside the Indian market', async () => {
    const { firms } = await load();
    const { firmDomains } = await import('./firmDomains');
    const missing = firms.filter((f) => f.market !== 'india' && !firmDomains[f.id]).map((f) => f.name);
    expect(missing).toEqual([]);
  });
});

describe('hydrateCatalog', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('replaces firms in place', async () => {
    const { firms, hydrateCatalog } = await load();
    const ref = firms;
    const remote = [remoteFirm(firms[0], { name: 'Remote A' }), remoteFirm(firms[1])];
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: remote, profiles: [], generatedAt: 'x' }));

    const mode = await hydrateCatalog(fetchImpl as unknown as typeof fetch);

    expect(mode).toBe('remote');
    expect(fetchImpl).toHaveBeenCalledWith('/api/catalog', expect.anything());
    expect(firms).toBe(ref);
    expect(firms).toHaveLength(2);
    expect(firms[0].name).toBe('Remote A');
  });

  it('never shows a closed firm the live catalog still has', async () => {
    const { firms, hydrateCatalog } = await load();
    const closed = remoteFirm(firms[0], { id: 8, name: 'True Forex' });
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: [closed, remoteFirm(firms[0])], profiles: [] }));

    await expect(hydrateCatalog(fetchImpl as unknown as typeof fetch)).resolves.toBe('remote');
    expect(firms).toHaveLength(1);
    expect(firms[0].name).not.toBe('True Forex');
  });

  it('falls back on timeout', async () => {
    vi.useFakeTimers();
    const { firms, hydrateCatalog } = await load();
    const fetchImpl = vi.fn(() => new Promise<Response>(() => {}));

    const pending = hydrateCatalog(fetchImpl as unknown as typeof fetch, 3000);
    await vi.advanceTimersByTimeAsync(3000);

    await expect(pending).resolves.toBe('fallback');
    expect(firms).toHaveLength(71);
  });

  it('falls back on 503', async () => {
    const { firms, hydrateCatalog, getRemoteProfiles } = await load();
    const fetchImpl = vi.fn(async () => jsonResponse({ error: 'catalog_unavailable' }, 503));

    await expect(hydrateCatalog(fetchImpl as unknown as typeof fetch)).resolves.toBe('fallback');
    expect(firms).toHaveLength(71);
    expect(getRemoteProfiles()).toBeNull();
  });

  it('falls back on network error', async () => {
    const { firms, hydrateCatalog } = await load();
    const fetchImpl = vi.fn(async () => { throw new TypeError('network'); });

    await expect(hydrateCatalog(fetchImpl as unknown as typeof fetch)).resolves.toBe('fallback');
    expect(firms).toHaveLength(71);
  });

  it('falls back on empty firms list', async () => {
    const { firms, hydrateCatalog, getRemoteProfiles } = await load();
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: [], profiles: [profile(100)], generatedAt: 'x' }));

    await expect(hydrateCatalog(fetchImpl as unknown as typeof fetch)).resolves.toBe('fallback');
    expect(firms).toHaveLength(71);
    expect(getRemoteProfiles()).toBeNull();
  });

  it('sets remote profiles', async () => {
    const { firms, hydrateCatalog, getRemoteProfiles } = await load();
    const profiles = [profile(firms[0].id)];
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: [remoteFirm(firms[0])], profiles, generatedAt: 'x' }));

    await hydrateCatalog(fetchImpl as unknown as typeof fetch);

    expect(getRemoteProfiles()).toEqual(profiles);
  });

  it('keeps the bundled order and the FundedWealth pin when the catalog order differs', async () => {
    const { firms, hydrateCatalog } = await load();
    const bundledIds = firms.map((f) => f.id);
    expect(firms[0].name).toBe('FundedWealth');

    const unknownA = remoteFirm(firms[5], { id: 900001, name: 'New Firm A' });
    const unknownB = remoteFirm(firms[6], { id: 900002, name: 'New Firm B' });
    // Catalog order: an unknown firm first, then the bundled firms reversed, then another unknown.
    const remote = [unknownA, ...firms.slice().reverse().map((f) => remoteFirm(f)), unknownB];
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: remote, profiles: [], generatedAt: 'x' }));

    await hydrateCatalog(fetchImpl as unknown as typeof fetch);

    expect(firms.map((f) => f.id)).toEqual([...bundledIds, 900001, 900002]);
    expect(firms[0].name).toBe('FundedWealth');
    expect(firms.filter((f) => f.market === 'india')[0].name).toBe('FundedWealth');
  });

  it('modules evaluated after hydration see the remote catalog', async () => {
    const { firms, hydrateCatalog } = await load();
    const target = firms.find((f) => f.name === 'FundingPips')!;
    const fetchImpl = vi.fn(async () => jsonResponse({
      firms: [remoteFirm(target, { name: 'FundingPips Remote' })],
      profiles: [profile(target.id)],
      generatedAt: 'x',
    }));

    await hydrateCatalog(fetchImpl as unknown as typeof fetch);
    const { challengeService } = await import('../lib/challengeService');
    const list = await challengeService.list();

    expect(list.map((c) => c.firmId)).toEqual([target.id]);
    expect(list[0].profitTarget).toEqual({ kind: 'phased', percentages: [9, 4] });
    expect(list[0].firmName).toBe('FundingPips Remote');
  });

  it('drops placeholder profiles with no maximum loss, so no rules page is linked', async () => {
    const { firms, hydrateCatalog } = await load();
    const [a, b] = [firms[1], firms[2]];
    const empty = { ...profile(b.id), profitTarget1: 0, profitTarget2: null, dailyDrawdown: 0, maxDrawdown: 0, leverageFx: '' };
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: [remoteFirm(a), remoteFirm(b)], profiles: [profile(a.id), empty], generatedAt: 'x' }));

    await hydrateCatalog(fetchImpl as unknown as typeof fetch);
    const { challengeService } = await import('../lib/challengeService');
    expect((await challengeService.list()).map((c) => c.firmId)).toEqual([a.id]);
  });

  it('leaves the static RichFirm lists untouched', async () => {
    const { forexFirms, futuresFirms, hydrateCatalog, firms } = await load();
    const before = [forexFirms.length, futuresFirms.length, forexFirms[0].name];
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: [remoteFirm(firms[0])], profiles: [], generatedAt: 'x' }));

    await hydrateCatalog(fetchImpl as unknown as typeof fetch);

    expect([forexFirms.length, futuresFirms.length, forexFirms[0].name]).toEqual(before);
  });
});

describe('catalog mode', () => {
  it('is fallback before hydration and remote after a good catalog', async () => {
    const { firms, hydrateCatalog, getCatalogMode } = await load();
    expect(getCatalogMode()).toBe('fallback');
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: [remoteFirm(firms[0])], profiles: [], generatedAt: 'x' }));

    await hydrateCatalog(fetchImpl as unknown as typeof fetch);

    expect(getCatalogMode()).toBe('remote');
  });

  it('stays fallback when the catalog fails', async () => {
    const { hydrateCatalog, getCatalogMode } = await load();
    const fetchImpl = vi.fn(async () => jsonResponse({ error: 'catalog_unavailable' }, 503));

    await hydrateCatalog(fetchImpl as unknown as typeof fetch);

    expect(getCatalogMode()).toBe('fallback');
  });
});

describe('visitUrl', () => {
  async function loadTrack() {
    const mods = await load();
    const track = await import('../lib/track');
    return { ...mods, ...track };
  }

  it('remote mode sends firms through /go', async () => {
    const { firms, setCatalogMode, visitUrl } = await loadTrack();
    setCatalogMode('remote');
    const fw = firms.find((f) => f.name === 'FundedWealth')!;
    const pips = firms.find((f) => f.name === 'FundingPips')!;

    expect(visitUrl({ ...fw, slug: 'fundedwealth' })).toBe('/go/fundedwealth');
    expect(visitUrl({ ...pips, slug: 'fundingpips' })).toBe('/go/fundingpips');
    expect(visitUrl({ id: 999999, name: 'No Domain Firm', aff: '/go/no-domain-firm' })).toBe('/go/no-domain-firm');
  });

  it('remote mode returns no link for a firm the catalog marks as having no url', async () => {
    const { setCatalogMode, visitUrl } = await loadTrack();
    setCatalogMode('remote');
    expect(visitUrl({ id: 101, name: 'India Firm', slug: 'india-firm', aff: '' })).toBe('');
  });

  it('remote mode adds the current page as from', async () => {
    const { setCatalogMode, visitUrl } = await loadTrack();
    setCatalogMode('remote');
    vi.stubGlobal('location', { pathname: '/firm/ftmo-1' });
    try {
      expect(visitUrl({ id: 11, name: 'FundingPips', slug: 'fundingpips', aff: '/go/fundingpips' })).toBe('/go/fundingpips?from=%2Ffirm%2Fftmo-1');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('fallback mode uses the bundled affiliate url, else the firm domain, else empty', async () => {
    const { firms, setCatalogMode, visitUrl } = await loadTrack();
    setCatalogMode('fallback');
    const fw = firms.find((f) => f.name === 'FundedWealth')!;
    const pips = firms.find((f) => f.name === 'FundingPips')!;

    expect(fw.aff).toMatch(/^https:\/\//);
    expect(visitUrl(fw)).toBe(fw.aff);
    expect(visitUrl(pips)).toBe('https://fundingpips.com');
    expect(visitUrl({ id: 999999, name: 'No Domain Firm', aff: '#' })).toBe('');
  });
});

describe('track', () => {
  const sendBeacon = vi.fn(() => true);

  beforeEach(() => {
    sendBeacon.mockClear();
    vi.stubGlobal('navigator', { sendBeacon });
    vi.stubGlobal('location', { pathname: '/firm/ftmo-1' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("slugify('Bharath Funded Trader') === 'bharath-funded-trader'", async () => {
    const { slugify } = await import('../lib/track');
    expect(slugify('Bharath Funded Trader')).toBe('bharath-funded-trader');
    expect(slugify('  The 5%ers  ')).toBe('the-5-ers');
    expect(slugify('FT+ -- Plus!')).toBe('ft-plus');
  });

  it('goUrl uses the catalog slug, else the slugified name, and appends the page path', async () => {
    const { goUrl } = await import('../lib/track');
    expect(goUrl({ name: 'Funded Trading Plus', slug: 'ftp' })).toBe('/go/ftp?from=%2Ffirm%2Fftmo-1');
    expect(goUrl({ name: 'Funded Trading Plus' })).toBe('/go/funded-trading-plus?from=%2Ffirm%2Fftmo-1');
  });

  it('goUrl omits from when there is no location', async () => {
    const { goUrl } = await import('../lib/track');
    vi.stubGlobal('location', undefined);
    expect(goUrl({ name: 'X', slug: 'x' })).toBe('/go/x');
  });

  it('trackCopy sends a copy_code beacon', async () => {
    const { trackCopy } = await import('../lib/track');
    trackCopy({ name: 'Bharath Funded Trader' }, 'MARKET10');

    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, blob] = sendBeacon.mock.calls[0] as unknown as [string, Blob];
    expect(url).toBe('/api/clicks');
    expect(blob.type).toBe('application/json');
    expect(JSON.parse(await blob.text())).toEqual({
      slug: 'bharath-funded-trader',
      kind: 'copy_code',
      code: 'MARKET10',
      page: '/firm/ftmo-1',
    });
  });

  it('trackCopy never throws', async () => {
    const { trackCopy } = await import('../lib/track');
    sendBeacon.mockImplementationOnce(() => { throw new Error('boom'); });
    expect(() => trackCopy({ name: 'X' }, 'C')).not.toThrow();
    vi.stubGlobal('navigator', undefined);
    expect(() => trackCopy({ name: 'X' }, 'C')).not.toThrow();
  });
});

describe('featured firm lookups survive a catalog without them', () => {
  const FEATURED = ['FundedWealth', 'FundingPips', 'Apex Trader', 'Crypto Fund Trader'];

  it('bundledFirms is a frozen snapshot taken before hydration', async () => {
    const { firms, bundledFirms, hydrateCatalog } = await load();
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: [remoteFirm(firms[0])], profiles: [], generatedAt: 'x' }));

    await hydrateCatalog(fetchImpl as unknown as typeof fetch);

    expect(firms).toHaveLength(1);
    expect(bundledFirms).toHaveLength(71);
    expect(Object.isFrozen(bundledFirms)).toBe(true);
  });

  it('HeroSponsors still gets 4 firms when FundingPips is missing from the catalog', async () => {
    const { firms, hydrateCatalog } = await load();
    const remote = firms.filter((f) => f.name !== 'FundingPips').map((f) => remoteFirm(f));
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: remote, profiles: [], generatedAt: 'x' }));

    await hydrateCatalog(fetchImpl as unknown as typeof fetch);
    expect(firms.some((f) => f.name === 'FundingPips')).toBe(false);
    const { resolveFirmsByName } = await import('../lib/firmService');

    const featured = resolveFirmsByName(FEATURED);
    expect(featured.map((f) => f.name)).toEqual(FEATURED);
    // The hydrated entry wins when present.
    expect(featured[0].slug).toBe('fundedwealth');
    expect(featured[1].slug).toBeUndefined();
  });

  it('drops a name that is in neither the catalog nor the bundle', async () => {
    await load();
    const { resolveFirmsByName } = await import('../lib/firmService');
    expect(resolveFirmsByName(['FundedWealth', 'Nope Capital']).map((f) => f.name)).toEqual(['FundedWealth']);
  });

  it('resolveFirmsById falls back to the bundled entry and keeps order', async () => {
    const { firms, hydrateCatalog } = await load();
    const ftmo = firms.find((f) => f.id === 1);
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: [remoteFirm(firms[0])], profiles: [], generatedAt: 'x' }));

    await hydrateCatalog(fetchImpl as unknown as typeof fetch);
    const { resolveFirmsById } = await import('../lib/firmService');

    expect(resolveFirmsById([1, 100, 999999]).map((f) => f.id)).toEqual([1, 100]);
    expect(resolveFirmsById([1])[0]).toBe(ftmo);
  });
});

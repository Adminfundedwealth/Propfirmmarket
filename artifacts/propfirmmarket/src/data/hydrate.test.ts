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

  it('falls back on timeout', async () => {
    vi.useFakeTimers();
    const { firms, hydrateCatalog } = await load();
    const fetchImpl = vi.fn(() => new Promise<Response>(() => {}));

    const pending = hydrateCatalog(fetchImpl as unknown as typeof fetch, 3000);
    await vi.advanceTimersByTimeAsync(3000);

    await expect(pending).resolves.toBe('fallback');
    expect(firms).toHaveLength(74);
  });

  it('falls back on 503', async () => {
    const { firms, hydrateCatalog, getRemoteProfiles } = await load();
    const fetchImpl = vi.fn(async () => jsonResponse({ error: 'catalog_unavailable' }, 503));

    await expect(hydrateCatalog(fetchImpl as unknown as typeof fetch)).resolves.toBe('fallback');
    expect(firms).toHaveLength(74);
    expect(getRemoteProfiles()).toBeNull();
  });

  it('falls back on network error', async () => {
    const { firms, hydrateCatalog } = await load();
    const fetchImpl = vi.fn(async () => { throw new TypeError('network'); });

    await expect(hydrateCatalog(fetchImpl as unknown as typeof fetch)).resolves.toBe('fallback');
    expect(firms).toHaveLength(74);
  });

  it('falls back on empty firms list', async () => {
    const { firms, hydrateCatalog, getRemoteProfiles } = await load();
    const fetchImpl = vi.fn(async () => jsonResponse({ firms: [], profiles: [profile(100)], generatedAt: 'x' }));

    await expect(hydrateCatalog(fetchImpl as unknown as typeof fetch)).resolves.toBe('fallback');
    expect(firms).toHaveLength(74);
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

  it('remote mode sends every firm through /go', async () => {
    const { firms, setCatalogMode, visitUrl } = await loadTrack();
    setCatalogMode('remote');
    const fw = firms.find((f) => f.name === 'FundedWealth')!;
    const ftmo = firms.find((f) => f.name === 'FTMO')!;

    expect(visitUrl({ ...fw, slug: 'fundedwealth' })).toBe('/go/fundedwealth');
    expect(visitUrl({ ...ftmo, slug: 'ftmo' })).toBe('/go/ftmo');
    expect(visitUrl({ id: 999999, name: 'No Domain Firm', aff: '/go/no-domain-firm' })).toBe('/go/no-domain-firm');
  });

  it('fallback mode uses the bundled affiliate url, else the firm domain, else empty', async () => {
    const { firms, setCatalogMode, visitUrl } = await loadTrack();
    setCatalogMode('fallback');
    const fw = firms.find((f) => f.name === 'FundedWealth')!;
    const ftmo = firms.find((f) => f.name === 'FTMO')!;

    expect(fw.aff).toMatch(/^https:\/\//);
    expect(visitUrl(fw)).toBe(fw.aff);
    expect(visitUrl(ftmo)).toBe('https://ftmo.com');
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

  it('goUrl uses the catalog slug, else the slugified name', async () => {
    const { goUrl } = await import('../lib/track');
    expect(goUrl({ name: 'Funded Trading Plus', slug: 'ftp' })).toBe('/go/ftp');
    expect(goUrl({ name: 'Funded Trading Plus' })).toBe('/go/funded-trading-plus');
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

import { describe, expect, it } from 'vitest';
import { verifiedPrograms } from '../data/verifiedChallenges';
import { blogGuides } from './blogGuides';
import { guidePages } from './guidePages';
import { toolPages } from './toolPages';
import { FOREX_PAIRS, drawdown, findAccounts, forexLots, indexLots, lossesToReach } from './tradeTools';

const pair = (id: string) => FOREX_PAIRS.find((p) => p.id === id)!;
const program = (id: string) => verifiedPrograms.find((p) => p.id === id)!;

describe('position size', () => {
  it('rounds lots down so the loss stays inside the risk', () => {
    expect(indexLots({ account: 1000000, riskPct: 1, stopPoints: 30, lotSize: 65 })).toMatchObject({ riskAmount: 10000, lossPerLot: 1950, lots: 5, units: 325, actualRisk: 9750 });
    expect(indexLots({ account: 100000, riskPct: 1, stopPoints: 30, lotSize: 65 })!.lots).toBe(0);
  });

  it('limits option buying to what the account can pay', () => {
    const r = indexLots({ account: 100000, riskPct: 5, stopPoints: 5, lotSize: 65, premium: 300 })!;
    expect(r.lots).toBe(5);
    expect(r.limitedByCash).toBe(true);
  });

  it('handles forex pairs quoted in dollars, in other currencies, and gold', () => {
    expect(forexLots({ account: 10000, riskPct: 1, entry: 1.1, stop: 1.098, pair: pair('EURUSD') })).toMatchObject({ lots: 0.5, pips: 20, actualRisk: 100 });
    const jpy = forexLots({ account: 10000, riskPct: 1, entry: 150.5, stop: 150, pair: pair('USDJPY') })!;
    expect(jpy.pips).toBe(50);
    expect(jpy.lossPerLot).toBeCloseTo(333.33, 2);
    expect(jpy.lots).toBe(0.3);
    expect(forexLots({ account: 10000, riskPct: 1, entry: 4000, stop: 3990, pair: pair('XAUUSD') })!.lots).toBe(0.1);
  });

  it('returns nothing for empty or impossible input', () => {
    expect(indexLots({ account: NaN, riskPct: 1, stopPoints: 10, lotSize: 65 })).toBeNull();
    expect(forexLots({ account: 10000, riskPct: 1, entry: 1.1, stop: 1.1, pair: pair('EURUSD') })).toBeNull();
  });

  it('counts losses to a limit without float errors', () => {
    expect(lossesToReach(3, 1)).toBe(3);
    expect(lossesToReach(3, 0.3)).toBe(10);
    expect(lossesToReach(5, 2)).toBe(3);
  });
});

describe('drawdown', () => {
  const size = 1000000;

  it('uses the initial balance or the day\'s balance, as the firm says', () => {
    expect(drawdown({ program: program('ftmo-2step'), accountSize: 100000, dayStart: 104000, peak: 104000, current: 103000 })).toMatchObject({ dailyLevel: 99000, maxLevel: 90000, room: 4000, first: 'daily' });
    expect(drawdown({ program: program('niftyprop-2step'), accountSize: size, dayStart: 1100000, peak: 1100000, current: 1100000 })).toMatchObject({ dailyAmount: 55000, dailyLevel: 1045000 });
  });

  it('uses the safer balance when the firm does not say which', () => {
    const r = drawdown({ program: program('propfunded-2step'), accountSize: size, dayStart: 1100000, peak: size, current: 1100000 })!;
    expect(r.dailyAmount).toBe(40000);
    expect(r.dailyBasisUnclear).toBe(true);
  });

  it('trails the high point and stops at the starting balance where the firm says so', () => {
    const at = (peak: number) => drawdown({ program: program('niftyprop-instant'), accountSize: size, dayStart: peak, peak, current: peak })!;
    expect(at(1020000)).toMatchObject({ maxLevel: 970000, locked: false });
    expect(at(1080000)).toMatchObject({ maxLevel: 1000000, locked: true });
  });

  it('picks the limit that is hit first and shows a broken one', () => {
    expect(drawdown({ program: program('niftyprop-2step'), accountSize: size, dayStart: 920000, peak: size, current: 910000 })).toMatchObject({ first: 'max', room: 10000 });
    expect(drawdown({ program: program('niftyprop-2step'), accountSize: size, dayStart: size, peak: size, current: 940000 })!.room).toBeLessThanOrEqual(0);
  });

  it('works for every program', () => {
    for (const p of verifiedPrograms) {
      const s = p.sizes[0].accountSize;
      const r = drawdown({ program: p, accountSize: s, dayStart: s, peak: s, current: s })!;
      expect(r.room === null || r.room > 0, p.id).toBe(true);
    }
  });
});

describe('finder', () => {
  const ids = (m: ReturnType<typeof findAccounts>) => m.map((x) => x.row.program.id);
  const firmIds = (m: ReturnType<typeof findAccounts>) => new Set(m.map((x) => x.row.program.firmId));

  it('never suggests firms on the RBI Alert List', () => {
    expect(firmIds(findAccounts({ market: 'forex' }))).toEqual(new Set([3, 7, 10, 11, 12, 13, 14, 15, 18, 19, 20, 21, 23, 31, 41, 44, 45, 46, 70, 72, 73]));
  });

  it('follows the option selling rules', () => {
    const found = findAccounts({ market: 'options', sellOptions: true });
    expect(firmIds(found).has(102)).toBe(false);
    expect(firmIds(found).has(100)).toBe(false);
    expect(found.find((m) => m.row.program.id === 'indiefunded-2step')!.checks).toEqual(['Option selling needs a paid add-on.']);
    const small = findAccounts({ market: 'options', sellOptions: true, maxSize: 100000 });
    expect(firmIds(small).has(108)).toBe(false);
  });

  it('keeps NiftyProp option and stock programs apart', () => {
    expect(ids(findAccounts({ market: 'options' })).some((id) => id.includes('equity'))).toBe(false);
    expect(ids(findAccounts({ market: 'stocks' }))).toContain('niftyprop-equity-2step');
    expect(ids(findAccounts({ market: 'stocks' }))).not.toContain('niftyprop-2step');
  });

  it('respects budget, size and start, clear fits first and then by fee', () => {
    const found = findAccounts({ market: 'options', start: 'instant', maxFee: 5000, minSize: 100000, maxSize: 500000, payByUpi: true });
    expect(found.length).toBeGreaterThan(0);
    for (const { row } of found) {
      expect(row.program.stepType).toBe('instant');
      expect(row.priceInr).toBeLessThanOrEqual(5000);
      expect(row.size.accountSize).toBeGreaterThanOrEqual(100000);
    }
    const order = found.map((m) => [Number(m.checks.length > 0), m.row.priceInr]);
    expect(order).toEqual([...order].sort((a, b) => a[0] - b[0] || a[1] - b[1]));
  });
});

describe('tool pages', () => {
  it('have search-length titles, full tables, no broken values and links that exist', () => {
    const known = new Set([...toolPages, ...guidePages, ...blogGuides].map((p) => p.path).concat('/best-prop-firms-india', '/challenges#sizes'));
    for (const p of toolPages) {
      expect(p.title.length, p.title).toBeLessThanOrEqual(65);
      expect(p.description.length, p.description).toBeLessThanOrEqual(170);
      expect(JSON.stringify(p), p.path).not.toMatch(/undefined|NaN|null|\[object|\b[Oo]ur (own )?firm|same team/);
      for (const s of p.sections) for (const row of s.table?.rows ?? []) expect(row.length).toBe(s.table!.columns.length);
      for (const l of p.links) expect(known.has(l.href), l.href).toBe(true);
    }
  });
});

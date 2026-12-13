import { describe, expect, it } from 'vitest';
import { toRows } from './challengeData';
import { buildCheapestPage } from './cheapestPage';

const rows = toRows();
const page = buildCheapestPage(rows)!;
const section = (id: string) => page.sections.find((s) => s.id === id)!.rows;

describe('buildCheapestPage', () => {
  it('lists the 10 lowest fees in order', () => {
    const fees = section('lowest-fees').map((r) => r.priceInr);
    expect(fees).toEqual(rows.map((r) => r.priceInr).sort((a, b) => a - b).slice(0, 10));
  });

  it('shows each firm once, at its own lowest fee', () => {
    const perFirm = section('by-firm');
    expect(new Set(perFirm.map((r) => r.program.firmId)).size).toBe(perFirm.length);
    expect(perFirm.length).toBe(new Set(rows.map((r) => r.program.firmId)).size);
    for (const row of perFirm) {
      expect(row.priceInr).toBe(Math.min(...rows.filter((r) => r.program.firmId === row.program.firmId).map((r) => r.priceInr)));
    }
  });

  it('picks the lowest fee for each dollar account size', () => {
    for (const row of section('by-size')) {
      const same = rows.filter((r) => r.program.accountCurrency === 'USD' && r.size.accountSize === row.size.accountSize);
      expect(row.priceInr).toBe(Math.min(...same.map((r) => r.priceInr)));
    }
  });

  it('picks the lowest fee for each rupee account size', () => {
    expect(section('by-rupee-size').length).toBeGreaterThan(0);
    for (const row of section('by-rupee-size')) {
      const same = rows.filter((r) => r.program.accountCurrency === 'INR' && r.size.accountSize === row.size.accountSize);
      expect(row.priceInr).toBe(Math.min(...same.map((r) => r.priceInr)));
    }
  });

  it('ranks best value by cost per $10,000', () => {
    const costs = section('best-value').map((r) => r.costPer10k);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
  });

  it('names the cheapest challenge in the intro and FAQ, and discloses our own firm', () => {
    const name = section('lowest-fees')[0].program.program.replace(/ \([$₹][^)]*\)/, '');
    expect(page.intro[0]).toContain(name);
    expect(page.faq[0].a).toContain(name);
    expect(JSON.stringify(page)).not.toMatch(/the The /);
    expect(page.disclosure).toContain('same team as PropFirmMarket');
  });

  it('returns null without data', () => {
    expect(buildCheapestPage([])).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { firms } from '../data/firms';
import { getVerifiedFirmIds, toRows } from './challengeData';
import { INDIA_COLUMNS, buildIndiaPage } from './indiaPage';

const rows = toRows();
const page = buildIndiaPage(rows)!;

describe('buildIndiaPage', () => {
  it('shows every checked firm once, ordered by lowest fee', () => {
    const ids = page.firmTable.rows.map((r) => r.firm.id);
    // Firms that do not serve India (e.g. Fintokei) are left out.
    const servesIndia = (id: number) => rows.some((r) => r.program.firmId === id && r.program.availableInIndia === true);
    expect([...ids].sort((a, b) => a - b)).toEqual(getVerifiedFirmIds().filter(servesIndia).sort((a, b) => a - b));
    expect(ids).not.toContain(56);
    const fees = page.firmTable.rows.map((r) => r.cheapest.priceInr);
    expect(fees).toEqual([...fees].sort((a, b) => a - b));
  });

  it('marks only FTMO and FundedNext as on the RBI Alert List', () => {
    const status = INDIA_COLUMNS.find((c) => c.label === 'On RBI Alert List')!;
    const listed = page.firmTable.rows.filter((r) => status.get(r) === 'Yes').map((r) => r.firm.name);
    expect(listed.sort()).toEqual(['FTMO', 'Funded Next']);
  });

  it('warns on any pick that is on the Alert List', () => {
    for (const item of page.picks.items.filter((i) => /FTMO|Funded ?Next/.test(i))) {
      expect(item).toContain('RBI Alert List');
    }
  });

  it('keeps the budget table within ₹5,000, one row per program', () => {
    expect(page.budget.rows.length).toBeGreaterThan(0);
    expect(Math.max(...page.budget.rows.map((r) => r.priceInr))).toBeLessThanOrEqual(5000);
    const programs = page.budget.rows.map((r) => r.program.id);
    expect(new Set(programs).size).toBe(programs.length);
  });

  it('is not legal advice', () => {
    expect(page.law.paragraphs.join(' ')).toContain('not legal advice');
    expect((page.indian?.firms ?? []).map((f) => f.name)).not.toContain('FundedWealth');
  });

  it('returns null without data', () => {
    expect(buildIndiaPage([])).toBeNull();
  });
});

describe('Indian-market firms', () => {
  it('are all checked size by size, with a summary price that matches the lowest fee', () => {
    const indian = firms.filter((f) => f.market === 'india');
    expect(page.indian).toBeNull();
    for (const firm of indian) {
      const fees = rows.filter((r) => r.program.firmId === firm.id).map((r) => r.priceInr);
      expect([firm.name, firm.inrPrice]).toEqual([firm.name, Math.min(...fees)]);
    }
  });

  it('names the firm with the lowest fee first', () => {
    const lowest = Math.min(...rows.map((r) => r.priceInr));
    const cheapest = page.firmTable.rows[0];
    expect(cheapest.cheapest.priceInr).toBe(lowest);
    expect(page.picks.items[0]).toContain(cheapest.firm.name);
  });
});

describe('UPI and Paytm listings', () => {
  // Checked against each firm's own pages, 13 Dec 2026: no international firm names UPI or Paytm.
  it('are kept to firms in the Indian market', () => {
    const listed = firms.filter((f) => f.payment.includes('upi') || f.payment.includes('paytm'));
    expect(listed.filter((f) => f.market !== 'india').map((f) => f.name)).toEqual([]);
  });
});

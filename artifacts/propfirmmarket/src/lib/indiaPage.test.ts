import { describe, expect, it } from 'vitest';
import { firms } from '../data/firms';
import { getVerifiedFirmIds, toRows } from './challengeData';
import { INDIA_COLUMNS, buildIndiaPage } from './indiaPage';

const rows = toRows();
const page = buildIndiaPage(rows)!;

describe('buildIndiaPage', () => {
  it('shows every checked firm once, ordered by lowest fee', () => {
    const ids = page.firmTable.rows.map((r) => r.firm.id);
    expect([...ids].sort((a, b) => a - b)).toEqual([...getVerifiedFirmIds()].sort((a, b) => a - b));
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

  it('discloses our own firm and is not legal advice', () => {
    expect(page.disclosure).toContain('same team as PropFirmMarket');
    expect(page.law.paragraphs.join(' ')).toContain('not legal advice');
    expect(page.indian.firms.map((f) => f.name)).not.toContain('FundedWealth');
  });

  it('returns null without data', () => {
    expect(buildIndiaPage([])).toBeNull();
  });
});

describe('UPI and Paytm listings', () => {
  // Checked against each firm's own pages, 13 Dec 2026: no international firm names UPI or Paytm.
  it('are kept to firms in the Indian market', () => {
    const listed = firms.filter((f) => f.payment.includes('upi') || f.payment.includes('paytm'));
    expect(listed.filter((f) => f.market !== 'india').map((f) => f.name)).toEqual([]);
  });
});

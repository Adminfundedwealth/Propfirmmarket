import { describe, expect, it } from 'vitest';
import { firms } from '../data/firms';
import { verifiedPrograms } from '../data/verifiedChallenges';
import { buildFirmFaq, faqJsonLd, formatAccountSize, getProgramsByFirmId, toRows, type ChallengeProgram } from './challengeData';

const base: ChallengeProgram = {
  id: 'test-2step', firmId: 1, program: 'Test', stepType: '2step',
  accountCurrency: 'USD', priceCurrency: 'USD', sizes: [{ accountSize: 100000, price: 500 }],
  profitTargets: [8, 5], dailyLossPct: 5, maxLossPct: 10, maxLossType: 'static',
  minTradingDays: null, maxTradingDays: null, profitSplitPct: 80, profitSplitMaxPct: null,
  payoutFrequency: null, firstPayoutDays: null, leverage: null, newsTrading: 'yes', weekendHolding: 'yes',
  eaAllowed: 'yes', copyTrading: 'unknown', consistencyRule: null, refundableFee: null, platforms: [],
  availableInIndia: true, sourceUrl: 'https://example.com', verifiedAt: '2026-12-12',
};

describe('toRows', () => {
  it('computes PT:DD, fee % and cost per 10K', () => {
    const [row] = toRows([base]);
    expect(row.key).toBe('test-2step-100000');
    expect(row.ptDdRatio).toBe(0.8);
    expect(row.feePctOfAccount).toBe(0.5);
    expect(row.costPer10k).toBe(50);
  });

  it('leaves PT:DD empty for instant accounts with no target', () => {
    const [row] = toRows([{ ...base, profitTargets: [] }]);
    expect(row.ptDdRatio).toBeNull();
  });

  it('converts a EUR fee on a USD account through INR', () => {
    const [row] = toRows([{ ...base, priceCurrency: 'EUR' }]);
    expect(row.priceInr).toBe(50000);
    expect(row.feePctOfAccount).toBeCloseTo(0.54, 2);
  });

  it('uses per ₹10L units for INR accounts', () => {
    const [row] = toRows([{ ...base, accountCurrency: 'INR', priceCurrency: 'INR', sizes: [{ accountSize: 500000, price: 10000 }] }]);
    expect(row.costPer10k).toBe(20000);
    expect(row.feePctOfAccount).toBe(2);
  });
});

describe('formatAccountSize', () => {
  it('formats lakh, crore and thousands', () => {
    expect(formatAccountSize(500000, 'INR')).toBe('₹5L');
    expect(formatAccountSize(25000000, 'INR')).toBe('₹2.5Cr');
    expect(formatAccountSize(6000, 'USD')).toBe('$6K');
  });
});

describe('verified dataset', () => {
  const firmIds = new Set(firms.map((f) => f.id));

  it('has unique program ids that belong to listed firms', () => {
    const ids = verifiedPrograms.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of verifiedPrograms) expect(firmIds.has(p.firmId)).toBe(true);
  });

  it('keeps an official https source and an ISO check date on every program', () => {
    for (const p of verifiedPrograms) {
      expect(p.sourceUrl).toMatch(/^https:\/\//);
      expect(p.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.sizes.length).toBeGreaterThan(0);
      for (const s of p.sizes) {
        expect(s.accountSize).toBeGreaterThan(0);
        expect(s.price).toBeGreaterThan(0);
      }
    }
  });

  it('has no duplicate account sizes within a program', () => {
    for (const p of verifiedPrograms) {
      const sizes = p.sizes.map((s) => s.accountSize);
      expect(new Set(sizes).size).toBe(sizes.length);
    }
  });
});

describe('buildFirmFaq', () => {
  it('shows a points target instead of claiming there is none', () => {
    const [, , rules] = buildFirmFaq('Firm', [{ ...base, profitTargets: [], targetText: '550 points' }]);
    expect(rules.a).toContain('a profit target of 550 points');
  });

  it('returns nothing for firms without verified data', () => {
    expect(buildFirmFaq('Nobody', [])).toEqual([]);
  });

  it('builds FAQPage JSON-LD from a firm\'s programs', () => {
    const programs = getProgramsByFirmId(verifiedPrograms[0].firmId);
    const faq = buildFirmFaq('Firm', programs);
    expect(faq.length).toBeGreaterThanOrEqual(programs.length + 2);
    const ld = faqJsonLd(faq) as { '@type': string; mainEntity: unknown[] };
    expect(ld['@type']).toBe('FAQPage');
    expect(ld.mainEntity).toHaveLength(faq.length);
  });
});

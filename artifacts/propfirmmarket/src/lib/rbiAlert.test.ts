import { describe, expect, it } from 'vitest';
import { firms } from '../data/firms';
import { hasListedPromoCode } from './firmService';
import { getRbiWarning, isPromotionPaused, withoutIndiaTags } from './rbiAlert';
import { visitUrl } from './track';

describe('getRbiWarning', () => {
  it('applies only to FTMO, FundedNext and FundedNext Futures', () => {
    const warned = firms.filter((f) => getRbiWarning(f)).map((f) => f.name);
    expect(warned.sort()).toEqual(['FTMO', 'Funded Next', 'FundedNext Futures']);
  });

  it('does not claim that FundedNext Futures itself is named on the list', () => {
    const futures = firms.find((f) => f.name === 'FundedNext Futures')!;
    expect(getRbiWarning(futures)).toContain('is not named separately');
  });
});

describe('promotion of firms tied to the Alert List', () => {
  it('is paused for exactly the firms that carry a warning', () => {
    for (const firm of firms) expect(isPromotionPaused(firm)).toBe(getRbiWarning(firm) !== null);
  });

  it('gives them no promo code and no visit link, even if the live catalog sends them', () => {
    for (const firm of firms.filter(isPromotionPaused)) {
      const fromCatalog = { ...firm, code: 'SAVE10', aff: 'https://example.com/ref' };
      expect(hasListedPromoCode(fromCatalog)).toBe(false);
      expect(visitUrl(fromCatalog)).toBe('');
    }
  });

  it('carries no India tags, in our data or from the live catalog', () => {
    for (const firm of firms.filter(isPromotionPaused)) {
      expect([...firm.tags, ...firm.features, ...firm.profileTags].filter((t) => /india/i.test(t))).toEqual([]);
      const fromCatalog = { ...firm, tags: ['India Friendly', '1-Step'], features: ['india', 'ea'], profileTags: ['india'] };
      expect(withoutIndiaTags(fromCatalog)).toMatchObject({ tags: ['1-Step'], features: ['ea'], profileTags: [] });
    }
    const pips = firms.find((f) => f.name === 'FundingPips')!;
    expect(withoutIndiaTags(pips)).toBe(pips);
  });

  it('leaves other firms alone', () => {
    const pips = firms.find((f) => f.name === 'FundingPips')!;
    expect(hasListedPromoCode(pips)).toBe(true);
    expect(visitUrl(pips)).not.toBe('');
  });
});

import { getFuturesProgramsByFirmId } from './futuresData';
import { describe, expect, it } from 'vitest';
import { firms } from '../data/firms';
import { getProgramsByFirmId } from './challengeData';
import { isPromotedFirm } from './firmContent';
import { getFirmSeo } from './firmSeo';

describe('getFirmSeo', () => {
  it('calls a page a review only when the firm data was checked and it is not the promoted firm', () => {
    for (const firm of firms) {
      const isReview = /review/i.test(getFirmSeo(firm).title);
      expect(isReview, firm.name).toBe((getProgramsByFirmId(firm.id).length > 0 || getFuturesProgramsByFirmId(firm.id).length > 0) && !isPromotedFirm(firm));
    }
  });

  it('states the lowest checked fee', () => {
    const propatrade = firms.find((f) => f.id === 108)!;
    expect(getFirmSeo(propatrade).description).toContain('₹1,699');
  });

  it('gives every firm a unique title of reasonable length', () => {
    const titles = firms.map((f) => getFirmSeo(f).title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const firm of firms) {
      const seo = getFirmSeo(firm);
      expect(seo.title.length, seo.title).toBeLessThanOrEqual(75);
      // Google cuts snippets near 160 characters.
      expect(seo.description.length, seo.description).toBeLessThanOrEqual(160);
      expect(seo.description.length, seo.description).toBeGreaterThanOrEqual(70);
    }
  });
});

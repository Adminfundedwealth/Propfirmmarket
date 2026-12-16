import { describe, expect, it } from 'vitest';
import { futuresPrograms } from '../data/futuresAccounts';
import { firms } from '../data/firms';
import { buildFuturesFaq, buildFuturesSections, getFuturesProgramsByFirmId } from './futuresData';
import { getFirmSeo } from './firmSeo';
import { getProgramsByFirmId } from './challengeData';

describe('futures accounts', () => {
  it('have sane, unique records for listed firms', () => {
    const ids = new Set<string>();
    for (const p of futuresPrograms) {
      expect(ids.has(p.id), p.id).toBe(false);
      ids.add(p.id);
      expect(firms.some((f) => f.id === p.firmId), p.id).toBe(true);
      // A firm's futures accounts are never mixed with forex records.
      expect(getProgramsByFirmId(p.firmId), p.id).toEqual([]);
      expect(p.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const s of p.sizes) {
        expect(s.fee).toBeGreaterThan(0);
        expect(s.profitTarget).toBeLessThan(s.accountSize * 0.2);
        expect(s.maxLoss).toBeLessThan(s.accountSize * 0.1);
      }
    }
  });

  it('build firm sections and FAQ with no missing values', () => {
    for (const firmId of new Set(futuresPrograms.map((p) => p.firmId))) {
      const firm = firms.find((f) => f.id === firmId)!;
      const programs = getFuturesProgramsByFirmId(firmId);
      const text = JSON.stringify([buildFuturesSections(firm.name, programs), buildFuturesFaq(firm.name, programs), getFirmSeo(firm)]);
      expect(text, firm.name).not.toMatch(/undefined|NaN|null/);
      expect(getFirmSeo(firm).title).toMatch(/Review 20\d\d/);
    }
  });

  it('says a monthly fee is monthly', () => {
    const faq = buildFuturesFaq('Topstep', getFuturesProgramsByFirmId(6));
    expect(faq[0].a).toContain('$49 a month');
    expect(faq[0].a).toContain('renews every month');
  });
});

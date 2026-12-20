import { describe, expect, it } from 'vitest';
import { challengeService, getChallengeDescription } from './challengeService';

describe('getChallengeDescription', () => {
  it('states the rule figures and stays within search snippet length', async () => {
    const all = await challengeService.list();
    expect(all.length).toBeGreaterThan(0);
    for (const c of all) {
      const d = getChallengeDescription(c);
      expect(d, d).toContain(`maximum loss ${c.maximumDrawdownPercent}%`);
      expect(d.length, d).toBeGreaterThanOrEqual(70);
      expect(d.length, d).toBeLessThanOrEqual(160);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { firms } from '../data/firms';
import { getRbiWarning } from './rbiAlert';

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

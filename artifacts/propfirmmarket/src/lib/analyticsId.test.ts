import { describe, expect, it } from 'vitest';
import { getMeasurementId } from './analytics';

describe('getMeasurementId', () => {
  it('reports only from the live domain unless an ID is configured', () => {
    expect(getMeasurementId('propfirmmarket.in', '')).toBe('G-HJ671XBH42');
    expect(getMeasurementId('localhost', '')).toBe('');
    expect(getMeasurementId('localhost', ' G-TEST ')).toBe('G-TEST');
  });
});

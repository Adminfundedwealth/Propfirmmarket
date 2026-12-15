import { describe, expect, it } from 'vitest';
import { toRows } from './challengeData';
import { buildFeesReport, feesCsv, median } from './feesReport';

describe('fees report', () => {
  const page = buildFeesReport();

  it('has search-length text, full tables and no broken values', () => {
    expect(page.title.length).toBeLessThanOrEqual(65);
    expect(page.description.length).toBeLessThanOrEqual(170);
    expect(JSON.stringify(page)).not.toMatch(/undefined|NaN|Infinity|null|\[object|\b[Oo]ur (own )?firm|same team/);
    for (const s of page.sections) for (const row of s.table?.rows ?? []) expect(row.length).toBe(s.table!.columns.length);
  });

  it('counts every account once in the size bands', () => {
    const bands = page.sections.find((s) => s.id === 'by-size')!.table!.rows;
    expect(bands.reduce((n, r) => n + Number(r[1].text), 0)).toBe(toRows().length);
  });

  it('answers the India vs abroad question in the direction of the data', () => {
    const a = page.faq.find((f) => f.q.startsWith('Are Indian'))!.a;
    const [indian, abroad] = [...a.matchAll(/₹([\d,]+) (?:per|at)/g)].map((m) => Number(m[1].replace(/,/g, '')));
    expect(a.startsWith(indian < abroad ? 'Yes' : 'No')).toBe(true);
  });

  it('takes the middle value as the median', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
  });

  it('exports one CSV line per account with quoted commas', () => {
    const lines = feesCsv().trim().split('\n');
    expect(lines).toHaveLength(toRows().length + 1);
    const width = lines[0].split(',').length;
    for (const l of lines.slice(1)) expect(l.replace(/"[^"]*"/g, 'x').split(',').length).toBe(width);
  });
});

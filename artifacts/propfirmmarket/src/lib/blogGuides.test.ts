import { describe, expect, it } from 'vitest';
import { firms } from '../data/firms';
import { REPLACED_POSTS, blogGuides, getBlogGuide, guideArticleJsonLd } from './blogGuides';
import { toRows } from './challengeData';
import { getFirmPath } from './firmService';
import { guidePages } from './guidePages';

const guide = (slug: string) => getBlogGuide(slug)!;
const section = (slug: string, id: string) => guide(slug).sections.find((s) => s.id === id)!;

describe('blog guides', () => {
  it('have unique slugs and search snippets that fit', () => {
    for (const key of ['slug', 'title', 'seoTitle', 'description'] as const) {
      expect(new Set(blogGuides.map((g) => g[key])).size).toBe(blogGuides.length);
    }
    for (const g of blogGuides) {
      expect(`${g.seoTitle} | PropFirmMarket`.length, g.seoTitle).toBeLessThanOrEqual(68);
      expect(g.description.length, g.description).toBeLessThanOrEqual(160);
    }
  });

  it('are substantial, dated, disclosed and free of broken values', () => {
    for (const g of blogGuides) {
      expect(JSON.stringify(g), g.slug).not.toMatch(/undefined|NaN|null|\[object/);
      expect(g.readTime).toBeGreaterThanOrEqual(3);
      expect(g.checked >= g.published).toBe(true);
      expect(g.disclosure).toContain('same team as PropFirmMarket');
      expect(new Set(g.sections.map((s) => s.id)).size).toBe(g.sections.length);
      for (const s of g.sections) for (const row of s.table?.rows ?? []) expect(row.length, `${g.slug} ${s.id}`).toBe(s.table!.columns.length);
    }
  });

  it('link only to pages that exist', () => {
    const known = new Set([
      ...blogGuides.map((g) => g.path),
      ...guidePages.map((p) => p.path),
      ...firms.map(getFirmPath),
      '/best-prop-firms-india',
      '/cheapest-prop-firms',
      '/challenges#sizes',
    ]);
    for (const g of blogGuides) {
      const hrefs = [...g.links.map((l) => l.href), ...g.sections.flatMap((s) => s.table?.rows.flat().flatMap((c) => c.href ?? []) ?? [])];
      for (const href of hrefs) expect(known.has(href), `${g.slug} ${href}`).toBe(true);
    }
  });

  it('cover every post they replace', () => {
    for (const [old, slug] of Object.entries(REPLACED_POSTS)) {
      expect(getBlogGuide(old)).toBeUndefined();
      expect(getBlogGuide(slug), slug).toBeDefined();
    }
  });
});

describe('legal guide', () => {
  const slug = 'is-prop-firm-trading-legal-in-india';

  it('cites an official source for each regulator and says it is not legal advice', () => {
    expect(JSON.stringify(section(slug, 'rbi').sources)).toContain('rbi.org.in');
    expect(JSON.stringify(section(slug, 'sebi').sources)).toContain('sebi.gov.in');
    expect(JSON.stringify(section(slug, 'gaming').sources)).toContain('pib.gov.in');
    expect(guide(slug).intro.join(' ')).toContain('not legal advice');
    expect((guideArticleJsonLd(guide(slug)) as { citation: string[] }).citation.length).toBeGreaterThanOrEqual(6);
  });
});

describe('drawdown guide', () => {
  const slug = 'trailing-vs-static-drawdown';

  it('works the example out correctly', () => {
    expect(section(slug, 'example').table!.rows.map((r) => [r[1].text, r[2].text])).toEqual([
      ['₹9,40,000', 'Still open, with ₹40,000 left'],
      ['₹9,60,000', 'Still open, with ₹20,000 left'],
      ['₹9,90,000', 'Account closed'],
    ]);
  });

  it('lists every firm with checked rules once', () => {
    const ids = new Set(toRows().map((r) => r.program.firmId));
    expect(section(slug, 'firms').table!.rows.length).toBe(ids.size);
  });
});

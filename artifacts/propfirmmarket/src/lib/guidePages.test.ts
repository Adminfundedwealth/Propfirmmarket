import { describe, expect, it } from 'vitest';
import { firms } from '../data/firms';
import { indianFirmProfiles } from '../data/indianFirmProfiles';
import { blogGuides } from './blogGuides';
import { toRows } from './challengeData';
import { COMPARISONS, INTL_COMPARISONS, INSTANT_PATH, STOCK_MARKET_PATH, UPI_PATH, buildFirmReview, getGuidePage, guidePages, type GuidePage } from './guidePages';

const text = (page: GuidePage) => JSON.stringify(page);
const sectionOf = (page: GuidePage, id: string) => page.sections.find((s) => s.id === id)!;

describe('guide pages', () => {
  it('have unique paths, titles and descriptions of a length search engines show', () => {
    for (const key of ['path', 'title', 'description', 'h1'] as const) {
      expect(new Set(guidePages.map((p) => p[key])).size).toBe(guidePages.length);
    }
    for (const p of guidePages) {
      expect(p.title.length, p.title).toBeLessThanOrEqual(65);
      expect(p.description.length, p.description).toBeLessThanOrEqual(170);
    }
  });

  it('have matching table widths, unique section ids and no broken values', () => {
    for (const p of guidePages) {
      expect(text(p), p.path).not.toMatch(/undefined|NaN|null|\[object/);
      expect(new Set(p.sections.map((s) => s.id)).size).toBe(p.sections.length);
      for (const s of p.sections) for (const row of s.table?.rows ?? []) expect(row.length, `${p.path} ${s.id}`).toBe(s.table!.columns.length);
    }
  });

  it('link only to pages that exist', () => {
    const known = new Set([...guidePages.map((p) => p.path), ...blogGuides.map((g) => g.path), '/best-prop-firms-india', '/cheapest-prop-firms', '/prop-firm-finder', '/challenges']);
    for (const p of guidePages) {
      for (const l of p.links.filter((x) => !x.href.startsWith('/firm/'))) expect(known.has(l.href), l.href).toBe(true);
    }
  });
});

describe('stock market page', () => {
  it('shows every Indian-market firm, cheapest first', () => {
    const rows = sectionOf(getGuidePage(STOCK_MARKET_PATH)!, 'markets').table!.rows;
    expect(rows.map((r) => r[0].text).sort()).toEqual(firms.filter((f) => f.market === 'india').map((f) => f.name).sort());
    expect(rows[0][6].text).toBe('₹999');
  });

  it('does not list a firm as allowing option selling when it bans it', () => {
    const line = sectionOf(getGuidePage(STOCK_MARKET_PATH)!, 'by-strategy').items![0];
    expect(line).not.toMatch(/NiftyProp|FundedWealth/);
    expect(line).toMatch(/PropFunded/);
  });
});

describe('instant and UPI pages', () => {
  it('shows every instant program open to India once', () => {
    const page = getGuidePage(INSTANT_PATH)!;
    const programs = new Set(toRows().filter((r) => r.program.stepType === 'instant' && r.program.availableInIndia).map((r) => r.program.id));
    const shown = sectionOf(page, 'rupee-instant').table!.rows.length + (sectionOf(page, 'dollar-instant')?.table!.rows.length ?? 0);
    expect(shown).toBe(programs.size);
  });

  it('does not call our 24-hour account the cheapest instant funding', () => {
    expect(getGuidePage(INSTANT_PATH)!.intro[0]).toMatch(/lowest fee is (?!FundedWealth)/);
  });

  it('claims UPI only for firms that state it', () => {
    const page = getGuidePage(UPI_PATH)!;
    expect(page.intro[0]).not.toContain('DhanFunded');
    expect(page.intro[0]).not.toContain('FTMO');
    expect(page.intro[0]).toContain('PropaTrade');
  });
});

describe('side-by-side pages', () => {
  it('compare two different profiled firms and cite both', () => {
    const ids = new Set(indianFirmProfiles.map((p) => p.firmId));
    for (const c of COMPARISONS) {
      expect(c.a).not.toBe(c.b);
      expect(ids.has(c.a) && ids.has(c.b)).toBe(true);
      expect(sectionOf(getGuidePage(`/compare/${c.slug}`)!, 'company').sources!.length).toBeGreaterThanOrEqual(6);
    }
  });

  it('says when two brands are one company', () => {
    const faq = getGuidePage('/compare/indiefunded-vs-niftyprop')!.faq;
    expect(faq[1].a).toBe('Yes. Both are brands of IndieFunded Private Limited.');
  });
});

describe('international side-by-side pages', () => {
  it('compare two checked firms with no missing values', () => {
    const slugs = new Set<string>();
    for (const c of INTL_COMPARISONS) {
      expect(c.a).not.toBe(c.b);
      expect(slugs.has(c.slug)).toBe(false);
      slugs.add(c.slug);
      const page = getGuidePage(`/compare/${c.slug}`)!;
      expect(page, c.slug).toBeDefined();
      expect(JSON.stringify(page)).not.toMatch(/undefined|NaN|null/);
      expect(page.sections.find((s) => s.id === 'fees')?.table?.rows.length, c.slug).toBeGreaterThan(0);
    }
  });

  it('warns about firms on the RBI Alert List', () => {
    expect(getGuidePage('/compare/ftmo-vs-the5ers')!.intro[1]).toContain('FTMO is named on the RBI Alert List');
    expect(getGuidePage('/compare/fundingpips-vs-the5ers')!.intro[1]).toMatch(/^Neither firm/);
  });
});

describe('firm reviews', () => {
  it('cover each Indian-market firm with sources, and no other firm', () => {
    for (const firm of firms) {
      const sections = buildFirmReview(firm);
      if (firm.market !== 'india') {
        expect(sections, firm.name).toEqual([]);
        continue;
      }
      expect(JSON.stringify(sections)).not.toMatch(/undefined|NaN|null/);
      expect(sections.find((s) => s.id === 'company')!.sources!.length).toBeGreaterThan(1);
    }
  });

  it('never suggests the promoted firm as an alternative', () => {
    for (const p of indianFirmProfiles) {
      const alt = buildFirmReview(firms.find((f) => f.id === p.firmId)!).find((s) => s.id === 'alternatives');
      const names = alt?.table?.rows.map((r) => r[0].text) ?? [];
      expect(names).not.toContain('FundedWealth');
      expect(names.includes('NiftyProp') && p.firmId === 101).toBe(false);
    }
  });
});

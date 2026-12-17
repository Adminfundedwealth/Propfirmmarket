import { describe, expect, it } from 'vitest';
import { firms } from '../data/firms';
import { getFirmPath } from './firmService';
import { guidePages } from './guidePages';
import { HINDI_PATHS, hindiPages, hreflangLinks } from './hindiPages';

describe('hindi pages', () => {
  it('translate each listed English page once, under /hi/', () => {
    expect(hindiPages.map((p) => p.englishPath).sort()).toEqual(Object.keys(HINDI_PATHS).sort());
    for (const p of hindiPages) {
      expect(p.lang).toBe('hi');
      expect(p.path.startsWith('/hi/')).toBe(true);
      expect(p.path).toBe(HINDI_PATHS[p.englishPath!]);
    }
  });

  it('are written in Hindi, fit search snippets and have no broken values', () => {
    for (const p of hindiPages) {
      const text = JSON.stringify(p);
      expect(text, p.path).not.toMatch(/undefined|NaN|null|\[object/);
      for (const s of [p.title, p.h1, ...p.intro, ...p.faq.map((f) => f.q)]) expect(s, s).toMatch(/[ऀ-ॿ]/);
      expect(`${p.title} | PropFirmMarket`.length, p.title).toBeLessThanOrEqual(70);
      expect(p.description.length, p.description).toBeLessThanOrEqual(160);
      for (const s of p.sections) for (const row of s.table?.rows ?? []) expect(row.length, `${p.path} ${s.id}`).toBe(s.table!.columns.length);
    }
  });

  it('link only to pages that exist', () => {
    const known = new Set([...hindiPages.map((p) => p.path), ...Object.keys(HINDI_PATHS), ...guidePages.map((p) => p.path), ...firms.map(getFirmPath)]);
    for (const p of hindiPages) {
      const hrefs = [...p.links.map((l) => l.href), ...p.sections.flatMap((s) => s.table?.rows.flat().flatMap((c) => c.href ?? []) ?? [])];
      for (const href of hrefs) expect(known.has(href), `${p.path} ${href}`).toBe(true);
    }
  });

  it('give matching hreflang links from both languages', () => {
    for (const [en, hi] of Object.entries(HINDI_PATHS)) {
      expect(hreflangLinks(en)).toEqual(hreflangLinks(hi));
      expect(hreflangLinks(en).map((l) => l.href)).toEqual([en, hi, en]);
    }
    expect(hreflangLinks('/firms')).toEqual([]);
  });
});

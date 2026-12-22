import { describe, expect, it } from 'vitest';
import { firms } from '../data/firms';
import { REPLACED_POSTS, blogGuides, getBlogGuide, guideArticleJsonLd } from './blogGuides';
import { toRows } from './challengeData';
import { DAILY_EXAMPLE, dailyFloors, stepPairs } from './blogGuidesLimits';
import { flagSummary, newsRows, splitRows } from './blogGuidesSplit';
import { platformCounts, platformRows, refundPayoutNumber, refundRows } from './blogGuidesPlatforms';
import { forexLeverage, leverageRows, lowerWhenFunded, multipleLeverage, profitDayRule, tradingDayRows } from './blogGuidesLeverage';
import { consistencyKind, noConsistencyRows } from './blogGuidesNoConsistency';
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

  it('are substantial, dated and free of broken values', () => {
    for (const g of blogGuides) {
      expect(JSON.stringify(g), g.slug).not.toMatch(/undefined|NaN|null|\[object/);
      expect(g.readTime).toBeGreaterThanOrEqual(3);
      expect(g.checked >= g.published).toBe(true);
      expect(new Set(g.sections.map((s) => s.id)).size).toBe(g.sections.length);
      for (const s of g.sections) for (const row of s.table?.rows ?? []) expect(row.length, `${g.slug} ${s.id}`).toBe(s.table!.columns.length);
    }
  });

  it('link only to pages that exist', () => {
    const known = new Set(['/drawdown-calculator', '/position-size-calculator', 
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

describe('consistency guide', () => {
  const slug = 'prop-firm-consistency-rules';

  it('works out the profit needed', () => {
    const rows = section(slug, 'example').table!.rows.map((r) => r.map((c) => c.text));
    expect(rows[0]).toEqual(['50%', '₹40,000', 'Nothing, you qualify']);
    expect(rows[2]).toEqual(['30%', '₹66,667', '₹26,667']);
  });

  it('never says "None found" for a firm with a rule in the records', () => {
    const ruled = new Set(toRows().filter((r) => r.program.consistencyRule).map((r) => firms.find((f) => f.id === r.program.firmId)!.name));
    for (const row of section(slug, 'firms').table!.rows.filter((r) => r[2].text === 'None found')) expect(ruled.has(row[0].text), row[0].text).toBe(false);
  });
});

describe('instant or evaluation guide', () => {
  it('compares like for like and leaves out our 24-hour account', () => {
    const g = guide('instant-funding-vs-evaluation');
    const rows = g.sections.find((s) => s.id === 'fees')!.table!.rows;
    expect(rows.length).toBeGreaterThanOrEqual(5);
    expect(rows.find((r) => r[0].text === 'FundedWealth')?.[2].text).toBe('₹17,999');
    expect(rows.find((r) => r[0].text === 'NiftyProp')?.map((c) => c.text).slice(1)).toEqual(['₹9,999', '₹20,999', '₹13,999']);
    expect(rows.find((r) => r[0].text === 'NiftyProp')?.[2].small).toBe('2.1×');
  });
});

describe('payout guide', () => {
  it('lists every checked firm and gives the later fee refund dates', () => {
    const rows = section('how-prop-firm-payouts-work', 'firms').table!.rows;
    expect(rows.length).toBe(new Set(toRows().map((r) => r.program.firmId)).size);
    expect(rows.find((r) => r[0].text === 'IndieFunded')![4].text).toBe('Yes, with the third payout');
    expect(rows.find((r) => r[0].text === 'FundingPips')![4].text).not.toContain('first');
  });
});

describe('one-step or two-step guide', () => {
  const slug = 'one-step-vs-two-step-prop-firm-challenge';

  it('compares the same size at each firm, India-serving firms only', () => {
    const pairs = stepPairs();
    expect(pairs.length).toBeGreaterThanOrEqual(10);
    for (const p of pairs) {
      expect(p.one.size.accountSize).toBe(p.two.size.accountSize);
      expect(p.one.program.profitTargets).toHaveLength(1);
      expect(p.one.program.availableInIndia).not.toBe(false);
    }
    expect(pairs.map((p) => p.firm.id)).not.toContain(56);
    expect(section(slug, 'fees').table!.rows).toHaveLength(pairs.length);
  });
});

describe('daily loss guide', () => {
  const slug = 'prop-firm-daily-loss-limit';

  it('works the example out correctly', () => {
    expect(DAILY_EXAMPLE).toEqual({ size: 1000000, closed: 1040000, equity: 1060000, limitPct: 4 });
    expect(dailyFloors().map((f) => [f.floor, f.room])).toEqual([
      [1000000, 60000],
      [998400, 61600],
      [1020000, 40000],
      [1017600, 42400],
    ]);
  });

  it('lists every India-serving firm once and converts reset times', () => {
    const ids = new Set(toRows().filter((r) => r.program.availableInIndia !== false).map((r) => r.program.firmId));
    expect(section(slug, 'firms').table!.rows.length).toBe(ids.size);
    expect(JSON.stringify(section(slug, 'reset').table!.rows)).toContain('5:30 am');
  });
});

describe('profit split guide', () => {
  const slug = 'prop-firm-profit-split';
  const ids = new Set(toRows().filter((r) => r.program.availableInIndia !== false).map((r) => r.program.firmId));

  it('lists every India-serving firm once with its split', () => {
    expect(splitRows()).toHaveLength(ids.size);
    expect(section(slug, 'firms').table!.rows).toHaveLength(ids.size);
    const indie = section(slug, 'firms').table!.rows.find((r) => r[0].text === 'IndieFunded')!;
    expect(indie[1].text).toBe('80%');
    expect(indie[2].text).toBe('90%');
  });

  it('works the rupee example out', () => {
    expect(section(slug, 'example').table!.rows.map((r) => r[1].text)).toEqual(['₹35,000', '₹40,000', '₹45,000', '₹50,000']);
  });
});

describe('news and weekend guide', () => {
  const slug = 'prop-firm-news-trading-weekend-holding';

  it('summarises mixed and single rules', () => {
    expect(flagSummary(['yes', 'yes'])).toBe('Allowed');
    expect(flagSummary(['unknown'])).toBe('Not confirmed');
    expect(flagSummary(['no', 'yes', 'unknown'])).toBe('Depends on the account: allowed or not allowed, not confirmed on some');
  });

  it('lists every India-serving firm once', () => {
    const ids = new Set(toRows().filter((r) => r.program.availableInIndia !== false).map((r) => r.program.firmId));
    expect(newsRows()).toHaveLength(ids.size);
    const rows = section(slug, 'firms').table!.rows;
    expect(rows.find((r) => r[0].text === 'PropFunded')![2].text).toBe('Not allowed');
    expect(JSON.stringify(section(slug, 'times').table!.rows)).toContain('7 pm');
  });
});

describe('fee refund guide', () => {
  const slug = 'prop-firm-fee-refund';
  const ids = new Set(toRows().filter((r) => r.program.availableInIndia !== false).map((r) => r.program.firmId));

  it('lists every India-serving firm with its refund terms', () => {
    expect(refundRows()).toHaveLength(ids.size);
    const rows = section(slug, 'firms').table!.rows;
    expect(rows.find((r) => r[0].text === 'NiftyProp')![1].text).toBe('Yes, on every account');
    expect(rows.find((r) => r[0].text === 'NiftyProp')![2].text).toBe('with the third payout');
    expect(rows.find((r) => r[0].text === 'DhanFunded')![1].text).toBe('No');
  });

  it('reads payout numbers from the wording', () => {
    expect(refundPayoutNumber('with the first payout')).toBe(1);
    expect(refundPayoutNumber('after the 3rd approved payout')).toBe(3);
    expect(refundPayoutNumber('with the 4th successful payout from the same account')).toBe(4);
    expect(refundPayoutNumber('when the funded account first reaches 10% profit')).toBeNull();
  });
});

describe('trading platforms guide', () => {
  const slug = 'prop-firm-trading-platforms';

  it('counts MT5 first and lists every firm', () => {
    const ids = new Set(toRows().filter((r) => r.program.availableInIndia !== false).map((r) => r.program.firmId));
    expect(platformRows()).toHaveLength(ids.size);
    expect(platformCounts()[0].name).toBe('MT5');
    expect(platformCounts().map((c) => c.name)).not.toContain('Zerodha');
    expect(section(slug, 'firms').table!.rows).toHaveLength(ids.size);
  });
});

describe('leverage guide', () => {
  const slug = 'prop-firm-leverage';

  it('reads forex leverage from the firm wording', () => {
    expect(forexLeverage('1:100')).toBe(100);
    expect(forexLeverage('1:100 (Swing account 1:30)')).toBe(100);
    expect(forexLeverage('1:30 forex, 1:10 indices and commodities')).toBe(30);
    expect(forexLeverage('1:100 major forex, 1:50 exotic forex and indices')).toBe(100);
    expect(forexLeverage('1:50 forex (1:10 exotics), 1:20 commodities')).toBe(50);
    expect(forexLeverage('1:100 currencies, 1:20 commodities and indices')).toBe(100);
    expect(forexLeverage('Up to 5x intraday')).toBeNull();
    expect(forexLeverage(null)).toBeNull();
    expect(multipleLeverage('Up to 5x intraday')).toBe('5');
    expect(lowerWhenFunded('1:100 forex in the challenge, 1:50 once funded')).toBe(true);
    expect(lowerWhenFunded('1:100')).toBe(false);
  });

  it('lists every firm', () => {
    const rows = section(slug, 'firms').table!.rows;
    expect(rows).toHaveLength(leverageRows().length);
    expect(rows.find((r) => r[0].text === 'FTMO')![1].text).toBe('1:100');
    expect(rows.find((r) => r[0].text === 'NiftyProp')![1].text).toBe('Up to 5x');
  });
});

describe('trading days guide', () => {
  const slug = 'prop-firm-minimum-trading-days';

  it('reads profitable-day rules', () => {
    const p = { notes: ['Needs 3 days with at least 0.5% profit.'] } as never;
    expect(profitDayRule(p)).toBe('3 days of at least 0.5% profit');
    expect(profitDayRule({ notes: ['Needs 7 profitable days (at least 0.25% each) in every 30 days.'] } as never)).toBe('7 days of at least 0.25% profit');
    expect(profitDayRule({ notes: [] } as never)).toBeNull();
  });

  it('lists firms with challenges and their deadlines', () => {
    const rows = section(slug, 'firms').table!.rows;
    expect(rows).toHaveLength(tradingDayRows().length);
    expect(rows.find((r) => r[0].text === 'DhanFunded')![2].text).toBe('45, 60 days on some accounts');
    expect(rows.find((r) => r[0].text === 'FTMO')![2].text).toBe('None listed');
  });
});

describe('no consistency rule guide', () => {
  const slug = 'prop-firms-without-consistency-rule';
  const prog = (firmName: string, program: string) => {
    const firm = firms.find((f) => f.name === firmName)!;
    return toRows().find((r) => r.program.firmId === firm.id && r.program.program === program)!.program;
  };

  it('sorts rules into kinds', () => {
    expect(consistencyKind(prog('FTMO', 'FTMO Challenge (2-Step)'))).toBe('none');
    expect(consistencyKind(prog('FTMO', 'FTMO Instant Account'))).toBe('rule');
    expect(consistencyKind(prog('GoatFunded Trader', '1 Step'))).toBe('cap');
    expect(consistencyKind(prog('E8 Markets', 'E8 One'))).toBe('part');
    expect(consistencyKind(prog('FundingPips', '2 Step Pro'))).toBe('part');
    // A best-day payout rule in the notes counts, even with a target-only rule.
    expect(consistencyKind(prog('PropFunded', '2-Step Evaluation'))).toBe('rule');
    expect(consistencyKind(prog('DhanFunded', '2-Step Evaluation'))).toBe('rule');
  });

  it('lists only firms with an account that has no rule', () => {
    const names = noConsistencyRows().map((r) => r.firm.name);
    expect(names).toContain('FTMO');
    expect(names).not.toContain('DhanFunded');
    expect(names).not.toContain('PropFunded');
    const guide = getBlogGuide(slug)!;
    expect(guide.sections.find((s) => s.id === 'firms')!.table!.rows).toHaveLength(names.length);
  });
});

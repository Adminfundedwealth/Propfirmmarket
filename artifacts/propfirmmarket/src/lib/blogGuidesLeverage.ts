/** Guides on leverage and on trading days. See blogGuides.ts for the editing rules. */
import type { ChallengeProgram } from './challengeData';
import { GUIDE_SLUGS, blogPath, cell, firmCell, type GuideDraft } from './blogGuideKit';
import { checkedFirms, list, median as rawMedian, programsOf } from './blogGuidesLimits';
import { DRAWDOWN_PATH, POSITION_PATH } from './toolPages';

const DATE = '2026-12-22';

const unique = <T,>(xs: T[]) => [...new Set(xs)];
const median = (xs: number[]) => (xs.length ? rawMedian(xs) : null);

// ---------------------------------------------------------------------------
// Leverage
// ---------------------------------------------------------------------------
/** Forex leverage as a number (100 for 1:100), from the firm's wording. Null when it gives none. */
export function forexLeverage(text: string | null): number | null {
  if (!text) return null;
  const fx = /1:(\d+)(?:\s*\([^)]*\))?\s+(?:major\s+)?(?:forex|currencies)/i.exec(text);
  if (fx) return Number(fx[1]);
  const whole = /^1:(\d+)(?:\s*\(|$)/.exec(text.trim());
  return whole ? Number(whole[1]) : null;
}

/** Leverage given as a multiple, as rupee-account firms do ("Up to 5x intraday"). */
export const multipleLeverage = (text: string | null) => (text ? /(\d+)x/i.exec(text)?.[1] ?? null : null);

/** True when the wording says leverage is cut once the account is funded. */
export const lowerWhenFunded = (text: string | null) => !!text && /funded/i.test(text);

const ratio = (n: number) => `1:${n}`;
const range = (xs: number[]) => {
  const lo = Math.min(...xs);
  const hi = Math.max(...xs);
  return lo === hi ? ratio(hi) : `${ratio(lo)} to ${ratio(hi)}`;
};

export function leverageRows() {
  return checkedFirms.map((firm) => {
    const progs = programsOf(firm.id);
    const texts = unique(progs.map((p) => p.leverage).filter((t): t is string => !!t));
    const fx = progs.map((p) => forexLeverage(p.leverage)).filter((n): n is number => n !== null);
    const multiples = unique(texts.map(multipleLeverage).filter((m): m is string => !!m));
    const funded = texts.some(lowerWhenFunded);
    let forex = 'Not stated';
    if (fx.length) forex = range(fx);
    else if (multiples.length) forex = `Up to ${multiples.map((m) => `${m}x`).join(' or ')}`;
    return { firm, texts, fx, maxFx: fx.length ? Math.max(...fx) : null, forex, funded };
  });
}

/** Worked example: a $10,000 account, a 5% daily loss limit and one standard lot of EUR/USD ($10 a pip). */
export const LEVERAGE_EXAMPLE = { size: 10000, dailyPct: 5, pipValue: 10 };

export function buildLeverageGuide(): GuideDraft {
  const rows = leverageRows();
  const n = rows.length;
  const stated = rows.filter((r) => r.fx.length);
  const at100 = stated.filter((r) => (r.maxFx ?? 0) >= 100).map((r) => r.firm.name);
  const at30 = stated.filter((r) => (r.maxFx ?? 0) <= 30).map((r) => r.firm.name);
  const funded = rows.filter((r) => r.funded).map((r) => r.firm.name);
  const multiples = rows.filter((r) => !r.fx.length && r.forex !== 'Not stated');
  const missing = rows.filter((r) => r.forex === 'Not stated').map((r) => r.firm.name);
  const all = rows.flatMap((r) => programsOf(r.firm.id));
  const fxOf = (xs: ChallengeProgram[]) => xs.map((p) => forexLeverage(p.leverage)).filter((v): v is number => v !== null);
  const instantMedian = median(fxOf(all.filter((p) => p.stepType === 'instant')));
  const challengeMedian = median(fxOf(all.filter((p) => p.stepType !== 'instant')));
  const e = LEVERAGE_EXAMPLE;
  const dailyLoss = (e.size * e.dailyPct) / 100;
  const pips = dailyLoss / e.pipValue;
  return {
    slug: GUIDE_SLUGS.leverage,
    title: 'Prop firm leverage: 1:100, 1:30 or 5x, firm by firm',
    seoTitle: 'Prop Firm Leverage, Firm by Firm',
    description: `${at100.length} of the ${n} prop firms we checked offer 1:100 forex leverage. See each firm's leverage, where it drops once funded, and why your loss limit matters more.`,
    category: 'Guide',
    emoji: '⚙️',
    tags: ['Leverage', 'Forex', 'Risk'],
    published: DATE,
    checked: DATE,
    intro: [
      `Leverage sets the largest position you can open for each dollar or rupee in the account. ${at100.length} of the ${n} firms we checked offer 1:100 or more on forex on at least one account, and ${at30.length} stop at 1:30 or less. Indices, metals, oil and crypto almost always get less.`,
      'High leverage does not change your loss limits. On a prop firm account the daily and maximum loss rules stop you long before the leverage does, so it matters less than most traders think.',
    ],
    sections: [
      {
        id: 'firms',
        heading: 'Leverage at each firm',
        table: {
          columns: ['Firm', 'Forex leverage', 'Lower once funded?', 'As the firm states it'],
          rows: rows.map((r) => [
            firmCell(r.firm),
            cell(r.forex),
            cell(r.texts.length ? (r.funded ? 'Yes, on some accounts' : 'Not stated') : '–'),
            cell(r.texts.length ? r.texts.join('; ') : 'Not stated'),
          ]),
          note: 'From each firm\'s own website, for accounts sold to traders in India. A range means different accounts at the same firm get different leverage.',
        },
      },
      {
        id: 'example',
        heading: 'Why the loss limit matters more than leverage',
        paragraphs: [
          `Take a $${e.size.toLocaleString('en-IN')} account with a ${e.dailyPct}% daily loss limit, so you can lose $${dailyLoss} in a day. At 1:100 the firm lets you hold positions worth up to about $1,000,000. At 1:30 the cap is about $300,000.`,
          `But one standard lot of EUR/USD moves about $${e.pipValue} a pip. A ${pips}-pip move against a single lot uses the whole day's limit. Five lots would use it in ${pips / 5} pips. The leverage would allow the trade; the loss limit would close the account.`,
          'So size every trade from the loss limit and your stop loss, not from the leverage.',
        ],
      },
      {
        id: 'funded',
        heading: 'Leverage often drops once you are funded',
        paragraphs: [
          funded.length
            ? `${list(funded)} state lower leverage on the funded account than in the challenge on at least one account, often 1:50 forex instead of 1:100. A strategy that only works at the challenge leverage will not work once you are paid on it.`
            : 'Some firms cut leverage once you are funded. Check the funded terms, not just the challenge terms.',
          instantMedian !== null && challengeMedian !== null
            ? `Instant accounts get less too: the median forex leverage is ${ratio(instantMedian)} on instant accounts and ${ratio(challengeMedian)} on challenge accounts.`
            : '',
        ].filter(Boolean),
      },
      {
        id: 'india',
        heading: 'Rupee accounts for NSE and BSE',
        paragraphs: [
          multiples.length
            ? `Firms that sell rupee accounts for the Indian market state leverage as a multiple instead: ${multiples.map((r) => `${r.firm.name} (${r.forex.replace('Up to ', 'up to ')})`).join(', ')}. 5x means a position up to five times the account.`
            : 'Firms that sell rupee accounts for the Indian market state leverage as a multiple, such as 5x.',
          missing.length ? `${list(missing)} did not state leverage on the pages we read. Ask them before you buy if it matters to your trading.` : '',
        ].filter(Boolean),
      },
      {
        id: 'before',
        heading: 'Check these before you pay',
        items: [
          'Leverage on the markets you trade, not only on forex. Gold, indices and crypto get much less.',
          'Whether leverage drops on the funded account, or with a swing or swap-free option.',
          'Whether a paid add-on raises it, and what that add-on costs.',
          'How the daily loss limit is measured, because that is the real cap on your position size.',
        ],
      },
    ],
    faq: [
      { q: 'What leverage do prop firms give?', a: `Usually 1:30 to 1:100 on forex and less on other markets. ${at100.length} of the ${n} firms we checked offer 1:100 or more on forex on at least one account.` },
      { q: 'Is higher leverage better for passing a challenge?', a: 'Not really. The daily and maximum loss limits cap how much you can risk, so a trader who sizes positions properly rarely uses even 1:30.' },
      { q: 'Does leverage change after I get funded?', a: funded.length ? `At some firms, yes. ${list(funded)} state lower leverage on the funded account on at least one account.` : 'At some firms, yes. Check the funded terms before you buy.' },
      { q: 'What does 5x leverage mean on an Indian prop firm account?', a: 'You can hold a position up to five times the account size, usually for intraday trades. A ₹5 lakh account could hold about ₹25 lakh of stock or index exposure.' },
    ],
    links: [
      { href: POSITION_PATH, label: 'Lot size and position size calculator' },
      { href: blogPath(GUIDE_SLUGS.daily), label: 'How daily loss limits are calculated' },
      { href: blogPath(GUIDE_SLUGS.platforms), label: 'Trading platforms, firm by firm' },
    ],
  };
}

// ---------------------------------------------------------------------------
// Trading days and time limits
// ---------------------------------------------------------------------------
const PROFIT_DAYS = /(\d+) (?:profitable )?days with at least ([\d.]+)% profit|(\d+) profitable days \(at least ([\d.]+)% each\)/i;
const INACTIVE = /trade every 30 days|after \d+ days with no trading/i;
const NO_MINIMUM = /^No minimum trading days/i;

/** "3 days with at least 0.5% profit" rules, in the firm's words. */
export function profitDayRule(p: ChallengeProgram): string | null {
  for (const note of p.notes ?? []) {
    const m = PROFIT_DAYS.exec(note);
    if (m) return `${m[1] ?? m[3]} days of at least ${m[2] ?? m[4]}% profit`;
  }
  return null;
}

/** Minimum trading days, reading "No minimum trading days" in the notes as 0. */
export const minDays = (p: ChallengeProgram) => p.minTradingDays ?? ((p.notes ?? []).some((n) => NO_MINIMUM.test(n)) ? 0 : null);

export const hasInactivityRule = (p: ChallengeProgram) => (p.notes ?? []).some((n) => INACTIVE.test(n));

const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`;

export function tradingDayRows() {
  return checkedFirms.map((firm) => {
    const progs = programsOf(firm.id).filter((p) => p.stepType !== 'instant');
    const mins = progs.map(minDays).filter((d): d is number => d !== null);
    const maxes = unique(progs.map((p) => p.maxTradingDays).filter((d): d is number => d !== null)).sort((a, b) => a - b);
    const lo = mins.length ? Math.min(...mins) : null;
    const hi = mins.length ? Math.max(...mins) : null;
    let minimum = 'Not stated';
    if (lo !== null && hi !== null) {
      if (hi === 0) minimum = 'No minimum';
      else if (lo === hi) minimum = days(hi);
      else minimum = `${lo} to ${days(hi)}`;
    }
    const limit = maxes.length ? `${maxes.join(', ')} days on some accounts` : 'None listed';
    const profitDays = unique(progs.map(profitDayRule).filter((r): r is string => !!r));
    return { firm, challenge: progs.length > 0, lo, hi, minimum, maxes, limit, profitDays };
  }).filter((r) => r.challenge);
}

export function buildTradingDaysGuide(): GuideDraft {
  const rows = tradingDayRows();
  const n = rows.length;
  const noMin = rows.filter((r) => r.lo === 0).map((r) => r.firm.name);
  const withLimit = rows.filter((r) => r.maxes.length).map((r) => r.firm.name);
  const withProfitDays = rows.filter((r) => r.profitDays.length);
  const all = rows.flatMap((r) => programsOf(r.firm.id));
  const challengeProgs = all.filter((p) => p.stepType !== 'instant');
  const typical = median(challengeProgs.map(minDays).filter((d): d is number => d !== null && d > 0));
  const inactive = unique(rows.filter((r) => programsOf(r.firm.id).some(hasInactivityRule)).map((r) => r.firm.name));
  const firstPayout = median(all.map((p) => p.firstPayoutDays).filter((d): d is number => d !== null));
  return {
    slug: GUIDE_SLUGS.days,
    title: 'Prop firm minimum trading days and time limits, firm by firm',
    seoTitle: 'Prop Firm Minimum Trading Days and Time Limits',
    description: `${withLimit.length} of the ${n} prop firms we checked set a time limit on some challenges. See each firm's minimum trading days and what counts as a trading day.`,
    category: 'Guide',
    emoji: '📅',
    tags: ['Trading days', 'Rules', 'Challenge'],
    published: DATE,
    checked: DATE,
    intro: [
      `Most prop firm challenges ask for a minimum number of trading days before you pass, ${typical !== null ? `typically ${days(typical)}` : 'usually a few days'}, even if you hit the profit target sooner. ${noMin.length} of the ${n} firms we checked have no minimum on at least one challenge.`,
      `Time limits are now rare. ${withLimit.length} of the ${n} firms set a deadline on some challenges; at the rest we found no limit, so you can take as long as you need while you stay inside the loss limits.`,
    ],
    sections: [
      {
        id: 'firms',
        heading: 'Minimum trading days and time limits at each firm',
        table: {
          columns: ['Firm', 'Minimum trading days', 'Time limit', 'Profitable-day rule'],
          rows: rows.map((r) => [firmCell(r.firm), cell(r.minimum), cell(r.limit), cell(r.profitDays.length ? r.profitDays.join('; ') : '–')]),
          note: 'Challenge accounts only, from each firm\'s own website, for accounts sold to traders in India. "None listed" means we found no deadline on the pages we read. A range means the minimum differs between the firm\'s challenges.',
        },
      },
      {
        id: 'counts',
        heading: 'What counts as a trading day',
        paragraphs: [
          'At many firms a trading day is any day on which you open or close at least one trade. Check whether the minimum applies to each phase or to the whole challenge, because a two-step challenge can then need twice the days.',
          withProfitDays.length
            ? `${list(withProfitDays.map((r) => r.firm.name))} go further on some accounts and count only days with a set profit, such as 3 days of at least 0.5%. A day of small losses or a flat day does not count there.`
            : 'Some firms count only days that close with a set profit, such as 0.5%.',
        ],
      },
      {
        id: 'limits',
        heading: 'Challenges with a deadline',
        paragraphs: [
          withLimit.length
            ? `${list(withLimit)} set a time limit on some challenges. Run out of days before the target and the challenge ends, even with no rule broken.`
            : 'Few firms set a time limit now.',
          'A deadline pushes traders to take bigger risks near the end. If you trade only a few setups a week, pick a challenge with no time limit.',
        ],
      },
      {
        id: 'inactive',
        heading: 'Inactivity rules still apply',
        paragraphs: [
          inactive.length
            ? `No time limit does not mean you can leave the account idle. ${list(inactive)} close or freeze accounts with no trade for a set period, often 30 days.`
            : 'No time limit does not mean you can leave the account idle. Many firms close accounts with no trade for 30 days.',
          firstPayout !== null ? `Trading days also decide your first payout. Once funded, the median wait before the first payout at the firms we checked is ${days(firstPayout)}, and many firms need a set number of trading days inside that time too.` : '',
        ].filter(Boolean),
      },
      {
        id: 'before',
        heading: 'Check these before you pay',
        items: [
          'Whether the minimum is per phase or for the whole challenge.',
          'Whether a trading day means any trade, or a day with a set profit.',
          'Whether there is a deadline, and what happens if you reach it.',
          'How long the account can stay without a trade before it is closed.',
        ],
      },
    ],
    faq: [
      { q: 'How many trading days do prop firms need?', a: `${typical !== null ? `Typically ${days(typical)} on a challenge` : 'Usually a few days'}. ${noMin.length} of the ${n} firms we checked have no minimum on at least one challenge.` },
      { q: 'Do prop firm challenges have a time limit?', a: `Most do not any more. ${withLimit.length} of the ${n} firms we checked set a deadline on some challenges${withLimit.length ? `: ${list(withLimit)}` : ''}.` },
      { q: 'Can I pass a prop firm challenge in one day?', a: 'Only where there is no minimum and the firm does not count profitable days. Elsewhere you must keep trading until the minimum is met, even after you reach the target.' },
      { q: 'What happens if I do not trade for a while?', a: 'Many firms close or freeze an account after a set period with no trade, often 30 days, even when the challenge has no time limit.' },
    ],
    links: [
      { href: blogPath(GUIDE_SLUGS.consistency), label: 'Consistency rules, firm by firm' },
      { href: blogPath(GUIDE_SLUGS.steps), label: 'One-step or two-step challenge?' },
      { href: DRAWDOWN_PATH, label: 'Drawdown calculator' },
    ],
  };
}

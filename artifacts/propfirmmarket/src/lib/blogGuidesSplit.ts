/** Guides on profit splits and on news trading and weekend holding. See blogGuides.ts for the editing rules. */
import type { Firm } from '../data/firms';
import { RULE_FLAG_LABELS, type ChallengeProgram, type RuleFlag } from './challengeData';
import { GUIDE_SLUGS, blogPath, cell, firmCell, inr, type GuideDraft } from './blogGuideKit';
import { checkedFirms, list, median, pct, programsOf } from './blogGuidesLimits';

const DATE = '2026-12-18';

const unique = <T,>(xs: T[]) => [...new Set(xs)];
const range = (xs: number[]) => {
  const s = unique(xs).sort((a, b) => a - b);
  if (!s.length) return 'Not stated';
  return s.length === 1 ? pct(s[0]) : `${pct(s[0])} to ${pct(s[s.length - 1])}`;
};
const isRupeeFirm = (f: Firm) => programsOf(f.id).every((p) => p.accountCurrency === 'INR');

// ---------------------------------------------------------------------------
// Profit split
// ---------------------------------------------------------------------------
const startSplits = (progs: ChallengeProgram[]) => progs.flatMap((p) => (p.profitSplitPct === null ? [] : [p.profitSplitPct]));
const topSplit = (progs: ChallengeProgram[]) => {
  const xs = progs.flatMap((p) => [p.profitSplitPct, p.profitSplitMaxPct]).filter((x): x is number => x !== null);
  return xs.length ? Math.max(...xs) : null;
};

/** Payout options where a longer wait buys a bigger split, e.g. "every 14 days at 80%, or every 30 days at 90%". */
const TRADE_OFF = /at \d+%.*\bor\b.*at \d+%/i;

/** The most common payout timing across a firm's accounts. */
function usualPayout(progs: ChallengeProgram[]): string {
  const counts = new Map<string, number>();
  for (const p of progs) if (p.payoutFrequency) counts.set(p.payoutFrequency, (counts.get(p.payoutFrequency) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Not stated';
}

export function splitRows() {
  return checkedFirms.map((firm) => {
    const progs = programsOf(firm.id);
    const top = topSplit(progs);
    return { firm, start: startSplits(progs), top, payout: usualPayout(progs) };
  });
}

export const SPLIT_EXAMPLE = { size: 1000000, profit: 50000 };

export function buildSplitGuide(): GuideDraft {
  const rows = splitRows();
  const stated = rows.filter((r) => r.start.length);
  const firstSplits = stated.map((r) => Math.min(...r.start));
  const at80 = firstSplits.filter((x) => x === 80).length;
  const to100 = rows.filter((r) => r.top === 100).map((r) => r.firm.name);
  const all = checkedFirms.flatMap((f) => programsOf(f.id));
  const instantSplits = startSplits(all.filter((p) => p.stepType === 'instant'));
  const evalSplits = startSplits(all.filter((p) => p.stepType !== 'instant'));
  const below = (xs: number[]) => xs.filter((x) => x < 80).length;
  const tradeOff = checkedFirms.filter((f) => programsOf(f.id).some((p) => TRADE_OFF.test(p.payoutFrequency ?? ''))).map((f) => f.name);
  const e = SPLIT_EXAMPLE;
  return {
    slug: GUIDE_SLUGS.split,
    title: 'Prop firm profit split: what you actually keep, firm by firm',
    seoTitle: 'Prop Firm Profit Split Explained, Firm by Firm',
    description: `Half the prop firms we checked start you at an 80% profit split. See the split at ${rows.length} firms, how the higher splits work and what you keep in rupees.`,
    category: 'Payouts',
    emoji: '🍰',
    tags: ['Profit split', 'Payouts', 'Fees'],
    published: DATE,
    checked: DATE,
    intro: [
      'The profit split is the share of a funded account\'s profit that the firm pays you. With an 80% split, you keep 80% of the profit and the firm keeps 20%. If the account loses money instead, you do not pay the loss: you lose the account and the fee you paid for it.',
      `At ${at80} of the ${stated.length} firms that state a split, you start at 80%. Higher figures such as 90% or 100% are real, but they usually come with a condition: a longer wait between payouts, a paid add-on or a particular account type.`,
    ],
    sections: [
      {
        id: 'example',
        heading: 'What the split means in rupees',
        paragraphs: [`Say you made ${inr(e.profit)} on a ${inr(e.size)} funded account. This is your share before tax and payment charges.`],
        table: {
          columns: ['Split', 'You receive', 'The firm keeps'],
          rows: [70, 80, 90, 100].map((s) => [cell(pct(s)), cell(inr((e.profit * s) / 100)), cell(inr((e.profit * (100 - s)) / 100))]),
          note: 'Some firms hold back the first part of the profit as a buffer or need a minimum profit before you can ask. Our payout guide shows how that changes the figure.',
        },
      },
      {
        id: 'firms',
        heading: 'The split at each firm',
        paragraphs: ['The split you start at across each firm\'s accounts, the highest it lists on any of them, and when it usually pays.'],
        table: {
          columns: ['Firm', 'Split at the start', 'Highest listed', 'Usual payout timing'],
          rows: rows.map((r) => [firmCell(r.firm), cell(range(r.start)), cell(r.top === null ? 'Not stated' : pct(r.top)), cell(r.payout)]),
          note: 'From each firm\'s own website, for accounts sold to traders in India. "Highest listed" can need an add-on, a longer payout cycle or several payouts first. Read the terms of the plan you buy.',
        },
      },
      {
        id: 'top',
        heading: 'How the higher splits work',
        paragraphs: [
          `${to100.length} firms list a 100% split somewhere: ${list(to100)}. In the terms we read, it is usually an option you choose, not the default.`,
          tradeOff.length
            ? `At ${list(tradeOff)}, some accounts let you choose: be paid sooner at a lower split, or wait longer for a higher one. For example, every 14 days at 80% or every 30 days at 90%.`
            : 'Some firms let you choose between faster payouts at a lower split and slower payouts at a higher one.',
          `In a month where you make ${inr(e.profit)}, 80% is ${inr(e.profit * 0.8)} and 90% is ${inr(e.profit * 0.9)}. The extra ${inr(e.profit * 0.1)} is worth having only if you can wait for it and the account survives until the payout date.`,
        ],
      },
      {
        id: 'type',
        heading: 'Instant accounts: check the split',
        paragraphs: [
          `The median starting split is ${pct(median(evalSplits))} on challenge accounts and ${pct(median(instantSplits))} on instant accounts. But ${below(instantSplits)} of the ${instantSplits.length} instant accounts that state a split start below 80%, against ${below(evalSplits)} of ${evalSplits.length} challenge accounts.`,
        ],
      },
      {
        id: 'before',
        heading: 'Check these before you pay',
        items: [
          'Which split applies to your first payout, and what you must do to reach the higher one.',
          'Whether a higher split is a paid add-on, and what it costs against the extra profit you expect.',
          'Whether the split is worked out before or after a profit buffer that stays in the account.',
          'Whether the challenge fee comes back with a payout, and with which one.',
          'How the firm pays traders in India, and in which currency.',
        ],
      },
    ],
    faq: [
      { q: 'What is a profit split in a prop firm?', a: 'The share of a funded account\'s profit that the firm pays you. With an 80% split on ₹50,000 of profit, you receive ₹40,000 before tax and charges.' },
      { q: 'What is a normal profit split?', a: `80% at the start. It was the starting split at ${at80} of the ${stated.length} firms we checked that state one.` },
      { q: 'Do prop firms really pay a 100% split?', a: 'Some list one, but in the terms we read it is usually an option with conditions, such as waiting a month between payouts or paying for an add-on. It is rarely what you get on the first payout by default.' },
      { q: 'Is the split paid on the challenge profit?', a: 'No. Profit made during a challenge is not paid out. The split applies to profit on the funded account after you pass.' },
      { q: 'Do I pay tax on my share?', a: 'Treat payouts as income you may have to report, and keep every invoice and bank entry. How they are taxed depends on your case, so ask a chartered accountant.' },
    ],
    links: [
      { href: blogPath(GUIDE_SLUGS.payouts), label: 'How prop firm payouts work' },
      { href: blogPath(GUIDE_SLUGS.instant), label: 'Instant funding or evaluation' },
      { href: blogPath(GUIDE_SLUGS.funded), label: 'Funded account meaning' },
    ],
  };
}

// ---------------------------------------------------------------------------
// News trading and weekend holding
// ---------------------------------------------------------------------------
const FLAG_ORDER: RuleFlag[] = ['yes', 'restricted', 'no', 'unknown'];

/** One label for a firm's accounts, or the mix when they differ. */
export function flagSummary(flags: RuleFlag[]): string {
  const set = FLAG_ORDER.filter((f) => flags.includes(f));
  if (set.length === 1) return RULE_FLAG_LABELS[set[0]];
  if (set.length === 2 && set.includes('unknown')) return `${RULE_FLAG_LABELS[set[0]]}, not confirmed on some accounts`;
  const known = set.filter((f) => f !== 'unknown');
  const text = known.map((f) => RULE_FLAG_LABELS[f].toLowerCase()).join(' or ');
  return `Depends on the account: ${text}${set.includes('unknown') ? ', not confirmed on some' : ''}`;
}

export function newsRows() {
  return checkedFirms.map((firm) => {
    const progs = programsOf(firm.id);
    return { firm, rupee: isRupeeFirm(firm), news: progs.map((p) => p.newsTrading), weekend: progs.map((p) => p.weekendHolding) };
  });
}

export function buildNewsGuide(): GuideDraft {
  const rows = newsRows();
  const n = rows.length;
  const newsFree = rows.filter((r) => r.news.every((f) => f === 'yes')).length;
  const newsLimited = rows.filter((r) => r.news.some((f) => f === 'restricted' || f === 'no')).length;
  const weekendSome = rows.filter((r) => r.weekend.includes('yes')).length;
  const rupee = rows.filter((r) => r.rupee);
  const rupeeNoWeekend = rupee.filter((r) => !r.weekend.includes('yes') && r.weekend.includes('no')).map((r) => r.firm.name);
  const notStated = rows.filter((r) => r.news.every((f) => f === 'unknown') && r.weekend.every((f) => f === 'unknown')).map((r) => r.firm.name);
  return {
    slug: GUIDE_SLUGS.news,
    title: 'Can you trade the news or hold over the weekend? Prop firm rules, firm by firm',
    seoTitle: 'Prop Firm News Trading and Weekend Holding Rules',
    description: `Which prop firms let you trade during big news and keep trades open over the weekend. Rules at ${n} firms, with Indian times for the major releases.`,
    category: 'Strategy',
    emoji: '📰',
    tags: ['News trading', 'Weekend holding', 'Rules'],
    published: DATE,
    checked: DATE,
    intro: [
      'Two rules catch out many funded traders: trading around major news releases, and keeping trades open from Friday to Monday. Break either and a firm can refuse a payout or close the account, even if you made money.',
      `Of the ${n} firms we checked, ${newsFree} allow news trading on all their accounts and ${newsLimited} limit it on at least some. ${weekendSome} let you hold over the weekend on at least one account.`,
    ],
    sections: [
      {
        id: 'firms',
        heading: 'The rules at each firm',
        table: {
          columns: ['Firm', 'News trading', 'Weekend holding'],
          rows: rows.map((r) => [firmCell(r.firm), cell(flagSummary(r.news)), cell(flagSummary(r.weekend))]),
          note: `From each firm's own website, for accounts sold to traders in India. "Not confirmed" means we did not find the rule on the pages we read${notStated.length ? ` (${list(notStated)} did not state either rule)` : ''}. Ask support in writing before you trade around news.`,
        },
      },
      {
        id: 'restricted',
        heading: 'What "with restrictions" usually means',
        paragraphs: [
          'Most firms that limit news trading do not ban it outright. They set a window of a few minutes before and after a high-impact release in which you may not open or close trades, or in which profit does not count towards a payout. Some apply the rule only on funded accounts, not during the challenge.',
          'The window, the list of releases and the penalty differ by firm. Read the firm\'s own list of restricted events before you trade near one.',
        ],
      },
      {
        id: 'times',
        heading: 'Big releases, in Indian time',
        table: {
          columns: ['Release', 'Usual time', 'In India (IST)'],
          rows: [
            [cell('US jobs report (non-farm payrolls)'), cell('8:30 am New York, usually the first Friday of the month'), cell('7 pm (6 pm from mid-March to early November)')],
            [cell('US inflation (CPI)'), cell('8:30 am New York'), cell('7 pm (6 pm from mid-March to early November)')],
            [cell('US Federal Reserve rate decision'), cell('2 pm New York'), cell('12:30 am the next day (11:30 pm from mid-March to early November)')],
            [cell('RBI monetary policy'), cell('10 am IST'), cell('10 am')],
            [cell('Union Budget'), cell('11 am IST, usually 1 February'), cell('11 am')],
          ],
          note: 'Which releases count as restricted is up to each firm. US times move by an hour when the US changes its clocks; India does not.',
        },
      },
      {
        id: 'weekend',
        heading: 'Why weekend holding matters',
        paragraphs: [
          'Forex and index markets close on Friday night and reopen on Monday, so the price can open far from where it closed. That gap can take your account past its loss limit before you can act, which is why many firms ask you to close trades before the weekend.',
          rupeeNoWeekend.length
            ? `Among the firms that sell rupee accounts, ${list(rupeeNoWeekend)} do not allow it on the accounts we checked. Indian exchanges are shut on Saturday and Sunday, so this rule mainly affects positions carried from Friday.`
            : 'Indian exchanges are shut on Saturday and Sunday, so this rule mainly affects positions carried from Friday.',
          'Some firms sell a "swing" account that allows weekend holding. If you hold for days, buy that account rather than risk a breach on the standard one, and compare its split and loss limits first.',
        ],
      },
      {
        id: 'before',
        heading: 'Check these before you trade',
        items: [
          'The firm\'s list of restricted news events, and how many minutes before and after each one the rule covers.',
          'Whether the news rule applies in the challenge, on the funded account, or both.',
          'Whether a breach closes the account or only removes that trade\'s profit.',
          'The firm\'s Friday cut-off time in IST if it does not allow weekend holding.',
          'Whether trades that stay open overnight on weekdays are allowed on your account.',
        ],
      },
    ],
    faq: [
      { q: 'Can you trade news with a prop firm?', a: `At some firms, yes. ${newsFree} of the ${n} firms we checked allow it on all their accounts. Most others limit trading for a few minutes around major releases. The table shows each firm.` },
      { q: 'Can I hold trades over the weekend with a prop firm?', a: `${weekendSome} of the ${n} firms allow it on at least one account. Many rupee-account firms do not. Close trades before the weekend unless your plan clearly allows it.` },
      { q: 'What happens if I break the news rule?', a: 'It depends on the firm. Some remove the profit from the trades in the window; others treat it as a breach and close the account. Ask support in writing which applies to your plan.' },
      { q: 'When is the US jobs report in India?', a: 'At 7 pm IST in the Indian winter and 6 pm IST from mid-March to early November, usually on the first Friday of the month.' },
    ],
    links: [
      { href: blogPath(GUIDE_SLUGS.daily), label: 'How daily loss limits are calculated' },
      { href: blogPath(GUIDE_SLUGS.consistency), label: 'Consistency rules, firm by firm' },
      { href: blogPath(GUIDE_SLUGS.payouts), label: 'How prop firm payouts work' },
    ],
  };
}

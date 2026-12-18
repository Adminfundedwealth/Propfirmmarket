/** Guides on fee refunds and on trading platforms. See blogGuides.ts for the editing rules. */
import type { Firm } from '../data/firms';
import type { ChallengeProgram } from './challengeData';
import { GUIDE_SLUGS, blogPath, cell, firmCell, inr, type GuideDraft } from './blogGuideKit';
import { checkedFirms, list, programsOf } from './blogGuidesLimits';
import { flagSummary } from './blogGuidesSplit';

const DATE = '2026-12-19';

const unique = <T,>(xs: T[]) => [...new Set(xs)];
const shortName = (p: ChallengeProgram) => p.program.replace(/ \([$₹][^)]*\)/, '');

// ---------------------------------------------------------------------------
// Fee refunds
// ---------------------------------------------------------------------------
/** When a refundable fee comes back, in words. */
export function refundWhen(p: ChallengeProgram): string {
  if (p.refundTiming) return p.refundTiming;
  const nth = p.notes?.map((n) => /Fee refunded with the (\w+) reward/.exec(n)?.[1]).find(Boolean);
  return nth ? `with the ${nth} payout` : 'with the first payout';
}

export function refundRows() {
  return checkedFirms.map((firm) => {
    const progs = programsOf(firm.id);
    const yes = progs.filter((p) => p.refundableFee === true);
    const no = progs.filter((p) => p.refundableFee === false);
    let answer: string;
    if (yes.length && yes.length === progs.length) answer = 'Yes, on every account';
    else if (yes.length) answer = `On some accounts: ${unique(yes.map(shortName)).join(', ')}`;
    else if (no.length) answer = 'No';
    else answer = 'Not stated';
    const when = yes.length ? unique(yes.map(refundWhen)).join('; ') : '';
    return { firm, yes, no, answer, when };
  });
}

/** Payout number the refund waits for: 1 for the first, 3 for the third, and so on. */
export function refundPayoutNumber(text: string): number | null {
  if (/first payout/i.test(text)) return 1;
  if (/third|3rd/i.test(text)) return 3;
  if (/fourth|4th/i.test(text)) return 4;
  return null;
}

export const REFUND_EXAMPLE = { fee: 9999, size: 1000000 };

export function buildRefundGuide(): GuideDraft {
  const rows = refundRows();
  const n = rows.length;
  const some = rows.filter((r) => r.yes.length);
  const none = rows.filter((r) => !r.yes.length && r.no.length).length;
  const firstPayout = some.filter((r) => r.yes.some((p) => refundPayoutNumber(refundWhen(p)) === 1)).map((r) => r.firm.name);
  const later = some.filter((r) => r.yes.every((p) => (refundPayoutNumber(refundWhen(p)) ?? 0) >= 3)).map((r) => r.firm.name);
  const instantRefund = some.filter((r) => r.yes.some((p) => p.stepType === 'instant')).map((r) => r.firm.name);
  const all = rows.flatMap((r) => programsOf(r.firm.id));
  const share = (xs: ChallengeProgram[]) => ({ yes: xs.filter((p) => p.refundableFee === true).length, total: xs.length });
  const inst = share(all.filter((p) => p.stepType === 'instant'));
  const chal = share(all.filter((p) => p.stepType !== 'instant'));
  const e = REFUND_EXAMPLE;
  return {
    slug: GUIDE_SLUGS.refund,
    title: 'Which prop firms refund the challenge fee, and when?',
    seoTitle: 'Prop Firms That Refund the Challenge Fee',
    description: `${some.length} of the ${n} prop firms we checked refund the challenge fee on at least one account. See which ones, and the payout you must reach first.`,
    category: 'Payouts',
    emoji: '↩️',
    tags: ['Refund', 'Fees', 'Payouts'],
    published: DATE,
    checked: DATE,
    intro: [
      'A refundable fee is paid back once you pass the challenge and are paid on the funded account. It is not a money-back guarantee: if you fail the challenge, or the funded account is closed before the payout the refund depends on, you get nothing back.',
      `${some.length} of the ${n} firms we checked refund the fee on at least one account, and ${none} do not refund it on any. The timing matters as much as the promise: some pay it back with the first payout, others only with the third or fourth.`,
    ],
    sections: [
      {
        id: 'firms',
        heading: 'Fee refunds at each firm',
        table: {
          columns: ['Firm', 'Fee refunded?', 'When'],
          rows: rows.map((r) => [firmCell(r.firm), cell(r.answer), cell(r.when || '–')]),
          note: 'From each firm\'s own website, for accounts sold to traders in India. "Not stated" means we did not find refund terms on the pages we read.',
        },
      },
      {
        id: 'when',
        heading: 'First payout or later: why it matters',
        paragraphs: [
          firstPayout.length ? `${list(firstPayout)} return the fee with the first payout on at least one account.` : 'Few firms return the fee with the first payout.',
          later.length ? `${list(later)} wait for the third or fourth payout. A funded account has to survive several payout cycles, usually two weeks or more each, before that happens.` : '',
          'Some firms add their own condition, such as the payout being larger than the fee or the account reaching a set profit first. The "When" column shows the wording we found.',
        ].filter(Boolean),
      },
      {
        id: 'example',
        heading: 'What a refund is worth, in rupees',
        paragraphs: [
          `Say you pay ${inr(e.fee)} for a ${inr(e.size)} challenge with a refundable fee, and you pass.`,
        ],
        table: {
          columns: ['What happens next', 'Fee back?'],
          rows: [
            [cell('You fail the challenge'), cell('No')],
            [cell('You pass, but the funded account is closed before the payout the refund depends on'), cell('No')],
            [cell('You pass and reach that payout'), cell(`Yes, ${inr(e.fee)}, paid with that payout`)],
          ],
          note: 'Paid in the firm\'s currency and by its usual payout method, so dollar fees can come back at a different rupee rate.',
        },
      },
      {
        id: 'instant',
        heading: 'Instant accounts refund less often',
        paragraphs: [
          `${inst.yes} of the ${inst.total} instant accounts we checked refund the fee, against ${chal.yes} of ${chal.total} challenge accounts.${instantRefund.length ? ` The firms that do it on an instant account are ${list(instantRefund)}.` : ''}`,
        ],
      },
      {
        id: 'before',
        heading: 'Check these before you pay',
        items: [
          'Which payout the refund comes with, and whether it is automatic or must be requested.',
          'Whether a discount code or a reset changes the amount refunded.',
          'Whether add-ons bought with the challenge are refunded too. Usually only the base fee is.',
          'Whether the refund is lost if you break a rule on the funded account before that payout.',
        ],
      },
    ],
    faq: [
      { q: 'Do prop firms refund the challenge fee?', a: `Some do. ${some.length} of the ${n} firms we checked refund it on at least one account, but only after you pass and are paid on the funded account.` },
      { q: 'Do I get my fee back if I fail the challenge?', a: 'No. A refundable fee is paid back only after you pass and receive the payout the firm names. Failing the challenge ends the account without a refund.' },
      { q: 'When is the fee refunded?', a: 'It depends on the firm: with the first payout at some, the third or fourth at others. The table shows the timing at each firm.' },
      { q: 'Is a refundable fee worth paying more for?', a: 'Only if you expect to pass and keep the funded account through several payouts. If you are still learning, the cheapest plan that fits your style may cost you less overall.' },
    ],
    links: [
      { href: blogPath(GUIDE_SLUGS.payouts), label: 'How prop firm payouts work' },
      { href: blogPath(GUIDE_SLUGS.split), label: 'Prop firm profit split, firm by firm' },
      { href: '/cheapest-prop-firms', label: 'Cheapest prop firms' },
    ],
  };
}

// ---------------------------------------------------------------------------
// Trading platforms
// ---------------------------------------------------------------------------
const OWN_PLATFORM = /web (platform|terminal)|Mobile app/i;
const BROKERS = ['Zerodha', 'Angel One', 'Dhan', 'Upstox'];

export function platformRows() {
  return checkedFirms.map((firm) => {
    const progs = programsOf(firm.id);
    const platforms = unique(progs.flatMap((p) => p.platforms));
    return { firm, platforms, ea: progs.map((p) => p.eaAllowed), copy: progs.map((p) => p.copyTrading) };
  });
}

/** Third-party platforms and how many firms offer each, most common first. */
export function platformCounts(rows = platformRows()) {
  const counts = new Map<string, Firm[]>();
  for (const r of rows) for (const p of r.platforms) if (!OWN_PLATFORM.test(p) && !BROKERS.includes(p) && p !== 'ATS') counts.set(p, [...(counts.get(p) ?? []), r.firm]);
  return [...counts].map(([name, firms]) => ({ name, firms })).sort((a, b) => b.firms.length - a.firms.length || a.name.localeCompare(b.name));
}

export function buildPlatformGuide(): GuideDraft {
  const rows = platformRows();
  const n = rows.length;
  const counts = platformCounts(rows);
  const mt5 = counts.find((c) => c.name === 'MT5')?.firms.length ?? 0;
  const tv = counts.find((c) => c.name === 'TradingView')?.firms.map((f) => f.name) ?? [];
  const own = rows.filter((r) => r.platforms.some((p) => OWN_PLATFORM.test(p)));
  const ownOnly = own.filter((r) => r.platforms.every((p) => OWN_PLATFORM.test(p) || BROKERS.includes(p) || p === 'ATS')).map((r) => r.firm.name);
  const brokers = rows.filter((r) => r.platforms.some((p) => BROKERS.includes(p))).map((r) => r.firm.name);
  const eaAll = rows.filter((r) => r.ea.every((f) => f === 'yes')).length;
  const ownNoBots = own.filter((r) => r.ea.every((f) => f === 'no')).map((r) => r.firm.name);
  return {
    slug: GUIDE_SLUGS.platforms,
    title: 'Prop firm trading platforms: MT5, cTrader, TradingView and more, firm by firm',
    seoTitle: 'Prop Firm Platforms: MT5, cTrader, TradingView',
    description: `MT5 is offered by ${mt5} of the ${n} prop firms we checked. See every firm's platforms, which ones work with TradingView, and where trading bots are allowed.`,
    category: 'Guide',
    emoji: '🖥️',
    tags: ['Platforms', 'MT5', 'TradingView', 'EA'],
    published: DATE,
    checked: DATE,
    intro: [
      'The platform decides how you place trades, which charts you see and whether your own tools work. Pick it before the firm: a cheap challenge is no use if it runs on software you cannot trade well on.',
      `MetaTrader 5 (MT5) is the most common, offered by ${mt5} of the ${n} firms we checked. Firms that sell rupee accounts for NSE and BSE trading mostly use their own web platform instead.`,
    ],
    sections: [
      {
        id: 'counts',
        heading: 'How many firms offer each platform',
        table: {
          columns: ['Platform', 'Firms', 'Which firms'],
          rows: counts.map((c) => [cell(c.name), cell(String(c.firms.length)), cell(c.firms.map((f) => f.name).join(', '))]),
          note: 'Third-party platforms only. Firms\' own web platforms and apps are covered below.',
        },
      },
      {
        id: 'firms',
        heading: 'Platforms and bots at each firm',
        table: {
          columns: ['Firm', 'Platforms', 'Trading bots (EAs)', 'Copy trading'],
          rows: rows.map((r) => [
            firmCell(r.firm),
            cell(r.platforms.length ? r.platforms.join(', ') : 'Not stated'),
            cell(flagSummary(r.ea)),
            cell(flagSummary(r.copy)),
          ]),
          note: 'From each firm\'s own website, for accounts sold to traders in India. "With restrictions" means the firm allows it only under conditions it sets. Read its rules for the exact limits before you run a bot or a copier.',
        },
      },
      {
        id: 'india',
        heading: 'Indian stock market firms use their own platforms',
        paragraphs: [
          ownOnly.length ? `${list(ownOnly)} run on their own web platform or app rather than MT5 or cTrader, where you trade NSE and BSE prices.${ownNoBots.length ? ` ${list(ownNoBots)} say bots are not allowed.` : ''}` : 'Firms that sell rupee accounts usually run on their own web platform.',
          brokers.length ? `${list(brokers)} ${brokers.length === 1 ? 'also lists' : 'also list'} ${list(BROKERS)} on some accounts.` : '',
          'Try the platform before you buy if the firm offers a free trial or demo. Order types, charts and how stop-losses behave differ from what you may be used to at your broker.',
        ].filter(Boolean),
      },
      {
        id: 'tv',
        heading: 'If you chart on TradingView',
        paragraphs: [
          tv.length
            ? `${list(tv)} list TradingView as a platform. At other firms you can still chart on TradingView, but you place the trade on the firm's own platform.`
            : 'Few firms list TradingView as a platform. You can chart there and place trades on the firm\'s platform.',
        ],
      },
      {
        id: 'choose',
        heading: 'How to choose',
        items: [
          'Use the platform you already trade on, so the challenge tests your trading and not a new tool.',
          'If you use an EA or a trade copier, buy only where the table says bots are allowed, and read the limits.',
          'For mobile trading, check that the firm has an app or a platform with one, such as MT5 or cTrader.',
          'Check the platform\'s server time. It sets when the daily loss limit resets in IST.',
        ],
      },
    ],
    faq: [
      { q: 'Which platform do most prop firms use?', a: `MT5. It is offered by ${mt5} of the ${n} firms we checked, usually alongside cTrader, Match-Trader or TradeLocker.` },
      { q: 'Can I use TradingView with a prop firm?', a: tv.length ? `${list(tv)} list TradingView as a platform. Elsewhere you can chart on TradingView and trade on the firm's platform.` : 'You can chart on TradingView at any firm, but few let you trade through it.' },
      { q: 'Can I use an EA or trading bot?', a: `At ${eaAll} of the ${n} firms, bots are allowed on every account. Many others allow them with limits. Among the firms with their own Indian-market platform, ${ownNoBots.length} say bots are not allowed.` },
      { q: 'Do Indian prop firms use MT5?', a: 'Most firms that sell rupee accounts for NSE and BSE use their own web platform instead. A few connect to Indian brokers such as Zerodha or Upstox on some accounts.' },
    ],
    links: [
      { href: '/indian-stock-market-prop-firms', label: 'Indian stock market prop firms' },
      { href: blogPath(GUIDE_SLUGS.news), label: 'News trading and weekend holding rules' },
      { href: blogPath(GUIDE_SLUGS.daily), label: 'How daily loss limits are calculated' },
    ],
  };
}

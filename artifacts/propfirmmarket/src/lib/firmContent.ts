/**
 * Plain-language copy for firm profile pages, built from the firm's listing data.
 * Shared by the React page and the server prerender so both show the same text.
 */
import type { Firm } from '../data/firms';
import { verifiedPrograms } from '../data/verifiedChallenges';
import { futuresPrograms } from '../data/futuresAccounts';

const MARKET_TEXT: Record<Firm['market'], string> = {
  forex: 'forex and CFD',
  futures: 'futures',
  crypto: 'crypto',
  india: 'Indian market (NSE, BSE and MCX)',
};

const CHALLENGE_TEXT: Record<Firm['ctype'], string> = {
  '2step':
    'In a 2-step evaluation you pass two phases, each with its own profit target, while staying inside the daily and overall drawdown limits. It takes longer than a 1-step challenge, but the targets in each phase are usually easier to reach.',
  '1step':
    'A 1-step evaluation has a single phase: reach the profit target without breaking the drawdown limits and you move to a funded account. It is quicker than a 2-step challenge, but the drawdown rules are often stricter.',
  instant:
    'Instant funding skips the evaluation. You trade a funded account from the first day, usually with tighter drawdown limits and a smaller starting balance than evaluation programs.',
  '24h':
    'A 24-hour program gives a fast evaluation or funding decision, so you can move to a funded account within about a day instead of weeks.',
};

const STRATEGY_TEXT: Record<string, string> = {
  day: 'day trading',
  swing: 'swing trading',
  scalping: 'scalping',
  ea: 'expert advisors (EAs)',
  news: 'news trading',
};

function money(value: number, currency: 'USD' | 'INR'): string {
  if (value === 0) return 'free';
  return currency === 'USD' ? `$${value.toLocaleString('en-US')}` : `₹${value.toLocaleString('en-IN')}`;
}

function withArticle(phrase: string): string {
  return `${/^[aeiou]/i.test(phrase) ? 'an' : 'a'} ${phrase}`;
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** Paragraphs that describe the firm in plain language, using only fields from its listing. */
/** True when we have read this firm's own fees and rules (forex or futures). */
export function hasCheckedData(firmId: number): boolean {
  return verifiedPrograms.some((p) => p.firmId === firmId) || futuresPrograms.some((p) => p.firmId === firmId);
}

export function getFirmAboutParagraphs(firm: Firm): string[] {
  const founded = firm.founded ? `, founded in ${firm.founded}` : '';
  // Where we have read the firm's own fees and rules, the older listing figures are left out
  // so the page never shows two different prices or splits for the same firm.
  const checkedForex = verifiedPrograms.some((p) => p.firmId === firm.id);
  const checkedFutures = futuresPrograms.some((p) => p.firmId === firm.id);
  if (checkedForex || checkedFutures) {
    const market = checkedFutures ? 'a futures' : firm.market === 'india' ? 'an Indian market' : 'a forex and CFD';
    const paragraphs = [
      `${firm.name} is ${market} prop trading firm${founded}. The fees, account sizes and rules on this page were read on its own website, so they replace any older listing figures.`,
    ];
    if (firm.indiaBanned) paragraphs.push(`The current record marks ${firm.name} as unavailable to traders in India.`);
    return paragraphs;
  }
  const price =
    firm.price === 0 && firm.inrPrice === 0
      ? 'with no listed entry fee'
      : `priced from ${money(firm.price, 'USD')} (${money(firm.inrPrice, 'INR')}) in the current listing`;
  const paragraphs = [
    `${firm.name} is ${withArticle(MARKET_TEXT[firm.market])} prop trading firm${founded}. Its main listed program is ${withArticle(
      { '1step': '1-step', '2step': '2-step', instant: 'instant funding', '24h': '24-hour' }[firm.ctype]
    )} challenge, ${price}, with accounts up to ${firm.maxAccount} and a maximum allocation of ${firm.maxAllocation}.`,
    CHALLENGE_TEXT[firm.ctype],
  ];

  const payout = firm.payoutDays
    ? ` Payouts are listed every ${firm.payoutDays} day${firm.payoutDays === 1 ? '' : 's'}.`
    : '';
  const platforms = firm.platforms.length ? ` Listed platforms: ${firm.platforms.join(', ')}.` : '';
  const payment = firm.payment.length
    ? ` Listed payment methods: ${firm.payment.map((p) => p.toUpperCase()).join(', ')}.`
    : '';
  paragraphs.push(`Funded traders keep ${firm.split}% of their profits.${payout}${platforms}${payment}`);

  const strategies = firm.strategies.map((s) => STRATEGY_TEXT[s] ?? s);
  const fit = [
    `The listing rates ${firm.name} as suited to ${firm.experienceLevel} traders with a ${firm.riskProfile} risk profile.`,
    strategies.length ? `Listed trading styles: ${joinList(strategies)}.` : '',
    firm.freeDemo ? 'A free demo or trial is listed.' : 'No free demo is listed.',
  ];
  paragraphs.push(fit.filter(Boolean).join(' '));

  if (firm.indiaBanned) {
    paragraphs.push(`The current record marks ${firm.name} as unavailable to traders in India.`);
  } else if (firm.market === 'india' || firm.countries.includes('india')) {
    paragraphs.push(`The current record lists ${firm.name} as available to traders in India.`);
  }
  return paragraphs;
}

/** Checks to make with any firm before paying for a challenge. */
export const FIRM_CHECKLIST: string[] = [
  'Read the full rulebook on the firm’s own website, including the daily and maximum drawdown and how each is measured.',
  'Check whether news trading, weekend holding, EAs and copy trading are allowed for the account you want.',
  'Confirm the first payout date, the minimum payout amount and the withdrawal methods available in your country.',
  'Check whether the challenge fee is refunded with your first payout.',
];

/** How a trader can check a firm's track record without relying on site ratings. */
export const TRUST_CHECKS: string[] = [
  'Look for payout proof from several independent traders, not only screenshots the firm shares itself.',
  'Check how long the firm has operated, who owns it and which broker or liquidity provider it uses.',
  'Read the terms for clauses that let the firm deny payouts, such as vague "abusive trading" rules or consistency rules added after you buy.',
  'Search recent trader discussions for delayed payouts, rule changes or account closures.',
  'Start with the smallest account size until the firm has paid you at least once.',
];

const FEATURE_LABELS: Record<string, string> = {
  india: 'Open to traders in India',
  ea: 'EAs and trading bots allowed',
  highsplit: 'High profit split',
  weekly: 'Weekly payouts',
  consistency: 'Consistency rule applies',
};

/** Turns internal feature codes (e.g. "ea") into readable labels; unknown codes are dropped. */
export function getFeatureLabels(firm: Firm): string[] {
  return firm.features.map((code) => FEATURE_LABELS[code]).filter((label): label is string => Boolean(label));
}

/** The firm pinned first in the listings; its cards are labelled "Promoted". */
export const PROMOTED_FIRM_NAME = 'FundedWealth';

export function isPromotedFirm(firm: Pick<Firm, 'name'>): boolean {
  return firm.name === PROMOTED_FIRM_NAME;
}

export const BLOG_TITLE = 'Prop Trading Guides & News';

export const BLOG_INTRO: string[] = [
  'Plain-language guides for traders choosing a prop firm, with a focus on traders in India. We explain how challenges work, what the rules really mean, and how to compare firms on price, drawdown and payouts before you spend money.',
  'Firm rules change often, so always check the firm\'s own website for current terms before you buy a challenge.',
];

export const BLOG_START_LINKS: { href: string; label: string; text: string }[] = [
  { href: '/firms', label: 'Prop firm directory', text: 'Every listed firm with price in ₹ and $, profit split, platforms and payment methods.' },
  { href: '/challenges', label: 'Challenge rules', text: 'Profit targets, daily loss and maximum loss limits for each listed challenge.' },
  { href: '/cheapest-prop-firms', label: 'Cheapest prop firms', text: 'The lowest challenge fees in ₹ and $, overall and by account size.' },
  { href: '/best-prop-firms-india', label: 'Best prop firms in India', text: 'Fees in ₹, payment methods and RBI Alert List status for each checked firm.' },
  { href: '/indian-stock-market-prop-firms', label: 'Indian stock market prop firms', text: 'Who allows option selling, futures, stocks and overnight trades, and the company behind each firm.' },
  { href: '/instant-funding-prop-firms-india', label: 'Instant funding in India', text: 'Instant accounts in ₹, with the loss limits and payout rules side by side.' },
  { href: '/prop-firms-accept-upi', label: 'Prop firms that accept UPI', text: 'Who takes UPI for the fee, who pays out by UPI, and how to pay safely.' },
  { href: '/one-step-prop-firms', label: 'One-step prop firms', text: 'Every checked one-step challenge, with the target, loss limits and fee in ₹.' },
  { href: '/futures-prop-firms', label: 'Futures prop firms', text: 'Futures evaluations checked on each firm\'s own site, with fees and drawdown rules.' },
  { href: '/reviews', label: 'How we check firms', text: 'Our review policy and five checks to make before you trust any prop firm.' },
];

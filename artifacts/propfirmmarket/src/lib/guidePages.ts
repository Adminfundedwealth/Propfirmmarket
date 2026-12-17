/**
 * Guide pages for Indian traders: stock market firms, instant funding, UPI, and side-by-side pages.
 * Fees, rules and rankings are computed from the verified challenge records. Company and policy
 * facts come from indianFirmProfiles. One model, one React page and one prerender function.
 *
 * Pure module: imported by the React app and by the api-server (prerender and sitemap).
 */
import { firms, type Firm } from '../data/firms';
import {
  PROFILE_CHECKED,
  getIndianFirmProfile,
  indianFirmProfiles,
  type IndianFirmProfile,
  type SourceLink,
} from '../data/indianFirmProfiles';
import {
  LOSS_TYPE_LABELS,
  formatAccountSize,
  formatMoney,
  formatSplit,
  formatTargets,
  formatVerified,
  getProgramsByFirmId,
  toRows,
  type ChallengeRow,
  type FaqItem,
  type ProgramStepType,
} from './challengeData';
import { CHEAPEST_PATH, describeRow as describeFee, feeText, rowFirm, tieText } from './cheapestPage';
import { isPromotedFirm } from './firmContent';
import { getFirmPath } from './firmService';
import { futuresPrograms, type FuturesProgram } from '../data/futuresAccounts';
import { futuresFeeText } from './futuresData';
import { INDIA_PATH, SEBI_SOURCE, SEBI_SUMMARY, getIndiaFacts } from './indiaPage';
import { RBI_ALERT_LIST_FIRM_IDS } from './rbiAlert';

export interface GuideCell {
  text: string;
  href?: string;
  small?: string;
}

export interface GuideTable {
  columns: string[];
  /** The first cell of each row is the row header. */
  rows: GuideCell[][];
  note?: string;
}

export interface GuideSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  table?: GuideTable;
  items?: string[];
  sources?: SourceLink[];
}

export interface GuidePage {
  path: string;
  /** Short name for breadcrumbs. */
  label: string;
  eyebrow: string;
  title: string;
  description: string;
  h1: string;
  intro: string[];
  sections: GuideSection[];
  faqHeading: string;
  faq: FaqItem[];
  links: SourceLink[];
  /** Set on translated pages. */
  lang?: 'hi';
  /** The English page a translation was made from. */
  englishPath?: string;
}

export const STOCK_MARKET_PATH = '/indian-stock-market-prop-firms';
export const INSTANT_PATH = '/instant-funding-prop-firms-india';
export const UPI_PATH = '/prop-firms-accept-upi';
export const ONE_STEP_PATH = '/one-step-prop-firms';
export const FUTURES_PATH = '/futures-prop-firms';

const checked = formatVerified(PROFILE_CHECKED);
const firmById = new Map(firms.map((f) => [f.id, f]));
const cell = (text: string): GuideCell => ({ text });
const lakh = (n: number) => n * 100000;

function firmCell(firm: Firm): GuideCell {
  return { text: firm.name, href: getFirmPath(firm) };
}

function joinNames(list: Firm[]): string {
  const names = list.map((firm) => firm.name);
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

/** A fee in words. */
const describeRow = (row: ChallengeRow): string => describeFee(row);

/** A 24-hour account is not comparable with instant accounts that stay open, so it never wins "cheapest instant". */
const isDayAccount = (r: ChallengeRow) => r.program.id === 'fundedwealth-flash';

const byFee = (a: ChallengeRow, b: ChallengeRow) => a.priceInr - b.priceInr || b.accountSizeUsd - a.accountSizeUsd;

const indianRows: ChallengeRow[] = toRows()
  .filter((r) => getIndianFirmProfile(r.program.firmId))
  .sort(byFee);

/** Profiles with their firm, ordered by the firm's lowest fee. */
const indianFirms: Array<{ firm: Firm; profile: IndianFirmProfile; cheapest: ChallengeRow }> = indianFirmProfiles
  .flatMap((profile) => {
    const firm = firmById.get(profile.firmId);
    const cheapest = indianRows.find((r) => r.program.firmId === profile.firmId);
    return firm && cheapest ? [{ firm, profile, cheapest }] : [];
  })
  .sort((a, b) => byFee(a.cheapest, b.cheapest));

const firmsWhere = (test: (p: IndianFirmProfile) => boolean) => indianFirms.filter((f) => test(f.profile)).map((f) => f.firm);
const saysYes = (value: string) => /^(yes|options yes)/i.test(value);

/** Cheapest account of one size for a firm, optionally limited to a program type. */
function cheapestAt(size: number, firmId?: number, step?: ProgramStepType): ChallengeRow | undefined {
  return indianRows.find(
    (r) =>
      r.size.accountSize === size &&
      (firmId === undefined || r.program.firmId === firmId) &&
      (step === undefined || (r.program.stepType === step && !isDayAccount(r))),
  );
}

function maxLossText(row: ChallengeRow): string {
  const { maxLossPct, maxLossType } = row.program;
  if (maxLossPct === null) return 'Not confirmed';
  return `${maxLossPct}%${maxLossType ? ` ${LOSS_TYPE_LABELS[maxLossType].replace('EOD', 'end-of-day').toLowerCase()}` : ''}`;
}

const dailyLossText = (row: ChallengeRow) => (row.program.dailyLossPct === null ? 'None' : `${row.program.dailyLossPct}%`);

function refundText(row: ChallengeRow): string {
  const { refundableFee, refundTiming } = row.program;
  if (refundableFee === null) return 'Not confirmed';
  return refundableFee ? `Yes, ${refundTiming ?? 'with first payout'}` : 'No';
}

/** Fee of the cheapest account per firm at a few sizes. "-" means the firm does not sell it. */
function feeGrid(sizes: number[], step?: ProgramStepType): GuideTable {
  const rows = indianFirms
    .map(({ firm }) => ({ firm, fees: sizes.map((size) => cheapestAt(size, firm.id, step)) }))
    .filter((r) => r.fees.some(Boolean));
  const lowest = sizes.map((size) => cheapestAt(size, undefined, step)?.priceInr);
  return {
    columns: ['Firm', ...sizes.map((s) => `${formatAccountSize(s, 'INR')} account`)],
    rows: rows.map(({ firm, fees }) => [
      firmCell(firm),
      ...fees.map((row, i) =>
        row ? { text: formatMoney(row.size.price, 'INR'), ...(row.priceInr === lowest[i] ? { small: 'Lowest' } : {}) } : cell('-'),
      ),
    ]),
    note: `List prices before sales and discount codes, checked ${formatVerified(indianRows[0].program.verifiedAt)}. "-" means the firm does not sell that size.`,
  };
}

const LAW_SECTION: GuideSection = {
  id: 'legal',
  heading: 'What SEBI has said',
  paragraphs: [
    SEBI_SUMMARY,
    'All nine firms say their evaluations are simulated, or describe them as virtual accounts. This is general information, not legal advice.',
  ],
  sources: [SEBI_SOURCE, { label: 'Our full guide to the law', href: INDIA_PATH }],
};

const BASE_LINKS: SourceLink[] = [
  { label: 'Best prop firms in India', href: INDIA_PATH },
  { label: 'Prop firms for the Indian stock market', href: STOCK_MARKET_PATH },
  { label: 'Instant funding prop firms in India', href: INSTANT_PATH },
  { label: 'Prop firms that accept UPI', href: UPI_PATH },
  { label: 'Cheapest prop firms', href: CHEAPEST_PATH },
  { label: 'One-step prop firms compared', href: ONE_STEP_PATH },
  { label: 'Futures prop firms compared', href: FUTURES_PATH },
  { label: 'Find a prop firm that suits you', href: '/prop-firm-finder' },
];
const linksExcept = (path: string) => BASE_LINKS.filter((l) => l.href !== path);

// ---------------------------------------------------------------------------
// Indian stock market
// ---------------------------------------------------------------------------
function buildStockMarketPage(): GuidePage {
  const cheapest = indianFirms[0].cheapest;
  const oneLakh = cheapestAt(lakh(1))!;
  const tenLakh = cheapestAt(lakh(10))!;
  const stocks = firmsWhere((p) => saysYes(p.stocks) || p.stocks.startsWith('F&O'));
  const sellers = firmsWhere((p) => saysYes(p.optionSelling) || p.optionSelling.includes('allowed from'));
  const futures = firmsWhere((p) => saysYes(p.futures));
  const overnight = firmsWhere((p) => saysYes(p.overnight) || p.overnight.startsWith('Monday'));
  const unnamed = firmsWhere((p) => p.legalName === null);

  return {
    path: STOCK_MARKET_PATH,
    label: 'Indian stock market prop firms',
    eyebrow: 'NIFTY · BANK NIFTY · SENSEX · STOCKS',
    title: 'Indian Stock Market Prop Firms 2026: NIFTY, SENSEX, Stocks',
    description: `${indianFirms.length} prop firms for NIFTY, BANK NIFTY, SENSEX and stocks, compared on ₹ fees, option selling, overnight holding, payout rules and the company behind each.`,
    h1: 'Prop firms for the Indian stock market, compared',
    intro: [
      `${indianFirms.length} prop firms we have checked let you trade Indian markets and pay in rupees: ${joinNames(indianFirms.map((f) => f.firm))}. The lowest fee is ${describeRow(cheapest)}.${tieText(cheapest, indianRows)}`,
      `They differ most in what they let you do. Only some allow option selling, futures, stocks or overnight positions. Every fact here was read from the firm's own website on ${checked}.`,
    ],
    sections: [
      {
        id: 'markets',
        heading: 'What you can trade at each firm',
        paragraphs: ['Ordered by lowest fee. Check this table before the price: a cheap account is no use if it bans your strategy.'],
        table: {
          columns: ['Firm', 'Index options', 'Option selling', 'Futures', 'Stocks', 'Overnight', 'Lowest fee'],
          rows: indianFirms.map(({ firm, profile, cheapest: row }) => [
            firmCell(firm),
            cell(profile.indexOptions),
            cell(profile.optionSelling),
            cell(profile.futures),
            cell(profile.stocks),
            cell(profile.overnight),
            cell(feeText(row)),
          ]),
        },
      },
      {
        id: 'by-strategy',
        heading: 'Which firm fits how you trade',
        items: [
          `You sell options: ${joinNames(sellers)}. IndieFunded charges extra for it, and PropaTrade allows it only from ₹10L.`,
          `You trade futures: ${joinNames(futures)}.`,
          `You trade stocks: ${joinNames(stocks)}.`,
          `You hold overnight: ${joinNames(overnight)}. The limits differ, so read the table above.`,
          `You want a ₹1 lakh account: the lowest fee is ${describeRow(oneLakh)}.${tieText(oneLakh, indianRows)}`,
          `You want a ₹10 lakh account: the lowest fee is ${describeRow(tenLakh)}.${tieText(tenLakh, indianRows)}`,
        ],
      },
      {
        id: 'fees',
        heading: 'Lowest fee by account size',
        paragraphs: ['The cheapest program each firm sells at that size, whatever the number of steps. Cheaper programs often have tighter loss limits.'],
        table: feeGrid([lakh(1), lakh(2), lakh(5), lakh(10), lakh(25)]),
      },
      {
        id: 'companies',
        heading: 'Who is behind each firm',
        paragraphs: [
          `You are paying a company, not a brand. ${unnamed.length} of these ${indianFirms.length} firms do not name a registered company on the pages we read: ${joinNames(unnamed)}. Ask for the name and a GST invoice before you pay.`,
          'IndieFunded and NiftyProp are the same company. You can look up any company name or CIN free on the Ministry of Corporate Affairs website.',
        ],
        table: {
          columns: ['Firm', 'Company', 'Place', 'Registered', 'Source'],
          rows: indianFirms.map(({ firm, profile }) => [
            firmCell(firm),
            cell(profile.legalName ?? 'Not named'),
            cell(profile.place),
            cell(profile.registered),
            { text: profile.sources[0].label, href: profile.sources[0].href },
          ]),
          note: `Read from each firm's website on ${checked}. We have not checked these details against government records.`,
        },
      },
      LAW_SECTION,
      {
        id: 'before-you-pay',
        heading: 'Before you pay',
        items: [
          'Check that your strategy is allowed: option selling, overnight positions and the number of lots.',
          'Work out the daily loss limit in rupees. A 3% limit on ₹1 lakh is ₹3,000, which one NIFTY lot can lose in minutes.',
          'Read the payout conditions. A best-day rule can delay a payout even when you are in profit.',
          'Ask whether the fee comes back after you pass, and with which payout.',
          'Start with the smallest account and complete one payout before you buy a larger one.',
        ],
      },
    ],
    faqHeading: 'Indian stock market prop firms FAQ',
    faq: [
      {
        q: 'Which prop firm is best for the Indian stock market?',
        a: `It depends on your strategy. For option selling, look at ${joinNames(sellers)}. For stocks, look at ${joinNames(stocks)}. On price alone, the lowest fee we have checked is ${describeRow(cheapest)}.${tieText(cheapest, indianRows)}`,
      },
      {
        q: 'Can I sell options with a prop firm in India?',
        a: `Yes, at ${joinNames(sellers)}. IndieFunded needs a paid add-on and PropaTrade allows it only from ₹10L. NiftyProp and FundedWealth do not allow it.`,
      },
      {
        q: 'Can I trade NIFTY futures with a prop firm?',
        a: `${joinNames(futures)} list index futures. The other firms we checked offer options only, or do not say.`,
      },
      {
        q: 'Is the trading real or simulated?',
        a: 'It is simulated. Your orders do not reach NSE or BSE. The firm pays a share of your simulated profit from its own money, if you meet its payout conditions. IndiFunded is the exception on one point: it says funded Classic accounts connect to a broker.',
      },
      {
        q: 'How much does a ₹10 lakh funded account cost?',
        a: `The lowest fee we have checked for a ₹10 lakh account is ${describeRow(tenLakh)}.${tieText(tenLakh, indianRows)} You still have to pass the challenge and meet the payout rules.`,
      },
    ],
    links: [{ label: 'Is prop firm trading legal in India?', href: '/blog/is-prop-firm-trading-legal-in-india' }, ...linksExcept(STOCK_MARKET_PATH), ...COMPARISONS.slice(0, 3).map((c) => ({ label: comparisonLabel(c), href: comparisonPath(c) }))],
  };
}

// ---------------------------------------------------------------------------
// Instant funding
// ---------------------------------------------------------------------------
function buildInstantPage(): GuidePage {
  const all = toRows()
    .filter((r) => r.program.stepType === 'instant' && r.program.availableInIndia === true)
    .sort(byFee);
  const rupee = all.filter((r) => getIndianFirmProfile(r.program.firmId));
  const dollar = all.filter((r) => !getIndianFirmProfile(r.program.firmId));
  const programs = (rows: ChallengeRow[]) => rows.filter((row, i) => rows.findIndex((r) => r.program.id === row.program.id) === i);
  const firmCount = new Set(rupee.map((r) => r.program.firmId)).size;
  const ongoing = rupee.filter((r) => !isDayAccount(r));
  const cheapest = ongoing[0];
  const oneLakh = cheapestAt(lakh(1), undefined, 'instant')!;
  const twoStepOneLakh = cheapestAt(lakh(1), oneLakh.program.firmId, '2step');
  const tenLakh = cheapestAt(lakh(10), undefined, 'instant')!;
  const twoStepRef = twoStepOneLakh
    ? ` The same firm's 2-step account of that size costs ${formatMoney(twoStepOneLakh.size.price, 'INR')} ${maxLossText(twoStepOneLakh) === maxLossText(oneLakh) ? `with the same ${maxLossText(oneLakh)} maximum loss` : `and allows a ${maxLossText(twoStepOneLakh)} maximum loss instead of ${maxLossText(oneLakh)}`}.`
    : '';

  const ruleTable = (rows: ChallengeRow[]): GuideTable => ({
    columns: ['Firm / program', 'Fees from', 'Daily loss', 'Max loss', 'Profit needed first', 'Split', 'First payout', 'Best-day or other limits'],
    rows: programs(rows).map((r) => {
      const firm = rowFirm(r)!;
      const days = r.program.firstPayoutDays;
      const alert = RBI_ALERT_LIST_FIRM_IDS.includes(firm.id) ? ' · On RBI Alert List' : '';
      return [
        { text: firm.name, href: getFirmPath(firm), small: `${r.program.program}${alert}` },
        cell(`${feeText(r)} for ${formatAccountSize(r.size.accountSize, r.program.accountCurrency)}`),
        cell(dailyLossText(r)),
        cell(maxLossText(r)),
        cell(formatTargets(r.program)),
        cell(formatSplit(r.program)),
        cell(days === null ? 'Not confirmed' : `After ${days} day${days === 1 ? '' : 's'}`),
        cell(r.program.consistencyRule ?? 'None listed'),
      ];
    }),
  });

  return {
    path: INSTANT_PATH,
    label: 'Instant funding in India',
    eyebrow: 'NO CHALLENGE TO PASS',
    title: 'Instant Funding Prop Firms in India 2026: Fees & Rules',
    description: `Instant funding from ${firmCount} Indian-market prop firms compared: ₹ fees, loss limits, profit needed before a payout and best-day rules. Checked ${checked}.`,
    h1: 'Instant funding prop firms in India, compared',
    intro: [
      `Instant funding means you pay once and skip the challenge. ${firmCount} Indian-market firms we have checked sell it in rupees. The lowest fee is ${describeRow(cheapest)}.${tieText(cheapest, ongoing)} That leaves out FundedWealth Flash, which closes after 24 hours.`,
      `You pay for the shortcut with tighter rules. For ₹1 lakh, the lowest instant fee is ${describeRow(oneLakh)}.${twoStepRef}`,
    ],
    sections: [
      {
        id: 'rupee-instant',
        heading: 'Instant funding for Indian markets',
        paragraphs: ['Ordered by lowest fee. "Profit needed first" is the profit target a firm sets on an instant account. Some firms set none but hold back the first part of your profit.'],
        table: { ...ruleTable(rupee), note: `List prices before sales and codes. Rules read from each firm's website on ${checked}.` },
      },
      {
        id: 'instant-fees',
        heading: 'Instant funding fees by account size',
        paragraphs: ['The cheapest instant program at each firm. FundedWealth Flash is left out, because the account closes after 24 hours.'],
        table: feeGrid([lakh(1), lakh(2), lakh(5), lakh(10), lakh(25)], 'instant'),
      },
      ...(dollar.length
        ? [{
            id: 'dollar-instant',
            heading: 'Instant funding in dollars (forex and CFDs)',
            paragraphs: [
              'These international firms do not list India as a restricted country. That is their own policy. The RBI allows residents to trade forex only with authorised persons and platforms, so read the legal section of our India guide before you pay.',
            ],
            table: ruleTable(dollar),
          }]
        : []),
      {
        id: 'trade-offs',
        heading: 'What instant funding really costs you',
        items: [
          'Smaller loss limits. Most instant accounts here allow 5% or 6% in total, against 8% to 10% on many 2-step accounts.',
          'Trailing limits. On several accounts the loss limit rises as you profit, so giving back gains can close the account.',
          'Held-back profit. IndieFunded, NiftyProp and IndiFunded keep the first 3% of profit in the account as a buffer.',
          'Best-day rules. One very good day can push your payout back until other days catch up.',
          'It is still simulated. "Funded" describes the payout deal, not real money in a trading account.',
        ],
      },
      {
        id: 'who-for',
        heading: 'When instant funding makes sense',
        items: [
          'You already have steady results with small daily swings.',
          'You trade small enough that a 3% daily limit is far away.',
          'You have compared the price with a 2-step account of the same size, and the time saved is worth the difference.',
          'Otherwise, a 2-step challenge usually gives you more room for less money.',
        ],
      },
      LAW_SECTION,
    ],
    faqHeading: 'Instant funding in India FAQ',
    faq: [
      {
        q: 'Which prop firm gives instant funding in India?',
        a: `${joinNames([...new Map(rupee.map((r) => [r.program.firmId, rowFirm(r)!])).values()])} sell instant accounts for Indian markets in rupees. PropaTrade does not: both of its programs have two steps.`,
      },
      {
        q: 'What is the cheapest instant funding account in India?',
        a: `The lowest fee we have checked is ${describeRow(cheapest)}.${tieText(cheapest, ongoing)} For ₹10 lakh it is ${describeRow(tenLakh)}.${tieText(tenLakh, ongoing)} FundedWealth Flash starts lower, but the account closes after 24 hours.`,
      },
      {
        q: 'Can I withdraw on the first day with instant funding?',
        a: 'Usually not. Most of these firms make you wait 7 to 14 days, meet a minimum profit and pass a best-day check first. FundedWealth Flash takes one payout request after its 24-hour window, if net profit is at least 3%.',
      },
      {
        q: 'Is instant funding better than a challenge?',
        a: 'It is faster, not easier. You skip the profit target phases but usually get a smaller loss limit and stricter payout rules, for a higher fee.',
      },
    ],
    links: linksExcept(INSTANT_PATH),
  };
}

// ---------------------------------------------------------------------------
// UPI
// ---------------------------------------------------------------------------
function buildUpiPage(): GuidePage {
  const withFacts = indianFirms.flatMap((f) => {
    const facts = getIndiaFacts(f.firm.id);
    return facts ? [{ ...f, facts }] : [];
  });
  const accept = withFacts.filter((f) => f.facts.payWith.includes('UPI'));
  const unsure = withFacts.filter((f) => !f.facts.payWith.includes('UPI'));
  const payoutUpi = withFacts.filter((f) => f.facts.paidBy.includes('UPI'));
  const bankOnly = withFacts.filter((f) => !f.facts.paidBy.includes('UPI'));
  const foreignAll = firms.filter((f) => getIndiaFacts(f.id) && !getIndianFirmProfile(f.id));
  const foreignUpi = foreignAll.filter((f) => getIndiaFacts(f.id)!.payWith.includes('UPI'));
  const foreign = foreignAll.filter((f) => !foreignUpi.includes(f));
  const cheapest = accept[0].cheapest;
  const names = (list: typeof withFacts) => joinNames(list.map((f) => f.firm));

  return {
    path: UPI_PATH,
    label: 'Prop firms that accept UPI',
    eyebrow: 'PAY IN RUPEES',
    title: 'Prop Firms That Accept UPI in India (2026 List)',
    description: `${accept.length} prop firms take UPI for the challenge fee, and ${payoutUpi.length} can pay you by UPI. See fees in ₹, payout methods and refund terms, checked ${checked}.`,
    h1: 'Prop firms that accept UPI',
    intro: [
      `${accept.length} prop firms we have checked accept UPI for the challenge fee: ${names(accept)}. The lowest fee is ${describeRow(cheapest)}.${tieText(cheapest, accept.map((f) => f.cheapest))}`,
      `Paying by UPI and being paid by UPI are different things. ${payoutUpi.length} firms say they can send payouts to a UPI ID: ${names(payoutUpi)}.`,
    ],
    sections: [
      {
        id: 'upi-firms',
        heading: 'UPI for fees and payouts, firm by firm',
        table: {
          columns: ['Firm', 'Pay the fee with', 'Get paid by', 'Lowest fee', 'Refund before you trade', 'Source'],
          rows: withFacts.map(({ firm, profile, facts, cheapest: row }) => [
            firmCell(firm),
            cell(facts.payWith),
            cell(facts.paidBy),
            cell(feeText(row)),
            cell(profile.refundBeforeTrading),
            { text: 'Payments', href: facts.sourceUrl },
          ]),
          note: `Payment methods read from each firm's website on ${checked}. They can change, so check the payment page before you buy.`,
        },
      },
      {
        id: 'not-upi',
        heading: 'Firms that do not list UPI',
        paragraphs: [
          ...(unsure.length
            ? [`${names(unsure)} does not state its payment methods. Its contact page asks for a UPI transaction reference with payment questions, which suggests it takes UPI, but we have not confirmed it.`]
            : []),
          foreignUpi.length
            ? `Of the international firms we have checked, only ${joinNames(foreignUpi)} ${foreignUpi.length === 1 ? 'lists' : 'list'} UPI for the fee. These do not: ${joinNames(foreign)}. They take cards, e-wallets or crypto, and your bank may add a currency charge.`
            : `None of the international firms we have checked names UPI: ${joinNames(foreign)}. They take cards, e-wallets or crypto, and your bank may add a currency charge.`,
        ],
      },
      {
        id: 'safe-upi',
        heading: 'How to pay a prop firm by UPI safely',
        items: [
          'Look at the payee name your UPI app shows before you enter your PIN. It should match the company named on the website, or its payment gateway.',
          'Pay only from the checkout on the firm\'s own website. Do not pay a UPI ID sent to you on WhatsApp or Telegram.',
          'You never need to enter your UPI PIN to receive money. Anyone who asks for it to "release a payout" is trying to steal from you.',
          'Save the UTR number and ask for a GST invoice. You may need both if the account is not created.',
          'If you paid and got no account, write to the firm the same day. Then raise it in your UPI app. For fraud, call 1930, the national cyber crime helpline.',
        ],
      },
      {
        id: 'payouts',
        heading: 'Getting paid by UPI or bank transfer',
        paragraphs: [
          `${names(bankOnly)} name bank transfer for payouts, not UPI. Either way, the account must normally be in the same name as your KYC documents.`,
          'Payouts can be taxable, and some firms deduct tax before they pay you. Keep the records and ask a chartered accountant how to report them.',
        ],
      },
    ],
    faqHeading: 'Prop firms and UPI FAQ',
    faq: [
      { q: 'Which prop firms accept UPI in India?', a: `${names(accept)} name UPI as a way to pay the challenge fee on their websites, checked ${checked}.` },
      { q: 'Which prop firms pay out by UPI?', a: `${names(payoutUpi)} say they can pay to a UPI ID. FundedWealth uses UPI only for amounts under ₹1 lakh per cycle.` },
      { q: 'Does FTMO accept UPI?', a: 'We did not find UPI among the payment methods FTMO lists. FTMO is also on the RBI Alert List of unauthorised forex platforms.' },
      { q: 'Is it safe to pay a prop firm by UPI?', a: 'UPI payments are hard to reverse, so check the payee name first and pay only through the firm\'s own checkout. Read the refund policy before you pay: several firms give no refund once the account is created.' },
    ],
    links: linksExcept(UPI_PATH),
  };
}

// ---------------------------------------------------------------------------
// Side-by-side pages
// ---------------------------------------------------------------------------
interface Comparison {
  a: number;
  b: number;
  slug: string;
  /** What makes this pair worth a page of its own. Placed first on the page. */
  note: string;
}

export const COMPARISONS: Comparison[] = [
  {
    a: 101, b: 102, slug: 'indiefunded-vs-niftyprop',
    note: 'IndieFunded and NiftyProp are two brands of the same company, IndieFunded Private Limited. The challenge rules match, so the choice comes down to price, option selling and stocks.',
  },
  {
    a: 101, b: 103, slug: 'indiefunded-vs-indifunded',
    note: 'The names differ by one letter, but these are two separate companies: IndieFunded Private Limited in Rajasthan and BRVS Education Pvt Ltd in Gujarat. Check the web address before you pay: indiefunded.in is not indifunded.com.',
  },
  {
    a: 104, b: 106, slug: 'propfunded-vs-bharath-funded-trader',
    note: 'Both firms say they are based in Mumbai, close positions at 3:15 PM, and tell nearly the same company history on their About pages. We have not found a statement explaining the link. The clearest difference is that Bharath Funded Trader names its company and PropFunded does not.',
  },
  {
    a: 104, b: 105, slug: 'propfunded-vs-dhanfunded',
    note: 'These two have near-identical evaluation rules, and the same individual is named as the seller in both refund policies. The differences are in futures, the per-trade limit, fees and whether the fee comes back.',
  },
  {
    a: 101, b: 108, slug: 'indiefunded-vs-propatrade',
    note: 'IndieFunded is an index options firm with a fixed payout cycle. PropaTrade adds stocks, futures and very large accounts, but its terms make the funded account an invitation, not a right.',
  },
  {
    a: 100, b: 108, slug: 'fundedwealth-vs-propatrade',
    note: 'Both cover stocks, futures and index options. FundedWealth sells instant accounts and a 1-step challenge, while PropaTrade sells only 2-step programs but allows option selling from ₹10L. Check both websites yourself before you decide.',
  },
];

function comparisonFirms(c: Comparison): [Firm, Firm] {
  return [firmById.get(c.a)!, firmById.get(c.b)!];
}

export function comparisonPath(c: Comparison): string {
  return `/compare/${c.slug}`;
}

function comparisonLabel(c: Comparison): string {
  const [a, b] = comparisonFirms(c);
  return `${a.name} vs ${b.name}`;
}

/** Links to every side-by-side page that includes the firm. */
export function getComparisonLinks(firmId: number): SourceLink[] {
  return [
    ...COMPARISONS.filter((c) => c.a === firmId || c.b === firmId).map((c) => ({ label: comparisonLabel(c), href: comparisonPath(c) })),
    ...getIntlComparisonLinks(firmId),
  ];
}

/** Links to the international side-by-side pages that include the firm. */
export function getIntlComparisonLinks(firmId: number): SourceLink[] {
  return INTL_COMPARISONS.filter((c) => c.a === firmId || c.b === firmId).map((c) => ({
    label: `${firmById.get(c.a)!.name} vs ${firmById.get(c.b)!.name}`,
    href: `/compare/${c.slug}`,
  }));
}

const COMPARED_STEPS: Array<[ProgramStepType, string]> = [
  ['2step', '2-step'],
  ['1step', '1-step'],
  ['instant', 'Instant'],
];

/** Where the two firms sell the same type and size, who charges less and how often. */
function priceVerdict(a: Firm, b: Firm): { text: string; rows: GuideCell[][] } {
  const rows: GuideCell[][] = [];
  const wins = new Map([[a.id, 0], [b.id, 0]]);
  let compared = 0;
  for (const [step, label] of COMPARED_STEPS) {
    const sizes = [...new Set(indianRows.filter((r) => r.program.stepType === step).map((r) => r.size.accountSize))].sort((x, y) => x - y);
    for (const size of sizes) {
      const rowA = cheapestAt(size, a.id, step);
      const rowB = cheapestAt(size, b.id, step);
      if (!rowA || !rowB) continue;
      compared += 1;
      const low = Math.min(rowA.priceInr, rowB.priceInr);
      const tie = rowA.priceInr === rowB.priceInr;
      if (!tie) {
        const winner = rowA.priceInr === low ? a.id : b.id;
        wins.set(winner, wins.get(winner)! + 1);
      }
      const price = (r: ChallengeRow): GuideCell => ({
        text: formatMoney(r.size.price, 'INR'),
        ...(!tie && r.priceInr === low ? { small: 'Lower' } : {}),
      });
      rows.push([cell(`${label}, ${formatAccountSize(size, 'INR')}`), price(rowA), price(rowB)]);
    }
  }
  if (!compared) return { text: `${a.name} and ${b.name} do not sell the same account type and size, so their fees cannot be compared directly.`, rows };
  const [winA, winB] = [wins.get(a.id)!, wins.get(b.id)!];
  const same = compared - winA - winB;
  if (winA === compared || winB === compared) {
    return { text: `${winA ? a.name : b.name} is cheaper for all ${compared} account types and sizes that both firms sell.`, rows };
  }
  const parts = [
    winA ? `${a.name} is cheaper for ${winA}` : '',
    winB ? `${b.name} is cheaper for ${winB}` : '',
    same ? `the price is the same for ${same}` : '',
  ].filter(Boolean);
  return { text: `Of the ${compared} account types and sizes both firms sell, ${parts.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`, rows };
}

function rulesRows(a: Firm, b: Firm): GuideCell[][] {
  const rows: GuideCell[][] = [];
  for (const [step, label] of COMPARED_STEPS) {
    const pick = (firm: Firm) => indianRows.find((r) => r.program.firmId === firm.id && r.program.stepType === step && r.size.accountSize === lakh(1))
      ?? indianRows.find((r) => r.program.firmId === firm.id && r.program.stepType === step);
    const [rowA, rowB] = [pick(a), pick(b)];
    if (!rowA && !rowB) continue;
    const add = (name: string, get: (r: ChallengeRow) => string) =>
      rows.push([cell(`${label}: ${name}`), cell(rowA ? get(rowA) : 'Not sold'), cell(rowB ? get(rowB) : 'Not sold')]);
    add('profit target', (r) => formatTargets(r.program));
    if (rowA && rowB) {
      add('daily / maximum loss', (r) => `${dailyLossText(r)} / ${maxLossText(r)}`);
      add('profit split', (r) => formatSplit(r.program));
      add('payouts', (r) => r.program.payoutFrequency ?? 'Not confirmed');
      add('fee refunded after passing', refundText);
    }
  }
  return rows;
}

function buildComparisonPage(c: Comparison): GuidePage {
  const [a, b] = comparisonFirms(c);
  const [pa, pb] = [getIndianFirmProfile(c.a)!, getIndianFirmProfile(c.b)!];
  const [fa, fb] = [getIndiaFacts(c.a), getIndiaFacts(c.b)];
  const price = priceVerdict(a, b);
  const label = `${a.name} vs ${b.name}`;
  const columns = ['', a.name, b.name];
  const lowest = (id: number) => indianRows.find((r) => r.program.firmId === id)!;
  const profileRow = (name: string, get: (p: IndianFirmProfile) => string) => [cell(name), cell(get(pa)), cell(get(pb))];
  const own = isPromotedFirm(a) || isPromotedFirm(b);

  return {
    path: comparisonPath(c),
    label,
    eyebrow: 'SIDE BY SIDE',
    title: `${label}: Fees, Rules & Payouts 2026`,
    description: `${label} compared: ₹ fees by account size, loss limits, payout rules, markets and the company behind each. Checked ${checked}.`,
    h1: `${label}: which one fits you?`,
    intro: [c.note, price.text],
    sections: [
      {
        id: 'verdict',
        heading: 'Short answer',
        items: [
          `${a.name} suits ${pa.suits} Think twice if ${pa.thinkTwice}`,
          `${b.name} suits ${pb.suits} Think twice if ${pb.thinkTwice}`,
        ],
      },
      ...(price.rows.length
        ? [{
            id: 'fees',
            heading: 'Fees for the same account',
            table: { columns, rows: price.rows, note: `The cheapest program each firm sells at that type and size. List prices before sales and codes, checked ${formatVerified(lowest(a.id).program.verifiedAt)}.` },
          }]
        : []),
      {
        id: 'rules',
        heading: 'Rules and payouts',
        paragraphs: ['Rules for the ₹1 lakh account where the firm sells one. Some programs change with size, so check the firm page as well.'],
        table: { columns, rows: rulesRows(a, b) },
      },
      {
        id: 'markets',
        heading: 'Markets and strategies',
        table: {
          columns,
          rows: [
            profileRow('Index options', (p) => p.indexOptions),
            profileRow('Option selling', (p) => p.optionSelling),
            profileRow('Futures', (p) => p.futures),
            profileRow('Stocks', (p) => p.stocks),
            profileRow('Overnight positions', (p) => p.overnight),
          ],
        },
      },
      {
        id: 'company',
        heading: 'Company, payments and refunds',
        table: {
          columns,
          rows: [
            profileRow('Company', (p) => p.legalName ?? 'Not named on the site'),
            profileRow('Place', (p) => p.place),
            profileRow('Registered', (p) => p.registered),
            [cell('Pay the fee with'), cell(fa?.payWith ?? 'Not confirmed'), cell(fb?.payWith ?? 'Not confirmed')],
            [cell('Get paid by'), cell(fa?.paidBy ?? 'Not confirmed'), cell(fb?.paidBy ?? 'Not confirmed')],
            profileRow('Refund before you trade', (p) => p.refundBeforeTrading),
          ],
        },
        sources: [
          ...pa.sources.map((s) => ({ label: `${a.name} ${s.label}`, href: s.href })),
          ...pb.sources.map((s) => ({ label: `${b.name} ${s.label}`, href: s.href })),
        ],
      },
      { id: 'watch-a', heading: `Check this before you buy from ${a.name}`, items: pa.watch },
      { id: 'watch-b', heading: `Check this before you buy from ${b.name}`, items: pb.watch },
    ],
    faqHeading: `${label} FAQ`,
    faq: [
      { q: `Is ${a.name} cheaper than ${b.name}?`, a: `${price.text} The lowest fees are ${describeRow(lowest(a.id))} and ${describeRow(lowest(b.id))}.` },
      {
        q: `Are ${a.name} and ${b.name} the same company?`,
        a: own
          ? `No. ${isPromotedFirm(a) ? `${b.name} is run by ${pb.legalName}` : `${a.name} is run by ${pa.legalName}`}.`
          : pa.legalName && pa.legalName === pb.legalName
          ? `Yes. Both are brands of ${pa.legalName}.`
          : pa.legalName && pb.legalName
            ? `No. ${a.name} is run by ${pa.legalName} and ${b.name} by ${pb.legalName}.`
            : `We cannot confirm it. ${[pa.legalName ? `${a.name} names ${pa.legalName}` : `${a.name} does not name its company`, pb.legalName ? `${b.name} names ${pb.legalName}` : `${b.name} does not name its company`].join(', and ').replace(/\.$/, '')}.`,
      },
      {
        q: 'Which one allows option selling?',
        a: `${a.name}: ${pa.optionSelling}. ${b.name}: ${pb.optionSelling}.`,
      },
    ],
    links: [
      { label: `${a.name} fees and rules`, href: getFirmPath(a) },
      { label: `${b.name} fees and rules`, href: getFirmPath(b) },
      ...[...getComparisonLinks(a.id), ...getComparisonLinks(b.id)].filter((l, i, list) => l.href !== comparisonPath(c) && list.findIndex((x) => x.href === l.href) === i),
      { label: 'All Indian stock market prop firms', href: STOCK_MARKET_PATH },
    ],
  };
}

// ---------------------------------------------------------------------------
// One-step challenges, every checked firm
// ---------------------------------------------------------------------------
const median = (values: number[]): number => {
  const v = [...values].sort((a, b) => a - b);
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
};

function buildOneStepPage(): GuidePage {
  const rows = toRows().filter((r) => r.program.stepType === '1step').sort(byFee);
  const programRows = rows.filter((row, i) => rows.findIndex((r) => r.program.id === row.program.id) === i);
  const firmList = [...new Map(rows.map((r) => [r.program.firmId, rowFirm(r)!])).values()];
  const cheapest = rows[0];
  const usd = rows.filter((r) => r.program.accountCurrency === 'USD');
  const hundredK = usd.find((r) => r.size.accountSize === 100000);
  const listed = firmList.filter((f) => RBI_ALERT_LIST_FIRM_IDS.includes(f.id));
  const date = formatVerified(rows.map((r) => r.program.verifiedAt).sort().at(-1)!);
  const alert = (id: number) => (RBI_ALERT_LIST_FIRM_IDS.includes(id) ? ' · On RBI Alert List' : '');

  // Firms that sell both types at $100K: the cheapest of each, side by side.
  const pairs = firmList.flatMap((firm) => {
    const one = intlCheapestAt(firm.id, '1step', 100000);
    const two = intlCheapestAt(firm.id, '2step', 100000);
    return one && two ? [{ firm, one, two }] : [];
  });
  const oneCheaper = pairs.filter((p) => p.one.priceInr < p.two.priceInr).length;
  const programsOf = (step: ProgramStepType) => [...new Map(toRows().filter((r) => r.program.stepType === step).map((r) => [r.program.id, r.program])).values()];
  const maxOf = (step: ProgramStepType) => median(programsOf(step).flatMap((p) => (p.maxLossPct === null ? [] : [p.maxLossPct])));
  const [oneMax, twoMax] = [maxOf('1step'), maxOf('2step')];
  const sizes = [5000, 10000, 25000, 50000, 100000, 200000];

  return {
    path: ONE_STEP_PATH,
    label: 'One-step prop firms',
    eyebrow: 'ONE PHASE TO PASS',
    title: 'One-Step Prop Firms 2026: Fees in ₹ and Rules Compared',
    description: `${programRows.length} one-step prop firm challenges from ${firmList.length} firms compared: fees in ₹ and $, profit target, loss limits and split. Checked ${date}.`,
    h1: 'One-step prop firm challenges, compared',
    intro: [
      `A one-step challenge has a single phase: reach one profit target without breaking the loss limits, and you get a funded account. We have checked ${programRows.length} one-step programs at ${firmList.length} firms. The lowest fee is ${describeRow(cheapest)}.${tieText(cheapest, rows)}`,
      `The trade-off is room to lose: the median maximum loss is ${oneMax}% on the one-step programs we checked, against ${twoMax}% on two-step programs.${
        listed.length ? ` ${joinNames(listed)} ${listed.length === 1 ? 'is' : 'are'} named on the RBI Alert List, which matters if you live in India.` : ''
      }`,
    ],
    sections: [
      {
        id: 'programs',
        heading: 'Every one-step program we have checked',
        paragraphs: ['Ordered by lowest fee. Rules are for the program as a whole; a few firms change them by account size, so check the firm page too.'],
        table: {
          columns: ['Firm / program', 'Fees from', 'Profit target', 'Daily loss', 'Max loss', 'Split', 'Fee refunded'],
          rows: programRows.map((r) => {
            const firm = rowFirm(r)!;
            return [
              { text: firm.name, href: getFirmPath(firm), small: `${r.program.program}${alert(firm.id)}` },
              cell(`${feeText(r)} for ${formatAccountSize(r.size.accountSize, r.program.accountCurrency)}`),
              cell(formatTargets(r.program)),
              cell(dailyLossText(r)),
              cell(maxLossText(r)),
              cell(formatSplit(r.program)),
              cell(refundText(r)),
            ];
          }),
          note: `List prices before sales and codes, read on each firm's own website. Last checked ${date}.`,
        },
      },
      {
        id: 'by-size',
        heading: 'One-step fees by account size',
        paragraphs: ['The cheapest one-step program each firm sells at that dollar size. A dash means the firm does not sell it.'],
        table: {
          columns: ['Firm', ...sizes.map((s) => formatAccountSize(s, 'USD'))],
          rows: firmList
            .filter((f) => sizes.some((s) => intlCheapestAt(f.id, '1step', s)))
            .map((firm) => [firmCell(firm), ...sizes.map((s) => {
              const r = intlCheapestAt(firm.id, '1step', s);
              return cell(r ? feeText(r) : '–');
            })]),
        },
      },
      ...(pairs.length
        ? [{
            id: 'vs-two-step',
            heading: 'One-step or two-step at the same firm, $100K',
            paragraphs: [`At ${pairs.length} firms that sell both at $100K, the one-step account is cheaper at ${oneCheaper} and the two-step at ${pairs.length - oneCheaper}.`],
            table: {
              columns: ['Firm', 'One-step fee', 'Two-step fee', 'One-step max loss', 'Two-step max loss'],
              rows: pairs.map(({ firm, one, two }) => [firmCell(firm), cell(feeText(one)), cell(feeText(two)), cell(maxLossText(one)), cell(maxLossText(two))]),
            },
          }]
        : []),
      {
        id: 'before-you-buy',
        heading: 'Check this before you buy a one-step challenge',
        items: [
          'The loss limit. One-step accounts often allow less total loss, and some trail your highest balance.',
          'The daily limit, and whether it is measured from your balance or your equity.',
          'Minimum trading days and any consistency or best-day rule before a payout.',
          'Whether the fee comes back with your first payout.',
          'It is usually simulated. "Funded" describes the payout deal, not real money in a trading account.',
        ],
      },
    ],
    faqHeading: 'One-step prop firms FAQ',
    faq: [
      {
        q: 'What is a one-step prop firm challenge?',
        a: 'A challenge with one evaluation phase. You reach a single profit target within the loss limits, then you get a funded account. A two-step challenge has two targets in a row, usually with more room to lose.',
      },
      {
        q: 'What is the cheapest one-step prop firm?',
        a: `Among the ${firmList.length} firms we have checked, the lowest one-step fee is ${describeRow(cheapest)}.${tieText(cheapest, rows)}${
          hundredK ? ` For a $100K account it is ${describeRow(hundredK)}, with a ${dailyLossText(hundredK)} daily and ${maxLossText(hundredK)} maximum loss limit.` : ''
        }`,
      },
      {
        q: 'Is a one-step challenge better than a two-step challenge?',
        a: `It is quicker, not easier. The median maximum loss is ${oneMax}% on the one-step programs we checked and ${twoMax}% on two-step programs.${
          pairs.length ? ` At ${pairs.length} firms selling both at $100K, one-step is cheaper at ${oneCheaper}.` : ''
        }`,
      },
      {
        q: 'Which one-step prop firms allow Indian traders?',
        a: `${joinNames(firmList.filter((f) => rows.some((r) => r.program.firmId === f.id && r.program.availableInIndia === true)))} do not list India as restricted for their one-step programs.${
          listed.length ? ` ${joinNames(listed)} ${listed.length === 1 ? 'is' : 'are'} on the RBI Alert List.` : ''
        } A firm's own policy is not approval from an Indian regulator.`,
      },
    ],
    links: [
      { label: 'Cheapest prop firms by account size', href: CHEAPEST_PATH },
      { label: 'Instant funding prop firms', href: INSTANT_PATH },
      { label: 'Best prop firms in India', href: INDIA_PATH },
      { label: 'All challenges, with filters', href: '/challenges' },
    ],
  };
}

// ---------------------------------------------------------------------------
// Side-by-side pages for international firms, built only from the checked records
// ---------------------------------------------------------------------------
interface IntlComparison {
  a: number;
  b: number;
  slug: string;
}

/** Pairs people search for most. Both firms must have checked programs. */
export const INTL_COMPARISONS: IntlComparison[] = [
  { a: 1, b: 3, slug: 'ftmo-vs-the5ers' },
  { a: 1, b: 4, slug: 'ftmo-vs-fundednext' },
  { a: 1, b: 11, slug: 'ftmo-vs-fundingpips' },
  { a: 4, b: 11, slug: 'fundednext-vs-fundingpips' },
  { a: 1, b: 14, slug: 'ftmo-vs-e8-markets' },
  { a: 11, b: 3, slug: 'fundingpips-vs-the5ers' },
  { a: 41, b: 11, slug: 'maven-trading-vs-fundingpips' },
];

const INTL_SIZES = [5000, 10000, 25000, 50000, 100000, 200000];
const allRows: ChallengeRow[] = toRows().sort(byFee);
const yesNo: Record<string, string> = { yes: 'Yes', no: 'No', restricted: 'With limits', unknown: 'Not confirmed' };

function intlCheapestAt(firmId: number, step: ProgramStepType, size: number): ChallengeRow | undefined {
  return allRows.find((r) => r.program.firmId === firmId && r.program.stepType === step && r.program.accountCurrency === 'USD' && r.size.accountSize === size);
}

function intlPriceVerdict(a: Firm, b: Firm): { text: string; rows: GuideCell[][]; compared: number } {
  const rows: GuideCell[][] = [];
  let winA = 0;
  let winB = 0;
  for (const [step, label] of COMPARED_STEPS) {
    for (const size of INTL_SIZES) {
      const [rowA, rowB] = [intlCheapestAt(a.id, step, size), intlCheapestAt(b.id, step, size)];
      if (!rowA || !rowB) continue;
      const tie = rowA.priceInr === rowB.priceInr;
      if (!tie) rowA.priceInr < rowB.priceInr ? (winA += 1) : (winB += 1);
      const low = Math.min(rowA.priceInr, rowB.priceInr);
      const price = (r: ChallengeRow): GuideCell => ({ text: feeText(r), ...(!tie && r.priceInr === low ? { small: 'Lower' } : {}) });
      rows.push([cell(`${label}, ${formatAccountSize(size, 'USD')}`), price(rowA), price(rowB)]);
    }
  }
  const compared = rows.length;
  if (!compared) return { text: `${a.name} and ${b.name} do not sell the same account type and size, so their fees cannot be compared directly.`, rows, compared };
  const same = compared - winA - winB;
  if (winA === compared || winB === compared) {
    return { text: `${winA ? a.name : b.name} is cheaper for all ${compared} account types and sizes that both firms sell, at list prices.`, rows, compared };
  }
  const parts = [
    winA ? `${a.name} is cheaper for ${winA}` : '',
    winB ? `${b.name} is cheaper for ${winB}` : '',
    same ? `the price is the same for ${same}` : '',
  ].filter(Boolean);
  return { text: `Of the ${compared} account types and sizes both firms sell, ${parts.join(', ').replace(/, ([^,]*)$/, ' and $1')}, at list prices.`, rows, compared };
}

function intlRulesRows(a: Firm, b: Firm): GuideCell[][] {
  const rows: GuideCell[][] = [];
  for (const [step, label] of COMPARED_STEPS) {
    const pick = (firm: Firm) => intlCheapestAt(firm.id, step, 100000) ?? allRows.find((r) => r.program.firmId === firm.id && r.program.stepType === step);
    const [rowA, rowB] = [pick(a), pick(b)];
    if (!rowA && !rowB) continue;
    const add = (name: string, get: (r: ChallengeRow) => string) =>
      rows.push([cell(`${label}: ${name}`), cell(rowA ? get(rowA) : 'Not sold'), cell(rowB ? get(rowB) : 'Not sold')]);
    add('program', (r) => r.program.program);
    add('profit target', (r) => formatTargets(r.program));
    if (rowA && rowB) {
      add('daily / maximum loss', (r) => `${dailyLossText(r)} / ${maxLossText(r)}`);
      add('profit split', (r) => formatSplit(r.program));
      add('payouts', (r) => r.program.payoutFrequency ?? 'Not confirmed');
      add('fee refunded after passing', refundText);
    }
  }
  return rows;
}

/** Up to two distinct payout rules, joined into one clause. */
function payoutText(progs: ReturnType<typeof getProgramsByFirmId>): string {
  const list = [...new Set(progs.map((p) => p.payoutFrequency).filter((v): v is string => Boolean(v)))].slice(0, 2);
  return list.length ? list.map((v, i) => (i ? v.charAt(0).toLowerCase() + v.slice(1) : v)).join('; or ') : 'Not confirmed';
}

function rbiStatus(firm: Firm): string {
  return RBI_ALERT_LIST_FIRM_IDS.includes(firm.id) ? 'Named on the RBI Alert List' : 'Not named on the RBI Alert List';
}

function buildIntlComparisonPage(c: IntlComparison): GuidePage {
  const [a, b] = [firmById.get(c.a)!, firmById.get(c.b)!];
  const label = `${a.name} vs ${b.name}`;
  const path = `/compare/${c.slug}`;
  const columns = ['', a.name, b.name];
  const progsA = getProgramsByFirmId(a.id);
  const progsB = getProgramsByFirmId(b.id);
  const lowest = (id: number) => allRows.find((r) => r.program.firmId === id)!;
  const date = formatVerified([...progsA, ...progsB].map((p) => p.verifiedAt).sort().at(-1)!);
  const price = intlPriceVerdict(a, b);
  const [fa, fb] = [getIndiaFacts(a.id), getIndiaFacts(b.id)];
  const listed = [a, b].filter((f) => RBI_ALERT_LIST_FIRM_IDS.includes(f.id));
  const india = (progs: typeof progsA) => (progs.some((p) => p.availableInIndia === true) ? 'Yes, by its own terms' : progs.some((p) => p.availableInIndia === false) ? 'No' : 'Not confirmed');
  const policy = (name: string, get: (p: (typeof progsA)[number]) => string) => {
    const one = (progs: typeof progsA) => [...new Set(progs.map(get))].join(' / ');
    return [cell(name), cell(one(progsA)), cell(one(progsB))];
  };
  const steps = (progs: typeof progsA) => [...new Set(progs.map((p) => p.stepType))].map((s) => COMPARED_STEPS.find(([k]) => k === s)?.[1] ?? '3-step').join(', ');

  return {
    path,
    label,
    eyebrow: 'SIDE BY SIDE',
    title: `${label} 2026: ₹ Fees, Rules & Payouts`,
    description: `${label} compared: fees for the same account in ₹ and $, loss limits, profit split, payouts and RBI status. Checked ${date}.`,
    h1: `${label}: fees and rules compared`,
    intro: [
      `${price.text} The lowest fees are ${describeRow(lowest(a.id))} and ${describeRow(lowest(b.id))}.`,
      listed.length
        ? `For traders in India: ${joinNames(listed)} ${listed.length === 1 ? 'is' : 'are'} named on the RBI Alert List of unauthorised forex platforms. Read our India guide before you pay.`
        : `Neither firm is named on the RBI Alert List, which does not mean the RBI has approved either of them.`,
      `Every number here was read on each firm's own website, last checked ${date}. We do not rate firms or track payouts.`,
    ],
    sections: [
      ...(price.rows.length
        ? [{
            id: 'fees',
            heading: 'Fees for the same account',
            table: { columns, rows: price.rows, note: 'The cheapest program each firm sells at that type and size. List prices before sales and codes; ₹ amounts are converted and your bank may add charges.' },
          }]
        : []),
      {
        id: 'rules',
        heading: 'Rules and payouts',
        paragraphs: ['Rules for the cheapest $100K account of each type where the firm sells one. Other programs at the same firm can have different rules.'],
        table: { columns, rows: intlRulesRows(a, b) },
      },
      {
        id: 'trading',
        heading: 'Programs and trading rules',
        table: {
          columns,
          rows: [
            [cell('Programs checked'), cell(String(progsA.length)), cell(String(progsB.length))],
            [cell('Types'), cell(steps(progsA)), cell(steps(progsB))],
            policy('News trading', (p) => yesNo[p.newsTrading]),
            policy('Holding over the weekend', (p) => yesNo[p.weekendHolding]),
            policy('Expert advisors (EAs)', (p) => yesNo[p.eaAllowed]),
            policy('Platforms', (p) => p.platforms.join(', ') || 'Not confirmed'),
          ],
        },
      },
      {
        id: 'india',
        heading: 'For traders in India',
        table: {
          columns,
          rows: [
            [cell('Allows Indian traders'), cell(india(progsA)), cell(india(progsB))],
            [cell('RBI Alert List'), cell(rbiStatus(a)), cell(rbiStatus(b))],
            [cell('Pay the fee with'), cell(fa?.payWith ?? 'Not confirmed'), cell(fb?.payWith ?? 'Not confirmed')],
            [cell('Get paid by'), cell(fa?.paidBy ?? 'Not confirmed'), cell(fb?.paidBy ?? 'Not confirmed')],
          ],
        },
        sources: [
          ...[...new Set([...progsA, ...progsB].map((p) => p.sourceUrl))].map((href) => ({ label: `Official page: ${new URL(href).hostname.replace(/^www\./, '')}${new URL(href).pathname.replace(/\/$/, '')}`, href })),
          ...[fa, fb].flatMap((f, i) => (f ? [{ label: `${[a, b][i].name} payment methods`, href: f.sourceUrl }] : [])),
        ].filter((l, i, list) => list.findIndex((x) => x.href === l.href) === i),
      },
    ],
    faqHeading: `${label} FAQ`,
    faq: [
      { q: `Is ${a.name} cheaper than ${b.name}?`, a: `${price.text} The lowest fees are ${describeRow(lowest(a.id))} and ${describeRow(lowest(b.id))}.` },
      {
        q: `Can Indian traders use ${a.name} or ${b.name}?`,
        a: `${a.name}: ${india(progsA)}. ${rbiStatus(a)}. ${b.name}: ${india(progsB)}. ${rbiStatus(b)}. A firm's own terms are not approval from an Indian regulator.`,
      },
      {
        q: `How do ${a.name} and ${b.name} pay out?`,
        a: `${a.name}: ${payoutText(progsA)}. ${b.name}: ${payoutText(progsB)}. We do not track whether payouts arrive on time.`,
      },
    ],
    links: [
      { label: `${a.name} fees and rules`, href: getFirmPath(a) },
      { label: `${b.name} fees and rules`, href: getFirmPath(b) },
      ...INTL_COMPARISONS.filter((o) => o.slug !== c.slug && [o.a, o.b].some((id) => id === c.a || id === c.b)).map((o) => ({
        label: `${firmById.get(o.a)!.name} vs ${firmById.get(o.b)!.name}`,
        href: `/compare/${o.slug}`,
      })),
      { label: 'Cheapest prop firms by account size', href: CHEAPEST_PATH },
      { label: 'Best prop firms in India', href: INDIA_PATH },
    ],
  };
}

// ---------------------------------------------------------------------------
// Firm pages
// ---------------------------------------------------------------------------
/** Verdict, payout, company and alternatives sections for an Indian-market firm page. */
export function buildFirmReview(firm: Firm): GuideSection[] {
  const profile = getIndianFirmProfile(firm.id);
  const rows = indianRows.filter((r) => r.program.firmId === firm.id);
  if (!profile || !rows.length) return [];
  const facts = getIndiaFacts(firm.id);
  const programs = getProgramsByFirmId(firm.id);
  const refundable = programs.filter((p) => p.refundableFee === true);
  const refund = refundable.length
    ? `The fee comes back ${refundable[0].refundTiming ?? 'with the first payout'}${refundable.length < programs.length ? `, on these programs: ${refundable.map((p) => p.program).join(', ')}` : ''}.`
    : programs.every((p) => p.refundableFee === false)
      ? 'The fee is not returned after you pass.'
      : 'The site does not confirm whether the fee is returned after you pass.';
  const comparedSize = [lakh(1), lakh(5), lakh(10)].find((s) => cheapestAt(s, firm.id));
  const ownRow = comparedSize ? cheapestAt(comparedSize, firm.id) : undefined;
  const others = comparedSize
    ? indianFirms
        // A second brand of the same company is not an alternative.
        .filter((f) => f.firm.id !== firm.id && !isPromotedFirm(f.firm) && !(profile.legalName && f.profile.legalName === profile.legalName))
        .flatMap((f) => cheapestAt(comparedSize, f.firm.id) ?? [])
        .sort(byFee)
        .slice(0, 3)
    : [];

  return [
    {
      id: 'verdict',
      heading: isPromotedFirm(firm) ? `${firm.name} in short` : `Our verdict on ${firm.name}`,
      paragraphs: [
        `${firm.name} suits ${profile.suits} Think twice if ${profile.thinkTwice}`,
        `The lowest fee is ${describeRow(rows[0])}. ${refund}`,
        isPromotedFirm(firm)
          ? 'This is a summary of the firm\'s published terms, not an independent review.'
          : 'This view is based on the firm\'s published fees, rules and terms. We have not bought an account or tested a payout.',
      ],
    },
    { id: 'watch', heading: 'What to check before you buy', items: profile.watch },
    {
      id: 'markets',
      heading: `What you can trade with ${firm.name}`,
      items: [
        `Index options: ${profile.indexOptions}.`,
        `Option selling: ${profile.optionSelling}.`,
        `Futures: ${profile.futures}.`,
        `Stocks: ${profile.stocks}.`,
        `Overnight positions: ${profile.overnight}.`,
      ],
    },
    {
      id: 'payouts',
      heading: `${firm.name} payouts and refunds`,
      paragraphs: [
        `${facts ? `You pay with: ${facts.payWith}. You are paid by: ${facts.paidBy}. ` : ''}${refund}`,
        `Refund before you start: ${profile.refundBeforeTrading}`,
      ],
      items: profile.payoutConditions,
    },
    {
      id: 'company',
      heading: `Who runs ${firm.name}`,
      paragraphs: [profile.company, `We read these details on the firm's website on ${checked}. We have not checked them against government records.`],
      sources: profile.sources,
    },
    ...(others.length && ownRow
      ? [{
          id: 'alternatives',
          heading: `Alternatives to ${firm.name}`,
          paragraphs: [
            `For a ${formatAccountSize(comparedSize!, 'INR')} account, ${firm.name} charges from ${formatMoney(ownRow.size.price, 'INR')}. These are the lowest fees at other firms for the same size. The rules differ, so compare them too.`,
          ],
          table: {
            columns: ['Firm', 'Program', 'Fee', 'Max loss', 'Split'],
            rows: others.map((r) => [
              firmCell(rowFirm(r)!),
              cell(r.program.program),
              cell(formatMoney(r.size.price, 'INR')),
              cell(maxLossText(r)),
              cell(formatSplit(r.program)),
            ]),
          },
          sources: [...getComparisonLinks(firm.id), { label: 'All Indian stock market prop firms', href: STOCK_MARKET_PATH }],
        }]
      : []),
  ];
}

// ---------------------------------------------------------------------------
// Futures prop firms, every checked firm
// ---------------------------------------------------------------------------
const FUTURES_DRAWDOWN: Record<FuturesProgram['drawdown'], string> = {
  eod_trailing: 'end-of-day trailing',
  intraday_trailing: 'intraday trailing',
  static: 'static',
};

function buildFuturesPage(): GuidePage {
  const usdText = (n: number) => formatMoney(n, 'USD');
  const firmOf = (p: FuturesProgram) => firms.find((f) => f.id === p.firmId)!;
  const firmList = [...new Map(futuresPrograms.map((p) => [p.firmId, firmOf(p)])).values()];
  const date = formatVerified(futuresPrograms.map((p) => p.verifiedAt).sort().at(-1)!);
  const at50 = futuresPrograms
    .flatMap((p) => p.sizes.filter((s) => s.accountSize === 50000).map((s) => ({ p, s })))
    .sort((a, b) => a.s.fee - b.s.fee);
  const cheapest50 = at50[0];
  const cheapestOneTime = at50.find((r) => r.p.billing === 'one-time')!;
  const cheapestMonthly = at50.find((r) => r.p.billing === 'monthly');
  const monthlyFirms = firmList.filter((f) => futuresPrograms.some((p) => p.firmId === f.id && p.billing === 'monthly'));
  const noActivation = firmList.filter((f) => futuresPrograms.some((p) => p.firmId === f.id && p.activationFee === 0));
  const indiaOk = firmList.filter((f) => futuresPrograms.some((p) => p.firmId === f.id && p.availableInIndia === true));
  const indiaUnknown = firmList.filter((f) => !indiaOk.includes(f));
  const describe = (r: (typeof at50)[number]) => `${futuresFeeText(r.p, r.s)} for the ${firmOf(r.p).name} ${r.p.program}`;
  const activation = (p: FuturesProgram) => (p.activationFee === null ? 'Not confirmed' : p.activationFee === 0 ? 'None' : usdText(p.activationFee));
  const minDays = (p: FuturesProgram) => (p.minDays === 0 ? 'None' : p.minDays === null ? 'Not confirmed' : String(p.minDays));

  return {
    path: FUTURES_PATH,
    label: 'Futures prop firms',
    eyebrow: 'CME FUTURES ACCOUNTS',
    title: 'Futures Prop Firms 2026: Fees in ₹ and Rules Compared',
    description: `${futuresPrograms.length} futures prop firm accounts from ${firmList.length} firms compared: monthly and one-time fees in ₹ and $, drawdown, activation fees. Checked ${date}.`,
    h1: 'Futures prop firms, compared',
    intro: [
      `Quick answer: for a $50,000 futures account, the lowest first payment we found is ${describe(cheapest50)}. The cheapest one-time fee is ${describe(cheapestOneTime)}${
        cheapestMonthly && cheapestMonthly !== cheapest50 ? `, and the cheapest monthly plan is ${describe(cheapestMonthly)}` : ''
      }. We read every price on the firm's own website, as of ${date}.`,
      `Futures firms are priced differently from forex challenges. ${joinNames(monthlyFirms)} bill every month until you pass, and some firms charge an activation fee once you pass. So compare the total you are likely to pay, not just the first fee. These accounts trade simulated CME futures, such as the E-mini S&P 500 and Nasdaq, in US dollars.`,
    ],
    sections: [
      {
        id: 'fifty-k',
        heading: 'Every $50K futures account we have checked',
        paragraphs: ['Ordered by first payment. A monthly fee repeats every month until you pass or cancel.'],
        table: {
          columns: ['Firm / account', 'Fee', 'Profit target', 'Maximum loss', 'Min days', 'Consistency to pass', 'Activation after passing'],
          rows: at50.map(({ p, s }) => {
            const firm = firmOf(p);
            return [
              { text: firm.name, href: getFirmPath(firm), small: p.program },
              cell(futuresFeeText(p, s)),
              cell(usdText(s.profitTarget)),
              cell(`${usdText(s.maxLoss)}, ${FUTURES_DRAWDOWN[p.drawdown]}`),
              cell(minDays(p)),
              cell(p.evalConsistency ?? 'None'),
              cell(activation(p)),
            ];
          }),
          note: `List prices before sales and discount codes, read on each firm's own website. Last checked ${date}.`,
        },
      },
      {
        id: 'firms',
        heading: 'The firms at a glance',
        table: {
          columns: ['Firm', 'Billing', 'Sizes', 'Profit split', 'Platforms', 'India'],
          rows: firmList.map((firm) => {
            const ps = futuresPrograms.filter((p) => p.firmId === firm.id);
            const all = [...new Set(ps.flatMap((p) => p.sizes.map((s) => s.accountSize)))].sort((a, b) => a - b);
            const billing = [...new Set(ps.map((p) => (p.billing === 'monthly' ? 'Monthly' : 'One-time')))].join(' / ');
            return [
              firmCell(firm),
              cell(billing),
              cell(`${formatAccountSize(all[0], 'USD')} to ${formatAccountSize(all.at(-1)!, 'USD')}`),
              cell(ps[0].split),
              cell(ps[0].platforms.join(', ')),
              cell(ps.some((p) => p.availableInIndia === true) ? 'Not restricted' : 'Not confirmed'),
            ];
          }),
          note: '"Not restricted" means India is not on the firm\'s list of restricted countries. It is not an approval by any Indian regulator.',
        },
      },
      {
        id: 'drawdown',
        heading: 'End-of-day or intraday drawdown',
        paragraphs: [
          'Almost every futures account has a trailing maximum loss: the limit moves up as your balance makes new highs. An intraday trailing limit follows your highest balance during the session, open profits included, so a winning trade that turns around can end the account. An end-of-day limit only moves at the close, which gives more room during the day.',
          'Most firms stop trailing once the limit reaches the starting balance. Some end-of-day plans add a daily loss limit instead, which pauses trading for the day rather than closing the account. Read the rules for the exact plan before you buy.',
        ],
      },
      {
        id: 'before-you-buy',
        heading: 'Check this before you buy',
        items: [
          'Work out the real cost: a monthly fee times the months you may need, plus any activation fee after you pass.',
          'Find out whether the drawdown is end-of-day or intraday, and whether a daily loss limit applies.',
          'Check the payout rules: many firms need several winning days, cap each payout, or apply a consistency rule before you can withdraw.',
          'Data fees: if you declare yourself a professional trader when you sign the exchange data agreement, CME data can cost extra every month.',
          'Paying from India: these fees are paid abroad in dollars, usually by card. Check your bank\'s rules and charges for overseas payments.',
        ],
      },
    ],
    faqHeading: 'Futures prop firm FAQ',
    faq: [
      {
        q: 'What is the cheapest futures prop firm?',
        a: `For a $50,000 account, the lowest first payment we found is ${describe(cheapest50)}. The cheapest one-time fee is ${describe(cheapestOneTime)}. Prices were read on each firm's website on ${date}, before sales and discount codes.`,
      },
      {
        q: 'Is a monthly or a one-time futures evaluation cheaper?',
        a: `It depends on how long you take to pass. A monthly plan is cheaper if you pass in the first month or two; a one-time fee is cheaper if you need longer. ${joinNames(monthlyFirms)} bill monthly; the others charge once.`,
      },
      {
        q: 'Which futures prop firms have no activation fee?',
        a: `${joinNames(noActivation)} sell at least one account with no activation fee after you pass. Check the exact plan, because some firms charge one on other plans.`,
      },
      {
        q: 'Can Indian traders use futures prop firms?',
        a: `${joinNames(indiaOk)} do not list India as a restricted country${indiaUnknown.length ? `; ${joinNames(indiaUnknown)} ${indiaUnknown.length === 1 ? 'does' : 'do'} not publish a country list we could check` : ''}. These are simulated accounts on US futures; fees are paid abroad in dollars, so check your bank's rules for overseas payments. This is general information, not legal advice.`,
      },
      {
        q: 'What is the difference between end-of-day and intraday drawdown?',
        a: 'An intraday trailing drawdown follows your highest balance during the session, open profits included. An end-of-day drawdown moves only at the close, so swings during the day do not raise it.',
      },
    ],
    links: [...firmList.map((f) => ({ label: `${f.name} fees and rules`, href: getFirmPath(f) })), ...linksExcept(FUTURES_PATH)],
  };
}

/** Every guide page, in sitemap order. */
export const guidePages: GuidePage[] = [
  buildStockMarketPage(),
  buildInstantPage(),
  buildUpiPage(),
  buildOneStepPage(),
  buildFuturesPage(),
  ...COMPARISONS.map(buildComparisonPage),
  ...INTL_COMPARISONS.map(buildIntlComparisonPage),
];

export function getGuidePage(path: string): GuidePage | undefined {
  return guidePages.find((p) => p.path === path);
}

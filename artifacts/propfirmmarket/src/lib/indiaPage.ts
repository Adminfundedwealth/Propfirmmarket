/**
 * Content for /best-prop-firms-india. Fees and rules are computed from the verified challenge
 * records. India-specific facts (payments, RBI Alert List) are kept below with their sources.
 *
 * Pure module: imported by the React page and by the api-server prerender.
 */
import { firms, type Firm } from '../data/firms';
import { formatVerified, toRows, type ChallengeRow, type FaqItem } from './challengeData';
import { CHEAPEST_PATH, describeRow, feeText, rowFirm, tieText, type CheapestSection } from './cheapestPage';
import { RBI_ALERT_LIST_DATE as alertDate, RBI_ALERT_LIST_FIRM_IDS, RBI_ALERT_LIST_URL } from './rbiAlert';

export const INDIA_PATH = '/best-prop-firms-india';
export const INDIA_TITLE = 'Best Prop Firms in India 2026: ₹ Fees & RBI Status';
export const INDIA_DESCRIPTION =
  'Compare prop firms for Indian traders: lowest fees in ₹, UPI and bank payouts, markets you can trade, and which firms are on the RBI Alert List.';
export const INDIA_H1 = 'Best prop firms in India 2026, compared on facts';

const FACTS_CHECKED = '2026-12-13';

interface IndiaFacts {
  firmId: number;
  markets: string;
  payWith: string;
  paidBy: string;
  /** Official page the payment details were read from. */
  sourceUrl: string;
}

const INDIA_FACTS: IndiaFacts[] = [
  {
    firmId: 23,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://audacity.capital/knowledge-center/getting-started/',
  },
  {
    firmId: 46,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://fortraders.com/our-rules',
  },
  {
    firmId: 10,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://instantfunding.com/wp-content/uploads/2026/11/Instant-Funding-AML-Policy.pdf',
  },
  {
    firmId: 73,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://faq.ftuk.com/en/articles/12290623-do-you-onboard-traders-from-my-country',
  },
  {
    firmId: 20,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://citytradersimperium.com/helpcenter/articles/12878754-who-can-sign-up-which-countries-do-you-not-accept',
  },
  {
    firmId: 18,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://www.thetradingpit.com/trading-rules',
  },
  {
    firmId: 31,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://www.aquafunded.com/help/cfds/general-rules/country-restrictions',
  },
  {
    firmId: 45,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://support.qtfunded.com/support/articles/5295613659039-restricted-countries.html',
  },
  {
    firmId: 44,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://help.toponetrader.com/en/articles/8477370',
  },
  {
    firmId: 21,
    markets: 'Forex, CFDs and futures (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://holaprime.com/forex/faq/',
  },
  {
    firmId: 15,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://fxify.com/faqs/all-faqs/what-are-the-rules-for-the-assessment-account/',
  },
  {
    firmId: 12,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://alphacapitalgroup.uk/product/alpha-one',
  },
  {
    firmId: 19,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://www.goatfundedtrader.com/',
  },
  {
    firmId: 14,
    markets: 'Forex, CFDs and crypto (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://help.e8markets.com/en/',
  },
  {
    firmId: 72,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'UPI, Google Pay, Apple Pay, PayPal, cards, crypto',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://fundedsquad.com/1-step',
  },
  {
    firmId: 70,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://sharkfunded.com/',
  },
  {
    firmId: 7,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Cards, PayPal, Klarna, Skrill, crypto',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://funderpro.com/checkout/?mode=challenge',
  },
  {
    firmId: 13,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://blueguardian.com/',
  },
  {
    firmId: 41,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://maventrading.com/faqs',
  },
  {
    firmId: 100,
    markets: 'NSE, BSE and MCX (simulated)',
    payWith: 'UPI, cards, net banking, wallets, crypto',
    paidBy: 'Indian bank transfer; UPI under ₹1 lakh',
    sourceUrl: 'https://www.fundedwealth.com/faq/',
  },
  {
    firmId: 1,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Cards, Apple Pay, Google Pay, PayPal, Revolut Pay, Skrill, crypto',
    paidBy: 'Bank wire, card transfer, Skrill, crypto',
    sourceUrl: 'https://ftmo.com/en/faq/what-payment-methods-are-available/',
  },
  {
    firmId: 4,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Cards, Apple Pay, Google Pay, PayPal, Skrill, crypto',
    paidBy: 'Not confirmed',
    sourceUrl: 'https://help.fundednext.com/en/articles/8020089-what-are-the-available-payment-methods',
  },
  {
    firmId: 3,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Cards, Apple Pay, Google Pay, PayPal, crypto',
    paidBy: 'Rise, bank transfer, crypto',
    sourceUrl: 'https://the5ers.com/faqs/what-payout-methods-are-available/',
  },
  {
    firmId: 11,
    markets: 'Forex and CFDs (simulated)',
    payWith: 'Cards, Apple Pay, Google Pay, PayPal, Neteller, Skrill, AstroPay, crypto',
    paidBy: 'Card, Rise, crypto; bank transfer in some regions',
    sourceUrl: 'https://help.fundingpips.com/hc/en-us/articles/44390730743825-Get-Started',
  },
  {
    firmId: 101,
    markets: 'NSE index options (simulated)',
    payWith: 'UPI, cards, net banking',
    paidBy: 'UPI or Indian bank transfer',
    sourceUrl: 'https://www.indiefunded.in/faq',
  },
  {
    firmId: 102,
    markets: 'NSE index options and stocks (simulated)',
    payWith: 'UPI, cards, net banking',
    paidBy: 'UPI or Indian bank transfer',
    sourceUrl: 'https://www.niftyprop.com/payouts',
  },
  {
    firmId: 103,
    markets: 'NSE and BSE options',
    payWith: 'UPI',
    paidBy: 'UPI, IMPS or NEFT',
    sourceUrl: 'https://indifunded.com/faq',
  },
  {
    firmId: 104,
    markets: 'NSE and BSE index F&O (simulated)',
    payWith: 'UPI',
    paidBy: 'Indian bank transfer',
    sourceUrl: 'https://propfunded.in/docs/propfunded-programmes-fees-rules.pdf',
  },
  {
    firmId: 105,
    markets: 'NSE and BSE index options (simulated)',
    payWith: 'Not confirmed',
    paidBy: 'UPI or Indian bank transfer',
    sourceUrl: 'https://dhanfunded.com/how-it-works',
  },
  {
    firmId: 106,
    markets: 'NSE and BSE index and stock F&O (simulated)',
    payWith: 'UPI',
    paidBy: 'Indian bank transfer',
    sourceUrl: 'https://bharathfundedtrader.com/refund-policy',
  },
  {
    firmId: 107,
    markets: 'NSE and BSE index options, crypto (simulated)',
    payWith: 'UPI, net banking',
    paidBy: 'Indian bank transfer',
    sourceUrl: 'https://propfunddesk.com/',
  },
  {
    firmId: 108,
    markets: 'NSE and BSE stocks and F&O (simulated)',
    payWith: 'UPI, bank transfer',
    paidBy: 'UPI or Indian bank transfer',
    sourceUrl: 'https://propatrade.com/faq',
  },
];

/** Payment facts for a firm, or undefined when we have not checked them. */
export function getIndiaFacts(firmId: number): IndiaFacts | undefined {
  return INDIA_FACTS.find((f) => f.firmId === firmId);
}

export const SEBI_SUMMARY =
  'In November 2024 SEBI warned the public about apps that offer virtual trading, paper trading or fantasy games based on the prices of listed companies. It said such activities break securities law, and that users cannot turn to SEBI or exchange complaint systems if there is a dispute. Judge firms that sell simulated NSE or BSE accounts, including our own FundedWealth, with that warning in mind.';
export const SEBI_SOURCE = {
  label: 'SEBI advisory, 4 November 2024',
  href: 'https://www.sebi.gov.in/sebi_data/attachdocs/nov-2024/1730717924773.pdf',
};

const LOW_BUDGET_INR = 5000;

export interface IndiaFirmRow {
  firm: Firm;
  cheapest: ChallengeRow;
  facts: IndiaFacts;
  onAlertList: boolean;
}

/** Table columns after the firm cell. Shared so the app and prerender match. */
export const INDIA_COLUMNS: Array<{ label: string; get: (row: IndiaFirmRow) => string }> = [
  { label: 'Markets', get: (r) => r.facts.markets },
  { label: 'Lowest fee', get: (r) => feeText(r.cheapest) },
  { label: 'On RBI Alert List', get: (r) => (r.onAlertList ? 'Yes' : 'Not named') },
  { label: 'Pay with', get: (r) => r.facts.payWith },
  { label: 'Payouts by', get: (r) => r.facts.paidBy },
];

export interface IndiaPageContent {
  intro: string[];
  firmTable: { heading: string; intro: string; rows: IndiaFirmRow[]; note: string };
  picks: { heading: string; intro: string; items: string[] };
  budget: CheapestSection;
  law: { heading: string; paragraphs: string[]; sources: Array<{ label: string; href: string }> };
  /** Indian-market firms not checked size by size yet, or null when there are none. */
  indian: { heading: string; intro: string; firms: Firm[] } | null;
  checklist: { heading: string; items: string[] };
  faq: FaqItem[];
}

const byFee = (a: ChallengeRow, b: ChallengeRow) => a.priceInr - b.priceInr || b.accountSizeUsd - a.accountSizeUsd;

const firmNames = (rows: IndiaFirmRow[]) => rows.map((r) => r.firm.name).join(', ');

/** A sentence naming the row, plus a warning when the firm is on the RBI Alert List. */
function pick(need: string, row: ChallengeRow, rows: ChallengeRow[]): string {
  const warning = RBI_ALERT_LIST_FIRM_IDS.includes(row.program.firmId) ? ' This firm is on the RBI Alert List.' : '';
  return `${need}: ${describeRow(row)}.${tieText(row, rows)}${warning}`;
}

export function buildIndiaPage(source: ChallengeRow[] = toRows()): IndiaPageContent | null {
  const all = source.filter((r) => r.program.availableInIndia === true).sort(byFee);

  const firmRows: IndiaFirmRow[] = [];
  for (const row of all) {
    const firm = rowFirm(row);
    const facts = INDIA_FACTS.find((f) => f.firmId === row.program.firmId);
    if (!firm || !facts || firmRows.some((r) => r.firm.id === firm.id)) continue;
    firmRows.push({ firm, cheapest: row, facts, onAlertList: RBI_ALERT_LIST_FIRM_IDS.includes(firm.id) });
  }
  if (!firmRows.length) return null;

  const checked = formatVerified(FACTS_CHECKED);
  const cheapest = firmRows[0].cheapest;
  const indianMarket = firmRows.filter((r) => r.firm.market === 'india');
  const indianRows = all.filter((r) => indianMarket.some((f) => f.firm.id === r.program.firmId));
  const upiFirms = firmRows.filter((r) => r.facts.payWith.includes('UPI'));
  const unchecked = firms.filter((f) => f.market === 'india' && !firmRows.some((r) => r.firm.id === f.id));
  const hundredK = all.find((r) => r.program.accountCurrency === 'USD' && r.size.accountSize === 100000);
  const refundable = all.find((r) => r.program.refundableFee === true);

  const topThree = firmRows.filter((r) => !r.onAlertList).slice(0, 3);
  const topThreeParts = topThree.map((r) => `${r.firm.name} from ${feeText(r.cheapest)}`);
  const topThreeText =
    topThreeParts.length > 1 ? `${topThreeParts.slice(0, -1).join(', ')} and ${topThreeParts.at(-1)}` : (topThreeParts[0] ?? '');
  const upiInternational = upiFirms.filter((r) => r.firm.market !== 'india');

  const picks = [pick('Lowest fee', cheapest, all)];
  for (const [need, row] of [
    ['Lowest fee for a ₹1 lakh Indian-market account', indianRows.find((r) => r.size.accountSize === 100000)],
    ['Lowest fee for a ₹10 lakh Indian-market account', indianRows.find((r) => r.size.accountSize === 1000000)],
    ['Lowest fee for instant funding on Indian markets', indianRows.find((r) => r.program.stepType === 'instant')],
  ] as const) {
    if (row) picks.push(pick(need, row, indianRows));
  }
  if (hundredK) {
    const { dailyLossPct, maxLossPct } = hundredK.program;
    const limits = dailyLossPct !== null && maxLossPct !== null ? ` Its loss limits are ${dailyLossPct}% a day and ${maxLossPct}% overall, so compare the rules too.` : '';
    picks.push(`${pick('Lowest fee for a $100K account', hundredK, all)}${limits}`);
  }
  if (refundable) picks.push(pick('Lowest fee that can be refunded after you pass', refundable, all));

  // The largest account each program sells within the budget.
  const affordable = all.filter((r) => r.priceInr <= LOW_BUDGET_INR);
  const budgetRows = affordable.filter(
    (r) => !affordable.some((o) => o.program.id === r.program.id && o.size.accountSize > r.size.accountSize),
  );

  return {
    intro: [
      `Quick answer: of the firms we have checked that allow Indian traders and are not on the RBI Alert List, the lowest starting fees are at ${topThreeText}. That ranks fees, not quality.`,
      `There is no single best prop firm for every Indian trader. It depends on what you trade, how you want to be paid, and how much legal risk you accept. This page compares ${firmRows.length} firms whose fees and rules we read on their own websites, last checked ${checked}.`,
      `Read this first: FTMO and FundedNext are named on the Reserve Bank of India's Alert List of unauthorised forex platforms. A firm that is not named is not approved by the RBI either.`,
    ],
    firmTable: {
      heading: 'Prop firms compared for Indian traders',
      intro:
        "Ordered by lowest fee. None of these firms lists India as a restricted country, but that is the firm's own policy, not approval from an Indian regulator.",
      rows: firmRows,
      note: `Payment details were read from each firm's help pages on ${checked} and can differ by country. RBI status is from the Alert List dated ${alertDate}.`,
    },
    picks: {
      heading: 'Which firm fits what you need',
      intro: 'Each one is the lowest fee we have checked that meets the need. It is not a rating of the firm.',
      items: picks,
    },
    budget: {
      id: 'under-5000',
      heading: 'Challenges you can buy for under ₹5,000',
      intro: 'The largest account each program sells within ₹5,000. Fees in other currencies are converted, and your bank may add its own charges.',
      rows: budgetRows,
    },
    law: {
      heading: 'Are prop firms legal in India?',
      paragraphs: [
        'We found no Indian licence made for prop firm challenges. What regulators have said depends on what you trade.',
        `Forex: the RBI says residents may trade forex only with authorised persons, for permitted purposes, and on authorised platforms or recognised exchanges. Breaking these rules can lead to penalties under FEMA. The RBI also says you cannot send money abroad under the Liberalised Remittance Scheme as margin for online forex trading. FTMO and FundedNext are on its Alert List, updated ${alertDate}, and the RBI says the list is not exhaustive.`,
        `Indian stocks and indices: ${SEBI_SUMMARY.replace('In November', 'in November')}`,
        'Prop firms usually say their accounts are simulated, so they are not brokers. We have not found an RBI or SEBI statement that accepts this argument. This is general information, not legal advice. Ask a qualified lawyer or chartered accountant about your own case.',
      ],
      sources: [
        { label: 'RBI Alert List', href: RBI_ALERT_LIST_URL },
        { label: 'RBI FAQ on forex transactions', href: 'https://www.rbi.org.in/scripts/FAQView.aspx?Id=146' },
        SEBI_SOURCE,
      ],
    },
    indian: unchecked.length === 0 ? null : {
      heading: 'Other Indian-market firms we list',
      intro:
        'We have not checked the fees and rules of these firms size by size yet, so they are not in the tables above. A listing is not a recommendation.',
      firms: unchecked,
    },
    checklist: {
      heading: 'Before you pay any prop firm from India',
      items: [
        "Search the RBI Alert List for the firm's name and website.",
        'Check that the payout method works for an Indian bank account, and that the account name matches your KYC.',
        'Work out the real cost: the fee, currency conversion and the price of a second attempt.',
        'Read the loss limits, consistency rule and minimum payout, not just the profit split.',
        'Start with a small account and complete one payout before you buy a bigger one.',
        'Pay only what you can afford to lose. If you fail the challenge, the fee is normally gone.',
      ],
    },
    faq: [
      {
        q: 'Which is the best prop firm in India?',
        a: `No firm is best for everyone. Of the ${firmRows.length} we have checked, the lowest fee is ${describeRow(cheapest)}.${tieText(cheapest, all)}${
          indianMarket.length ? ` ${indianMarket.length} of them offer Indian markets with rupee fees and payouts: ${firmNames(indianMarket)}.` : ''
        }`,
      },
      {
        q: 'What are the top 3 prop firms in India?',
        a: `We do not rate firms. Ranked by the lowest starting fee among checked firms that allow Indian traders and are not on the RBI Alert List, the top three are ${topThreeText}. Compare their loss limits and payout rules before you choose.`,
      },
      {
        q: 'Is prop firm trading allowed in India?',
        a: 'We found no Indian licence made for prop firm challenges. The RBI allows residents to trade forex only with authorised persons and on authorised platforms or recognised exchanges. SEBI has warned against virtual trading apps that use the prices of listed companies. Get legal advice before you pay.',
      },
      {
        q: 'Are FTMO and FundedNext legal in India?',
        a: `Both are named on the RBI Alert List updated ${alertDate}. The list covers entities that are not authorised to deal in forex or to run a forex trading platform, and websites that appear to promote them. The RBI says residents who deal with unauthorised persons can face penalties under FEMA.`,
      },
      {
        q: 'Which prop firms accept UPI?',
        a: `These firms name UPI for paying the fee: ${firmNames(upiFirms)}. ${
          upiInternational.length
            ? `Of these, ${firmNames(upiInternational)} ${upiInternational.length === 1 ? 'is an international firm' : 'are international firms'}.`
            : 'None of the international firms we have checked does.'
        } FundedNext offers local payment methods in some countries, but India is not on its published list.`,
      },
      {
        q: 'Can I trade NIFTY and BANKNIFTY with a prop firm?',
        a: `Yes, mostly on simulated accounts. The Indian-market firms we have checked are ${firmNames(indianMarket)}. Some allow only buying options, and several close every position by 3:15 PM. Read the SEBI warning on this page before you buy one.`,
      },
    ],
  };
}

export const INDIA_MORE_LINKS = [
  { href: '/blog/is-prop-firm-trading-legal-in-india', label: 'Is prop firm trading legal in India?' },
  { href: '/indian-stock-market-prop-firms', label: 'Prop firms for the Indian stock market' },
  { href: '/instant-funding-prop-firms-india', label: 'Instant funding prop firms in India' },
  { href: '/prop-firms-accept-upi', label: 'Prop firms that accept UPI' },
  { href: CHEAPEST_PATH, label: 'Cheapest prop firms by account size' },
  { href: '/one-step-prop-firms', label: 'One-step prop firms' },
  { href: '/challenges#sizes', label: 'Filter every challenge we have checked' },
];

/**
 * Long-form guides shown under /blog. They are written by hand, with sources, and kept in code so
 * every change is reviewed. Posts in the database are listed after these.
 *
 * Rules for editing: cite an official source for every legal statement, compute fees and rules from
 * the verified challenge records, never invent view counts or credentials, and move `checked`
 * forward only after reading the sources again.
 *
 * Pure module: imported by the React app and by the api-server (prerender and sitemap).
 */
import { firms, type Firm } from '../data/firms';
import type { SourceLink } from '../data/indianFirmProfiles';
import {
  formatAccountSize,
  formatMoney,
  formatTargets,
  formatVerified,
  toRows,
  type ChallengeRow,
  type FaqItem,
  type MaxLossType,
} from './challengeData';
import { CHEAPEST_PATH, describeRow, feeText, rowFirm } from './cheapestPage';
import { isOwnFirm } from './firmContent';
import { getFirmPath } from './firmService';
import { INSTANT_PATH, STOCK_MARKET_PATH, type GuideCell, type GuideSection } from './guidePages';
import { INDIA_PATH, SEBI_SOURCE } from './indiaPage';
import { RBI_ALERT_LIST_DATE, RBI_ALERT_LIST_URL } from './rbiAlert';

export interface BlogGuide {
  slug: string;
  path: string;
  /** Headline and h1. */
  title: string;
  /** Title tag, without the site name. */
  seoTitle: string;
  description: string;
  category: 'Guide' | 'Beginner' | 'Strategy';
  emoji: string;
  tags: string[];
  /** ISO dates. */
  published: string;
  checked: string;
  readTime: number;
  intro: string[];
  disclosure: string;
  sections: GuideSection[];
  faq: FaqItem[];
  links: SourceLink[];
}

type Draft = Omit<BlogGuide, 'readTime' | 'path'>;

export const GUIDE_AUTHOR = 'PropFirmMarket team';

const LEGAL_SLUG = 'is-prop-firm-trading-legal-in-india';
const WHAT_SLUG = 'what-is-a-prop-firm';
const FUNDED_SLUG = 'funded-account-meaning';
const DRAWDOWN_SLUG = 'trailing-vs-static-drawdown';
const blogPath = (slug: string) => `/blog/${slug}`;

/** Old template posts and the guide that now covers each topic. The server answers them with a 301. */
export const REPLACED_POSTS: Record<string, string> = {
  'best-prop-firm-challenge-rules-for-indian-traders-2026': DRAWDOWN_SLUG,
  'how-to-choose-a-prop-firm-with-best-payout-structure': FUNDED_SLUG,
  'prop-firm-comparison-what-actually-matters-before-you-pay': WHAT_SLUG,
};

const DISCLOSURE =
  'PropFirmMarket lists prop firms, and FundedWealth, one of those firms, is run by the same team as PropFirmMarket. We have a commercial interest in this industry, so check the sources yourself.';

const RBI_FAQ: SourceLink = { label: 'RBI FAQ on forex transactions', href: 'https://www.rbi.org.in/scripts/FAQView.aspx?Id=146' };
const RBI_LIST: SourceLink = { label: 'RBI Alert List', href: RBI_ALERT_LIST_URL };
const GAMING_ACT: SourceLink = {
  label: 'Online Gaming Act, 2025 (copy of the Gazette text)',
  href: 'https://onelawstreet.com/wp-content/uploads/2025/09/The-Promotion-and-Regulation-of-Online-Gaming-Act-2025-32-of-2025-.pdf',
};
const GAMING_RULES: SourceLink = { label: 'Government note on the 2026 Rules', href: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2254606' };
const GAMING_CASE: SourceLink = {
  label: 'Supreme Court Observer case page',
  href: 'https://www.scobserver.in/cases/challenge-to-the-promotion-and-regulation-of-online-gaming-act-2025/',
};

const cell = (text: string): GuideCell => ({ text });
const inr = (n: number) => formatMoney(n, 'INR');

const rows = toRows().sort((a, b) => a.priceInr - b.priceInr || b.accountSizeUsd - a.accountSizeUsd);
const checkedFirmCount = new Set(rows.map((r) => r.program.firmId)).size;

const EXAMPLE_SIZE = 1000000;
/** The lowest two-step fee for a ₹10 lakh account, used as the worked example. */
const example = rows.find(
  (r) => r.program.stepType === '2step' && r.program.accountCurrency === 'INR' && r.size.accountSize === EXAMPLE_SIZE && r.program.maxLossPct && r.program.dailyLossPct && r.program.profitSplitPct,
)!;

function firmCell(firm: Firm): GuideCell {
  return { text: firm.name, href: getFirmPath(firm), ...(isOwnFirm(firm) ? { small: 'Our firm' } : {}) };
}

function named(row: ChallengeRow): string {
  const firm = rowFirm(row);
  return `${describeRow(row)}${firm && isOwnFirm(firm) ? ' (our own firm)' : ''}`;
}

function buildLegalGuide(): Draft {
  return {
    slug: LEGAL_SLUG,
    title: 'Is prop firm trading legal in India? What RBI, SEBI and the gaming law say',
    seoTitle: 'Is Prop Firm Trading Legal in India? (2026)',
    description: 'No Indian law names prop firm challenges. What the RBI, SEBI and the Online Gaming Act of 2025 say, with sources, and what is still unclear.',
    category: 'Guide',
    emoji: '⚖️',
    tags: ['India', 'RBI', 'SEBI'],
    published: '2026-12-13',
    checked: '2026-12-13',
    intro: [
      'There is no clear yes. We found no Indian law or licence that names prop firm challenges, and no regulator that has approved them. Three sets of rules can apply, depending on what you trade and how the firm works: forex rules from the RBI, securities rules from SEBI, and the online gaming law in force since 1 May 2026.',
      'This guide sets out what each one says and what it leaves open. It is general information, not legal advice. Ask a lawyer about your own case.',
    ],
    disclosure: DISCLOSURE,
    sections: [
      {
        id: 'summary',
        heading: 'The short version',
        table: {
          columns: ['Rules', 'When they matter', 'What they say', 'What is not settled'],
          rows: [
            [cell('RBI and FEMA'), cell('Forex, and paying a foreign firm'), cell('Residents may trade forex only with authorised persons, for permitted purposes'), cell('Whether a simulated forex account counts as a forex transaction')],
            [cell('SEBI'), cell('NIFTY, BANKNIFTY and Indian shares'), cell('Virtual trading and paper trading services based on listed share prices break securities law'), cell('SEBI did not name prop firms or funded accounts')],
            [cell('Online Gaming Act, 2025'), cell('Paying a fee in the hope of a cash reward'), cell('Online money games may not be offered, advertised or paid for through banks'), cell('Whether a trading challenge is an "online game" at all')],
          ],
        },
      },
      {
        id: 'rbi',
        heading: 'Forex prop firms: RBI and FEMA',
        paragraphs: [
          'The RBI says a resident may deal in forex only with an authorised person and only for purposes allowed under the Foreign Exchange Management Act (FEMA). Online trades must be on a platform the RBI has authorised, or on NSE, BSE or MSE. Breaking these rules can lead to penalties for the trader, not only the platform.',
          'It also says you may not send money abroad under the Liberalised Remittance Scheme as margin for online forex trading. A challenge fee is usually described as a service fee, not margin. We have not found an RBI statement on challenge fees either way.',
          `The RBI keeps an Alert List of unauthorised forex platforms, last updated on ${RBI_ALERT_LIST_DATE}. It includes FTMO, FundedNext and Smart Prop Trader. The RBI says the list is not complete, and that a name missing from it should not be taken as authorised.`,
        ],
        sources: [RBI_FAQ, RBI_LIST],
      },
      {
        id: 'sebi',
        heading: 'NIFTY and stock prop firms: SEBI',
        paragraphs: [
          'On 4 November 2024, SEBI warned the public about apps and websites that offer virtual trading, paper trading or fantasy games based on the share prices of listed companies. It said these activities violate the Securities Contracts (Regulation) Act, 1956 and the SEBI Act, 1992.',
          'The warning does not use the words "prop firm" or "funded account". But many Indian-market challenges are simulated trading on NSE or BSE prices, so the description is close. Do not assume your firm is outside it.',
          'SEBI also said what you lose. If there is a dispute, you cannot use its SCORES complaint system, the exchange grievance process or the SMART ODR dispute portal.',
        ],
        sources: [SEBI_SOURCE],
      },
      {
        id: 'gaming',
        heading: 'The new question: the Online Gaming Act',
        paragraphs: [
          'Parliament passed the Promotion and Regulation of Online Gaming Act in August 2025, and it took effect on 1 May 2026. It defines an online money game as an online game, of skill or chance, played by paying fees or other stakes in the expectation of winning money or other rewards.',
          'It bans offering such games, advertising them and processing payments for them. For a first offence, the maximum penalty for offering one is three years in prison, a fine of ₹1 crore, or both. For advertising, it is two years, ₹50 lakh, or both.',
          'Does a trading challenge count? You pay a fee, and you hope for a payout. But the Act covers games, and firms say they sell a skills evaluation. The Online Gaming Authority of India decides case by case, looking at fees, the expectation of winnings and how the business earns money. We have not found a decision about a prop firm.',
          'The Supreme Court is also hearing challenges to the Act itself. The case was still listed as pending when we checked.',
        ],
        sources: [GAMING_ACT, GAMING_RULES, GAMING_CASE],
      },
      {
        id: 'real-prop',
        heading: 'What is clearly allowed',
        items: [
          'Trading Indian shares, futures and options with your own money through a SEBI-registered broker.',
          'Trading the currency contracts offered on recognised Indian exchanges, within the RBI rules.',
          'Working as a trader employed by a registered broker or trading company that trades its own money. This is proprietary trading in the traditional sense, and you do not pay a fee to get the job.',
        ],
      },
      {
        id: 'before-you-pay',
        heading: 'If you still plan to buy a challenge',
        items: [
          'Search the RBI Alert List for both the firm\'s name and its website.',
          'Find the registered company name and address. If the site does not name a company, you may not know whom to complain about.',
          'Ask in writing whether the account is simulated, and where payouts come from.',
          'Pay only through a method that leaves a record, to an account in the company\'s name. Save the invoice and the rules page on the day you buy.',
          'Do not hide the purpose of a payment from your bank.',
          'Keep records of every fee and payout for your tax return, and ask a chartered accountant how to report them.',
          'Treat the fee as money you can afford to lose.',
        ],
      },
      {
        id: 'complain',
        heading: 'Where to complain',
        paragraphs: [
          'For unauthorised forex platforms, the RBI points to the National Cyber Crime Reporting Portal at cybercrime.gov.in, the Enforcement Directorate and the local police. SEBI\'s complaint system will not take a dispute with an unregistered virtual trading platform.',
        ],
        sources: [RBI_FAQ, { label: 'National Cyber Crime Reporting Portal', href: 'https://cybercrime.gov.in' }],
      },
    ],
    faq: [
      { q: 'Is prop firm trading banned in India?', a: 'We found no law that bans prop firms by name, and no regulator that has approved them. RBI forex rules, the SEBI warning on virtual trading and the Online Gaming Act may each apply, depending on the product.' },
      { q: 'Is FTMO legal in India?', a: `FTMO is on the RBI Alert List updated ${RBI_ALERT_LIST_DATE}. That list names entities not authorised to deal in forex or run a forex trading platform, and websites that appear to promote them. The RBI says residents who deal in forex with unauthorised persons can face penalties under FEMA.` },
      { q: 'Are prop firms registered with SEBI?', a: 'We have not found a SEBI registration category for selling trading challenges. If a firm says it is registered, ask for the number, look it up on the SEBI website and check what the registration covers. Being a registered company is not the same as being registered with SEBI.' },
      { q: 'Can I go to jail for buying a prop firm challenge?', a: 'We cannot answer that for your case. The prison terms in the Online Gaming Act are for offering or advertising money games, or processing payments for them. FEMA has its own penalties for unauthorised forex dealings. A lawyer can advise you.' },
      { q: 'Does it matter that the account is simulated?', a: 'It may, but it does not settle the question. Firms use it to argue that they are not brokers. The SEBI warning is about virtual and paper trading, so being simulated did not put those services outside the law.' },
    ],
    links: [
      { href: INDIA_PATH, label: 'Prop firms compared for Indian traders' },
      { href: blogPath(WHAT_SLUG), label: 'What is a prop firm?' },
      { href: STOCK_MARKET_PATH, label: 'The company behind each Indian-market firm' },
    ],
  };
}

function buildWhatGuide(): Draft {
  const p = example.program;
  return {
    slug: WHAT_SLUG,
    title: 'What is a prop firm? A plain guide for Indian traders',
    seoTitle: 'What Is a Prop Firm? Guide for Indian Traders',
    description: 'What a prop firm is, how online challenges differ from a real trading desk, how these firms earn money, and seven checks before you pay a fee in India.',
    category: 'Beginner',
    emoji: '🎓',
    tags: ['Beginners', 'India', 'Basics'],
    published: '2026-12-13',
    checked: '2026-12-13',
    intro: [
      'Prop firm is short for proprietary trading firm: a company that trades its own money instead of its customers\' money. Today most people use the term for something different. They mean a website where you pay a fee, pass a trading test called a challenge, and then get an account whose profits are shared with you.',
      'The two are not the same, and the difference matters before you pay.',
    ],
    disclosure: DISCLOSURE,
    sections: [
      {
        id: 'two-kinds',
        heading: 'Two very different things called a prop firm',
        table: {
          columns: ['', 'Traditional trading firm', 'Online challenge firm'],
          rows: [
            [cell('How you join'), cell('You are hired'), cell('You buy a challenge')],
            [cell('Who pays at the start'), cell('The firm pays you'), cell('You pay the firm a fee')],
            [cell('What you trade'), cell('The firm\'s money, in the real market'), cell('Usually a simulated account with live prices')],
            [cell('How you earn'), cell('Salary, a bonus, or both'), cell('A share of the profit shown on the account')],
            [cell('If you lose too much'), cell('You may lose the job'), cell('The account closes and the fee is normally gone')],
            [cell('Regulation in India'), cell('Brokers on the exchanges are registered with SEBI'), cell('No licence made for this business that we could find')],
          ],
        },
      },
      {
        id: 'steps',
        heading: 'How an online challenge works, with a real example',
        paragraphs: [
          `Take ${named(example)}. It is the lowest fee we have checked for a two-step ₹10 lakh account. It is an example, not a recommendation.`,
        ],
        items: [
          `You pay ${feeText(example)} and get a ${formatAccountSize(example.size.accountSize, 'INR')} evaluation account.`,
          `You must reach a profit target in each step: ${formatTargets(p)}.`,
          `You must stay inside the loss limits: ${p.dailyLossPct}% in a day and ${p.maxLossPct}% in total. Break one and the challenge is over.`,
          `If you pass, you get a funded account. Your share of the profit starts at ${p.profitSplitPct}%.`,
          'You ask for a payout when you meet the payout rules, such as a minimum profit or a number of trading days.',
        ],
      },
      {
        id: 'types',
        heading: 'One-step, two-step and instant accounts',
        items: [
          'Two-step: two profit targets, usually with looser loss limits.',
          'One-step: one target, usually with tighter loss limits.',
          'Instant: no challenge first. The fee is usually higher for the same size, and the loss limit often trails your profit, so it is easier to break than it looks.',
        ],
      },
      {
        id: 'money',
        heading: 'How do these firms make money?',
        paragraphs: [
          'Challenge fees are an obvious source of income, because every buyer pays before any payout is possible. Some firms say they also copy the trades of good traders into real markets. From outside, you usually cannot check how much comes from each.',
          'Be careful with pass rates and payout totals on a firm\'s website. Unless an independent auditor has checked them, they are the firm\'s own claims.',
        ],
      },
      {
        id: 'checks',
        heading: 'Seven checks before you pay',
        items: [
          'Company: does the site give a registered name and address, not just a brand?',
          'Legal risk: is the firm on the RBI Alert List, and does the SEBI warning on virtual trading fit its product?',
          'Loss limits: are they static or trailing, and do open losses count?',
          'Consistency rule: how much of your profit may come from one day?',
          'First payout: how many days must pass, and how much profit must you leave in the account?',
          'Fee: do you get it back, and with which payout?',
          'Market: can you trade what you know, such as option selling or overnight positions?',
        ],
        sources: [RBI_LIST, SEBI_SOURCE],
      },
    ],
    faq: [
      { q: 'What is the full form of prop firm?', a: 'Proprietary trading firm. Proprietary means the firm trades its own money, not money that belongs to clients.' },
      { q: 'Is the money in a funded account real?', a: 'Often not. Many firms say funded accounts are simulated and that payouts come from the company. Ask the firm in writing, and read its terms.' },
      { q: 'Do I have to repay losses?', a: 'With online challenges, you normally lose the account and the fee, not more. Check the firm\'s terms, because the contract decides, not the advert.' },
      { q: 'How much does a prop firm challenge cost in India?', a: `The lowest fee we have checked is ${named(rows[0])}. We compare fees from ${checkedFirmCount} firms, including some that charge in dollars or euros.` },
      { q: 'Is a prop firm good for a beginner?', a: 'Usually not as a first step. A challenge tests skills you already have, under strict loss limits. Practise first, and keep a record that shows you can stay inside those limits for months.' },
    ],
    links: [
      { href: blogPath(FUNDED_SLUG), label: 'What a funded account means in rupees' },
      { href: blogPath(LEGAL_SLUG), label: 'Is prop firm trading legal in India?' },
      { href: CHEAPEST_PATH, label: 'Cheapest prop firms by account size' },
    ],
  };
}

function buildFundedGuide(): Draft {
  const p = example.program;
  const fee = example.priceInr;
  const maxLoss = (EXAMPLE_SIZE * p.maxLossPct!) / 100;
  const dayLoss = (EXAMPLE_SIZE * p.dailyLossPct!) / 100;
  const bigRisk = EXAMPLE_SIZE / 100;
  const smallRisk = EXAMPLE_SIZE / 400;
  const split = p.profitSplitPct! / 100;
  const payoutRow = (profit: number) => [
    cell(inr(profit)),
    cell(`${(profit / EXAMPLE_SIZE) * 100}%`),
    cell(inr(profit * split)),
    cell(inr(profit * split - fee)),
  ];
  const feeBack = p.refundableFee ? `This firm says it returns the fee ${p.refundTiming ?? 'with the first payout'}.` : 'This firm does not return the fee.';
  return {
    slug: FUNDED_SLUG,
    title: 'Funded account meaning: what a ₹10 lakh account really gives you',
    seoTitle: 'Funded Account Meaning, With a ₹10 Lakh Example',
    description: 'A funded account is a trading account from a prop firm, with strict loss limits and a profit share. See what ₹10 lakh really means in rupees.',
    category: 'Beginner',
    emoji: '💰',
    tags: ['Funded account', 'Beginners', 'Payouts'],
    published: '2026-12-13',
    checked: '2026-12-13',
    intro: [
      'A funded account is a trading account that a prop firm gives you, usually after you pass a paid test. You trade under its rules and receive a share of the profit. The money is not yours, and at many firms the account is simulated.',
      'The number on the account is not the amount you can use. What counts is the loss limit, because the account closes when you reach it.',
    ],
    disclosure: DISCLOSURE,
    sections: [
      {
        id: 'real-size',
        heading: 'What ₹10 lakh means in practice',
        paragraphs: [`Here is a real example: ${named(example)}. We chose it because it is the lowest two-step fee we have checked at this size.`],
        table: {
          columns: ['On the account', 'In rupees'],
          rows: [
            [cell('Headline size'), cell(inr(EXAMPLE_SIZE))],
            [cell(`Maximum loss (${p.maxLossPct}%)`), cell(inr(maxLoss))],
            [cell(`Daily loss (${p.dailyLossPct}%)`), cell(inr(dayLoss))],
            [cell('What you pay'), cell(inr(fee))],
          ],
          note: `Fee and rules checked ${formatVerified(p.verifiedAt)}. The daily limit is shown for the first day. This firm counts it as a percentage ${p.dailyLossBasis ?? 'of the starting balance'}.`,
        },
      },
      {
        id: 'risk',
        heading: 'Plan your risk from the loss limit',
        paragraphs: [
          `Think of this as a ${inr(maxLoss)} risk budget, not a ${inr(EXAMPLE_SIZE)} account. If you risk 1% of the headline size on each trade, that is ${inr(bigRisk)}, and ${Math.ceil(maxLoss / bigRisk)} losing trades in a row end the account. Risk ${inr(smallRisk)} a trade and it takes ${Math.ceil(maxLoss / smallRisk)}.`,
          'In NIFTY options, take a lot of 65 units. If you buy at ₹120 and put your stop at ₹100, one lot risks ₹1,300, before charges and slippage. NSE changes lot sizes, so check the current one.',
        ],
      },
      {
        id: 'payout',
        heading: 'What you would receive',
        paragraphs: [`The profit split on this account starts at ${p.profitSplitPct}%. The last column takes off the fee you paid. ${feeBack}`],
        table: {
          columns: ['Profit on the account', 'Gain', 'Your share', 'Left after the fee'],
          rows: [20000, 50000, 100000].map(payoutRow),
          note: 'These are sums, not a forecast. Tax, payment charges and failed attempts would reduce the amount, and you may never reach a payout.',
        },
      },
      {
        id: 'rules',
        heading: 'Why a profit does not always mean a payout',
        items: [
          'Waiting time: many firms let you ask for the first payout only after 14 days or more.',
          'Consistency rule: if too much of your profit came from one day, you must keep trading until it evens out.',
          'Buffer: some instant accounts keep the first 3% of profit in the account.',
          'Minimum amount: a small profit may be below the lowest payout allowed.',
          'KYC: the name on your bank account or UPI ID must match your documents.',
        ],
      },
      {
        id: 'own-money',
        heading: 'Funded account or your own money?',
        paragraphs: [
          'With your own money at a registered broker, you keep all the profit after tax and charges. You can also use SEBI\'s complaint system, and nobody closes your account after a bad day. But every loss is yours.',
          'With a funded account, your loss is normally limited to the fee. In return, you share the profit, follow strict rules and depend on the firm to pay. Its legal position in India is also unsettled.',
        ],
        sources: [SEBI_SOURCE],
      },
    ],
    faq: [
      { q: 'What does funded account mean in trading?', a: 'It is an account a prop firm provides after you pass its test or pay for instant access. You trade within its loss limits and get a share of the profit, often 70% to 90%.' },
      { q: 'Can I withdraw the ₹10 lakh?', a: 'No. The balance is not yours, and it may not be real money. You can only ask for your share of the profit, once you meet the payout rules.' },
      { q: 'What happens if I lose money in a funded account?', a: 'If you stay inside the limits, you keep trading. If you cross the maximum loss, the account is closed. Crossing the daily limit usually closes it too, although a few firms only stop you for the day. You normally lose the fee, not the loss shown on the account.' },
      { q: 'Can I get a funded account for free?', a: 'Firms sometimes run free contests or trials, but the usual route is a paid challenge. Be careful with anyone who offers a free funded account and then asks for a deposit, a password or an OTP.' },
    ],
    links: [
      { href: blogPath(DRAWDOWN_SLUG), label: 'Trailing and static drawdown explained' },
      { href: INSTANT_PATH, label: 'Instant funding accounts compared' },
      { href: INDIA_PATH, label: 'Prop firms compared for Indian traders' },
    ],
  };
}

/** A firm's programs with one kind of maximum loss. Account size ranges are dropped from the names. */
function programsByType(firmId: number, type: MaxLossType | null): string {
  const names = rows
    .filter((r) => r.program.firmId === firmId && r.program.maxLossType === type && r.program.maxLossPct !== null)
    .map((r) => r.program.program.replace(/ \([$₹][^)]*\)/, ''));
  return [...new Set(names)].join(', ') || '–';
}

function buildDrawdownGuide(): Draft {
  const start = EXAMPLE_SIZE;
  const limit = 60000;
  const high = 1050000;
  const close = 1020000;
  const low = 980000;
  const floors = { static: start - limit, eod: close - limit, intraday: high - limit };
  const result = (floor: number) => (low > floor ? `Still open, with ${inr(low - floor)} left` : 'Account closed');
  return {
    slug: DRAWDOWN_SLUG,
    title: 'Trailing vs static drawdown: the rule that closes funded accounts',
    seoTitle: 'Trailing vs Static Drawdown, With ₹ Examples',
    description: 'Static drawdown stays put. Trailing drawdown follows your profit up. See the same two days of NIFTY trading under each rule, and which firms use which.',
    category: 'Strategy',
    emoji: '📉',
    tags: ['Drawdown', 'Rules', 'NIFTY'],
    published: '2026-12-13',
    checked: '2026-12-13',
    intro: [
      'Drawdown is how far your account may fall before the firm closes it. With a static limit, the floor never moves. With a trailing limit, the floor rises when your account makes a new high, and it does not come back down.',
      'So two accounts that both say "6% maximum loss" can be very different. On the trailing one, you can break the rule with a small loss, or even while you are in profit.',
    ],
    disclosure: 'FundedWealth is run by the same team as PropFirmMarket. It is listed on the same facts as every other firm here.',
    sections: [
      {
        id: 'types',
        heading: 'The three types',
        items: [
          'Static: the floor is set from your starting balance and stays there. This is the easiest to plan around.',
          'Trailing at end of day: the floor moves up once a day, based on your closing balance. Profit you gave back during the day does not raise it.',
          'Trailing intraday: the floor moves up with your highest point at any moment, usually including profit on open trades. This is the hardest to manage.',
        ],
      },
      {
        id: 'example',
        heading: 'The same two days under each rule',
        paragraphs: [
          `Say you have a ${inr(start)} account with a ${inr(limit)} (6%) maximum loss.`,
          `Day 1: your NIFTY calls run well and the account touches ${inr(high)}. You do not book the profit, the market turns, and you close the day at ${inr(close)}.`,
          `Day 2: a bad morning takes the account down to ${inr(low)}.`,
        ],
        table: {
          columns: ['Rule', 'Floor after day 1', 'At the day 2 low'],
          rows: [
            [cell('Static'), cell(inr(floors.static)), cell(result(floors.static))],
            [cell('Trailing at end of day'), cell(inr(floors.eod)), cell(result(floors.eod))],
            [cell('Trailing intraday'), cell(inr(floors.intraday)), cell(result(floors.intraday))],
          ],
          note: `The day 2 low is only ${inr(start - low)} below the starting balance, yet the intraday rule has already closed the account. This example ignores the daily loss limit, which also applies.`,
        },
      },
      {
        id: 'options',
        heading: 'Why it matters more for option buyers',
        paragraphs: [
          'Option prices move fast. A trade can be ₹30,000 up at 11 am and flat by 2 pm. Under an intraday trailing rule that counts open profit, that unbooked ₹30,000 has already raised your floor. The flat trade has used up half of a ₹60,000 limit.',
          'Booking part of the profit early helps your balance, but it does not undo the rise in the floor. Smaller positions help more.',
        ],
      },
      {
        id: 'firms',
        heading: 'Which accounts use which rule',
        paragraphs: ['From the rules we read on each firm\'s own website. A dash means we found no account of that type at the firm.'],
        table: {
          columns: ['Firm', 'Static', 'Trailing at end of day', 'Trailing intraday', 'Type not stated'],
          rows: firms
            .filter((f) => rows.some((r) => r.program.firmId === f.id))
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((f) => [
              firmCell(f),
              cell(programsByType(f.id, 'static')),
              cell(programsByType(f.id, 'eod_trailing')),
              cell(programsByType(f.id, 'trailing')),
              cell(programsByType(f.id, null)),
            ]),
          note: 'Rules change. Open the firm\'s page for the limits, account sizes and the date we last checked each one.',
        },
      },
      {
        id: 'daily',
        heading: 'Do not forget the daily loss limit',
        paragraphs: [
          'Most accounts also have a daily limit. Firms work it out in different ways: from the starting balance, from the balance at the start of the day, or from the higher of balance and equity.',
          `The difference is real money. On a ${inr(start)} account that has grown to ${inr(1100000)}, a 3% daily limit is ${inr(30000)} if it uses the starting balance and ${inr(33000)} if it uses the day's opening balance.`,
        ],
      },
      {
        id: 'questions',
        heading: 'Five questions to ask before you buy',
        items: [
          'Is the maximum loss static or trailing?',
          'If it trails, does it follow the closing balance or the highest point of the day?',
          'Does profit on open trades count?',
          'Does the floor stop rising at some point, for example once it reaches the starting balance?',
          'Does the floor drop, rise or reset after a payout?',
        ],
      },
    ],
    faq: [
      { q: 'Is trailing drawdown bad?', a: 'It is harder, not always bad. You have less room after a good run. If the fee is lower or there is no challenge, some traders accept it. Compare it with a static account at the same price.' },
      { q: 'Can I break a trailing drawdown while in profit?', a: `Yes. If a ${inr(start)} account touches ${inr(1080000)} with a ${inr(limit)} intraday trailing limit, the floor is ${inr(1020000)}. Falling to that level closes the account, although you are still ${inr(20000)} above the start. Some firms stop the floor from rising past the starting balance, and then this cannot happen.` },
      { q: 'What does EOD drawdown mean?', a: 'EOD means end of day. The floor is updated once, from the balance at the close, so a high during the day does not raise it. Ask whether the firm can still close your account during the day if you touch the floor.' },
      { q: 'What is the difference between drawdown and daily loss?', a: 'Maximum drawdown limits your total fall over the life of the account. Daily loss limits your fall in a single day. You must stay inside both.' },
    ],
    links: [
      { href: INSTANT_PATH, label: 'Instant accounts and their loss limits' },
      { href: blogPath(FUNDED_SLUG), label: 'What a funded account means in rupees' },
      { href: '/challenges#sizes', label: 'Filter every challenge we have checked' },
    ],
  };
}

/** Minutes to read at 200 words a minute, tables included. */
function readTime(guide: Draft): number {
  const text = [
    ...guide.intro,
    ...guide.sections.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.items ?? []), ...(s.table?.rows.flat().map((c) => c.text) ?? []), s.table?.note ?? '']),
    ...guide.faq.flatMap((f) => [f.q, f.a]),
  ].join(' ');
  return Math.max(1, Math.round(text.split(/\s+/).length / 200));
}

/** In display order. */
export const blogGuides: BlogGuide[] = [buildLegalGuide(), buildWhatGuide(), buildFundedGuide(), buildDrawdownGuide()].map((g) => ({
  ...g,
  path: blogPath(g.slug),
  readTime: readTime(g),
}));

export function getBlogGuide(slug: string): BlogGuide | undefined {
  return blogGuides.find((g) => g.slug === slug);
}

const SITE = 'https://propfirmmarket.in';

/** Article markup, shared by the page and the prerendered HTML. */
export function guideArticleJsonLd(guide: BlogGuide): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    datePublished: guide.published,
    dateModified: guide.checked,
    author: { '@type': 'Organization', name: GUIDE_AUTHOR, url: `${SITE}/about` },
    publisher: { '@type': 'Organization', name: 'PropFirmMarket', url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/favicon.png` } },
    mainEntityOfPage: SITE + guide.path,
    articleSection: guide.category,
    keywords: guide.tags.join(', '),
    inLanguage: 'en-IN',
    citation: [...new Set(guide.sections.flatMap((s) => s.sources?.map((l) => l.href) ?? []))],
  };
}

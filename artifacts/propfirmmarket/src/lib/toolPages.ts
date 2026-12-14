/**
 * Text around the three free tools. The tools run in React. This content is also prerendered, with
 * tables computed by the same functions, so the pages are useful without JavaScript.
 */
import { firms } from '../data/firms';
import { formatAccountSize, formatMoney, formatVerified, toRows, type ChallengeRow } from './challengeData';
import { describeRow, feeText, rowFirm, tieText } from './cheapestPage';
import { getFirmPath } from './firmService';
import { STOCK_MARKET_PATH, UPI_PATH, type GuideCell, type GuidePage } from './guidePages';
import { INDIA_PATH } from './indiaPage';
import { RBI_ALERT_LIST_FIRM_IDS } from './rbiAlert';
import {
  FOREX_PAIRS,
  INDEX_LOTS,
  LOT_SIZES_CHECKED,
  drawdown,
  findAccounts,
  forexLots,
  indexLots,
  isTrailing,
  lossesToReach,
  type FinderNeeds,
} from './tradeTools';

export const POSITION_PATH = '/position-size-calculator';
export const DRAWDOWN_PATH = '/drawdown-calculator';
export const FINDER_PATH = '/prop-firm-finder';

export interface ToolPage extends GuidePage {
  tool: 'position' | 'drawdown' | 'finder';
}

const cell = (text: string): GuideCell => ({ text });
const inr = (n: number) => formatMoney(n, 'INR');
const ACCOUNT = 1000000;

const TOOL_LINKS = [
  { label: 'Prop firm finder', href: FINDER_PATH },
  { label: 'Position size calculator', href: POSITION_PATH },
  { label: 'Drawdown calculator', href: DRAWDOWN_PATH },
];
const otherTools = (path: string) => TOOL_LINKS.filter((l) => l.href !== path);
const DRAWDOWN_GUIDE = { label: 'Trailing and static drawdown explained', href: '/blog/trailing-vs-static-drawdown' };

// ---------------------------------------------------------------------------
// Position size calculator
// ---------------------------------------------------------------------------
function buildPositionPage(): ToolPage {
  const [nifty, bankNifty] = INDEX_LOTS;
  const checked = formatVerified(LOT_SIZES_CHECKED);
  const example = indexLots({ account: ACCOUNT, riskPct: 1, stopPoints: 30, lotSize: nifty.lot })!;
  const fx = forexLots({ account: 10000, riskPct: 1, entry: 1.1, stop: 1.098, pair: FOREX_PAIRS[0] })!;
  const lotsText = (n: number) => (n === 0 ? 'None' : `${n} lot${n === 1 ? '' : 's'}`);
  return {
    tool: 'position',
    path: POSITION_PATH,
    label: 'Position size calculator',
    eyebrow: 'FREE TOOL · NIFTY · BANK NIFTY · FOREX',
    title: 'Position Size & Lot Size Calculator: NIFTY, BANK NIFTY, Forex',
    description: 'Free lot size calculator for NIFTY, BANK NIFTY, SENSEX, forex and gold. Enter your account, risk and stop-loss to see how many lots to trade.',
    h1: 'Position size and lot size calculator',
    intro: [
      'Enter your account size, the share of it you are willing to lose, and your stop-loss. The calculator shows how many lots fit, always rounded down.',
      `Example: with a ₹10 lakh account, 1% risk and a 30-point stop on NIFTY, you can trade ${example.lots} lots (${example.units} units). If the stop is hit, you lose ${inr(example.actualRisk)}.`,
    ],
    sections: [
      {
        id: 'lot-sizes',
        heading: 'Index lot sizes in India',
        table: {
          columns: ['Index', 'Units in one lot', 'Loss per lot for each 10 points'],
          rows: INDEX_LOTS.map((m) => [cell(m.label), cell(String(m.lot)), cell(inr(m.lot * 10))]),
          note: `Checked ${checked}. SENSEX has two lot sizes at the moment, so check the expiry of your contract. Exchanges revise lot sizes from time to time.`,
        },
        sources: [
          { label: 'NSE lot size file', href: 'https://nsearchives.nseindia.com/content/fo/fo_mktlots.csv' },
          { label: 'SENSEX change, explained by Navia', href: 'https://navia.co.in/blog/option-lot-size-by-index-nifty-65-bank-nifty-30-sensex-20-to-25/' },
        ],
      },
      {
        id: 'ten-lakh',
        heading: 'Lots for a ₹10 lakh account at 1% risk',
        paragraphs: ['The most you can trade without losing more than ₹10,000 if your stop is hit. Points are points of the price you trade: the premium for options, the futures price for futures.'],
        table: {
          columns: ['Index', '20-point stop', '50-point stop', '100-point stop'],
          rows: INDEX_LOTS.map((m) => [
            cell(m.label),
            ...[20, 50, 100].map((stopPoints) => cell(lotsText(indexLots({ account: ACCOUNT, riskPct: 1, stopPoints, lotSize: m.lot })!.lots))),
          ]),
          note: '"None" means even one lot would lose more than ₹10,000. Margin, premium cost, brokerage and taxes are not included.',
        },
      },
      {
        id: 'formula',
        heading: 'The formula',
        items: [
          'Money at risk = account size × risk %.',
          'Loss per lot = stop-loss in points × units in one lot.',
          'Lots = money at risk ÷ loss per lot, rounded down.',
          `Forex example: a $10,000 account at 1% risk can lose $100. A 20-pip stop on EUR/USD costs $200 for one standard lot, so the size is ${fx.lots.toFixed(2)} lots.`,
        ],
      },
      {
        id: 'prop-firm',
        heading: 'Using it for a prop firm account',
        items: [
          'Work from the loss limit, not the account size. A ₹10 lakh account with a 5% maximum loss gives you ₹50,000 to work with.',
          'Keep several losses between you and the daily limit. At 1% risk, a 3% daily limit is reached after three full losses.',
          'Some firms cap the loss on a single trade or position. Check the rule at your firm before you use a larger size.',
          'A stop-loss does not guarantee your exit price. Gaps and fast markets can make the loss bigger than the figure shown.',
        ],
      },
    ],
    faqHeading: 'Position size questions',
    faq: [
      { q: 'What is the NIFTY lot size now?', a: `One NIFTY 50 lot is ${nifty.lot} units, and one BANK NIFTY lot is ${bankNifty.lot} units. We checked this against the NSE lot size file on ${checked}.` },
      { q: 'What is the SENSEX lot size?', a: 'It is 20 for contracts expiring up to December 2026 and 25 for contracts expiring from January 2027.' },
      { q: 'How much should I risk per trade on a prop firm account?', a: 'There is no single right number. Divide the daily loss limit by your risk per trade to see how many full losses in a row would break the account. If the answer is one or two, the size is hard to survive.' },
      { q: 'Why does the calculator round down?', a: 'Rounding up would make you lose more than the amount you chose. If the answer is zero lots, the trade is too big for your account with that stop.' },
      { q: 'Does it work for option buying?', a: 'Yes. Enter the premium you pay and the premium at which you would exit. It also checks that the account can pay for the premium.' },
    ],
    links: [...otherTools(POSITION_PATH), DRAWDOWN_GUIDE, { label: 'Prop firms for the Indian stock market', href: STOCK_MARKET_PATH }],
  };
}

// ---------------------------------------------------------------------------
// Drawdown calculator
// ---------------------------------------------------------------------------
/** One ₹10 lakh account per firm: the lowest-priced two-step, else the lowest-priced other type. */
function tenLakhRows(): ChallengeRow[] {
  const isTwoStep = (r: ChallengeRow) => Number(r.program.stepType === '2step');
  const rows = toRows()
    .filter((r) => r.program.accountCurrency === 'INR' && r.size.accountSize === ACCOUNT && r.program.maxLossPct !== null && r.program.dailyLossPct !== null)
    .sort((a, b) => isTwoStep(b) - isTwoStep(a) || a.priceInr - b.priceInr);
  return rows
    .filter((r, i) => rows.findIndex((o) => o.program.firmId === r.program.firmId) === i)
    .sort((a, b) => rowFirm(a)!.name.localeCompare(rowFirm(b)!.name));
}

function buildDrawdownPage(): ToolPage {
  const trailing = toRows().find((r) => r.program.id === 'niftyprop-instant' && r.size.accountSize === ACCOUNT)!;
  const firmCount = new Set(toRows().map((r) => r.program.firmId)).size;
  return {
    tool: 'drawdown',
    path: DRAWDOWN_PATH,
    label: 'Drawdown calculator',
    eyebrow: 'FREE TOOL · REAL FIRM RULES',
    title: 'Prop Firm Drawdown Calculator With Real Firm Rules',
    description: "Pick your prop firm and account to see today's daily loss limit, your maximum loss level and how much room is left, in rupees or dollars.",
    h1: 'Prop firm drawdown calculator',
    intro: [
      `Pick your firm and account, then enter your balance. The calculator shows the level that would break each loss limit and how much room you have left. It uses the rules we checked for ${firmCount} firms.`,
      'There are two limits to watch: the daily loss, which resets every day, and the maximum loss, which does not. Whichever level is higher is the one you would hit first.',
    ],
    sections: [
      {
        id: 'ten-lakh-limits',
        heading: 'Loss limits on a new ₹10 lakh account',
        table: {
          columns: ['Firm', 'Daily loss', 'Maximum loss', 'Losses to the daily limit'],
          rows: tenLakhRows().map((r) => {
            const d = drawdown({ program: r.program, accountSize: ACCOUNT, dayStart: ACCOUNT, peak: ACCOUNT, current: ACCOUNT })!;
            const firm = rowFirm(r)!;
            return [
              { text: firm.name, href: getFirmPath(firm), small: r.program.program },
              cell(inr(d.dailyAmount!)),
              { text: inr(d.maxAmount!), ...(isTrailing(r.program) ? { small: 'Trailing' } : {}) },
              cell(String(lossesToReach(d.dailyAmount!, ACCOUNT * 0.01))),
            ];
          }),
          note: 'The last column counts full losses in a row at 1% risk each. Each row is the lowest-priced two-step account at the firm, or another type if it sells no two-step at this size. Limits can tighten once you are funded.',
        },
      },
      {
        id: 'trailing-example',
        heading: 'How a trailing limit follows you',
        paragraphs: [`${rowFirm(trailing)!.name}'s ₹10 lakh ${trailing.program.program} account has a ${trailing.program.maxLossPct}% trailing limit. The level rises with your account's high point and stops at the starting balance.`],
        table: {
          columns: ['High point so far', 'Account fails at'],
          rows: [1000000, 1020000, 1040000, 1060000].map((peak) => {
            const d = drawdown({ program: trailing.program, accountSize: ACCOUNT, dayStart: peak, peak, current: peak })!;
            return [cell(inr(peak)), { text: inr(d.maxLevel!), ...(d.locked ? { small: 'Stops here' } : {}) }];
          }),
        },
      },
      {
        id: 'inputs',
        heading: 'What to enter',
        items: [
          "Balance at the start of today: take it from your dashboard when the firm's trading day begins. If the firm uses the higher of balance and equity, enter the higher one.",
          'High point so far: needed only for trailing limits. For an end-of-day limit, use the highest closing balance. For an intraday limit, use the highest equity, including open profit, unless the firm says otherwise.',
          'Equity now: your balance plus or minus open trades.',
        ],
      },
      {
        id: 'limits',
        heading: 'Where the calculator is careful',
        items: [
          'If a firm does not say which balance its daily percentage applies to, we use the smaller one, so the limit shown is on the safe side. The result tells you when this happens.',
          'If a firm does not say whether its maximum loss is static or trailing, we show the static level and warn you.',
          "The firm's own dashboard is the final word. Use this tool to plan, and do not trade up to the last rupee.",
        ],
      },
    ],
    faqHeading: 'Drawdown questions',
    faq: [
      { q: 'How is daily drawdown calculated?', a: "The firm takes a percentage of the starting balance, or of the balance when the day began, and subtracts it from that day's opening figure. If your account falls to that level, you break the rule." },
      { q: 'Does an open loss count towards drawdown?', a: 'At many firms, yes. They look at equity, which includes open trades. You can then break a limit even if the trade later recovers.' },
      { q: 'What happens if I hit the maximum loss?', a: 'The account is closed and the fee is normally lost. Some firms sell a reset at a lower price, so check the terms.' },
      { q: 'Is a trailing drawdown harder than a static one?', a: 'Yes, in most cases. A trailing limit rises as you make profit, so giving back gains can close the account. A static limit stays at the same level.' },
    ],
    links: [...otherTools(DRAWDOWN_PATH), DRAWDOWN_GUIDE, { label: 'Filter every challenge we have checked', href: '/challenges#sizes' }],
  };
}

// ---------------------------------------------------------------------------
// Finder
// ---------------------------------------------------------------------------
function buildFinderPage(): ToolPage {
  const needs: Array<[string, FinderNeeds]> = [
    ['Buy index options', { market: 'options' }],
    ['Sell index options', { market: 'options', sellOptions: true }],
    ['Trade index futures', { market: 'futures' }],
    ['Trade Indian stocks', { market: 'stocks' }],
    ['Hold options overnight', { market: 'options', overnight: true }],
    ['Skip the challenge', { market: 'options', start: 'instant' }],
    ['Get a ₹10 lakh account', { market: 'options', minSize: ACCOUNT, maxSize: ACCOUNT }],
    ['Trade forex or CFDs', { market: 'forex' }],
  ];
  const clearFits = (need: FinderNeeds) => findAccounts(need).filter((m) => m.checks.length === 0);
  const firmNames = (need: FinderNeeds) => [...new Set(clearFits(need).map((m) => rowFirm(m.row)!.name))].sort((a, b) => a.localeCompare(b));
  const total = toRows().length;
  const buyers = clearFits({ market: 'options' }).map((m) => m.row);
  /** Other firms with the same size at the same lowest fee. */
  const tied = (need: FinderNeeds) => {
    const [first, ...rest] = clearFits(need).map((m) => m.row);
    const same = rest.filter((r) => r.priceInr === first.priceInr && r.accountSizeUsd === first.accountSizeUsd && r.program.firmId !== first.program.firmId);
    return [...new Set(same.map((r) => rowFirm(r)!.name))];
  };
  const skipped = firms.filter((f) => RBI_ALERT_LIST_FIRM_IDS.includes(f.id)).map((f) => f.name).join(' and ');
  return {
    tool: 'finder',
    path: FINDER_PATH,
    label: 'Prop firm finder',
    eyebrow: 'FREE TOOL · NO SIGN-UP',
    title: 'Prop Firm Finder: Which Prop Firm Suits You in India?',
    description: `Answer a few questions on what you trade, your budget and account size. See which of ${total} checked prop firm accounts fit, lowest fee first.`,
    h1: 'Which prop firm suits you?',
    intro: [
      `Choose what you trade, how you trade it and your budget. The finder searches ${total} account sizes we have checked and shows the ones that fit, lowest fee first.`,
      `If you only want to buy index options, the lowest fee is ${describeRow(buyers[0])}.${tieText(buyers[0], buyers)}`,
    ],
    sections: [
      {
        id: 'quick-answers',
        heading: 'Quick answers: the lowest fee for each need',
        table: {
          columns: ['You want to', 'Lowest fee that fits', 'Firms that fit'],
          rows: needs.map(([label, need]) => {
            const { row } = clearFits(need)[0];
            const firm = rowFirm(row)!;
            const same = tied(need);
            return [
              cell(label),
              { text: firm.name, href: getFirmPath(firm), small: `${feeText(row)} for ${formatAccountSize(row.size.accountSize, row.program.accountCurrency)}${same.length ? `. Same at ${same.join(' and ')}` : ''}` },
              cell(String(firmNames(need).length)),
            ];
          }),
          note: 'List prices before sales and codes. Only accounts whose published rules clearly allow it are counted.',
        },
      },
      {
        id: 'how',
        heading: 'How the finder works',
        items: [
          "It removes accounts that break one of your needs, using each firm's published rules.",
          'Accounts that clearly fit come first, then those with a point to confirm. Within each group, the lowest fee is first. Nothing else changes the order.',
          `${skipped} are left out, because the RBI names them on its Alert List. You can still read their profiles.`,
          'It matches rules and price. It cannot judge whether you will pass, or whether a firm will pay out.',
        ],
      },
      {
        id: 'before',
        heading: 'Before you pay',
        items: [
          "Read the rules page on the firm's own website, because rules and prices change.",
          'Check the company name, address and refund policy.',
          'Start with a small account. Move up after your first payout reaches your bank.',
          'Read what the RBI, SEBI and the Online Gaming Act say about this business in India.',
        ],
      },
    ],
    faqHeading: 'Questions about choosing a prop firm',
    faq: [
      { q: 'Which prop firm is best for beginners in India?', a: 'Look for a low fee, a static loss limit and simple payout rules. A small two-step account usually costs least and gives the most room. Choose "A challenge" and a low budget in the finder to see them.' },
      { q: 'Which prop firms allow option selling?', a: `Firms whose published rules clearly allow it: ${firmNames({ market: 'options', sellOptions: true }).join(', ')}. Some allow it only on larger accounts, so use the finder with your size.` },
      { q: 'What decides the order of the results?', a: 'Only your answers and the list price. Accounts that clearly fit come before those with a point to confirm.' },
      { q: 'Is this financial advice?', a: 'No. It is a filter over published rules and prices. The decision, and the risk of losing the fee, are yours.' },
    ],
    links: [
      ...otherTools(FINDER_PATH),
      { label: 'Is prop firm trading legal in India?', href: '/blog/is-prop-firm-trading-legal-in-india' },
      { label: 'Best prop firms in India', href: INDIA_PATH },
      { label: 'Prop firms that accept UPI', href: UPI_PATH },
    ],
  };
}

export const toolPages: ToolPage[] = [buildFinderPage(), buildPositionPage(), buildDrawdownPage()];

export const getToolPage = (path: string): ToolPage | undefined => toolPages.find((p) => p.path === path);

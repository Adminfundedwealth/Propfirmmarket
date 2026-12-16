/**
 * Futures prop firm accounts, read on each firm's own website.
 *
 * Futures firms differ from forex challenges: many bill monthly, most charge an activation fee
 * after you pass, and their limits are in dollars that change with account size. So they are kept
 * apart from the forex records and never mixed into one-time fee rankings.
 */

export type FuturesBilling = 'monthly' | 'one-time';
export type FuturesDrawdown = 'eod_trailing' | 'intraday_trailing' | 'static';

export interface FuturesSize {
  /** Starting balance in USD. */
  accountSize: number;
  /** Listed fee in USD before discount codes: per month for monthly billing. */
  fee: number;
  profitTarget: number;
  /** Maximum loss in dollars below the starting (or trailing) balance. */
  maxLoss: number;
  /** null: no daily limit, or an optional one (see dailyLossNote). */
  dailyLoss: number | null;
  maxContracts: string;
}

export interface FuturesProgram {
  id: string;
  firmId: number;
  program: string;
  billing: FuturesBilling;
  /** One-time fee to start the funded account after passing. null: not confirmed. 0: none. */
  activationFee: number | null;
  drawdown: FuturesDrawdown;
  sizes: FuturesSize[];
  dailyLossNote?: string;
  minDays: number | null;
  /** Rule during the evaluation, as the firm words it. null: none. */
  evalConsistency: string | null;
  split: string;
  payoutRule: string;
  platforms: string[];
  availableInIndia: boolean | null;
  notes?: string[];
  sourceUrl: string;
  verifiedAt: string;
}

const CHECKED = '2026-12-16';
const K = 1000;

const TOPSTEP_SIZES = (fees: [number, number, number]): FuturesSize[] => [
  { accountSize: 50 * K, fee: fees[0], profitTarget: 3000, maxLoss: 2000, dailyLoss: null, maxContracts: '5 mini / 50 micro' },
  { accountSize: 100 * K, fee: fees[1], profitTarget: 6000, maxLoss: 3000, dailyLoss: null, maxContracts: '10 mini / 100 micro' },
  { accountSize: 150 * K, fee: fees[2], profitTarget: 9000, maxLoss: 4500, dailyLoss: null, maxContracts: '15 mini / 150 micro' },
];

const TOPSTEP_BASE = {
  firmId: 6,
  billing: 'monthly' as const,
  drawdown: 'eod_trailing' as const,
  dailyLossNote: 'Optional: $1,000 / $2,000 / $3,000 by size, chosen at checkout',
  minDays: 2,
  evalConsistency: 'Best day under 55% of the profit target',
  split: '90%',
  payoutRule: 'After 5 winning days of $150 or more (Standard), or 3 trading days with a 40% consistency limit; up to 50% of the balance per payout',
  platforms: ['TopstepX'],
  availableInIndia: true,
  sourceUrl: 'https://help.topstep.com/en/articles/14289835-topstep-pricing-and-payment-questions',
  verifiedAt: CHECKED,
};

const TOPSTEP_NOTES = [
  'Billed every 30 days until you pass or cancel. There is no time limit to pass.',
  'The maximum loss trails your end-of-day balance and locks at the starting balance.',
  'Day trading only: all positions close by 3:10 PM CT.',
];

const APEX_BASE = {
  firmId: 5,
  billing: 'one-time' as const,
  activationFee: null,
  minDays: 1,
  evalConsistency: null,
  split: '100% of requested rewards in the sim funded account',
  payoutRule: '5 trading days between rewards; 50% consistency rule in the funded account',
  platforms: ['Tradovate', 'Rithmic', 'WealthCharts'],
  availableInIndia: true,
  sourceUrl: 'https://apextraderfunding.com/',
  verifiedAt: CHECKED,
};

const APEX_NOTES = [
  'Prices are for the Standard path, which is the same on all three platforms. The No Activation Fee path costs more and its price differs by platform.',
  'The activation fee for the funded account is not shown on the help page we checked, so it is not confirmed here.',
  'The evaluation stays open for 30 days, with no resets. Apex often runs large discount codes.',
];

const apexSizes = (fees: [number, number, number, number]): FuturesSize[] => [
  { accountSize: 25 * K, fee: fees[0], profitTarget: 1500, maxLoss: 1000, dailyLoss: null, maxContracts: '4 mini / 40 micro' },
  { accountSize: 50 * K, fee: fees[1], profitTarget: 3000, maxLoss: 2000, dailyLoss: null, maxContracts: '6 mini / 60 micro' },
  { accountSize: 100 * K, fee: fees[2], profitTarget: 6000, maxLoss: 3000, dailyLoss: null, maxContracts: '8 mini / 80 micro' },
  { accountSize: 150 * K, fee: fees[3], profitTarget: 9000, maxLoss: 4000, dailyLoss: null, maxContracts: '12 mini / 120 micro' },
];

const CHECKED_2 = '2026-12-17';

/** Builds sizes from parallel lists (account size in thousands, fee, target, max loss, daily loss, contracts). */
const sizes = (rows: [number, number, number, number, number | null, string][]): FuturesSize[] =>
  rows.map(([k, fee, profitTarget, maxLoss, dailyLoss, maxContracts]) => ({ accountSize: k * K, fee, profitTarget, maxLoss, dailyLoss, maxContracts }));

const BULENOX_BASE = {
  firmId: 25,
  billing: 'one-time' as const,
  minDays: 0,
  evalConsistency: null,
  split: '90%',
  payoutRule: 'Master Account payouts are processed every Wednesday; Momentum and Fast Track payouts are processed the same day. A consistency rule applies at payout',
  platforms: ['NinjaTrader', 'R|Trader Pro', 'Quantower', 'Sierra Chart', 'MultiCharts', 'ATAS'],
  availableInIndia: true,
  sourceUrl: 'https://bulenox.com/accounts-pricing',
  verifiedAt: CHECKED_2,
};

const BULENOX_NOTES = [
  'One payment gives 30 days of access. There is no recurring charge.',
  'The risk model (trailing or end-of-day) is chosen at purchase and cannot be changed later.',
];

const TRADEDAY_BASE = {
  firmId: 27,
  billing: 'one-time' as const,
  activationFee: 0,
  platforms: ['Tradovate', 'Rithmic'],
  availableInIndia: null,
  sourceUrl: 'https://www.tradeday.com/',
  verifiedAt: CHECKED_2,
};

const TRADEDAY_QUICK_PAY = {
  minDays: 5,
  evalConsistency: '30%',
  split: '50% below $4,000 net profit, 80% above it, 90% in a funded live account',
  payoutRule: 'From the first funded day, with a $250 minimum request',
};

const TRADEDAY_SALE = 'TradeDay showed 60% off every account on 17 Dec 2026 (for example $49 instead of $124 for the 50K Intraday Quick Pay). The table shows the list prices.';

const TRADEIFY_BASE = {
  firmId: 57,
  billing: 'one-time' as const,
  activationFee: 0,
  drawdown: 'eod_trailing' as const,
  split: '90% on sim funded accounts',
  platforms: ['Tradovate', 'Rithmic / Tradesea', 'WealthCharts'],
  availableInIndia: true,
  sourceUrl: 'https://tradeify.co/',
  verifiedAt: CHECKED_2,
};

const TRADEIFY_SALE = 'Prices shown with Tradovate selected. On 17 Dec 2026 the site offered about 30% off with a discount code; the table shows the list prices.';

const ALPHA_BASE = {
  firmId: 59,
  billing: 'monthly' as const,
  activationFee: 0,
  drawdown: 'eod_trailing' as const,
  split: '90%',
  payoutRule: 'Up to 50% of profits after every 5 winning days of $200 or more, up to 4 times a month',
  platforms: ['AlphaTrader', 'TradingView (via Plus500)', 'WealthCharts', 'Quantower', 'DeepChart'],
  availableInIndia: true,
  verifiedAt: CHECKED_2,
};

const ALPHA_NOTES = ['Billed monthly until you pass or cancel. The maximum loss trails the end-of-day balance and stops at the starting balance.'];

export const futuresPrograms: FuturesProgram[] = [
  {
    ...TOPSTEP_BASE,
    id: 'topstep-combine-standard',
    program: 'Trading Combine (Standard path)',
    activationFee: 149,
    sizes: TOPSTEP_SIZES([49, 99, 199]),
    notes: TOPSTEP_NOTES,
  },
  {
    ...TOPSTEP_BASE,
    id: 'topstep-combine-no-activation',
    program: 'Trading Combine (No Activation Fee path)',
    activationFee: 0,
    sizes: TOPSTEP_SIZES([95, 149, 229]),
    notes: TOPSTEP_NOTES,
  },
  {
    ...APEX_BASE,
    id: 'apex-intraday-standard',
    program: 'Intraday Trail evaluation (Standard)',
    drawdown: 'intraday_trailing',
    sizes: apexSizes([219, 269, 790, 1190]),
    notes: APEX_NOTES,
  },
  {
    ...APEX_BASE,
    id: 'apex-eod-standard',
    program: 'EOD Trail evaluation (Standard)',
    drawdown: 'eod_trailing',
    sizes: apexSizes([490, 599, 1190, 2190]),
    notes: APEX_NOTES,
  },
  {
    ...BULENOX_BASE,
    id: 'bulenox-qualification-trailing',
    program: 'Qualification (trailing drawdown)',
    activationFee: null,
    drawdown: 'intraday_trailing',
    sizes: sizes([[25, 145, 1500, 1500, null, '3 mini'], [50, 175, 3000, 2500, null, '7 mini'], [100, 215, 6000, 3000, null, '12 mini'], [150, 325, 9000, 4500, null, '15 mini']]),
    notes: [...BULENOX_NOTES, 'After passing, the Master Account has a one-time activation fee that depends on account size. The amount is not shown on the pricing page, so it is not confirmed here.'],
  },
  {
    ...BULENOX_BASE,
    id: 'bulenox-qualification-eod',
    program: 'Qualification (end-of-day drawdown)',
    activationFee: null,
    drawdown: 'eod_trailing',
    dailyLossNote: '$500 / $1,100 / $2,200 / $3,300 by size; it pauses trading for the day',
    sizes: sizes([[25, 145, 1500, 1500, 500, '3 mini'], [50, 175, 3000, 2500, 1100, '7 mini'], [100, 215, 6000, 3000, 2200, '12 mini'], [150, 325, 9000, 4500, 3300, '15 mini']]),
    notes: [...BULENOX_NOTES, 'Contract size scales up as the account grows. The Master Account activation fee is not confirmed.'],
  },
  {
    ...BULENOX_BASE,
    id: 'bulenox-momentum-trailing',
    program: 'Momentum (trailing drawdown)',
    activationFee: 0,
    drawdown: 'intraday_trailing',
    sizes: sizes([[25, 94, 1500, 1000, null, '3 mini'], [50, 143, 3000, 2000, null, '7 mini'], [100, 248, 6000, 3000, null, '12 mini'], [150, 358, 9000, 4500, null, '15 mini']]),
    notes: [...BULENOX_NOTES, 'One payment covers both stages: the Momentum Master account is activated free.'],
  },
  {
    ...TRADEDAY_BASE,
    ...TRADEDAY_QUICK_PAY,
    id: 'tradeday-quick-pay-intraday',
    program: 'Quick Pay (intraday drawdown)',
    drawdown: 'intraday_trailing',
    sizes: sizes([[25, 99, 1500, 1000, null, '2 mini / 20 micro'], [50, 124, 3000, 2000, null, '5 mini / 50 micro'], [100, 248, 6000, 3000, null, '10 mini / 50 micro'], [150, 398, 9000, 4500, null, '15 mini / 50 micro']]),
    notes: [TRADEDAY_SALE],
  },
  {
    ...TRADEDAY_BASE,
    ...TRADEDAY_QUICK_PAY,
    id: 'tradeday-quick-pay-eod',
    program: 'Quick Pay (end-of-day drawdown)',
    drawdown: 'eod_trailing',
    sizes: sizes([[25, 124, 1500, 1000, null, '2 mini / 20 micro'], [50, 174, 3000, 2000, null, '5 mini / 50 micro'], [100, 298, 6000, 3000, null, '10 mini / 50 micro'], [150, 440, 9000, 4500, null, '15 mini / 50 micro']]),
    notes: ['The drawdown is end-of-day in the evaluation and intraday once funded.', TRADEDAY_SALE],
  },
  {
    ...TRADEDAY_BASE,
    id: 'tradeday-fast-pass',
    program: 'Fast Pass (end-of-day drawdown)',
    drawdown: 'eod_trailing',
    minDays: 3,
    evalConsistency: '45%',
    split: '80% on the funded sim account, 90% in a funded live account',
    payoutRule: 'After 5 profitable days ($100 to $250 each by size), with a cap per payout cycle ($750 to $2,250 by size)',
    sizes: sizes([[25, 173, 1500, 1000, null, '2 mini / 20 micro'], [50, 248, 3000, 2000, null, '5 mini / 50 micro'], [100, 498, 6000, 3000, null, '10 mini / 50 micro'], [150, 725, 9000, 4500, null, '15 mini / 50 micro']]),
    notes: ['Once funded, position size starts lower and scales up by one contract per $2,000 of profit.', TRADEDAY_SALE],
  },
  {
    ...TRADEIFY_BASE,
    id: 'tradeify-growth',
    program: 'Growth evaluation',
    minDays: 1,
    evalConsistency: null,
    dailyLossNote: '$600 / $1,250 / $2,500 / $3,750 by size, rising to the maximum loss once the account is 6% up',
    payoutRule: 'Every 5 days, with a 35% consistency rule in the funded account',
    sizes: sizes([[25, 99, 1500, 1000, 600, '1 mini / 10 micro'], [50, 145, 3000, 2000, 1250, '4 mini / 40 micro'], [100, 255, 6000, 3500, 2500, '8 mini / 80 micro'], [150, 369, 9000, 5000, 3750, '12 mini / 120 micro']]),
    notes: [TRADEIFY_SALE],
  },
  {
    ...TRADEIFY_BASE,
    id: 'tradeify-select',
    program: 'Select evaluation',
    minDays: 3,
    evalConsistency: 'Applies; the site lists 30%, 40% and 50% levels',
    dailyLossNote: 'None on 25K to 150K accounts; $4,000 on the 300K account',
    payoutRule: 'Funded traders choose the Daily path (daily payouts, with a daily loss limit) or the Flex path (every 5 days, no daily loss limit)',
    sizes: sizes([[25, 109, 1500, 1000, null, '1 mini / 10 micro'], [50, 174, 3000, 2000, null, '4 mini / 40 micro'], [100, 265, 6000, 3000, null, '8 mini / 80 micro'], [150, 369, 9000, 4500, null, '12 mini / 120 micro'], [300, 525, 14000, 8000, 4000, '16 mini / 160 micro']]),
    notes: [TRADEIFY_SALE],
  },
  {
    ...ALPHA_BASE,
    id: 'alpha-futures-zero',
    program: 'Zero evaluation',
    minDays: 1,
    evalConsistency: null,
    dailyLossNote: 'Daily Loss Guard: $500 / $1,000 / $2,000 by size',
    sizes: sizes([[25, 89, 1500, 1000, 500, '1 mini / 10 micro'], [50, 169, 3000, 2000, 1000, '3 mini / 30 micro'], [100, 279, 6000, 3000, 2000, '6 mini / 60 micro']]),
    sourceUrl: 'https://help.alpha-futures.com/en/articles/11771813-zero-account-overview',
    notes: [...ALPHA_NOTES, 'A 40% consistency rule applies in the qualified account only.'],
  },
  {
    ...ALPHA_BASE,
    id: 'alpha-futures-standard',
    program: 'Standard evaluation',
    minDays: null,
    evalConsistency: '50%',
    dailyLossNote: 'None in the evaluation',
    sizes: sizes([[50, 129, 3000, 2000, null, '5 mini / 50 micro'], [100, 239, 6000, 3000, null, '10 mini / 100 micro'], [150, 349, 9000, 4500, null, '15 mini / 150 micro']]),
    sourceUrl: 'https://help.alpha-futures.com/en/articles/11632512-standard-account-overview',
    notes: [...ALPHA_NOTES, 'The consistency rule drops to 40% in the qualified account.'],
  },
  {
    ...ALPHA_BASE,
    id: 'alpha-futures-advanced',
    program: 'Advanced evaluation',
    minDays: null,
    evalConsistency: '40%',
    sizes: sizes([[50, 209, 4000, 1750, null, '5 mini / 50 micro'], [100, 349, 8000, 3500, null, '10 mini / 100 micro'], [150, 489, 12000, 5250, null, '15 mini / 150 micro']]),
    sourceUrl: 'https://help.alpha-futures.com/en/articles/11634907-advanced-account-overview',
    notes: [...ALPHA_NOTES, 'No consistency rule and no news restrictions in the qualified account.'],
  },
];

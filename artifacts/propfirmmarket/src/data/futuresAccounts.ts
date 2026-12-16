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
];

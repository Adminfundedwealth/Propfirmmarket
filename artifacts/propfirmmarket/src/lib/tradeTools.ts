/**
 * Sums behind the position size calculator, the drawdown calculator and the firm finder.
 * Firm rules come from the verified challenge records. Pure module, no React.
 */
import { getIndianFirmProfile } from '../data/indianFirmProfiles';
import { FX_INR, toRows, type ChallengeProgram, type ChallengeRow } from './challengeData';
import { getIndiaFacts } from './indiaPage';
import { isPromotionPaused } from './rbiAlert';

/** Rounds away float noise such as 2.9999999996 before a floor or ceil. */
const clean = (n: number) => Math.round(n * 1e9) / 1e9;
const allPositive = (...values: number[]) => values.every((v) => Number.isFinite(v) && v > 0);

// ---------------------------------------------------------------------------
// Position size
// ---------------------------------------------------------------------------

/** Units in one lot. NSE: fo_mktlots.csv. SENSEX: BSE notice 20260930-58, read through broker notices. */
export const LOT_SIZES_CHECKED = '2026-12-15';
export const INDEX_LOTS = [
  { id: 'nifty', label: 'NIFTY 50', lot: 65 },
  { id: 'banknifty', label: 'BANK NIFTY', lot: 30 },
  { id: 'finnifty', label: 'FIN NIFTY', lot: 60 },
  { id: 'midcpnifty', label: 'MIDCAP NIFTY', lot: 120 },
  { id: 'sensex', label: 'SENSEX (expiry up to Dec 2026)', lot: 20 },
  { id: 'sensex27', label: 'SENSEX (expiry from Jan 2027)', lot: 25 },
] as const;

export interface LotResult {
  /** The most you want to lose, in the account currency. */
  riskAmount: number;
  lossPerLot: number;
  lots: number;
  units: number;
  /** Loss at the stop with the rounded-down lots. */
  actualRisk: number;
  /** True when the account cannot pay for the option premium at the size the risk allows. */
  limitedByCash: boolean;
}

/** Lots for contracts priced in rupees. `premium` is set only when buying options. */
export function indexLots(input: { account: number; riskPct: number; stopPoints: number; lotSize: number; premium?: number }): LotResult | null {
  const { account, riskPct, stopPoints, lotSize, premium } = input;
  if (!allPositive(account, riskPct, stopPoints, lotSize)) return null;
  const riskAmount = (account * riskPct) / 100;
  const lossPerLot = clean(stopPoints * lotSize);
  const byRisk = Math.floor(clean(riskAmount / lossPerLot));
  const byCash = premium && premium > 0 ? Math.floor(clean(account / (premium * lotSize))) : Infinity;
  const lots = Math.min(byRisk, byCash);
  return { riskAmount, lossPerLot, lots, units: lots * lotSize, actualRisk: lots * lossPerLot, limitedByCash: byCash < byRisk };
}

/** `usdBase` pairs start with USD, so the loss is in the other currency and is divided by the stop price. */
export const FOREX_PAIRS = [
  { id: 'EURUSD', label: 'EUR/USD', contract: 100000, pip: 0.0001, usdBase: false },
  { id: 'GBPUSD', label: 'GBP/USD', contract: 100000, pip: 0.0001, usdBase: false },
  { id: 'AUDUSD', label: 'AUD/USD', contract: 100000, pip: 0.0001, usdBase: false },
  { id: 'NZDUSD', label: 'NZD/USD', contract: 100000, pip: 0.0001, usdBase: false },
  { id: 'USDJPY', label: 'USD/JPY', contract: 100000, pip: 0.01, usdBase: true },
  { id: 'USDCHF', label: 'USD/CHF', contract: 100000, pip: 0.0001, usdBase: true },
  { id: 'USDCAD', label: 'USD/CAD', contract: 100000, pip: 0.0001, usdBase: true },
  { id: 'XAUUSD', label: 'Gold (XAU/USD)', contract: 100, pip: 0.1, usdBase: false },
] as const;
export type ForexPair = (typeof FOREX_PAIRS)[number];

/** Lots for a US dollar account, rounded down to 0.01. */
export function forexLots(input: { account: number; riskPct: number; entry: number; stop: number; pair: ForexPair }): (LotResult & { pips: number }) | null {
  const { account, riskPct, entry, stop, pair } = input;
  const distance = clean(Math.abs(entry - stop));
  if (!allPositive(account, riskPct, entry, stop, distance)) return null;
  const riskAmount = (account * riskPct) / 100;
  const lossPerLot = clean((distance * pair.contract) / (pair.usdBase ? stop : 1));
  const lots = Math.floor(clean((riskAmount / lossPerLot) * 100)) / 100;
  return {
    riskAmount,
    lossPerLot,
    lots,
    units: clean(lots * pair.contract),
    actualRisk: clean(lots * lossPerLot),
    limitedByCash: false,
    pips: Math.round((distance / pair.pip) * 10) / 10,
  };
}

/** Full losses in a row that reach a limit. */
export function lossesToReach(limit: number, lossPerTrade: number): number | null {
  return allPositive(limit, lossPerTrade) ? Math.ceil(clean(limit / lossPerTrade)) : null;
}

// ---------------------------------------------------------------------------
// Drawdown
// ---------------------------------------------------------------------------
export interface DrawdownInput {
  program: ChallengeProgram;
  accountSize: number;
  /** Balance at the start of today, or equity where the firm uses the higher of the two. */
  dayStart: number;
  /** Highest balance or equity so far. Only used for trailing limits. */
  peak: number;
  /** Equity now, with open profit and loss. */
  current: number;
}

export interface DrawdownResult {
  /** Account level that breaks the daily limit, or null when the firm lists none. */
  dailyLevel: number | null;
  dailyAmount: number | null;
  /** True when the firm does not say which balance the daily percentage applies to. */
  dailyBasisUnclear: boolean;
  maxLevel: number | null;
  maxAmount: number | null;
  /** The trailing level has stopped at the starting balance. */
  locked: boolean;
  /** True when the firm does not say whether the limit is static or trailing. */
  maxTypeUnclear: boolean;
  /** Money left before the first limit. Zero or less means it is already broken. */
  room: number | null;
  first: 'daily' | 'max' | null;
}

export const isTrailing = (p: ChallengeProgram) => p.maxLossType === 'trailing' || p.maxLossType === 'eod_trailing';

/** The trailing limit stops rising at the starting balance, in the firm's own words. */
export const locksAtStart = (p: ChallengeProgram) =>
  isTrailing(p) && /(locks|stops) at the starting balance/i.test([p.dailyLossBasis ?? '', ...(p.notes ?? [])].join(' '));

export function drawdown({ program, accountSize, dayStart, peak, current }: DrawdownInput): DrawdownResult | null {
  if (!allPositive(accountSize, dayStart, peak, current)) return null;
  const basis = program.dailyLossBasis ?? '';
  const ofStart = /initial balance|^of starting balance|^fixed/i.test(basis);
  const ofDay = /of the day's|of the higher of the day's/i.test(basis);

  let dailyAmount: number | null = null;
  if (program.dailyLossPct !== null) {
    // Where the firm does not say, the smaller balance gives the safer limit.
    const base = ofStart ? accountSize : ofDay ? dayStart : Math.min(accountSize, dayStart);
    dailyAmount = clean((base * program.dailyLossPct) / 100);
  }
  const dailyLevel = dailyAmount === null ? null : dayStart - dailyAmount;

  let maxAmount: number | null = null;
  let maxLevel: number | null = null;
  let locked = false;
  if (program.maxLossPct !== null) {
    maxAmount = clean((accountSize * program.maxLossPct) / 100);
    maxLevel = (isTrailing(program) ? Math.max(accountSize, peak) : accountSize) - maxAmount;
    if (locksAtStart(program) && maxLevel >= accountSize) {
      maxLevel = accountSize;
      locked = true;
    }
  }

  const levels = [dailyLevel, maxLevel].filter((l): l is number => l !== null);
  const nearest = levels.length ? Math.max(...levels) : null;
  return {
    dailyLevel,
    dailyAmount,
    dailyBasisUnclear: dailyAmount !== null && !ofStart && !ofDay,
    maxLevel,
    maxAmount,
    locked,
    maxTypeUnclear: maxLevel !== null && program.maxLossType === null,
    room: nearest === null ? null : clean(current - nearest),
    first: nearest === null ? null : nearest === maxLevel ? 'max' : 'daily',
  };
}

// ---------------------------------------------------------------------------
// Finder
// ---------------------------------------------------------------------------
export type FinderMarket = 'options' | 'futures' | 'stocks' | 'forex';

export interface FinderNeeds {
  market: FinderMarket;
  /** Only used for index options. */
  sellOptions?: boolean;
  overnight?: boolean;
  payByUpi?: boolean;
  start?: 'any' | 'challenge' | 'instant';
  /** Account size range in rupees, both ends included. */
  minSize?: number;
  maxSize?: number;
  maxFee?: number;
}

export interface FinderMatch {
  row: ChallengeRow;
  /** Points the trader must confirm. Empty when the published rules meet every need. */
  checks: string[];
}

/** true: allowed. false: not allowed. Text: the point to confirm. */
type Answer = boolean | string;

const FUNDEDWEALTH = 100;
const INDIEFUNDED = 101;
const NIFTYPROP = 102;
const INDIFUNDED = 103;
const PROPATRADE = 108;
const FUNDINGPIPS = 11;
const LAKH = 100000;

function marketAnswer({ program }: ChallengeRow, market: FinderMarket): Answer {
  const profile = getIndianFirmProfile(program.firmId);
  if (!profile) return market === 'forex';
  if (market === 'forex') return false;
  // NiftyProp sells separate programs for options and for stocks.
  if (program.firmId === NIFTYPROP) return market === (program.id.includes('equity') ? 'stocks' : 'options');
  if (market === 'options') return true;
  if (program.id.startsWith('indifunded-classic')) return false;
  const rule = market === 'futures' ? profile.futures : profile.stocks;
  if (/^not confirmed/i.test(rule)) return `${market === 'futures' ? 'Futures are' : 'Stocks are'} not confirmed on the firm's website.`;
  return !/^no\b/i.test(rule);
}

function sellingAnswer({ program, size }: ChallengeRow): Answer {
  switch (program.firmId) {
    case PROPATRADE:
      if (size.accountSize <= LAKH) return false;
      return size.accountSize >= 10 * LAKH || 'The site allows option selling from ₹10L. Ask about this size.';
    case INDIFUNDED:
      return program.id.includes('classic') ? false : 'Option selling is not confirmed on this account.';
    case INDIEFUNDED:
      return 'Option selling needs a paid add-on.';
    default:
      return /^yes/i.test(getIndianFirmProfile(program.firmId)?.optionSelling ?? 'no');
  }
}

function overnightAnswer({ program }: ChallengeRow): Answer {
  switch (program.firmId) {
    case FUNDEDWEALTH:
      return program.stepType === 'instant' ? false : 'Overnight is allowed Monday to Thursday only.';
    case NIFTYPROP:
      return !program.id.includes('equity');
    case INDIFUNDED:
      return program.id.includes('classic') ? false : 'Holding overnight is not confirmed on this account.';
    case FUNDINGPIPS:
      return 'Funded accounts may need a paid add-on to hold overnight.';
  }
  const profile = getIndianFirmProfile(program.firmId);
  if (profile) return /^yes/i.test(profile.overnight);
  return program.weekendHolding === 'yes' || 'Check the rules on holding overnight and over weekends.';
}

function upiAnswer({ program }: ChallengeRow): Answer {
  const payWith = getIndiaFacts(program.firmId)?.payWith ?? 'Not confirmed';
  return /not confirmed/i.test(payWith) ? 'Paying by UPI is not confirmed.' : /\bUPI\b/.test(payWith);
}

function compareMatches(a: FinderMatch, b: FinderMatch): number {
  return (
    Number(a.checks.length > 0) - Number(b.checks.length > 0) ||
    a.row.priceInr - b.row.priceInr ||
    b.row.accountSizeUsd - a.row.accountSizeUsd
  );
}

/**
 * One account per program: the lowest fee that meets the needs. Accounts with nothing left to
 * confirm come first, then lowest fee. Firms tied to the RBI Alert List are never suggested.
 */
export function findAccounts(needs: FinderNeeds): FinderMatch[] {
  const best = new Map<string, FinderMatch>();
  for (const row of toRows()) {
    const { program, size, priceInr } = row;
    const sizeInr = size.accountSize * FX_INR[program.accountCurrency];
    if (program.availableInIndia !== true || isPromotionPaused({ id: program.firmId })) continue;
    if (needs.minSize && sizeInr < needs.minSize) continue;
    if (needs.maxSize && sizeInr > needs.maxSize) continue;
    if (needs.maxFee && priceInr > needs.maxFee) continue;
    if (needs.start === 'instant' && program.stepType !== 'instant') continue;
    if (needs.start === 'challenge' && program.stepType === 'instant') continue;

    const answers: Answer[] = [marketAnswer(row, needs.market)];
    if (needs.market === 'options' && needs.sellOptions) answers.push(sellingAnswer(row));
    if (needs.overnight) answers.push(overnightAnswer(row));
    if (needs.payByUpi) answers.push(upiAnswer(row));
    if (program.id === 'fundedwealth-flash') answers.push('This account closes after 24 hours.');
    if (answers.includes(false)) continue;

    const match = { row, checks: answers.filter((a): a is string => typeof a === 'string') };
    const previous = best.get(program.id);
    if (!previous || compareMatches(match, previous) < 0) best.set(program.id, match);
  }
  return [...best.values()].sort(compareMatches);
}

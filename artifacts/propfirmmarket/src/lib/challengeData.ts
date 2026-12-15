/**
 * Per-account-size challenge data (roadmap Phase 1).
 *
 * One `ChallengeProgram` per firm program (e.g. "FTMO Challenge, 2-Step"), with one entry per
 * account size. Every program carries the official page it was read from (`sourceUrl`) and the
 * date it was last checked (`verifiedAt`). The records live in `src/data/verifiedChallenges.ts`
 * and mirror the `challenges` table in Supabase (migration 0007 in propfirmmarket-os).
 *
 * Pure module: imported by the React app and by the api-server prerender, so both show the same
 * numbers.
 */
import { verifiedPrograms } from '../data/verifiedChallenges';
import { RBI_ALERT_LIST_FIRM_IDS } from './rbiAlert';

export type ProgramStepType = '1step' | '2step' | '3step' | 'instant';
export type MaxLossType = 'static' | 'trailing' | 'eod_trailing';
/** yes / no / allowed with conditions / not confirmed on the official site. */
export type RuleFlag = 'yes' | 'no' | 'restricted' | 'unknown';
export type PriceCurrency = 'USD' | 'EUR' | 'GBP' | 'INR';

export interface ChallengeSize {
  /** Starting balance, in the program's accountCurrency. */
  accountSize: number;
  /** Fee as listed by the firm, in the program's priceCurrency (before any discount code). */
  price: number;
}

export interface ChallengeProgram {
  /** Stable id, e.g. "ftmo-2step". Used in URLs and for compare. */
  id: string;
  firmId: number;
  program: string;
  stepType: ProgramStepType;
  accountCurrency: PriceCurrency;
  priceCurrency: PriceCurrency;
  sizes: ChallengeSize[];
  /** % per phase, in order. Empty for instant funding. */
  profitTargets: number[];
  /** Target as the firm words it, when it is not a percentage (e.g. "550 points"). */
  targetText?: string;
  dailyLossPct: number | null;
  maxLossPct: number | null;
  maxLossType: MaxLossType | null;
  dailyLossBasis?: string;
  minTradingDays: number | null;
  maxTradingDays: number | null;
  profitSplitPct: number | null;
  profitSplitMaxPct: number | null;
  payoutFrequency: string | null;
  firstPayoutDays: number | null;
  leverage: string | null;
  newsTrading: RuleFlag;
  weekendHolding: RuleFlag;
  eaAllowed: RuleFlag;
  copyTrading: RuleFlag;
  consistencyRule: string | null;
  refundableFee: boolean | null;
  /** When a refundable fee comes back. Defaults to "with first payout". */
  refundTiming?: string;
  platforms: string[];
  availableInIndia: boolean | null;
  notes?: string[];
  sourceUrl: string;
  /** ISO date (YYYY-MM-DD) the numbers were last checked against sourceUrl. */
  verifiedAt: string;
}

/** INR per 1 unit of each currency. ECB reference rates via frankfurter.app. */
export const FX_INR: Record<PriceCurrency, number> = { INR: 1, USD: 92.42, EUR: 100.0, GBP: 119.75 };
export const FX_DATE = '2026-12-11';

export const STEP_LABELS: Record<ProgramStepType, string> = {
  '1step': '1-Step',
  '2step': '2-Step',
  '3step': '3-Step',
  instant: 'Instant',
};

export const LOSS_TYPE_LABELS: Record<MaxLossType, string> = {
  static: 'Static',
  trailing: 'Trailing',
  eod_trailing: 'EOD trailing',
};

export const RULE_FLAG_LABELS: Record<RuleFlag, string> = {
  yes: 'Allowed',
  no: 'Not allowed',
  restricted: 'With restrictions',
  unknown: 'Not confirmed',
};

const SYMBOLS: Record<PriceCurrency, string> = { USD: '$', EUR: '€', GBP: '£', INR: '₹' };

export function formatMoney(value: number, currency: PriceCurrency): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const digits = Number.isInteger(value) ? 0 : 2;
  return `${SYMBOLS[currency]}${value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: 2 })}`;
}

/** Short account size: $10K, $1.5M, ₹5L, ₹1Cr. */
export function formatAccountSize(value: number, currency: PriceCurrency): string {
  const s = SYMBOLS[currency];
  if (currency === 'INR') {
    if (value >= 1e7) return `${s}${trim(value / 1e7)}Cr`;
    if (value >= 1e5) return `${s}${trim(value / 1e5)}L`;
    return `${s}${value.toLocaleString('en-IN')}`;
  }
  if (value >= 1e6) return `${s}${trim(value / 1e6)}M`;
  if (value >= 1e3) return `${s}${trim(value / 1e3)}K`;
  return `${s}${value}`;
}

function trim(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
}

export function toInr(value: number, currency: PriceCurrency): number {
  return Math.round(value * FX_INR[currency]);
}

/** One row of the challenges table: a program at one account size, with computed columns. */
export interface ChallengeRow {
  /** `${programId}-${accountSize}` */
  key: string;
  program: ChallengeProgram;
  size: ChallengeSize;
  priceInr: number;
  /** Account size converted to USD, for size filters across currencies. */
  accountSizeUsd: number;
  /** Fee per $10K (or ₹10L for INR accounts), in the fee currency. */
  costPer10k: number;
  /** Fee as % of the account size. Currency-neutral. */
  feePctOfAccount: number;
  /** Phase-1 profit target ÷ max loss. Lower is easier. null when either is missing. */
  ptDdRatio: number | null;
}

export function toRows(programs: ChallengeProgram[] = verifiedPrograms): ChallengeRow[] {
  const rows: ChallengeRow[] = [];
  for (const program of programs) {
    for (const size of program.sizes) {
      const accountInr = size.accountSize * FX_INR[program.accountCurrency];
      const priceInr = toInr(size.price, program.priceCurrency);
      const unit = program.accountCurrency === 'INR' ? 1e6 : 1e4;
      const priceInAccountCcy = (size.price * FX_INR[program.priceCurrency]) / FX_INR[program.accountCurrency];
      rows.push({
        key: `${program.id}-${size.accountSize}`,
        program,
        size,
        priceInr,
        accountSizeUsd: Math.round(accountInr / FX_INR.USD),
        costPer10k: round2((priceInAccountCcy / size.accountSize) * unit),
        feePctOfAccount: round2((priceInr / accountInr) * 100),
        ptDdRatio:
          program.profitTargets.length && program.maxLossPct
            ? round2(program.profitTargets[0] / program.maxLossPct)
            : null,
      });
    }
  }
  return rows;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function getProgramsByFirmId(firmId: number): ChallengeProgram[] {
  return verifiedPrograms.filter((p) => p.firmId === firmId);
}

export function getVerifiedFirmIds(): number[] {
  return Array.from(new Set(verifiedPrograms.map((p) => p.firmId)));
}

export function formatTargets(program: ChallengeProgram): string {
  if (program.targetText) return program.targetText;
  return program.profitTargets.length ? program.profitTargets.map((t) => `${t}%`).join(' / ') : 'None';
}

export function formatPct(value: number | null): string {
  return value === null ? 'Not confirmed' : `${value}%`;
}

export function formatSplit(program: ChallengeProgram): string {
  if (program.profitSplitPct === null) return 'Not confirmed';
  return program.profitSplitMaxPct && program.profitSplitMaxPct > program.profitSplitPct
    ? `${program.profitSplitPct}% (up to ${program.profitSplitMaxPct}%)`
    : `${program.profitSplitPct}%`;
}

export function formatDays(min: number | null, max: number | null): string {
  const lo = min === null ? 'No minimum' : `${min} day${min === 1 ? '' : 's'} minimum`;
  return max === null ? lo : `${lo}, ${max} days maximum`;
}

export function formatVerified(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** Rule lines for a program, shared by the firm page and the prerender. */
export function programRuleFacts(p: ChallengeProgram): Array<[string, string]> {
  return [
    ['Steps', STEP_LABELS[p.stepType]],
    ['Profit target', formatTargets(p)],
    ['Daily loss limit', p.dailyLossPct === null ? 'None' : `${p.dailyLossPct}%${p.dailyLossBasis ? ` (${p.dailyLossBasis})` : ''}`],
    ['Maximum loss', p.maxLossPct === null ? 'Not confirmed' : `${p.maxLossPct}%${p.maxLossType ? `, ${LOSS_TYPE_LABELS[p.maxLossType].toLowerCase()}` : ''}`],
    ['Trading days', formatDays(p.minTradingDays, p.maxTradingDays)],
    ['Profit split', formatSplit(p)],
    ['Payouts', p.payoutFrequency ?? 'Not confirmed'],
    ['Leverage', p.leverage ?? 'Not confirmed'],
    ['News trading', RULE_FLAG_LABELS[p.newsTrading]],
    ['Holding over weekends', RULE_FLAG_LABELS[p.weekendHolding]],
    ['EAs / bots', RULE_FLAG_LABELS[p.eaAllowed]],
    ['Copy trading', RULE_FLAG_LABELS[p.copyTrading]],
    ['Consistency rule', p.consistencyRule ?? 'None listed'],
    ['Fee refunded', p.refundableFee === null ? 'Not confirmed' : p.refundableFee ? `Yes, ${p.refundTiming ?? 'with first payout'}` : 'No'],
    ['Platforms', p.platforms.join(', ') || 'Not confirmed'],
    ['Available in India', p.availableInIndia === null ? 'Not confirmed' : p.availableInIndia ? 'Yes' : 'No'],
  ];
}

export interface FaqItem {
  q: string;
  a: string;
}

/** FAQ built only from the verified records, so the answers stay in sync with the tables. */
export function buildFirmFaq(firmName: string, programs: ChallengeProgram[]): FaqItem[] {
  if (!programs.length) return [];
  const faq: FaqItem[] = [];
  const rows = toRows(programs);
  const cheapest = rows.reduce((a, b) => (b.priceInr < a.priceInr ? b : a));
  const names = programs.map((p) => `${p.program} (${STEP_LABELS[p.stepType]})`);
  faq.push({
    q: `What challenges does ${firmName} offer?`,
    a: `${firmName} currently lists ${programs.length} program${programs.length === 1 ? '' : 's'}: ${names.join('; ')}. Account sizes range from ${formatAccountSize(Math.min(...rows.map((r) => r.size.accountSize)), cheapest.program.accountCurrency)} to ${formatAccountSize(Math.max(...rows.map((r) => r.size.accountSize)), rows[0].program.accountCurrency)}.`,
  });
  faq.push({
    q: `What is the cheapest ${firmName} challenge?`,
    a: `The lowest listed fee is ${formatMoney(cheapest.size.price, cheapest.program.priceCurrency)} (about ${formatMoney(cheapest.priceInr, 'INR')}) for the ${formatAccountSize(cheapest.size.accountSize, cheapest.program.accountCurrency)} ${cheapest.program.program} account, before any discount code.`,
  });
  const checkedOn = formatVerified(programs.map((p) => p.verifiedAt).sort().at(-1)!);
  const onAlertList = RBI_ALERT_LIST_FIRM_IDS.includes(programs[0].firmId);
  for (const p of programs) {
    const parts = [
      p.profitTargets.length || p.targetText ? `a profit target of ${formatTargets(p)}` : 'no profit target',
      p.dailyLossPct === null ? 'no daily loss limit' : `a ${p.dailyLossPct}% daily loss limit`,
      p.maxLossPct === null ? null : `a ${p.maxLossPct}% maximum loss${p.maxLossType ? ` (${LOSS_TYPE_LABELS[p.maxLossType].toLowerCase()})` : ''}`,
    ].filter(Boolean);
    faq.push({
      q: `What are the rules of the ${firmName} ${p.program}?`,
      a: `The ${p.program} has ${parts.join(', ')}. ${formatDays(p.minTradingDays, p.maxTradingDays)}. Profit split: ${formatSplit(p)}.`,
    });
  }
  const india = programs.map((p) => p.availableInIndia);
  if (india.some((v) => v !== null)) {
    faq.push({
      q: `Can Indian traders use ${firmName}?`,
      a: india.some((v) => v === true)
        ? `${firmName}'s official site does not list India as a restricted country for these programs.${
            onAlertList ? ` But ${firmName} is named on the RBI Alert List, so Indian residents face legal risk.` : ''
          } Check the firm's current terms before you buy.`
        : `${firmName}'s official site lists India as restricted for these programs.`,
    });
  }
  faq.push({
    q: `Is ${firmName} legit?`,
    a: `We cannot vouch for any firm. What we can say: ${firmName} publishes its fees and rules on its own website, and we read them there on ${checkedOn}. ${
      onAlertList
        ? `${firmName} is named on the RBI Alert List of unauthorised forex platforms, which matters if you live in India.`
        : `${firmName} is not on the RBI's list of unauthorised forex platforms, which does not mean the RBI has approved it.`
    } Prop firm accounts are usually simulated, and the fee is lost if you fail. Read recent payout reports from other traders before you buy.`,
  });
  const payouts = [...new Set(programs.map((p) => p.payoutFrequency).filter((v): v is string => Boolean(v)))];
  faq.push({
    q: `Does ${firmName} pay out?`,
    a: `${firmName} says funded traders can request payouts${
      payouts.length ? `: ${payouts.slice(0, 3).map((v) => v.charAt(0).toLowerCase() + v.slice(1)).join('; ')}` : ', but its pages do not say how often'
    }. We do not track whether payouts are paid on time, so check recent reports from other traders.`,
  });
  faq.push({
    q: `When was this ${firmName} data last checked?`,
    a: `We last checked these numbers against ${firmName}'s official website on ${checkedOn}. Firms change prices and rules often, so confirm on the firm's site before buying.`,
  });
  return faq;
}

export function faqJsonLd(faq: FaqItem[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

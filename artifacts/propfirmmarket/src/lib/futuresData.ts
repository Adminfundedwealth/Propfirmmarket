/**
 * Futures accounts for firm pages: tables, facts and FAQ built from the checked records.
 * Pure module: imported by the React app and by the api-server prerender.
 */
import { futuresPrograms, type FuturesProgram, type FuturesSize } from '../data/futuresAccounts';
import { formatMoney, formatVerified, toInr, type FaqItem } from './challengeData';
import type { GuideSection } from './guidePages';

const DRAWDOWN_LABELS: Record<FuturesProgram['drawdown'], string> = {
  eod_trailing: 'Trails end-of-day balance',
  intraday_trailing: 'Trails intraday balance',
  static: 'Static',
};

export function getFuturesProgramsByFirmId(firmId: number): FuturesProgram[] {
  return futuresPrograms.filter((p) => p.firmId === firmId);
}

const usd = (n: number) => formatMoney(n, 'USD');
const pct = (part: number, whole: number) => `${Math.round((part / whole) * 1000) / 10}%`;

export function futuresFeeText(p: FuturesProgram, s: FuturesSize): string {
  return `${usd(s.fee)}${p.billing === 'monthly' ? ' a month' : ' one-time'} (about ${formatMoney(toInr(s.fee, 'USD'), 'INR')})`;
}

function activationText(p: FuturesProgram): string {
  if (p.activationFee === null) return 'Not confirmed';
  return p.activationFee === 0 ? 'None' : usd(p.activationFee);
}

/** The lowest first payment across the firm's programs, with the program and size. */
export function cheapestFutures(programs: FuturesProgram[]): { program: FuturesProgram; size: FuturesSize } | null {
  let best: { program: FuturesProgram; size: FuturesSize } | null = null;
  for (const program of programs) for (const size of program.sizes) if (!best || size.fee < best.size.fee) best = { program, size };
  return best;
}

export function buildFuturesSections(firmName: string, programs: FuturesProgram[]): GuideSection[] {
  return programs.map((p) => ({
    id: `futures-${p.id}`,
    heading: `${firmName} ${p.program}`,
    paragraphs: [
      `${p.billing === 'monthly' ? 'Billed monthly' : 'One-time fee'}. Activation fee after passing: ${activationText(p)}. Maximum loss: ${DRAWDOWN_LABELS[p.drawdown].toLowerCase()}. Daily loss limit: ${p.dailyLossNote ?? 'none listed'}.`,
      `Minimum days to pass: ${p.minDays === 0 ? 'none' : p.minDays ?? 'Not confirmed'}. Consistency rule to pass: ${p.evalConsistency ?? 'none'}. Profit split: ${p.split}. Payouts: ${p.payoutRule}. Platforms: ${p.platforms.join(', ')}.`,
      ...(p.notes ?? []),
    ],
    table: {
      columns: ['Account', 'Fee', 'Profit target', 'Maximum loss', 'Max contracts'],
      rows: p.sizes.map((s) => [
        { text: usd(s.accountSize) },
        { text: futuresFeeText(p, s) },
        { text: `${usd(s.profitTarget)} (${pct(s.profitTarget, s.accountSize)})` },
        { text: `${usd(s.maxLoss)} (${pct(s.maxLoss, s.accountSize)})` },
        { text: s.maxContracts },
      ]),
      note: `List prices before discount codes, read on ${firmName}'s website on ${formatVerified(p.verifiedAt)}.`,
    },
    sources: [{ label: `${firmName} official page`, href: p.sourceUrl }, { label: 'All futures prop firms compared', href: '/futures-prop-firms' }],
  }));
}

function activationSummary(programs: FuturesProgram[]): string {
  if (programs.every((p) => p.activationFee === null)) return 'The activation fee after passing is not confirmed.';
  if (programs.every((p) => p.activationFee === 0)) return 'There is no activation fee after passing.';
  const parts = programs.map((p) => {
    if (p.activationFee === null) return `the ${p.program} activation fee is not confirmed`;
    return p.activationFee === 0 ? `the ${p.program} has no activation fee` : `the ${p.program} adds a ${usd(p.activationFee)} activation fee after you pass`;
  });
  const uniq = [...new Set(parts)];
  const text = uniq.length > 1 ? `${uniq.slice(0, -1).join(', ')} and ${uniq.at(-1)}` : uniq[0];
  return text.charAt(0).toUpperCase() + text.slice(1) + '.';
}

export function buildFuturesFaq(firmName: string, programs: FuturesProgram[]): FaqItem[] {
  const best = cheapestFutures(programs);
  if (!best) return [];
  const monthly = programs.some((p) => p.billing === 'monthly');
  const checked = formatVerified(programs.map((p) => p.verifiedAt).sort().at(-1)!);
  const india = programs.some((p) => p.availableInIndia === true);
  return [
    {
      q: `How much does ${firmName} cost?`,
      a: `The lowest listed fee is ${futuresFeeText(best.program, best.size)} for the ${usd(best.size.accountSize)} ${best.program.program}. ${
        monthly ? 'It renews every month until you pass or cancel.' : 'It is paid once, with no monthly billing.'
      } ${activationSummary(programs)}`,
    },
    {
      q: `What are the ${firmName} rules?`,
      a: programs
        .map((p) => {
          const s = p.sizes.find((x) => x.accountSize === 50000) ?? p.sizes[0];
          return `${p.program}, ${usd(s.accountSize)}: profit target ${usd(s.profitTarget)}, maximum loss ${usd(s.maxLoss)} (${DRAWDOWN_LABELS[p.drawdown].toLowerCase()}), up to ${s.maxContracts}.`;
        })
        .join(' '),
    },
    {
      q: `Can Indian traders use ${firmName}?`,
      a: india
        ? `${firmName}'s eligibility page does not list India as a restricted country. These are simulated futures accounts on US exchanges; check the firm's terms and Indian rules on overseas payments before you pay.`
        : `${firmName}'s site does not confirm that India is eligible.`,
    },
    {
      q: `When was this ${firmName} data last checked?`,
      a: `We read these prices and rules on ${firmName}'s own website on ${checked}. Futures firms change prices often and run frequent sales, so confirm before buying.`,
    },
  ];
}

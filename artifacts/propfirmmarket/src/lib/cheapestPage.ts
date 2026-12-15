/**
 * Content for /cheapest-prop-firms. Every fee, ranking and FAQ answer is computed from the
 * verified challenge records, so the page stays correct when the data changes.
 *
 * Pure module: imported by the React page and by the api-server prerender.
 */
import { firms } from '../data/firms';
import {
  FX_DATE,
  LOSS_TYPE_LABELS,
  STEP_LABELS,
  formatAccountSize,
  formatMoney,
  formatTargets,
  formatVerified,
  toRows,
  type ChallengeRow,
  type FaqItem,
} from './challengeData';

export const CHEAPEST_PATH = '/cheapest-prop-firms';
export const CHEAPEST_TITLE = 'Cheapest Prop Firms 2026: Challenge Fees in ₹ Compared';
export const CHEAPEST_DESCRIPTION =
  'The cheapest prop firm challenges by real fee in ₹ and $: lowest price overall, by account size and per $10,000, checked against official sites.';
export const CHEAPEST_H1 = 'Cheapest prop firms in 2026, by real challenge fee';

/** Dollar account sizes most firms sell, so the fees can be compared like for like. */
const COMPARED_SIZES_USD = [5000, 10000, 25000, 50000, 100000, 200000];
/** Rupee account sizes most Indian-market firms sell. */
const COMPARED_SIZES_INR = [50000, 100000, 200000, 500000, 1000000, 2500000, 5000000];

const firmById = new Map(firms.map((f) => [f.id, f]));

export function rowFirm(row: ChallengeRow) {
  return firmById.get(row.program.firmId);
}

function firmName(row: ChallengeRow): string {
  return rowFirm(row)?.name ?? 'Unknown firm';
}

const byFee = (a: ChallengeRow, b: ChallengeRow) => a.priceInr - b.priceInr || a.feePctOfAccount - b.feePctOfAccount;
const byCost = (a: ChallengeRow, b: ChallengeRow) => a.costPer10k - b.costPer10k || a.priceInr - b.priceInr;

export function feeText(row: ChallengeRow): string {
  const listed = formatMoney(row.size.price, row.program.priceCurrency);
  return row.program.priceCurrency === 'INR' ? listed : `${listed} (about ${formatMoney(row.priceInr, 'INR')})`;
}

function accountText(row: ChallengeRow): string {
  return formatAccountSize(row.size.accountSize, row.program.accountCurrency);
}

export function describeRow(row: ChallengeRow): string {
  // Drop size ranges such as "($2.5K–$25K)": the account size follows anyway.
  const program = row.program.program.replace(/ \([$₹][^)]*\)/, '');
  const name = firmName(row);
  return `${name}${name.endsWith('s') ? "'" : "'s"} ${program} (${accountText(row)} account) at ${feeText(row)}`;
}

/** Names other firms selling the same account size at the same fee, or '' when there is no tie. */
export function tieText(row: ChallengeRow, rows: ChallengeRow[]): string {
  const names = new Set(
    rows
      .filter((r) => r.program.firmId !== row.program.firmId && r.priceInr === row.priceInr && r.accountSizeUsd === row.accountSizeUsd)
      .map(firmName),
  );
  if (!names.size) return '';
  return ` ${[...names].join(' and ')} ${names.size === 1 ? 'charges' : 'charge'} the same for that size.`;
}

/** Table columns after the firm/program cell. Shared so the app and prerender match. */
export const CHEAPEST_COLUMNS: Array<{ label: string; get: (row: ChallengeRow) => string }> = [
  { label: 'Account', get: accountText },
  { label: 'Fee', get: feeText },
  { label: 'Fee % of account', get: (r) => `${r.feePctOfAccount}%` },
  { label: 'Steps', get: (r) => STEP_LABELS[r.program.stepType] },
  { label: 'Target', get: (r) => formatTargets(r.program) },
  { label: 'Daily loss', get: (r) => (r.program.dailyLossPct === null ? 'None' : `${r.program.dailyLossPct}%`) },
  {
    label: 'Max loss',
    get: (r) =>
      r.program.maxLossPct === null
        ? 'Not confirmed'
        : `${r.program.maxLossPct}%${r.program.maxLossType ? ` ${LOSS_TYPE_LABELS[r.program.maxLossType].replace('EOD', 'End-of-day').toLowerCase()}` : ''}`,
  },
  { label: 'Fee refunded', get: (r) => (r.program.refundableFee === null ? 'Not confirmed' : r.program.refundableFee ? 'Yes' : 'No') },
];

export interface CheapestSection {
  id: string;
  heading: string;
  intro: string;
  rows: ChallengeRow[];
}

export interface CheapestPageContent {
  intro: string[];
  sections: CheapestSection[];
  hidden: { heading: string; items: string[] };
  tableNote: string;
  faq: FaqItem[];
}

export function buildCheapestPage(source: ChallengeRow[] = toRows()): CheapestPageContent | null {
  if (!source.length) return null;
  const all = [...source].sort(byFee);
  const cheapest = all[0];

  const perFirm = all.filter((row, i) => all.findIndex((r) => r.program.firmId === row.program.firmId) === i);
  const usd = all.filter((r) => r.program.accountCurrency === 'USD');
  const cheapestPerSize = (rows: ChallengeRow[], sizes: number[]) =>
    sizes.map((size) => rows.find((r) => r.size.accountSize === size)).filter((r): r is ChallengeRow => Boolean(r));
  const bySize = cheapestPerSize(usd, COMPARED_SIZES_USD);
  const byRupeeSize = cheapestPerSize(all.filter((r) => r.program.accountCurrency === 'INR'), COMPARED_SIZES_INR);
  const value = [...usd].sort(byCost).slice(0, 10);

  const firmCount = perFirm.length;
  const checked = formatVerified(all.map((r) => r.program.verifiedAt).sort().at(-1)!);
  const hundredK = bySize.find((r) => r.size.accountSize === 100000);
  const inIndia = all.find((r) => r.program.availableInIndia === true);
  const inRupees = all.find((r) => r.program.priceCurrency === 'INR');
  const refundable = all.find((r) => r.program.refundableFee === true);

  const faq: FaqItem[] = [
    {
      q: 'What is the cheapest prop firm challenge?',
      a: `Among the ${firmCount} firms we have checked size by size, the lowest fee is ${describeRow(cheapest)}.${tieText(cheapest, all)} Firms we have not checked yet may sell a cheaper one.`,
    },
  ];
  if (hundredK) {
    faq.push({
      q: 'What is the cheapest $100K prop firm challenge?',
      a: `The lowest $100K fee we have checked is ${describeRow(hundredK)}. Its loss limits are ${hundredK.program.dailyLossPct === null ? 'no daily limit' : `${hundredK.program.dailyLossPct}% a day`} and ${hundredK.program.maxLossPct}% overall, so compare the rules as well as the price.`,
    });
  }
  if (inIndia) {
    faq.push({
      q: 'Which is the cheapest prop firm for Indian traders?',
      a: `The lowest fee from a checked firm that does not list India as restricted is ${describeRow(inIndia)}.${tieText(inIndia, all)}${
        inRupees && inRupees.key !== inIndia.key
          ? ` The lowest fee charged in rupees is ${describeRow(inRupees)}.`
          : ''
      } Some offshore forex firms, including FTMO and FundedNext, are on the RBI Alert List.`,
    });
  }
  if (refundable) {
    faq.push({
      q: 'Do cheap prop firms refund the challenge fee?',
      a: `Some do, usually with a payout after you pass. The cheapest one we have checked with a refundable fee is ${describeRow(refundable)}. If you fail, the fee is not returned.`,
    });
  }
  const rangeFor = (size: number) => {
    const rows = usd.filter((r) => r.size.accountSize === size);
    return rows.length > 1 ? { low: rows[0], high: rows[rows.length - 1] } : null;
  };
  const tenK = rangeFor(10000);
  const hundredKRange = rangeFor(100000);
  if (tenK || hundredKRange) {
    const part = (label: string, r: { low: ChallengeRow; high: ChallengeRow }) =>
      `a ${label} account costs from ${feeText(r.low)} at ${firmName(r.low)} up to ${feeText(r.high)} at ${firmName(r.high)}`;
    faq.push({
      q: 'How much does a prop firm challenge cost?',
      a: `At the firms we have checked, ${[tenK && part('$10,000', tenK), hundredKRange && part('$100,000', hundredKRange)]
        .filter(Boolean)
        .join(', and ')}. The fee is paid once per attempt and is lost if you fail.`,
    });
  }
  const free = all.filter((r) => r.size.price === 0);
  faq.push({
    q: 'Is there a free prop firm?',
    a: free.length
      ? `Yes, ${free.map(describeRow).join('; ')} has no fee to start. Check what you pay later, such as a monthly or activation fee.`
      : `Not among the ${firmCount} firms we have checked: every challenge we list charges a fee. The lowest is ${describeRow(cheapest)}. Be careful with offers of free funded accounts, which often hide another charge.`,
  });
  faq.push({
    q: 'Do these fees include discount codes?',
    a: 'No. They are list prices. Firms run sales often, so the price at checkout may be lower. Your bank or card may also add currency conversion charges on fees in dollars or euros.',
  });

  return {
    intro: [
      `The cheapest prop firm challenge we have checked is ${describeRow(cheapest)}, as of ${checked}.${tieText(cheapest, all)}${
        hundredK ? ` For a $100,000 account, the cheapest is ${describeRow(hundredK)}.` : ''
      }`,
      `This page ranks ${all.length} account sizes from ${firmCount} firms: ${perFirm.map(firmName).sort((a, b) => a.localeCompare(b)).join(', ')}. Each fee was read from the firm's own website, last checked ${checked}. Other firms may be cheaper; we add them here once their fees are checked.`,
    ],
    sections: [
      {
        id: 'lowest-fees',
        heading: 'The 10 lowest challenge fees',
        intro: 'The least you can pay to start, whatever the account size. The smallest fees buy the smallest accounts.',
        rows: all.slice(0, 10),
      },
      {
        id: 'by-firm',
        heading: 'Cheapest challenge at each firm',
        intro: 'The lowest-priced account each firm sells.',
        rows: perFirm,
      },
      {
        id: 'by-size',
        heading: 'Cheapest by account size, in dollars',
        intro: 'The lowest fee for the same dollar balance. Rupee accounts have their own table below.',
        rows: bySize,
      },
      {
        id: 'by-rupee-size',
        heading: 'Cheapest by account size, in rupees',
        intro: 'The lowest fee for the same rupee balance at Indian-market firms. Most of these accounts are simulated, and rules differ a lot between firms.',
        rows: byRupeeSize,
      },
      {
        id: 'best-value',
        heading: 'Lowest cost per $10,000 of account',
        intro: `A larger account often costs less for each dollar of balance. The lowest here works out at ${formatMoney(value[0]?.costPer10k ?? 0, 'USD')} per $10,000.`,
        rows: value,
      },
    ].filter((s) => s.rows.length > 0),
    hidden: {
      heading: 'What a low fee can hide',
      items: [
        'Tight loss limits. A cheap account with a small daily or trailing limit is easier to lose, and a second attempt costs another fee.',
        'A second payment. Some firms charge a small fee to start and another when you pass. The 5%ers Bootcamp works this way, so we list its total.',
        'No refund. Some firms return the fee with a payout after you pass, and some never do.',
        'A small account. 80% of a 5% profit on a $5,000 account is $200, so work out what a payout would really be worth.',
        'Payout conditions. Check the consistency rule, minimum days and minimum payout before you compare prices.',
      ],
    },
    tableNote: `Fees are list prices before discount codes. ₹ amounts use ECB reference rates from ${formatVerified(FX_DATE)}. Confirm the price on the firm's website before you buy.`,
    faq,
  };
}

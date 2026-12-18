/**
 * Monthly "Prop firm fees in India" report: figures for journalists and bloggers to cite, and the
 * same records as a CSV file. Every number is computed from the checked challenge records.
 *
 * Pure module: imported by the React app and by the api-server (prerender, sitemap, CSV route).
 */
import { firms } from '../data/firms';
import { getIndianFirmProfile } from '../data/indianFirmProfiles';
import {
  FX_DATE,
  FX_INR,
  STEP_LABELS,
  formatAccountSize,
  formatMoney,
  formatVerified,
  toRows,
  type ChallengeRow,
  type ProgramStepType,
} from './challengeData';
import { CHEAPEST_PATH, feeText, rowFirm } from './cheapestPage';
import { getFirmPath } from './firmService';
import type { GuideCell, GuidePage } from './guidePages';
import { INDIA_PATH, getIndiaFacts } from './indiaPage';
import { RBI_ALERT_LIST_FIRM_IDS, RBI_ALERT_LIST_URL } from './rbiAlert';
import { getSiteFacts } from './siteFacts';

export const REPORT_PATH = '/prop-firm-fees-india-report';
export const REPORT_CSV_PATH = '/data/prop-firm-fees-india.csv';

const inr = (n: number) => formatMoney(Math.round(n), 'INR');
const cell = (text: string): GuideCell => ({ text });
const LAKH = 100000;

/** Account size in rupees. */
const accountInr = (r: ChallengeRow) => r.size.accountSize * FX_INR[r.program.accountCurrency];
/** Fee for each ₹1 lakh of account size: compares accounts of different sizes. */
const perLakh = (r: ChallengeRow) => r.priceInr / (accountInr(r) / LAKH);

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const isIndian = (r: ChallengeRow) => Boolean(getIndianFirmProfile(r.program.firmId));
const takesUpi = (firmId: number) => /\bUPI\b/.test(getIndiaFacts(firmId)?.payWith ?? '');
const firmName = (r: ChallengeRow) => rowFirm(r)!.name;

/** "December 2026" from the latest check. */
export function reportEdition(rows: ChallengeRow[] = toRows()): string {
  const latest = rows.map((r) => r.program.verifiedAt).sort().at(-1)!;
  return new Date(`${latest}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

const BANDS: Array<[string, number, number]> = [
  ['Up to ₹1 lakh', 0, LAKH],
  ['Over ₹1 lakh, up to ₹5 lakh', LAKH, 5 * LAKH],
  ['Over ₹5 lakh, up to ₹15 lakh', 5 * LAKH, 15 * LAKH],
  ['Over ₹15 lakh', 15 * LAKH, Infinity],
];

export function buildFeesReport(): GuidePage {
  const rows = toRows();
  const facts = getSiteFacts(rows);
  const edition = reportEdition(rows);
  const firmIds = [...new Set(rows.map((r) => r.program.firmId))];
  const indian = rows.filter(isIndian);
  const abroad = rows.filter((r) => !isIndian(r));
  const indianPerLakh = median(indian.map(perLakh));
  const abroadPerLakh = median(abroad.map(perLakh));
  const tenLakh = rows.filter((r) => r.program.accountCurrency === 'INR' && r.size.accountSize === 10 * LAKH).map((r) => r.priceInr);
  const upiFirms = firmIds.filter(takesUpi).length;
  const byStep = (step: ProgramStepType) => rows.filter((r) => r.program.stepType === step);
  const instantPerLakh = median(byStep('instant').map(perLakh));
  const twoStepPerLakh = median(byStep('2step').map(perLakh));
  const instantRatio = Math.round((instantPerLakh / twoStepPerLakh) * 10) / 10;

  const firmRows = firms
    .filter((f) => firmIds.includes(f.id))
    .map((f) => ({ firm: f, own: rows.filter((r) => r.program.firmId === f.id).sort((a, b) => a.priceInr - b.priceInr) }))
    .sort((a, b) => median(a.own.map(perLakh)) - median(b.own.map(perLakh)));

  return {
    path: REPORT_PATH,
    label: 'Prop firm fees report',
    eyebrow: `DATA REPORT · ${edition.toUpperCase()}`,
    title: `Prop Firm Fees in India: ${edition} Report`,
    description: `What prop firm challenges cost in India in ${edition}: ${facts.sizeCount} account sizes from ${facts.firmCount} firms, with median fees, fees per ₹1 lakh and a free CSV.`,
    h1: `Prop firm fees in India: ${edition} report`,
    intro: [
      `We read the fees of ${facts.sizeCount} prop firm accounts at ${facts.firmCount} firms on the firms' own websites, last checked ${facts.lastChecked}. The median fee works out to ${inr(median(rows.map(perLakh)))} for each ₹1 lakh of account size.`,
      `Indian firms charge a median ${inr(indianPerLakh)} per ₹1 lakh, against ${inr(abroadPerLakh)} at the international firms we checked. All figures are list prices before discount codes.`,
    ],
    sections: [
      {
        id: 'findings',
        heading: 'Key findings',
        items: [
          `The lowest fee is ${facts.cheapestText}`,
          `A ₹10 lakh account costs between ${inr(Math.min(...tenLakh))} and ${inr(Math.max(...tenLakh))}, with a median of ${inr(median(tenLakh))}, across ${tenLakh.length} accounts.`,
          `Instant funding costs a median ${inr(instantPerLakh)} per ₹1 lakh, ${instantRatio} times the ${inr(twoStepPerLakh)} of a two-step challenge.`,
          `${upiFirms} of the ${facts.firmCount} firms take UPI for the fee.`,
          `${RBI_ALERT_LIST_FIRM_IDS.length} of the ${facts.firmCount} firms, ${facts.rbiFirms.join(' and ')}, are named on the RBI Alert List of unauthorised forex platforms.`,
        ],
      },
      {
        id: 'by-size',
        heading: 'Fees by account size',
        table: {
          columns: ['Account size', 'Accounts', 'Lowest fee', 'Median fee', 'Highest fee'],
          rows: BANDS.map(([label, low, high]) => {
            const fees = rows.filter((r) => accountInr(r) > low && accountInr(r) <= high).map((r) => r.priceInr);
            return [cell(label), cell(String(fees.length)), cell(inr(Math.min(...fees))), cell(inr(median(fees))), cell(inr(Math.max(...fees)))];
          }),
          note: `Dollar and euro accounts are converted to rupees with European Central Bank reference rates of ${formatVerified(FX_DATE)}.`,
        },
      },
      {
        id: 'by-type',
        heading: 'Fees by type of account',
        table: {
          columns: ['Type', 'Accounts', 'Median fee per ₹1 lakh'],
          rows: (['1step', '2step', '3step', 'instant'] as ProgramStepType[])
            .filter((s) => byStep(s).length > 0)
            .map((s) => [cell(STEP_LABELS[s]), cell(String(byStep(s).length)), cell(inr(median(byStep(s).map(perLakh))))]),
        },
      },
      {
        id: 'by-firm',
        heading: 'Fees by firm',
        table: {
          columns: ['Firm', 'Lowest fee', 'Median fee per ₹1 lakh', 'UPI'],
          rows: firmRows.map(({ firm, own }) => [
            { text: firm.name, href: getFirmPath(firm), small: `${own.length} accounts, checked ${formatVerified(own.map((r) => r.program.verifiedAt).sort().at(-1)!)}` },
            { text: feeText(own[0]), small: formatAccountSize(own[0].size.accountSize, own[0].program.accountCurrency) },
            cell(inr(median(own.map(perLakh)))),
            cell(takesUpi(firm.id) ? 'Yes' : 'No'),
          ]),
          note: 'Lowest first by median fee per ₹1 lakh. A low fee does not make a firm safe or likely to pay out.',
        },
      },
      {
        id: 'method',
        heading: 'How the figures are made',
        items: [
          "Each fee is the list price on the firm's own website on the date shown, before discount codes and add-ons.",
          'Fee per ₹1 lakh is the fee divided by the account size in lakh, so a ₹999 fee for a ₹50,000 account counts as ₹1,998 per ₹1 lakh.',
          'Medians are taken across accounts, so a firm that sells many sizes counts more than a firm that sells few.',
          `"Indian firms" are the firms built for NSE and BSE trading: ${[...new Set(indian.map(firmName))].sort().join(', ')}.`,
          `Download every account behind this report as a CSV file: ${REPORT_CSV_PATH}. If you use these figures, please link to this page.`,
        ],
        sources: [
          { label: 'Download the data (CSV)', href: REPORT_CSV_PATH },
          { label: 'RBI Alert List', href: RBI_ALERT_LIST_URL },
        ],
      },
    ],
    faqHeading: 'Questions about prop firm fees',
    faq: [
      { q: 'How much does a prop firm challenge cost in India?', a: `Across the ${facts.sizeCount} accounts we checked, fees run from ${inr(Math.min(...rows.map((r) => r.priceInr)))} to ${inr(Math.max(...rows.map((r) => r.priceInr)))}. The median for a ₹10 lakh account is ${inr(median(tenLakh))}.` },
      {
        q: 'Are Indian prop firms cheaper than international ones?',
        a: `${indianPerLakh < abroadPerLakh ? 'Yes' : 'No'}, if you compare the fee for each rupee of account size. Indian firms charge a median ${inr(indianPerLakh)} per ₹1 lakh, against ${inr(abroadPerLakh)} at the international firms we checked. Indian firms sell smaller accounts for NSE and BSE trading and take payment in rupees.${isIndian(facts.cheapest) ? ' The lowest single fee is at an Indian firm.' : ''}`,
      },
      { q: 'How often is this report updated?', a: 'Every month, after the fees are checked again. The edition and the check dates are shown at the top.' },
      { q: 'Can I use these figures in an article?', a: 'Yes. The figures and the CSV are free to reuse under the Creative Commons Attribution 4.0 licence (CC BY 4.0). Please link to this page as the source, and give the edition month.' },
    ],
    links: [
      { label: 'Cheapest prop firms', href: CHEAPEST_PATH },
      { label: 'Best prop firms in India', href: INDIA_PATH },
      { label: 'Prop firm finder', href: '/prop-firm-finder' },
      { label: 'How we check the data', href: '/about#how-we-check-data' },
    ],
  };
}

const CSV_COLUMNS = [
  'firm', 'firm_page', 'program', 'type', 'account_size', 'account_currency', 'fee', 'fee_currency', 'fee_inr',
  'phase1_target_pct', 'daily_loss_pct', 'max_loss_pct', 'max_loss_type', 'profit_split_pct', 'rbi_alert_list', 'source_url', 'checked',
];

const csvValue = (v: string | number | null) => {
  const s = v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Every checked account, one row each. */
export function feesCsv(): string {
  const lines = toRows()
    .sort((a, b) => firmName(a).localeCompare(firmName(b)) || a.program.id.localeCompare(b.program.id) || a.size.accountSize - b.size.accountSize)
    .map((r) => {
      const p = r.program;
      return [
        firmName(r), `https://propfirmmarket.in${getFirmPath(rowFirm(r)!)}`, p.program, STEP_LABELS[p.stepType], r.size.accountSize, p.accountCurrency,
        r.size.price, p.priceCurrency, r.priceInr, p.profitTargets[0] ?? null, p.dailyLossPct, p.maxLossPct, p.maxLossType,
        p.profitSplitPct, RBI_ALERT_LIST_FIRM_IDS.includes(p.firmId) ? 'yes' : 'no', p.sourceUrl, p.verifiedAt,
      ].map(csvValue).join(',');
    });
  return [CSV_COLUMNS.join(','), ...lines].join('\n') + '\n';
}

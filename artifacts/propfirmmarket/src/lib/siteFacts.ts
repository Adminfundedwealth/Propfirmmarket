/**
 * Headline facts about the data on the site, for the opening lines of key pages, the About page
 * and /llms.txt. Every number is computed from the checked records, so the pages agree.
 */
import { FX_DATE, formatVerified, toRows, type ChallengeRow } from './challengeData';
import { describeRow, tieText } from './cheapestPage';
import { firms } from '../data/firms';
import { RBI_ALERT_LIST_DATE, RBI_ALERT_LIST_FIRM_IDS, RBI_ALERT_LIST_URL } from './rbiAlert';
import { INFO_PAGES, type InfoPage, type InfoSection } from './sitePages';

export interface SiteFacts {
  firmCount: number;
  sizeCount: number;
  /** Most recent check, as "13 Dec 2026". */
  lastChecked: string;
  /** Oldest check still on the site. */
  firstChecked: string;
  cheapest: ChallengeRow;
  /** "IndieFunded's 2-Step Challenge (₹50,000 account) at ₹999. NiftyProp charges the same for that size." */
  cheapestText: string;
  rbiFirms: string[];
}

export function getSiteFacts(rows: ChallengeRow[] = toRows()): SiteFacts {
  const dates = rows.map((r) => r.program.verifiedAt).sort();
  const sorted = [...rows].sort((a, b) => a.priceInr - b.priceInr);
  const cheapest = sorted[0];
  return {
    firmCount: new Set(rows.map((r) => r.program.firmId)).size,
    sizeCount: rows.length,
    lastChecked: formatVerified(dates.at(-1)!),
    firstChecked: formatVerified(dates[0]),
    cheapest,
    cheapestText: `${describeRow(cheapest)}.${tieText(cheapest, sorted)}`,
    rbiFirms: firms.filter((f) => RBI_ALERT_LIST_FIRM_IDS.includes(f.id)).map((f) => f.name),
  };
}

/** Two-sentence direct answer for the top of the homepage and the firm directory. */
export function siteSummary(f: SiteFacts = getSiteFacts()): string {
  return `We have read the fees and rules of ${f.firmCount} prop firms on their own websites, ${f.sizeCount} account sizes in all, last checked ${f.lastChecked}. The lowest fee we found is ${f.cheapestText}`;
}

/** Opening lines of the firm directory. */
export function directorySummary(f: SiteFacts = getSiteFacts()): string {
  return `${siteSummary(f)} The other ${firms.length - f.firmCount} listed firms have shorter profiles that have not been checked account by account yet.`;
}

/** How the data is checked. Shown on the About page. */
export function methodologySection(f: SiteFacts = getSiteFacts()): InfoSection {
  return {
    id: 'how-we-check-data',
    heading: 'How we check the data',
    blocks: [
      { p: `We have checked ${f.firmCount} firms account size by account size: ${f.sizeCount} sizes in all. The checks on the site today were made between ${f.firstChecked} and ${f.lastChecked}.` },
      { ul: [
        "For each account we read the fee, account size, profit target, daily and maximum loss limits, profit split and payout rules on the firm's own website, and we record the date we read them.",
        'Each firm review links to the page the numbers came from.',
        `Prices in other currencies are converted to rupees with the European Central Bank reference rates of ${formatVerified(FX_DATE)}. The fee the firm charges you can differ.`,
        `We check firm names against the [RBI Alert List](${RBI_ALERT_LIST_URL}) (version of ${RBI_ALERT_LIST_DATE}). ${f.rbiFirms.join(' and ')} are named on it, so every page about them shows a warning and the [prop firm finder](/prop-firm-finder) leaves them out.`,
        'Index lot sizes come from the NSE lot size file and are dated on the [position size calculator](/position-size-calculator).',
        'If a firm does not state a rule clearly, we write "Not confirmed" instead of guessing.',
        `The other ${firms.length - f.firmCount} firms in the directory have shorter profiles that have not been checked size by size yet.`,
      ] },
    ],
  };
}

/** The About page with the data section after "How we review firms". */
export function getAboutPage(): InfoPage {
  const about = INFO_PAGES.about;
  const at = about.sections.findIndex((s) => s.id === 'how-we-review') + 1;
  return { ...about, sections: [...about.sections.slice(0, at), methodologySection(), ...about.sections.slice(at)] };
}

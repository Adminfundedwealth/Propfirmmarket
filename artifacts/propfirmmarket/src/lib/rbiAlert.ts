/**
 * RBI Alert List status for directory firms. The list names entities that are not authorised to
 * deal in forex or run a forex trading platform in India, or that appear to promote them.
 *
 * Pure module: imported by the React app and by the api-server prerender.
 * When the RBI updates the list, change the date and ids here; every page follows.
 */
import type { Firm } from '../data/firms';
import { formatVerified } from './challengeData';

export const RBI_ALERT_LIST_URL = 'https://rbi.org.in/Scripts/Bs_viewcontent.aspx?Id=4235';
/** "Updated as on" date printed on the RBI page when we read it. */
export const RBI_ALERT_LIST_DATE = formatVerified('2025-11-19');

/** Firms named on the list: FTMO, and FundedNext as fundednext.com. */
export const RBI_ALERT_LIST_FIRM_IDS = [1, 4];
/** FundedNext Futures is not named separately, but shares the listed fundednext.com website. */
const SHARES_LISTED_WEBSITE_IDS = [62];

/**
 * We do not promote firms tied to the Alert List: no promo code, no "visit" link, no /go redirect.
 * Their profile, fees and rules stay. Links to official pages we cite as a source also stay.
 */
export function isPromotionPaused(firm: { id: number }): boolean {
  return RBI_ALERT_LIST_FIRM_IDS.includes(firm.id) || SHARES_LISTED_WEBSITE_IDS.includes(firm.id);
}

const INDIA_TAG = /^india([ -]friendly)?$/i;

/** Drops "India" / "India Friendly" labels from firms tied to the Alert List; others are unchanged. */
export function withoutIndiaTags(firm: Firm): Firm {
  if (!isPromotionPaused(firm)) return firm;
  const keep = (list: string[]) => list.filter((tag) => !INDIA_TAG.test(tag));
  return { ...firm, tags: keep(firm.tags), features: keep(firm.features), profileTags: keep(firm.profileTags) };
}

export const PROMOTION_PAUSED_NOTE =
  "We do not list promo codes or a visit link for this firm because of the RBI Alert List warning on this page. Official pages are linked only as sources for fees.";

/** Warning for the firm's own page, or null when it does not apply. */
export function getRbiWarning(firm: Pick<Firm, 'id' | 'name'>): string | null {
  const risk =
    'The RBI says residents of India who deal in forex with unauthorised persons can face penalties under FEMA. This is general information, not legal advice.';
  if (RBI_ALERT_LIST_FIRM_IDS.includes(firm.id)) {
    return `Traders in India: ${firm.name} is named on the Reserve Bank of India's Alert List of unauthorised forex trading platforms (updated ${RBI_ALERT_LIST_DATE}). ${risk}`;
  }
  if (SHARES_LISTED_WEBSITE_IDS.includes(firm.id)) {
    return `Traders in India: ${firm.name} is not named separately, but it uses the same website as FundedNext, which is named on the Reserve Bank of India's Alert List of unauthorised forex trading platforms (updated ${RBI_ALERT_LIST_DATE}). ${risk}`;
  }
  return null;
}

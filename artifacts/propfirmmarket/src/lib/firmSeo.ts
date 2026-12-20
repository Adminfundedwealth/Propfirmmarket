import type { Firm } from '../data/firms';
import { formatMoney, formatVerified, getProgramsByFirmId, toRows } from './challengeData';
import { isPromotedFirm } from './firmContent';
import { cheapestFutures, futuresFeeText, getFuturesProgramsByFirmId } from './futuresData';

const TYPE_TEXT: Record<Firm['ctype'], string> = {
  '1step': '1-step',
  '2step': '2-step',
  instant: 'instant funding',
  '24h': '24-hour',
};

export interface FirmSeo {
  title: string;
  heading: string;
  /** Search description and the direct answer at the top of the firm page. */
  description: string;
}

/**
 * "Review" is used only where we have checked the firm's own fees and rules, and never for our own
 * firm, which we cannot review independently.
 */
export function getFirmSeo(firm: Firm): FirmSeo {
  const programs = getProgramsByFirmId(firm.id);
  const rows = toRows(programs);

  const futures = getFuturesProgramsByFirmId(firm.id);
  const best = rows.length === 0 ? cheapestFutures(futures) : null;
  if (best && !isPromotedFirm(firm)) {
    const checked = futures.map((p) => p.verifiedAt).reduce((a, b) => (b > a ? b : a));
    const sizes = futures.reduce((n, p) => n + p.sizes.length, 0);
    return {
      title: `${firm.name} Review ${checked.slice(0, 4)}: Fees, Rules & Payouts`,
      heading: `${firm.name} review: fees, rules and payouts`,
      description: `${/futures$/i.test(firm.name) ? firm.name : `${firm.name} futures`} accounts start at ${futuresFeeText(best.program, best.size)}. Compare ${sizes} accounts: targets, loss limits and activation fees, checked on ${formatVerified(checked)}.`,
    };
  }

  if (rows.length === 0) {
    const market = firm.market === 'india' ? 'Indian market' : firm.market;
    const type = TYPE_TEXT[firm.ctype];
    const offer = firm.price === 0
      ? `${type} program with no challenge fee`
      : `${type} challenge from $${firm.price} (₹${firm.inrPrice.toLocaleString('en-IN')})`;
    return {
      title: `${firm.name}: Price, Profit Split & Rules | PropFirmMarket`,
      heading: `${firm.name}: price, profit split and rules`,
      description: `${firm.name} is listed under ${market} prop firms, with ${/^[aeiou]/.test(type) ? 'an' : 'a'} ${offer}. Listed split: ${firm.split}%. Confirm terms with the firm.`,
    };
  }

  const cheapest = rows.reduce((a, b) => (b.priceInr < a.priceInr ? b : a));
  const currency = cheapest.program.priceCurrency;
  const rupees = currency === 'INR' ? '' : ` (about ${formatMoney(cheapest.priceInr, 'INR')})`;
  const fee = `${formatMoney(cheapest.size.price, currency)}${rupees}`;
  const checked = programs.map((p) => p.verifiedAt).reduce((a, b) => (b > a ? b : a));
  const year = checked.slice(0, 4);
  const sizes = `${rows.length} account size${rows.length === 1 ? '' : 's'}`;
  const own = isPromotedFirm(firm);
  // Month of the latest check plus the lowest fee in rupees: most searches are a firm name, and this
  // is what a trader in India wants to see before clicking.
  const month = new Date(`${checked}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  const fromInr = formatMoney(cheapest.priceInr, 'INR');
  return {
    title: own
      ? `${firm.name} (${month}): Fees from ${fromInr} & Rules`
      : `${firm.name} Review (${month}): Fees from ${fromInr} & Rules`,
    heading: own ? `${firm.name} fees, rules and payouts` : `${firm.name} review: fees, rules and payouts`,
    description: `${firm.name} fees start at ${fee}. Compare ${sizes}, targets, loss limits and payouts, checked on its website on ${formatVerified(checked)}.`,
  };
}

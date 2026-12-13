import type { Firm } from '../data/firms';
import { formatMoney, formatVerified, getProgramsByFirmId, toRows } from './challengeData';
import { isPromotedFirm } from './firmContent';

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

  if (rows.length === 0) {
    const market = firm.market === 'india' ? 'Indian market' : firm.market;
    const type = TYPE_TEXT[firm.ctype];
    const offer = firm.price === 0
      ? `${type} program with no challenge fee`
      : `${type} challenge from $${firm.price} (₹${firm.inrPrice.toLocaleString('en-IN')})`;
    return {
      title: `${firm.name}: Price, Profit Split & Rules | PropFirmMarket`,
      heading: `${firm.name}: price, profit split and rules`,
      description: `${firm.name} is listed under ${market} prop firms, with ${/^[aeiou]/.test(type) ? 'an' : 'a'} ${offer}. Listed profit split: ${firm.split}%. Confirm current terms with the firm.`,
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
  return {
    title: own
      ? `${firm.name} Fees, Rules & Payouts ${year}`
      : `${firm.name} Review ${year}: Fees, Rules & Payouts`,
    heading: own ? `${firm.name} fees, rules and payouts` : `${firm.name} review: fees, rules and payouts`,
    description: `${firm.name} fees start at ${fee}. Compare ${sizes}, profit targets, loss limits and payout rules, checked on its website on ${formatVerified(checked)}.`,
  };
}

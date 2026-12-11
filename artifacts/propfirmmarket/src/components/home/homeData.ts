import { firms, type Firm } from '@/data/firms';
import { hasListedPromoCode } from '@/lib/firmService';

export const MARKET_LABELS: Record<Firm['market'], string> = {
  forex: 'Forex',
  futures: 'Futures',
  crypto: 'Crypto',
};

export const CHALLENGE_LABELS: Record<Firm['ctype'], string> = {
  '1step': '1-Step',
  '2step': '2-Step',
  instant: 'Instant',
  '24h': '24-Hour',
};

const PAYMENT_LABELS: Record<string, string> = {
  upi: 'UPI',
  paytm: 'Paytm',
  card: 'Card',
  bank: 'Bank',
  crypto: 'Crypto',
  paypal: 'PayPal',
};

// India-first order: local methods before international ones.
const PAYMENT_ORDER = ['upi', 'paytm', 'card', 'bank', 'crypto', 'paypal'];

export function paymentLabels(firm: Firm): string[] {
  return [...firm.payment]
    .sort((a, b) => PAYMENT_ORDER.indexOf(a) - PAYMENT_ORDER.indexOf(b))
    .map((method) => PAYMENT_LABELS[method] ?? method);
}

export function acceptsUpi(firm: Firm): boolean {
  return firm.payment.includes('upi');
}

export function hasInrPrice(firm: Firm): boolean {
  return firm.inrPrice > 0;
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export function formatInr(value: number): string {
  return inr.format(value);
}

export function formatUsd(value: number): string {
  return usd.format(value);
}

/** Firms not marked as closed to Indian residents. */
export const indiaFirms = firms.filter((firm) => !firm.indiaBanned);

export const homeStats = {
  firms: indiaFirms.length,
  codes: indiaFirms.filter(hasListedPromoCode).length,
  upi: indiaFirms.filter(acceptsUpi).length,
};

export type SortKey = 'price' | 'split' | 'payout';

export function sortFirms(list: Firm[], key: SortKey): Firm[] {
  const copy = [...list];
  if (key === 'price') {
    // Firms without a listed rupee price go last.
    return copy.sort((a, b) => {
      if (hasInrPrice(a) !== hasInrPrice(b)) return hasInrPrice(a) ? -1 : 1;
      return a.inrPrice - b.inrPrice;
    });
  }
  if (key === 'split') return copy.sort((a, b) => b.split - a.split || a.inrPrice - b.inrPrice);
  return copy.sort((a, b) => a.payoutDays - b.payoutDays || b.split - a.split);
}

/** Firms with a listed code, cheapest rupee price first. */
export const dealFirms = sortFirms(indiaFirms.filter(hasListedPromoCode), 'price');

export function findFirm(id: number): Firm | undefined {
  return firms.find((firm) => firm.id === id);
}

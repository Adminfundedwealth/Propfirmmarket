/**
 * Company details, market access and policy facts for the Indian-market firms (ids 100-108).
 * Read from each firm's own website on PROFILE_CHECKED. Fees and rules are NOT repeated here:
 * they come from the verified challenge records, so there is one source for every number.
 *
 * Rules for editing: state only what the linked page says, write "not stated" where it is silent,
 * and never add ratings, payout claims or complaints we cannot link to.
 */
export const PROFILE_CHECKED = '2026-12-13';

export interface SourceLink {
  label: string;
  href: string;
}

export interface IndianFirmProfile {
  firmId: number;
  /** Company behind the brand, as the firm names it, or null when its site does not name one. */
  legalName: string | null;
  /** City or state, as stated on the site. */
  place: string;
  /** Registration date or year and where it comes from. */
  registered: string;
  /** Company facts in one or two sentences. */
  company: string;
  /** What each account can trade. */
  indexOptions: string;
  optionSelling: string;
  futures: string;
  stocks: string;
  overnight: string;
  /** Refund before you start trading. */
  refundBeforeTrading: string;
  suits: string;
  thinkTwice: string;
  /** Payout conditions beyond the timing and split in the challenge records. */
  payoutConditions: string[];
  /** Points in the firm's own terms or pages that a buyer should notice. */
  watch: string[];
  sources: SourceLink[];
}

const INDIE_COMPANY =
  'The company was incorporated on 25 August 2026, with CIN U85499RJ2026PTC117436 and a registered office in Pilani, Rajasthan.';
const INDIE_INSTANT_PAYOUT =
  'On Instant accounts, the first 3% of profit cannot be withdrawn, and your best day may be no more than 25% of profit (15% on the 30-day cycle).';
const INDIE_PAYOUT = [
  'You need at least 3 trading days in the payout cycle, no rule breach, approved KYC, and a UPI ID or bank account in your own name.',
  INDIE_INSTANT_PAYOUT,
];
const INDIE_REFUND = 'Full refund within 7 days of payment if you have not placed a trade.';
const SHOP_POLICY =
  'The refund policy reads like a general online shop policy. It mentions flowers and food, and it says approved refunds take 16 to 30 days.';

export const indianFirmProfiles: IndianFirmProfile[] = [
  {
    firmId: 100,
    legalName: null,
    place: 'Courts in New Delhi',
    registered: 'Not stated',
    company:
      'The website and its terms do not name a registered company or give an office address. The terms put disputes under the courts in New Delhi.',
    indexOptions: 'NIFTY, BANKNIFTY, SENSEX, FINNIFTY',
    optionSelling: 'No',
    futures: 'Yes, including MCX commodities',
    stocks: 'Yes, cash, futures and options',
    overnight: 'Monday to Thursday on evaluations; not on Instant',
    refundBeforeTrading: 'Full refund within 48 hours if the account has not been opened or traded.',
    suits: 'traders who want stocks, futures and commodities as well as index options, and who trade by buying options rather than selling them.',
    thinkTwice: 'you sell options, or you need to see a registered company name before you pay.',
    payoutConditions: [
      'The minimum payout is ₹2,500.',
      'Payouts go to an Indian bank account. UPI is used for amounts under ₹1 lakh per cycle.',
      'On a funded 2-Step account, your best day may be no more than 40% of total profit.',
    ],
    watch: [
      'The website does not name the company you are paying.',
      'The 90% split needs a ₹999 add-on. Without it the split is 80%.',
      'The rules page and the FAQ disagree on holding positions over the weekend. We show the stricter one, so ask support in writing.',
    ],
    sources: [
      { label: 'Terms', href: 'https://www.fundedwealth.com/terms/' },
      { label: 'Refund policy', href: 'https://www.fundedwealth.com/refund/' },
      { label: 'FAQ', href: 'https://www.fundedwealth.com/faq/' },
    ],
  },
  {
    firmId: 101,
    legalName: 'IndieFunded Private Limited',
    place: 'Pilani, Rajasthan',
    registered: '25 August 2026',
    company: `IndieFunded is the brand name of IndieFunded Private Limited. ${INDIE_COMPANY} The same company also runs NiftyProp.`,
    indexOptions: 'NIFTY, BANK NIFTY, FIN NIFTY',
    optionSelling: 'Yes, with a paid add-on',
    futures: 'No',
    stocks: 'No',
    overnight: 'Yes',
    refundBeforeTrading: INDIE_REFUND,
    suits: 'index option traders who hold overnight, and option sellers who accept a paid add-on.',
    thinkTwice: 'you trade SENSEX, futures or stocks, or you want a firm with a long record.',
    payoutConditions: INDIE_PAYOUT,
    watch: [
      'The company was registered in August 2026, so its payout record is short.',
      'The challenge fee comes back only with your third payout, not your first.',
      'IndieFunded and NiftyProp are the same company. Buying from both does not spread your risk.',
    ],
    sources: [
      { label: 'About', href: 'https://www.indiefunded.in/about' },
      { label: 'Refund policy', href: 'https://www.indiefunded.in/refund-policy' },
      { label: 'Payouts', href: 'https://www.indiefunded.in/payouts' },
      { label: 'Rules', href: 'https://www.indiefunded.in/rules' },
    ],
  },
  {
    firmId: 102,
    legalName: 'IndieFunded Private Limited',
    place: 'Pilani, Rajasthan',
    registered: '25 August 2026',
    company: `NiftyProp is a brand of IndieFunded Private Limited, the same company that runs IndieFunded. ${INDIE_COMPANY}`,
    indexOptions: 'NIFTY, BANK NIFTY, FIN NIFTY',
    optionSelling: 'No',
    futures: 'No',
    stocks: 'Yes, 67 stocks, intraday only',
    overnight: 'Options yes; stocks no',
    refundBeforeTrading: INDIE_REFUND,
    suits: 'option buyers who want low fees, and intraday stock traders.',
    thinkTwice: 'you sell options, or you trade SENSEX or futures.',
    payoutConditions: INDIE_PAYOUT,
    watch: [
      'The company was registered in August 2026, so its payout record is short.',
      'The challenge fee comes back only with your third payout, not your first.',
      'NiftyProp and IndieFunded are the same company. Buying from both does not spread your risk.',
    ],
    sources: [
      { label: 'Terms', href: 'https://www.niftyprop.com/terms' },
      { label: 'Refund policy', href: 'https://www.niftyprop.com/refund-policy' },
      { label: 'Payouts', href: 'https://www.niftyprop.com/payouts' },
    ],
  },
  {
    firmId: 103,
    legalName: 'BRVS Education Pvt Ltd',
    place: 'Surat, Gujarat',
    registered: 'Not stated',
    company:
      'IndiFunded says it is operated by BRVS Education Pvt Ltd, with an address in Katargam, Surat, Gujarat. The site does not give a registration number or date.',
    indexOptions: 'NIFTY and BANK NIFTY in the Classic challenge; wider once funded',
    optionSelling: 'Not in the Classic challenge; not confirmed on other accounts',
    futures: 'Not confirmed',
    stocks: 'Not confirmed',
    overnight: 'Not in the Classic challenge; not confirmed on other accounts',
    refundBeforeTrading: 'No refund once the account is issued. You can ask for a refund review within 24 hours of paying if it has not been issued yet.',
    suits: 'traders who buy NIFTY or BANK NIFTY options intraday and want their own broker platform once funded.',
    thinkTwice: 'you want the fee back after you pass, or you prefer a target in percent.',
    payoutConditions: [
      'The payout form accepts requests between ₹5,000 and ₹55,000.',
      'The first 3% of profit on an Instant account is kept as a buffer.',
    ],
    watch: [
      'Classic challenges set the target in option points, not percent, so it is hard to compare with other firms.',
      'The challenge fee is not returned, even if you pass.',
      'Despite the similar name, IndiFunded is not the same company as IndieFunded.',
    ],
    sources: [
      { label: 'About', href: 'https://indifunded.com/about' },
      { label: 'Refund policy', href: 'https://indifunded.com/refund-policy' },
      { label: 'Rules', href: 'https://indifunded.com/rules' },
      { label: 'Payouts', href: 'https://indifunded.com/payouts' },
    ],
  },
  {
    firmId: 104,
    legalName: null,
    place: 'Mumbai, Maharashtra',
    registered: 'February 2024, by its own account',
    company:
      'The About page says PropFunded was incorporated in February 2024 with an office in Mumbai, and opened to the public in 2026. Its About, Contact and Terms pages do not name the registered company or give a full address.',
    indexOptions: 'NIFTY, BANKNIFTY, SENSEX',
    optionSelling: 'Yes',
    futures: 'Yes, index futures',
    stocks: 'No',
    overnight: 'No',
    refundBeforeTrading: 'Cancellation only straight after you order. Approved refunds take 16 to 30 days.',
    suits: 'intraday index traders who sell options or trade index futures.',
    thinkTwice: 'you hold positions overnight, or you need the company name before you pay.',
    payoutConditions: [
      'You need 5 trading days and 5% profit, and your best day may be no more than 30% of total profit.',
      'The rules PDF caps each payout at 5% of the account size.',
    ],
    watch: [
      'The refund policy names an individual as the seller, not a company. The same name is on DhanFunded\'s refund policy.',
      SHOP_POLICY,
      'The company history on its About page is nearly word for word the same as Bharath Funded Trader\'s. We have not found a statement explaining the link.',
    ],
    sources: [
      { label: 'About', href: 'https://propfunded.in/about' },
      { label: 'Refund policy', href: 'https://propfunded.in/refund-policy' },
      { label: 'Instruments', href: 'https://propfunded.in/instruments' },
      { label: 'Rules PDF', href: 'https://propfunded.in/docs/propfunded-programmes-fees-rules.pdf' },
    ],
  },
  {
    firmId: 105,
    legalName: null,
    place: 'Courts in G. Mamidada, Andhra Pradesh',
    registered: 'Not stated',
    company:
      'The About, Contact and Terms pages do not name a registered company or give an address. The terms put disputes under the courts in G. Mamidada, Andhra Pradesh.',
    indexOptions: 'NIFTY, BANKNIFTY, SENSEX',
    optionSelling: 'Yes',
    futures: 'No (the FAQ mentions them, the instruments page rules them out)',
    stocks: 'No',
    overnight: 'No',
    refundBeforeTrading: 'Cancellation only straight after you order. Approved refunds take 16 to 30 days.',
    suits: 'intraday index option buyers and sellers who keep each trade small.',
    thinkTwice: 'you hold positions overnight, or you need the company name before you pay.',
    payoutConditions: [
      'You need 14 days funded, 5 trading days and 5% profit, and your best day may be no more than 30% of that profit.',
      'Each payout is capped at 5% of the account size.',
    ],
    watch: [
      'One trade may lose no more than 2% of the account, which is easy to break with a large option position.',
      'The refund policy names an individual as the seller, not a company. The same name is on PropFunded\'s refund policy.',
      SHOP_POLICY,
    ],
    sources: [
      { label: 'Terms', href: 'https://dhanfunded.com/terms' },
      { label: 'Refund policy', href: 'https://dhanfunded.com/refund-policy' },
      { label: 'Instruments', href: 'https://dhanfunded.com/instruments' },
      { label: 'FAQ', href: 'https://dhanfunded.com/faqs' },
    ],
  },
  {
    firmId: 106,
    legalName: 'Bharath Funded Trader Edutech Services Pvt. Ltd.',
    place: 'Mumbai, Maharashtra',
    registered: 'February 2024, by its own account',
    company:
      'The About page names Bharath Funded Trader Edutech Services Pvt. Ltd., with a registered office at Oval House, British Hotel Lane, Mumbai 400001. It says the company was registered in February 2024 but gives no registration number.',
    indexOptions: 'NIFTY, BANKNIFTY, SENSEX',
    optionSelling: 'Yes',
    futures: 'Yes, index futures',
    stocks: 'F&O stocks, listed on its pricing page',
    overnight: 'No',
    refundBeforeTrading: 'No refund once the account is delivered. Full refund if it cannot be delivered within 48 hours of your report.',
    suits: 'intraday index and F&O traders who sell options or want large accounts.',
    thinkTwice: 'you hold positions overnight, or you want the fee back after you pass.',
    payoutConditions: ['You must pass KYC. Failing it, or not completing it, means no refund.'],
    watch: [
      'The challenge fee is not returned after you pass.',
      'The pricing page says unlimited time. Another page says a challenge lasts 365 days.',
      'The company history on its About page is nearly word for word the same as PropFunded\'s. We have not found a statement explaining the link.',
    ],
    sources: [
      { label: 'About', href: 'https://bharathfundedtrader.com/about' },
      { label: 'Refund policy', href: 'https://bharathfundedtrader.com/refund-policy' },
      { label: 'Instruments', href: 'https://bharathfundedtrader.com/instruments' },
    ],
  },
  {
    firmId: 107,
    legalName: null,
    place: 'Noida, Uttar Pradesh',
    registered: 'Not stated',
    company:
      'The contact page gives the seller as "Prop Fund Desk" with an office in Sector 63, Noida. It does not give a company registration number. The terms put disputes under the courts in G. Mamidada, Andhra Pradesh.',
    indexOptions: 'NIFTY, BANKNIFTY, SENSEX',
    optionSelling: 'Yes',
    futures: 'No index futures; crypto futures only',
    stocks: 'No',
    overnight: 'No',
    refundBeforeTrading: 'Refund only if you ask within 7 days and before the account is activated.',
    suits: 'intraday index option traders who want a small first account, or crypto in the same place.',
    thinkTwice: 'you trade index futures, hold overnight, or want the fee back after you pass.',
    payoutConditions: ['The bank account must be in your own name. The firm may review your trades before it pays.'],
    watch: [
      'Rules change with account size. The ₹50K 2-Step account has tighter limits than larger ones.',
      'One position may lose only 2% to 4% of the account, depending on the program.',
      'The site does not show a company registration number.',
    ],
    sources: [
      { label: 'Contact', href: 'https://propfunddesk.com/contact-us' },
      { label: 'Refund policy', href: 'https://propfunddesk.com/refund-policy' },
      { label: 'Terms', href: 'https://propfunddesk.com/terms' },
      { label: 'Instruments', href: 'https://propfunddesk.com/instruments' },
    ],
  },
  {
    firmId: 108,
    legalName: 'PropaTrade Education Private Limited',
    place: 'Tirupati, Andhra Pradesh',
    registered: '2026, from its CIN',
    company:
      'PropaTrade is run by PropaTrade Education Private Limited, with a registered office in Tirupati, Andhra Pradesh, and CIN U85500AP2026PTC125374. The CIN shows the company was registered in 2026. It names its director and grievance officer on its website.',
    indexOptions: 'NSE and BSE index options',
    optionSelling: 'Not on ₹1L; allowed from ₹10L',
    futures: 'Yes',
    stocks: 'Yes, cash and F&O',
    overnight: 'Yes, including weekends',
    refundBeforeTrading: 'Not normally. It may consider a request within 48 hours of account creation if you have not traded, at its own discretion.',
    suits: 'traders who want stocks, hold positions over days or weekends, or want a very large account.',
    thinkTwice: 'you want fast payouts without a paid add-on, or certainty that passing gives you a funded account.',
    payoutConditions: [
      'The terms call payouts "research stipends" and traders "contractors".',
      'FastTrack funded accounts need a stop-loss within 120 seconds and cap daily profit at 1%.',
    ],
    watch: [
      'The terms say passing does not automatically give you a funded account. It is by invitation, at the company\'s discretion.',
      'The refund policy says the Consumer Protection Act does not apply to the purchase. Ask a lawyer whether that holds.',
      'The 85% split and faster payouts need the paid Boost add-on.',
    ],
    sources: [
      { label: 'About', href: 'https://propatrade.com/about' },
      { label: 'Terms', href: 'https://propatrade.com/legal/terms-of-service' },
      { label: 'Refund policy', href: 'https://propatrade.com/legal/refund-policy' },
    ],
  },
];

export function getIndianFirmProfile(firmId: number): IndianFirmProfile | undefined {
  return indianFirmProfiles.find((p) => p.firmId === firmId);
}

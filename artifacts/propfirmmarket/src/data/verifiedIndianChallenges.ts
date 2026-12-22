import type { ChallengeProgram, ChallengeSize } from '../lib/challengeData';

/**
 * Indian-market firms (ids 101-108), checked against each firm's official website.
 * Same rules as verifiedChallenges.ts: list price before promotions and codes, null or 'unknown'
 * where the site does not say, and a note where the site contradicts itself.
 * Sizes are written in thousands of rupees: 50 = ₹50K, 100 = ₹1L, 10000 = ₹1Cr.
 */
/** Last re-checked on each firm's own site (see docs/firm-change-log.md). */
const CHECKED = '2026-12-22';

const sizes = (list: Array<[thousands: number, fee: number]>): ChallengeSize[] =>
  list.map(([thousands, price]) => ({ accountSize: thousands * 1000, price }));

/** Fields every program here shares, with "not confirmed" defaults for the rest. */
const base = {
  accountCurrency: 'INR',
  priceCurrency: 'INR',
  maxLossType: null,
  minTradingDays: null,
  maxTradingDays: null,
  profitSplitMaxPct: null,
  firstPayoutDays: null,
  leverage: null,
  newsTrading: 'unknown',
  weekendHolding: 'unknown',
  eaAllowed: 'unknown',
  copyTrading: 'unknown',
  consistencyRule: null,
  refundableFee: null,
  platforms: [],
  availableInIndia: true,
  verifiedAt: CHECKED,
} satisfies Partial<ChallengeProgram>;

// ---------------------------------------------------------------------------
// IndieFunded (101) and NiftyProp (102). Their options rules match; prices differ.
// Sources: /pricing and /rules on each site; niftyprop.com/equity for the stock challenge.
// ---------------------------------------------------------------------------
const CYCLE_PAYOUT = 'Every 14 days at 80%, or every 30 days at 90%';
const INSTANT_CONSISTENCY =
  'Best day no more than 25% of profit (14-day cycle) or 15% (30-day cycle); at least 4 days (14-day cycle) or 7 days (30-day cycle) with 0.25% profit or more; largest losing day not above the largest winning day';
const NOTE_INACTIVE = 'At least one trade every 30 days is needed to keep the account open.';
const NOTE_REFUND = 'The fee can also be refunded in full within 7 days if no trade has been placed.';
const NOTE_OVERNIGHT = 'Options can be held overnight as NRML positions. The rules page does not mention weekends.';
const NOTE_BUFFER = 'The first 3% of profit stays in the account as a buffer. The trailing limit stops at the starting balance.';

const cycleFirm = {
  ...base,
  profitSplitPct: 80,
  profitSplitMaxPct: 90,
  payoutFrequency: CYCLE_PAYOUT,
  firstPayoutDays: 14,
  copyTrading: 'no',
  refundableFee: true,
  refundTiming: 'with the third payout',
} satisfies Partial<ChallengeProgram>;

const twoStepRules = {
  ...cycleFirm,
  stepType: '2step',
  profitTargets: [8, 5],
  dailyLossPct: 5,
  dailyLossBasis: "of the day's starting balance",
  maxLossPct: 10,
  maxLossType: 'static',
  minTradingDays: 3,
} satisfies Partial<ChallengeProgram>;

const oneStepRules = {
  ...cycleFirm,
  stepType: '1step',
  profitTargets: [10],
  dailyLossPct: 3,
  dailyLossBasis: "of the day's starting balance",
  maxLossPct: 6,
  maxLossType: 'static',
  minTradingDays: 3,
} satisfies Partial<ChallengeProgram>;

const instantRules = {
  ...cycleFirm,
  stepType: 'instant',
  profitTargets: [],
  dailyLossPct: 3,
  dailyLossBasis: "of the day's starting balance",
  maxLossPct: 5,
  maxLossType: 'trailing',
  consistencyRule: INSTANT_CONSISTENCY,
} satisfies Partial<ChallengeProgram>;

const INDIE = { firmId: 101, platforms: ['IndieFunded web platform'], sourceUrl: 'https://www.indiefunded.in/pricing' };
const INDIE_NOTES = [
  'Markets: NIFTY, BANK NIFTY and FIN NIFTY options. Selling options needs a paid add-on (₹599 to ₹4,699).',
  NOTE_OVERNIGHT,
  NOTE_INACTIVE,
  NOTE_REFUND,
  'The fee refund with the third payout applies to accounts bought on or after 14 September 2026.',
];

const indieFunded: ChallengeProgram[] = [
  {
    ...twoStepRules, ...INDIE, id: 'indiefunded-2step', program: '2-Step Challenge',
    sizes: sizes([[50, 999], [100, 2499], [200, 3699], [300, 4999], [500, 6999], [1000, 11999]]),
    notes: ['₹999 for the ₹50K account is shown as a launch price.', ...INDIE_NOTES],
  },
  {
    ...oneStepRules, ...INDIE, id: 'indiefunded-1step', program: '1-Step Challenge',
    sizes: sizes([[100, 2999], [200, 4999], [300, 6999], [500, 9999], [1000, 16999]]),
    notes: INDIE_NOTES,
  },
  {
    ...instantRules, ...INDIE, id: 'indiefunded-instant', program: 'Instant (intraday trailing)', newsTrading: 'restricted',
    sizes: sizes([[50, 2999], [100, 4999], [200, 8999], [300, 12999], [500, 15999], [1000, 24999]]),
    notes: [NOTE_BUFFER, ...INDIE_NOTES],
  },
  {
    ...instantRules, ...INDIE, id: 'indiefunded-instant-eod', program: 'Instant (end-of-day trailing)', newsTrading: 'restricted',
    maxLossType: 'eod_trailing',
    sizes: sizes([[50, 3599], [100, 5999], [200, 10999], [300, 15999], [500, 19999], [1000, 29999]]),
    notes: [NOTE_BUFFER, ...INDIE_NOTES],
  },
];

const NIFTY = { firmId: 102, platforms: ['NiftyProp web platform'], sourceUrl: 'https://www.niftyprop.com/pricing' };
const NIFTY_NOTES = [
  'Markets: NIFTY, BANK NIFTY and FIN NIFTY options. Buying only; option selling is not available.',
  NOTE_OVERNIGHT,
  NOTE_INACTIVE,
  NOTE_REFUND,
  'The fee refund with the third payout applies to accounts bought on or after 16 October 2026.',
];
const NIFTY_EQUITY = {
  firmId: 102, platforms: ['NiftyProp web platform'], sourceUrl: 'https://www.niftyprop.com/equity',
  leverage: 'Up to 5x intraday', weekendHolding: 'no',
} satisfies Partial<ChallengeProgram>;
const NIFTY_EQUITY_NOTES = [
  'Markets: 67 stocks from NIFTY 50, BANK NIFTY and FIN NIFTY, long or short. Intraday only, closed at 3:15 PM IST.',
  'No more than twice the account size in one stock.',
  NOTE_INACTIVE,
  NOTE_REFUND,
];
const NIFTY_2STEP = sizes([[50, 999], [100, 2099], [200, 3099], [300, 4199], [500, 5899], [1000, 9999]]);
const NIFTY_1STEP = sizes([[100, 2499], [200, 4199], [300, 5899], [500, 8399], [1000, 13999]]);
const NIFTY_INSTANT = sizes([[50, 2499], [100, 4199], [200, 7599], [300, 10999], [500, 13499], [1000, 20999]]);
const NIFTY_LAUNCH = '₹999 for the ₹50K account is shown as a launch price.';

const niftyProp: ChallengeProgram[] = [
  { ...twoStepRules, ...NIFTY, id: 'niftyprop-2step', program: 'Options 2-Step', sizes: NIFTY_2STEP, notes: [NIFTY_LAUNCH, ...NIFTY_NOTES] },
  { ...oneStepRules, ...NIFTY, id: 'niftyprop-1step', program: 'Options 1-Step', sizes: NIFTY_1STEP, notes: NIFTY_NOTES },
  {
    ...instantRules, ...NIFTY, id: 'niftyprop-instant', program: 'Options Instant (intraday trailing)', newsTrading: 'restricted',
    sizes: NIFTY_INSTANT, notes: [NOTE_BUFFER, ...NIFTY_NOTES],
  },
  {
    ...instantRules, ...NIFTY, id: 'niftyprop-instant-eod', program: 'Options Instant (end-of-day trailing)', maxLossType: 'eod_trailing', newsTrading: 'restricted',
    sizes: sizes([[50, 2999], [100, 4999], [200, 9299], [300, 13499], [500, 16499], [1000, 24999]]),
    notes: [NOTE_BUFFER, ...NIFTY_NOTES],
  },
  {
    ...twoStepRules, ...NIFTY_EQUITY, id: 'niftyprop-equity-2step', program: 'Equity 2-Step',
    profitTargets: [6, 4], dailyLossPct: 4, maxLossPct: 8, sizes: NIFTY_2STEP, notes: [NIFTY_LAUNCH, ...NIFTY_EQUITY_NOTES],
  },
  {
    ...oneStepRules, ...NIFTY_EQUITY, id: 'niftyprop-equity-1step', program: 'Equity 1-Step',
    profitTargets: [8], sizes: NIFTY_1STEP, notes: NIFTY_EQUITY_NOTES,
  },
  {
    ...instantRules, ...NIFTY_EQUITY, id: 'niftyprop-equity-instant', program: 'Equity Instant (intraday trailing)', newsTrading: 'restricted',
    sizes: NIFTY_INSTANT,
    notes: ['An end-of-day trailing version is also sold at a higher price.', NOTE_BUFFER, ...NIFTY_EQUITY_NOTES],
  },
];

// ---------------------------------------------------------------------------
// IndiFunded (103). The Classic track has points targets, not percentages, and different day
// limits on every tier, so each tier is its own program.
// ---------------------------------------------------------------------------
const IFD = { firmId: 103, sourceUrl: 'https://indifunded.com/challenges', refundableFee: false } satisfies Partial<ChallengeProgram>;

const classicTier = (
  tier: string, thousands: number, fee: number, points: string, minDays: number, maxDays: number, notes: string[] = [],
): ChallengeProgram => ({
  ...base, ...IFD,
  id: `indifunded-classic-${tier.toLowerCase()}`,
  program: `Classic ${tier}`,
  stepType: '1step',
  sizes: sizes([[thousands, fee]]),
  profitTargets: [],
  targetText: `${points} points`,
  dailyLossPct: null,
  maxLossPct: 20,
  minTradingDays: minDays,
  maxTradingDays: maxDays,
  profitSplitPct: 70,
  payoutFrequency: 'On request, processed within 24 hours',
  platforms: ['IndiFunded web terminal', 'Zerodha', 'Angel One', 'Dhan', 'Upstox', 'ATS'],
  notes: [
    ...notes,
    `The target is ${points} option points earned by buying NIFTY or BANK NIFTY options intraday, not a percentage.`,
    `Up to ${thousands === 700 ? 4 : 3} trades a day in the challenge.`,
    'The rules page says the 20% loss limit applies to the funded account, with no loss limit during the challenge.',
  ],
});

const IFD_INSTANT = {
  ...base, ...IFD,
  stepType: 'instant',
  profitTargets: [],
  dailyLossPct: 3,
  maxLossPct: 5,
  profitSplitPct: 80,
  profitSplitMaxPct: 90,
  payoutFrequency: CYCLE_PAYOUT,
  firstPayoutDays: 14,
  platforms: ['IndiFunded web terminal'],
  notes: ['The first 3% of profit stays in the account as a buffer.'],
} satisfies Partial<ChallengeProgram>;

const indiFunded: ChallengeProgram[] = [
  {
    ...IFD_INSTANT, id: 'indifunded-instant', program: 'Instant Funding (intraday trailing)', maxLossType: 'trailing',
    sizes: sizes([[50, 2499], [100, 4499], [200, 8499], [300, 12499], [500, 19999], [1000, 36999]]),
  },
  {
    ...IFD_INSTANT, id: 'indifunded-instant-eod', program: 'Instant Funding (end-of-day trailing)', maxLossType: 'eod_trailing',
    sizes: sizes([[50, 2999], [100, 5499], [200, 9999], [300, 14999], [500, 23999], [1000, 42999]]),
  },
  {
    ...base, ...IFD, id: 'indifunded-1step', program: '1-Step Challenge', stepType: '1step',
    sizes: sizes([[100, 2999], [200, 5499], [300, 7999], [500, 12999], [1000, 24999]]),
    profitTargets: [10], dailyLossPct: 3, maxLossPct: 6, maxLossType: 'static', minTradingDays: 3,
    profitSplitPct: 80, payoutFrequency: null, platforms: ['IndiFunded web terminal'],
  },
  classicTier('Starter', 100, 4999, '550', 8, 10),
  classicTier('Standard', 200, 7999, '650', 10, 12),
  classicTier('Pro', 300, 18999, '750', 10, 12, ['Listed at ₹18,999 and on sale for ₹14,999 when we checked.']),
  classicTier('Elite', 500, 14999, '900', 10, 15),
  classicTier('Master', 700, 19999, '1,000', 12, 15),
];

// ---------------------------------------------------------------------------
// PropFunded (104). Sources: /pricing, and the rules PDF dated 2 December 2026.
// ---------------------------------------------------------------------------
const PF = {
  ...base, firmId: 104, sourceUrl: 'https://propfunded.in/pricing',
  maxLossType: 'static', minTradingDays: 5, profitSplitPct: 80, payoutFrequency: 'Every 14 days', firstPayoutDays: 14,
  newsTrading: 'yes', weekendHolding: 'no', eaAllowed: 'no', copyTrading: 'no',
  refundableFee: true, platforms: ['PropFunded web terminal', 'Mobile app'],
} satisfies Partial<ChallengeProgram>;
const PF_NOTES = [
  'Markets: NIFTY, BANKNIFTY and SENSEX. Intraday only, closed at 3:15 PM IST.',
  'A payout needs 5 trading days and 5% profit, with the best day no more than 30% of total profit. The rules PDF caps each payout at 5% of the account size.',
  'The FAQ says the fee benefit is credited back with the first approved payout. The fee is not returned if you fail.',
  'The pricing table data sets a maximum loss of 2% of the account on any one trade.',
];
const DAY_CAP_40 = 'One day counts for at most 40% of the target';

const propFunded: ChallengeProgram[] = [
  {
    ...PF, id: 'propfunded-2step', program: '2-Step Evaluation', stepType: '2step',
    sizes: sizes([[100, 2900], [200, 4700], [500, 7500], [1000, 12600], [2000, 18000], [2500, 33000]]),
    profitTargets: [8, 5], dailyLossPct: 4, maxLossPct: 10, maxTradingDays: 60, consistencyRule: DAY_CAP_40, notes: PF_NOTES,
  },
  {
    ...PF, id: 'propfunded-1step', program: '1-Step Evaluation', stepType: '1step',
    sizes: sizes([[100, 4400], [200, 6400], [500, 13200], [1000, 18500], [2500, 29500]]),
    profitTargets: [10], dailyLossPct: 4, maxLossPct: 8, maxTradingDays: 45, consistencyRule: DAY_CAP_40,
    notes: ['Once funded, the limits tighten to 3% a day and 6% overall.', ...PF_NOTES],
  },
  {
    ...PF, id: 'propfunded-instant', program: 'Instant Funding', stepType: 'instant', newsTrading: 'restricted',
    sizes: sizes([[100, 5500], [200, 9200], [500, 16500], [1000, 23500], [2000, 39000], [2500, 48000]]),
    profitTargets: [5], dailyLossPct: 3, maxLossPct: 6, maxTradingDays: 30,
    consistencyRule: 'Profit above 2% of the account in one day is not credited; best day no more than 30% of total profit at payout',
    notes: ['The 5% target is the profit needed before a payout.', 'News: one part of the site says allowed, another says restricted on Instant. We show the stricter one.', ...PF_NOTES],
  },
];

// ---------------------------------------------------------------------------
// DhanFunded (105). Sources: /pricing, /how-it-works, /faqs.
// ---------------------------------------------------------------------------
const DF = {
  ...base, firmId: 105, sourceUrl: 'https://dhanfunded.com/pricing',
  maxLossType: 'static', minTradingDays: 5, profitSplitPct: 80, payoutFrequency: 'Every 14 days', firstPayoutDays: 14,
  leverage: 'Up to 100x', newsTrading: 'yes', weekendHolding: 'no', eaAllowed: 'no', copyTrading: 'no',
  consistencyRule: `${DAY_CAP_40}; best day no more than 30% of profit at payout`,
  refundableFee: false, platforms: ['DhanFunded web platform', 'Mobile app'],
  notes: [
    'Markets: NIFTY, BANKNIFTY and SENSEX options. Intraday only, closed at 3:15 PM IST. The FAQ also mentions index futures, but the rules page says no futures.',
    'One trade may lose no more than 2% of the account.',
    'A payout needs 5 trading days and 5% profit, and is capped at 5% of the account size. A funded account runs for 30 days.',
    'Resets: the how-it-works and FAQ pages say a failed account can be reset for half the original fee; the pricing page says trying again means buying a new evaluation.',
  ],
} satisfies Partial<ChallengeProgram>;

const dhanFunded: ChallengeProgram[] = [
  {
    ...DF, id: 'dhanfunded-2step', program: '2-Step Evaluation', stepType: '2step',
    sizes: sizes([[100, 3000], [200, 4500], [500, 7500], [1000, 12999], [2000, 17500], [2500, 28000]]),
    profitTargets: [8, 5], dailyLossPct: 4, maxLossPct: 10, maxTradingDays: 60,
  },
  {
    ...DF, id: 'dhanfunded-1step', program: '1-Step Evaluation', stepType: '1step',
    sizes: sizes([[100, 3800], [200, 5999], [500, 11000], [1000, 16299], [2500, 26000]]),
    profitTargets: [10], dailyLossPct: 4, maxLossPct: 8, maxTradingDays: 45,
  },
  {
    ...DF, id: 'dhanfunded-instant', program: 'Instant Funding', stepType: 'instant', profitSplitPct: 70,
    sizes: sizes([[100, 4900], [200, 8900], [500, 16999], [1000, 23000], [2000, 39000]]),
    profitTargets: [5], dailyLossPct: 3, maxLossPct: 6, maxTradingDays: 30,
  },
];

// ---------------------------------------------------------------------------
// Bharath Funded Trader (106). Sources: /pricing, /how-it-works, /refund-policy.
// ---------------------------------------------------------------------------
const BFT = {
  ...base, firmId: 106, sourceUrl: 'https://bharathfundedtrader.com/pricing',
  maxLossType: 'static', minTradingDays: 5, profitSplitPct: 80, payoutFrequency: 'Every 14 days', firstPayoutDays: 14,
  newsTrading: 'yes', weekendHolding: 'no', eaAllowed: 'no', copyTrading: 'no',
  refundableFee: false, platforms: ['Bharath Funded Trader web platform', 'Mobile app'],
} satisfies Partial<ChallengeProgram>;
const BFT_NOTES = [
  'Markets: NIFTY, BANKNIFTY and SENSEX futures and options, 200+ F&O stocks and NSE/BSE shares. Intraday only, closed at 3:15 PM IST.',
  'The pricing page data sets a maximum loss of 2% of the account on any one trade, and a stop loss on every trade on the 1-Step and 2-Step.',
  'Pricing lists unlimited time; another page says a challenge stays valid for 365 days.',
];

const bharathFunded: ChallengeProgram[] = [
  {
    ...BFT, id: 'bharath-2step', program: '2-Step', stepType: '2step',
    sizes: sizes([[100, 3000], [200, 5000], [500, 8000], [1000, 13000], [2500, 22000], [5000, 35999], [10000, 69999]]),
    profitTargets: [8, 5], dailyLossPct: 4, maxLossPct: 10, consistencyRule: DAY_CAP_40, notes: BFT_NOTES,
  },
  {
    ...BFT, id: 'bharath-1step', program: '1-Step', stepType: '1step',
    sizes: sizes([[100, 4600], [200, 7600], [500, 12600], [1000, 19600], [2500, 35000], [5000, 64999]]),
    profitTargets: [10], dailyLossPct: 4, maxLossPct: 10, notes: BFT_NOTES,
  },
  {
    ...BFT, id: 'bharath-instant', program: 'Instant', stepType: 'instant', newsTrading: 'restricted',
    sizes: sizes([[100, 6000], [200, 10000], [500, 17999], [1000, 29000], [2500, 50000], [5000, 95000]]),
    profitTargets: [5], dailyLossPct: 3, maxLossPct: 6, consistencyRule: 'One day counts for at most 30% of the target',
    notes: ['News: one part of the site says allowed, another says restricted on Instant. We show the stricter one.', ...BFT_NOTES],
  },
];

// ---------------------------------------------------------------------------
// PropFundDesk (107). Source: /challenges, every size opened. A few sizes have their own rules,
// so they are separate programs.
// ---------------------------------------------------------------------------
const PFD = {
  ...base, firmId: 107, sourceUrl: 'https://propfunddesk.com/challenges',
  minTradingDays: 5, profitSplitPct: 80, payoutFrequency: 'Every 10 days', firstPayoutDays: 10,
  leverage: '1:100', newsTrading: 'yes', weekendHolding: 'no', eaAllowed: 'no', copyTrading: 'no', refundableFee: false,
  platforms: ['PropFundDesk web terminal'],
} satisfies Partial<ChallengeProgram>;
const pfdNotes = (perPosition: number) => [
  'Markets: NIFTY, BANKNIFTY and SENSEX options. Intraday only, closed at 3:15 PM IST. Crypto accounts are also offered.',
  `One position may lose no more than ${perPosition}% of the account.`,
];
const pfdDayCap = (pct: number) => `One day counts for at most ${pct}% of the target`;

const PFD_INSTANT = { ...PFD, stepType: 'instant', profitSplitPct: 75, maxTradingDays: 30, notes: pfdNotes(3) } satisfies Partial<ChallengeProgram>;
const PFD_1STEP = {
  ...PFD, stepType: '1step', profitTargets: [10], dailyLossPct: 4, maxTradingDays: 45, consistencyRule: pfdDayCap(30), notes: pfdNotes(4),
} satisfies Partial<ChallengeProgram>;

const propFundDesk: ChallengeProgram[] = [
  {
    ...PFD, id: 'propfunddesk-2step', program: '2-Step', stepType: '2step',
    sizes: sizes([[50, 1350], [75, 1599], [100, 2699], [200, 4499], [500, 6999], [1000, 10999], [2500, 19999], [5000, 31999]]),
    profitTargets: [10, 8], dailyLossPct: 4, maxLossPct: 10, maxTradingDays: 60, consistencyRule: pfdDayCap(35),
    notes: ['The ₹1L and ₹2L accounts list payouts every 5 days.', ...pfdNotes(3)],
  },
  {
    ...PFD_1STEP, id: 'propfunddesk-1step', program: '1-Step', maxLossPct: 8,
    sizes: sizes([[50, 1599], [75, 1999], [100, 3899], [200, 5999], [1000, 15999], [2500, 30999], [5000, 47999]]),
  },
  { ...PFD_1STEP, id: 'propfunddesk-1step-5l', program: '1-Step (₹5L)', maxLossPct: 10, sizes: sizes([[500, 10999]]) },
  {
    ...PFD_INSTANT, id: 'propfunddesk-instant', program: 'Instant (₹50K–₹10L)',
    sizes: sizes([[50, 2050], [75, 2200], [100, 4099], [200, 8999], [500, 16999], [1000, 21999]]),
    profitTargets: [5], dailyLossPct: 4, maxLossPct: 10, consistencyRule: pfdDayCap(35),
  },
  {
    ...PFD_INSTANT, id: 'propfunddesk-instant-25l', program: 'Instant (₹25L)', sizes: sizes([[2500, 39999]]),
    profitTargets: [4], dailyLossPct: 3, maxLossPct: 8, consistencyRule: pfdDayCap(25),
  },
];

// ---------------------------------------------------------------------------
// PropaTrade (108). Sources: home page, every size opened; /usage-guidelines; /faq.
// The site shows a struck-through list price and a sale price; we keep the list price.
// ---------------------------------------------------------------------------
const PT = {
  ...base, firmId: 108, sourceUrl: 'https://propatrade.com/', stepType: '2step',
  profitSplitPct: 70, newsTrading: 'yes', weekendHolding: 'yes', eaAllowed: 'restricted', copyTrading: 'no',
  maxLossType: 'static', dailyLossBasis: 'of the starting balance, measured from equity at the start of the day (12:30 AM IST), open positions included',
  refundableFee: false, platforms: ['PropaTrade web platform'],
} satisfies Partial<ChallengeProgram>;
const PT_NOTES = [
  'Fees up to ₹10L include 18% GST. For ₹25L and above, 18% GST is added at checkout.',
  'Phase 1 lasts up to 90 days and phase 2 up to 45 days.',
  'Markets: NSE and BSE stocks, and index and stock F&O. Option selling is shown as not allowed on ₹30K and ₹1L and allowed from ₹5L.',
  'Funded accounts need a stop-loss within 120 seconds of each trade, and daily profit is capped at 1% below ₹25L and 0.5% from ₹50L (doubled for traders who hold for 3 days or more on average).',
];

const propaTrade: ChallengeProgram[] = [
  {
    ...PT, id: 'propatrade-protrack', program: '2-Step ProTrack',
    sizes: sizes([[30, 1699], [100, 4800], [500, 12000], [1000, 23500], [2500, 41542], [5000, 83084], [10000, 166168], [20000, 332337]]),
    profitTargets: [10, 5], dailyLossPct: 5, maxLossPct: 10, minTradingDays: 5, profitSplitMaxPct: 85,
    payoutFrequency: 'Monthly, or every 2 weeks with the Boost add-on; first payout after 25 days, or 10 days with Boost', firstPayoutDays: 25,
    notes: ['On sale for 25% to 65% less when we checked, for example ₹3,399 for ₹1L and ₹16,599 for ₹10L.', 'The 85% split needs the paid Boost add-on.', 'Funded accounts have a 2% open risk limit.', ...PT_NOTES],
  },
  {
    ...PT, id: 'propatrade-fasttrack', program: '2-Step FastTrack',
    sizes: sizes([[100, 5280], [500, 13200], [1000, 25850], [2500, 45696], [5000, 91392]]),
    profitTargets: [8, 6], dailyLossPct: 3, maxLossPct: 8, minTradingDays: 0,
    payoutFrequency: 'Every 15 days, or daily with the Boost add-on', firstPayoutDays: 15,
    notes: [
      'On sale for 30% to 55% less when we checked, for example ₹3,739 for ₹1L and ₹18,259 for ₹10L.',
      'Funded accounts: 1 trading day minimum before a payout, and a 1% floating loss is a soft breach. A missed stop-loss delays the next payout by 7 trading days, and the third soft breach closes the account.',
      ...PT_NOTES,
    ],
  },
];

export const verifiedIndianPrograms: ChallengeProgram[] = [
  ...indieFunded, ...niftyProp, ...indiFunded, ...propFunded, ...dhanFunded, ...bharathFunded, ...propFundDesk, ...propaTrade,
];

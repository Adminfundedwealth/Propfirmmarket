# Firm rule and price change log

Part of Phase 5 of `seo-roadmap-india.md`. Each weekly re-check adds one dated section. Record only what
changed on the firm's own website, with the old value, the new value and the page it was read from.
Prices are full list prices; sales and coupon codes are noted but do not change the recorded price.

The data was first checked on 12-13 Dec 2026 (international firms up to 17 Dec 2026). That is the baseline.

## How to run the weekly re-check

1. For each firm, open the `sourceUrl` of each program in `artifacts/propfirmmarket/src/data/verifiedChallenges.ts`.
2. Compare list price, profit targets, daily loss, maximum loss and profit split for every account size.
3. Note programs that were added or withdrawn.
4. Update the data and `verifiedAt`, then add a section below.

## Log

### 22 Dec 2026: re-check of the 8 Indian-market firms

Checked on each firm's own site, including the plan data its pricing pages load: IndieFunded, NiftyProp, IndiFunded,
PropFunded, DhanFunded, Bharath Funded Trader, PropFundDesk and PropaTrade. No programs or sizes were added or withdrawn.

| Firm | Program | Size | What changed | Before | Now | Source |
|------|---------|------|--------------|--------|-----|--------|
| PropFunded | Instant Funding | ₹2L | List price | ₹8,200 | ₹9,200 | https://propfunded.in/pricing |
| PropFunded | Instant Funding | ₹5L | List price | ₹14,500 | ₹16,500 | same |
| PropFunded | Instant Funding | ₹10L | List price | ₹21,500 | ₹23,500 | same |
| PropFunded | Instant Funding | ₹20L | List price | ₹35,000 | ₹39,000 | same |
| PropFunded | Instant Funding | ₹25L | List price | ₹65,000 | ₹48,000 | same |
| NiftyProp | Options and Equity Instant | all | News trading | not stated | restricted around major events | https://www.niftyprop.com/rules |
| PropaTrade | ProTrack | all | Max loss type | not stated | static | https://propatrade.com/usage-guidelines |
| PropaTrade | FastTrack | all | Minimum trading days | not stated | 0 (1 day once funded) | https://propatrade.com/ |
| PropaTrade | ProTrack | all | Payout frequency | first payout after 25 days | monthly, or every 2 weeks with Boost | https://propatrade.com/usage-guidelines |

Notes added or corrected:

- IndieFunded and NiftyProp refund the fee with the third payout only on accounts bought on or after 14 Sep and 16 Oct 2026.
- DhanFunded contradicts itself on resets: /how-it-works and /faqs say half the original fee, /pricing says buy a new evaluation.
- Bharath Funded Trader now lists NSE/BSE shares; its pricing data sets a 2% per-trade loss cap. PropFunded's sets the same.
- PropaTrade: daily loss is measured from start-of-day equity (12:30 AM IST); option selling allowed from ₹5L; the funded
  stop-loss and daily profit cap apply to both programs.

Not changed, but noted:

- Sales (list prices unchanged): PropFunded CHRISTMAS20 (20% off, until 18 Jan 2027); Bharath WELCOME10; IndieFunded INDIE10;
  PropaTrade 25% to 65% off.
- PropFunded's page text and structured data still say the largest Instant fee is ₹65,000; its live price table says ₹48,000.
- The pricing data of PropFunded and Bharath also lists 1:100 leverage, which neither firm shows in words, so we leave it out.
- IndiFunded mentions a "pre-activation fee-refund guarantee" without terms (its /refunds page is a 404). We keep "not refundable".

### 22 Dec 2026: re-check of FTMO, FundedNext, The 5%ers and FundingPips

The four firms with the oldest data (12 Dec). Every program and account size was read on the firm's own pages.
No list price, profit target, loss limit, minimum days, profit split or refund rule changed, and no programs or sizes
were added or withdrawn.

| Firm | Program | Size | What changed | Before | Now | Source |
|------|---------|------|--------------|--------|-----|--------|
| The 5%ers | High Stakes (New and Classic) | $50K / $100K | Minimum payout added | not stated | $300 / $500 | https://the5ers.com/high-stakes/ |

Not changed, but noted:

- Sales running (list prices unchanged): FTMO $100K 2-Step €439 and 1-Step €399 "Special Deal"; FundedNext buy-one-get-one code;
  The 5%ers 20% off $50K (WINTER20); FundingPips 22% off (XMAS22).
- FundingPips 2 Step Standard: the help centre lists a third payout cycle, weekly at 60%, but the product page and the
  trading-objectives page show only bi-weekly 80% and on-demand 100%. We keep the product page until the two agree.
- FundingPips Zero: the help centre says weekend holding is a breach, the trading-objectives page offers it as a paid add-on.
  We keep "not allowed".
- The 5%ers Hyper Growth: prices are now shown only at checkout after an email sign-up, so $260 / $450 / $850 could not be
  re-confirmed. A $50K Hyper Growth column appears on the Growth page without a price.

### 17 Dec 2026: re-check of the 8 Indian-market firms

Checked on each firm's own site: IndieFunded, NiftyProp, PropFundDesk, PropaTrade, IndiFunded, PropFunded,
DhanFunded and Bharath Funded Trader (FundedWealth not included). No programs were added or withdrawn.

| Firm | Program | Size | What changed | Before | Now | Source |
|------|---------|------|--------------|--------|-----|--------|
| PropFunded | 2-Step Evaluation | ₹10L | List price | ₹13,300 | ₹12,600 | https://propfunded.in/pricing |
| Bharath Funded Trader | Instant | ₹50L | List price | ₹90,000 | ₹95,000 | https://bharathfundedtrader.com/pricing |
| PropFundDesk | 2-Step | ₹50K | Targets | 8% / 10% | 10% / 8% | https://propfunddesk.com/challenges |
| PropFundDesk | 2-Step | ₹50K | Daily loss | 2% | 4% | same |
| PropFundDesk | 2-Step | ₹50K | Max loss | 8% | 10% | same |
| PropFundDesk | 2-Step | ₹50K | One-day cap / per-position loss | 15% / 2% | 35% / 3% | same |

The ₹50K PropFundDesk 2-Step now has the same rules as the other sizes, so it was merged into one 2-Step program.
No other differences in price, targets, loss limits or split.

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

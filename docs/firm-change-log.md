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

# PropFirmMarket vs PropFirmMatch — gap analysis and roadmap

_Written 12 Dec 2026. Based on propfirmmatch.com (home, FTMO firm page, challenges table, site navigation) and the current propfirmmarket.in codebase._

## 1. Where each site stands

| Area | PropFirmMatch | PropFirmMarket today |
|---|---|---|
| Scale | 70+ partner firms, 1,700+ challenges, 13,000+ reviews, ~4M monthly views | 74 firms, 24 challenge profiles, 0 reviews, new domain |
| Data per firm | Broker, platforms, payment and payout methods, assets, a leverage table per program, commissions per asset, consistency rules, news/weekend rules, restricted countries, AI summaries, FAQ | Market, type, one price, split, max account, platforms, payment, a scaling note |
| Challenge data | Every account size: target, daily loss, max loss + type (static/trailing/EOD), PT:DD ratio, "ROI index", payout frequency, price, discount | One profile per firm, no per-size pricing |
| Accounts | Real sign-up, favourites (up to 5), loyalty points | `AuthModal`, `UserDashboard`, `LoyaltyProgram`, `EmailCapture` are **localStorage mock-ups** |
| Reviews & trust | Verified reviews, review bounty, payouts page + trader leaderboard, transparency statement | Honest "no reviews yet" policy page |
| Deals | Exclusive codes per firm (MATCH, MATCH20…), offers page, best-sellers ranking | Some promo codes, `/go` click tracking |
| Content | YouTube (PFM TV, live streams, firm reviews, interviews), blog, industry news, firm announcements | AI-generated daily blog |
| Tools | High-impact news calendar, trading tools, Chrome extension, guides & templates | Calculator/calendar/TV components are mostly static |
| Business | Business portal for firms, marketplace, Prop Firm Expo events | None |
| SEO | Server-rendered, Product + FAQPage + Breadcrumb JSON-LD, ~2,600 words per firm page | Prerendered now, Breadcrumb/Article JSON-LD, ~300 words per firm page |
| Market | Global, English + Spanish | **India-first**: INR prices, UPI, Indian-market firms |

**The honest picture:** PropFirmMatch's lead isn't the code. It's **data depth, real reviews, affiliate partnerships and a YouTube audience**, built up over years. We can match the product in a few months. Trust and traffic take longer, so the plan focuses on doing the things that build them from day one.

**Our edge:** PropFirmMatch doesn't serve Indian traders. They get no INR pricing, no UPI filter, no "is it legal/available in India" answer, no NSE/MCX firms, and nothing in Hindi. Owning "prop firms for Indian traders" is realistic. Copying the global site head-on isn't.

## 2. Things to fix before growing (week 1–2)

1. **Remove or label mock features.** Fake sign-in, loyalty points, email capture that saves to localStorage, and any made-up stats or awards. If visitors find out, trust is lost for good. Hide them until they're real.
2. **Disclose the FundedWealth relationship.** FundedWealth is listed first and shares the business. Add a transparency/ownership page, label it "our own firm" wherever it appears, and don't rank it above others by default. PropFirmMatch publishes a transparency statement; we need one more than they do.
3. **Clean the data.** Internal codes still leak into pages (`india`, `ea`, `highsplit` in "Feature fields"). Add a "last verified" date to every firm and challenge.
4. **Connect Google Search Console** and submit `https://propfirmmarket.in/sitemap.xml`. The `gsc` MCP is failing to start locally, so do it from the Search Console website.
5. **Slow down the AI daily blog.** Mass AI posts with no editing are risky under Google's scaled-content policy. Move to fewer, edited, data-backed posts.

## 3. Roadmap

### Phase 1 — Data depth (weeks 2–6) — _the core product_
- **New challenge data model in Supabase.** One row per firm × program × account size: price (USD + INR), discount price, profit target(s) per phase, daily loss, max loss, max loss type (static / trailing / EOD trailing), min/max days, consistency rule, news/weekend/EA/copy-trading rules, leverage per asset, commissions, payout frequency, first-payout day, refund policy, restricted countries, payout methods, `verified_at`, `source_url`.
- **Admin data-entry screen** (or a Google Sheet → import script) so data can be updated without code.
- **Challenges table like theirs:** sort and filter by account size, steps, target, daily/max loss, loss type, price, split, payout frequency. Add computed columns: **cost per $10K**, **PT:DD ratio** and **price in ₹**.
- **India filters:** "Available in India", "Pay with UPI", "Priced in INR", "Indian markets (NSE/MCX)".
- **Firm pages with sections:** Overview, Challenges, Rules, Leverage, Payouts, Restricted countries and FAQ, with FAQPage JSON-LD. Target 1,000+ words of real data per firm.
- **Compare up to 4 challenges** side by side, with a shareable URL.
- **Target:** 30 top firms fully filled in (~400 challenge rows) by week 6.

### Phase 2 — Real users & reviews (weeks 6–12) — _trust_
- Real sign-up on self-hosted Supabase Auth (Google + email OTP).
- Favourites and saved comparisons.
- **Verified reviews:** a user uploads proof of purchase or payout, and an admin approves it before it shows. Add Review/AggregateRating JSON-LD only once the reviews are real.
- **Payout proof submissions** → a payouts page and a monthly "who actually paid" report.
- **Firm rule-change alerts:** email users when a favourite firm changes its rules. This is a strong reason to sign up.
- Real newsletter with double opt-in.
- **Target:** 200 verified reviews and 1,000 sign-ups by month 3.

### Phase 3 — Deals & revenue (months 3–5)
- Contact the top 30 firms for affiliate deals and **exclusive codes**. India traffic is a selling point many firms want.
- Offers page, best-sellers ranking from real `/go` click and conversion data, with "sponsored" clearly labelled.
- Conversion reporting per firm (clicks → sales from affiliate dashboards).
- Loyalty/cashback only after the affiliate payouts are flowing.

### Phase 4 — Content & SEO engine (month 2 onward, continuous)
- **Programmatic pages from the data:** "Best prop firms for Indian traders", "Prop firms that accept UPI", "Cheapest $100K challenge", "Best 1-step forex prop firms", "Prop firms with no consistency rule", and "FTMO vs FundingPips" style comparison pages (top 50 pairs).
- **Rule explainer pages:** trailing vs static drawdown, consistency rules, news trading, payout timing.
- **Monthly data reports**, for example "Prop firm prices in India, December 2026". These earn backlinks.
- **Hindi versions** of the top pages (`/hi/`).
- Use OpenSEO keyword research (credits) to pick the first 50 pages, then rank-track them.
- **YouTube + Shorts in Hinglish:** firm rule breakdowns and "is X legit in India". This is how PropFirmMatch got its audience.
- **Target:** 150 indexable pages, 20K monthly visits by month 6.

### Phase 5 — Tools (months 4–6)
- High-impact news calendar (real data feed) showing which firms ban news trading.
- Drawdown / position-size / "can I pass this" calculator tied to real challenge rules.
- Price alerts on discounts.
- Chrome extension later.

### Phase 6 — Business side (month 6+)
- Firm portal: firms claim their profile, update data (admin approval) and see click stats.
- Paid placements, clearly labelled. Events and webinars with Indian trading communities.

## 4. What not to do
- Don't copy PropFirmMatch's data, reviews or text. Collect our own from each firm's site and keep `source_url` on every row.
- Don't show ratings, review counts, payout figures or "verified" badges until they're real.
- Don't rank our own firm first without a clear disclosure.

## 5. First 2 weeks, concretely
1. Hide the mock auth/loyalty/email features; add an ownership disclosure page.
2. Fix leaking feature codes; add `verified_at` to firm data.
3. Submit the sitemap in Search Console.
4. Design the Supabase `challenges` table (above) and the admin import.
5. Fill in the data for 5 firms (FTMO, FundingPips, The5ers, FundedNext, FundedWealth) end to end, and ship the new challenges table and firm page sections for them.

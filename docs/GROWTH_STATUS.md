# PropFirmMarket: where the 100-point growth brief stands

Checked on 19 Dec 2026 against the code in this repo, the live site and Google Search Console.

## Status key

| Letter | Meaning |
|---|---|
| A | Built and working (checked live or by tests) |
| B | Built but incomplete |
| C | A screen exists, but it saves to the browser only. It is hidden from visitors |
| D | Not built |
| F | Needs an outside account or partner data |

## Totals

| Status | Count |
|---|---|
| A | **43** |
| B | **27** |
| C | **3** |
| D | **25** |
| F | **2** |

## Starting point (real numbers, no estimates)

Google Search Console, 11–16 Dec 2026 (Google reports about 3 days late):

| Day | Clicks | Impressions | Avg position |
|---|---|---|---|
| 12 Dec | 6 | 529 | 10.9 |
| 13 Dec | 15 | 1,773 | 9.6 |
| 14 Dec | 21 | 1,840 | 8.3 |
| 15 Dec | 22 | 2,200 | 8.2 |
| 16 Dec | 14 | 1,498 | 8.3 |

- About **20 Google clicks a day** at present.
- The brief's goal of 1,000,000 visits in 90 days works out to about 11,000 a day, roughly 500 times today's figure.
- No new domain reaches that through SEO alone in 90 days. Treat it as a stretch goal and judge progress on the forecast below.

| Forecast (Google clicks a day by day 90) | Low | Base | Stretch |
|---|---|---|---|
| | 100 | 300 | 1,000+ (needs links, PR or a viral tool) |

GA4 is live with 20 named events. Session data for the whole site has not been pulled into a report yet.

Site size: 147 URLs in the sitemap:

- 71 firm pages
- 23 challenge pages
- 14 guides
- 13 comparison pages
- 5 Hindi pages
- the remaining list, tool and info pages

Firms by market: 37 forex, 23 futures, 9 India, 2 crypto.

## The 100 points

### Technical SEO (1–20): 13 A · 4 B · 3 D

| # | Item | Status | Notes |
|---|---|---|---|
| 1 | Search Console | A | Verified; data above |
| 2 | GA4 | A | Page views plus events: affiliate_click, compare_*, tool_used, forms |
| 3 | Tag Manager | D | GA4 runs through gtag directly. GTM is only needed if non-developers must add tags |
| 4 | Bing Webmaster | A | Verified 18 Dec. Sitemap not yet submitted there; robots.txt lists it |
| 5 | XML sitemap | A | 147 URLs, built automatically |
| 6 | Sitemap segmentation | D | Not needed below about 10k URLs (P3) |
| 7 | robots.txt | A | Blocks /api, /seo-dashboard and /terminal only |
| 8 | Canonical tags | A | Every page. http → https is a permanent redirect |
| 9 | Open Graph | A | |
| 10 | Twitter cards | A | |
| 11 | Unique metadata | A | Tests check unique titles and lengths |
| 12 | Heading hierarchy | B | One H1 per page; no automated check yet |
| 13 | Breadcrumb schema | A | |
| 14 | Organization schema | A | |
| 15 | Article schema | A | Guides and reports |
| 16 | Offer/product schema | B | Offer on tools; not on firm pages |
| 17 | Broken-link monitoring | D | Planned as part of the Playwright suite |
| 18 | Duplicate URLs | A | Canonicals; old blog URLs redirect |
| 19 | IndexNow | B | Key hosted and used; submitted by hand, not on publish |
| 20 | Core Web Vitals | B | Images compressed; no PageSpeed or field data recorded |

### Firm data and trust (21–40): 14 A · 6 B

| # | Item | Status | Notes |
|---|---|---|---|
| 21 | Global firm database | B | 71 firms; 32 checked size by size (290 account sizes) |
| 22 | Forex directory | A | 37 firms |
| 23 | Futures directory | B | 23 listed; 6 checked in depth on /futures-prop-firms |
| 24 | Crypto directory | B | Only 2 firms, so no list page yet |
| 25 | Indian firm directory | A | 9 firms, India and Hindi pages |
| 26 | Founding year | A | Field filled where the firm states it |
| 27 | Legal entity | B | Indian firms only |
| 28 | Official sources | A | Source link on each fact |
| 29 | Price per account size | B | 32 firms done; others show one price |
| 30–39 | 1-step, 2-step and instant rules; daily, max and static/trailing loss; news, weekend, EA and payout rules | A | Per account for the 32 checked firms, each with a guide |
| 40 | Source history | B | Last-checked dates are public; the change log is internal (docs/firm-change-log.md) |

### Comparison and tools (41–60): 7 A · 6 B · 7 D

| # | Item | Status | Notes |
|---|---|---|---|
| 41 | Advanced comparison | B | /compare works; filters are basic |
| 42 | Compare five | B | Limit is 4 (`MAX_COMPARE_CHALLENGES`) |
| 43 | Challenge comparison | A | |
| 44 | Account-size comparison | A | /compare-challenges |
| 45 | Cheapest finder | A | /cheapest-prop-firms |
| 46 | Payout comparison | B | Guide only, no sortable table |
| 47 | Profit split comparison | A | Guide plus table |
| 48 | Drawdown calculator | A | Uses each firm's real rules |
| 49 | Risk calculator | A | Position and lot size |
| 50–55 | Profit target, pass requirement, payout estimator, earnings, trading days, currency converter | D | |
| 56 | Fee calculator | B | Fees report and ₹ prices; no calculator |
| 57 | AI firm finder | B | /prop-firm-finder is rule-based, not AI. That is fine and cheaper |
| 58 | AI comparison explanation | D | |
| 59 | Shareable comparisons | A | Share URL plus compare_share event |
| 60 | Personal filters | B | Finder only; nothing is saved |

### Content and distribution (61–80): 7 A · 6 B · 7 D

| # | Item | Status | Notes |
|---|---|---|---|
| 61 | Firm reviews | B | 29 firms reworked; the other 42 firm pages are thin |
| 62 | Firm vs firm | B | 13 pairs, mostly Indian firms |
| 63 | Best by country | B | India only |
| 64 | Best futures | B | Live, 6 firms |
| 65 | Best forex | D | |
| 66, 67, 69, 70, 71 | Beginner, cheapest, news, drawdown and payout guides | A | |
| 68 | Unlimited-time guide | D | |
| 72 | Rule-change news | B | Logged internally, not published |
| 73 | Weekly news | D | |
| 74, 75 | Original research and statistics | A | Fees report with CSV, CC BY 4.0 |
| 76–79 | YouTube, transcripts, social, communities | D | Left out on purpose: this session is SEO only |
| 80 | Digital PR | B | Emails drafted; waiting for you to send from partner@ |

### Growth and money (81–100): 2 A · 5 B · 3 C · 8 D · 2 F

| # | Item | Status | Notes |
|---|---|---|---|
| 81 | Affiliate click tracking | A | /go route saves to the database, plus a GA4 event |
| 82, 83 | Conversion and revenue tracking | F | Needs each firm's affiliate dashboard or postback |
| 84 | Partner onboarding | B | /advertise page and form |
| 85, 86 | Claim profile, correction requests | D | Contact form only |
| 87–90 | Verified reviews, evidence, moderation, payout proof | D | Needs real sign-in first |
| 91 | Trust indicators | B | Sources, dates, RBI alert flag and Promoted label; no reviews |
| 92 | Newsletter | C | EmailCapture saves to the browser; hidden |
| 93 | Rule-change alerts | D | |
| 94, 95 | Watchlist, user accounts | C | Browser-only screens (AuthModal, UserDashboard); hidden |
| 96 | Referral programme | D | |
| 97 | Sponsored listings | A | Clearly labelled "Promoted"; ad route with tests |
| 98 | Media kit | B | /advertise; no PDF kit |
| 99 | Conversion optimisation | B | Events are tracked; no experiments yet |
| 100 | Growth dashboard | B | /seo-dashboard exists (internal); not tied to GSC/GA4 weekly |

## Where the brief differs from how we work now

1. **Repo path.** The brief names `C:\Users\rmsam\Downloads\prop-firmmarket`. This machine uses `C:\Users\IN\Propfirmmarket`, the same GitHub repo.
2. **Deploys.** The brief says no production deploy without approval. Until now every push to main was pre-approved and went live.
3. **Social and YouTube.** Items 76–79 are in the brief, but this session was set to SEO only.

## Highest-value next steps (P0/P1)

| # | Task | Why | Effort |
|---|---|---|---|
| 1 | Playwright SEO and quality suite with HTML and JSON reports (17, 12, 20) | Catches broken links and missing tags before Google does | 1 day |
| 2 | Automatic IndexNow on publish and change (19) | No more manual submissions | 0.5 day |
| 3 | Bring the other 39 firms up to size-by-size data, starting with futures (21, 23, 29) | Firm pages get the most impressions | 2–3 days per 10 firms |
| 4 | Best forex prop firms page plus firm-vs-firm pairs for the big global names (65, 62) | Biggest search demand we don't target | 2 days |
| 5 | Payout comparison table and challenge fee calculator (46, 56) | Data is already in the database | 1 day |
| 6 | Profit target, pass and payout calculators (50–54) | Tools earn links and return visits | 2 days |
| 7 | Correction-request form on every firm page (86) | Cheap trust signal; firms help keep data right | 0.5 day |
| 8 | Real accounts plus newsletter on our own Supabase, replacing the hidden browser-only screens (92–95) | Needed before reviews, alerts and watchlists | 3–4 days |
| 9 | Send the outreach emails (80) | Links are the main gap | Your step |
| 10 | Affiliate postbacks from partner firms (82, 83) | Real revenue numbers | Needs the firms |

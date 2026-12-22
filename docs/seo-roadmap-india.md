# Roadmap: make PropFirmMarket the top prop firm comparison site in India

Written 13 December 2026. Covers Google, AI answers, the blog, tools, analytics and links. Social media is left out on purpose.

**Goal:** be the first independent comparison site Indians find when they search for a prop firm, on Google and in AI answers.

**What nobody can promise:** a #1 position or a date for it. The targets below are goals to measure against, not forecasts.

## 1. Where we stand today

| Check | Result |
|---|---|
| Google, last 31 days | 4 clicks. Homepage shown 183 times, average position 16.9 |
| Best page after the homepage | PropaTrade: shown 58 times, position 6.7, 0 clicks |
| India page, Cheapest page, Challenges page | **Google does not know they exist yet** |
| Blog | Found by Google, not indexed |
| "Best prop firm in india", "prop firm india" and "prop firm for indian stock market" | Not in the top 10 |
| AI Overview (Google's AI answer) | Shown on all 9 searches checked today |
| Google Analytics | Working since 13 December 2026 (page views only, live domain only) |
| Firm page titles | "PropaTrade details", which is not what people search for |
| Blog posts | 3 short, general posts that share the same paragraphs |
| AI crawlers | Not blocked. The pages also load without JavaScript |

## 2. Who ranks in India now

| Site | Seen in our searches | How we beat it |
|---|---|---|
| propfirmmatch.com | #1 for "best prop firm in india", #2 for "prop firm india" | Its India page is a general firm list. We have rupee fees, UPI details, NSE/BSE firms and RBI status |
| propfunded.in, indiefunded.in, bharathfundedtrader.com | Top 3 for "nifty prop firm" | They sell their own product. We compare all of them side by side |
| fundedfast.com | Best firms and legal pages | The closest rival: independent, with India pages. We need more depth and fresher checks |
| apacinsider.digital, alphacapitalgroup.uk, aifo.com | "Top 5" style articles | We have 290 checked account sizes with sources |
| fundingpips.com, apextraderfunding.com | Top 2 for "is prop firm legal in india" | They sell challenges, so they are not neutral. We can cite the RBI and SEBI directly |

## 3. What to target

Searches a month are estimates for India. Difficulty runs from 0 (easy) to 100 (hard).

| Topic | Main searches | Page | Priority |
|---|---|---|---|
| India comparison | funded account in india 1,300 (0) · best prop firm in india 1,000 (0) · indian prop firm 590 (0) · prop firm india 320 (0) | `/best-prop-firms-india` (live) | 1 |
| Indian firm names | propatrade 1,900 (0), plus the other 8 Indian firms | 9 firm pages (live, need rework) | 1 |
| NIFTY and stock market | prop firm for indian stock market 390 (0) · nifty prop firm 110 | New `/indian-stock-market-prop-firms` | 1 |
| Cheapest | cheapest prop firm 880 (11) | `/cheapest-prop-firms` (live) | 1 |
| Firm reviews | funding pips review 1,300 (7) · goat funded trader review 1,000 (5) · fundednext review 590 (11) · ftmo review 320 (0) | Firm pages | 2 |
| Beginner guides | what is prop firm 720 (19) · prop trading meaning 390 (9) · funded account meaning 320 (0) · is prop firm legal in india 110 | Blog guides | 2 |
| Tools | position size calculator 9,900 (25) · lot size calculator 6,600 (14) | New calculators | 2 |
| Rules | prop firm without consistency rule 320 | `/blog/prop-firms-without-consistency-rule` (built 22 Dec) | 2 |
| Coupon codes | fundingpips 720 (8) | Only codes confirmed with the firm | 3 |
| Global | best prop firm 5,400 (16) · futures prop firm 4,400 (20) · instant funding prop firm 3,600 (52) · crypto prop firm 590 (7) | New list pages | 3 |

FundedNext coupon searches (720) are skipped: we don't promote firms on the RBI Alert List.

## 4. The plan

### Phase 1: Get found and measured (week 1)
- [x] Request indexing for the India, Cheapest, Challenges and Blog pages
- [x] Send all pages to Bing through IndexNow, which other search engines also use
- [x] Turn on Google Analytics page views
- [x] Check that clicks to firms, comparisons and tool use arrive in Google Analytics
- [x] Rewrite firm page titles, e.g. "PropaTrade Review 2026: Fees, Rules and Payouts"
- [x] Link the India and Cheapest pages from the main menu and every Indian firm page
- [x] Make `http://` links redirect permanently (301 since 18 Dec 2026, set in the Coolify labels)
- [x] Compress the large images (done 16 Dec 2026: site images and 12 firm logos resized to twice their display size). A full mobile speed score still needs PageSpeed Insights, which was over its free daily limit that day

### Phase 2: Win India (weeks 2-3)
- [x] New page: prop firms for the Indian stock market (NIFTY, BANK NIFTY, SENSEX, stocks): `/indian-stock-market-prop-firms`
- [x] Rework the 9 Indian firm pages: a short verdict from facts, who it suits, fees, rules, payout conditions, company details, points to check, alternatives. No public complaints are quoted: Trustpilot blocks automated reading, so every point comes from the firms' own documents
- [x] New page: instant funding prop firms in India: `/instant-funding-prop-firms-india`
- [x] New page: prop firms that accept UPI: `/prop-firms-accept-upi`. Few people search for it, but AI assistants get asked this kind of question
- [x] Side-by-side pages only for pairs people really compare, starting with the Indian firms (6 pairs under `/compare/`)

### Phase 3: Blog that deserves to rank (weeks 2-6)
- [x] Replace the 3 thin posts (old links redirect to the new guides)
- [x] Stop automatic AI publishing. It is off unless `BLOG_CRON` is set on the server
- [ ] Publish 2 strong guides a week, each with sources, an author and a last-checked date (week of 15 Dec done: one-step vs two-step, daily loss limits; week of 22 Dec done early on 18 Dec: profit split, news trading and weekend holding; week of 29 Dec done early on 19 Dec: challenge fee refunds, trading platforms by firm; week of 5 Jan done early on 22 Dec: leverage by firm, minimum trading days and time limits; also 22 Dec: prop firms without a consistency rule):
  1. (live) Is prop firm trading legal in India? RBI, SEBI, FEMA and the Online Gaming Act
  2. (live) What is a prop firm?
  3. (live) Funded account meaning, with a rupee example
  4. Prop firm tax in India (needs review by a chartered accountant)
  5. (live) Trailing and static drawdown with NIFTY examples
  6. (live) Consistency rules, firm by firm
  7. (live) Instant funding or evaluation: real cost compared
  8. (live) How payouts work and why they get rejected
- [x] Hindi versions of the top 5 pages (live 17 Dec 2026 under /hi/: best in India, cheapest, UPI, Indian stock market, instant funding; hreflang both ways, in sitemap and llms.txt)

### Phase 4: Tools people return to (weeks 4-6)
- [x] Lot size and position size calculator for NIFTY, BANK NIFTY and forex
- [x] Drawdown calculator with each firm's real rules built in
- [x] "Which prop firm suits me" finder using the 290 account sizes

### Phase 5: AI answers (GEO and AEO, starts in week 1)
Covers Google AI Overviews, ChatGPT, Gemini, Perplexity, Copilot and Claude.
- [x] Start every key page with a 2-3 sentence direct answer that includes the number and the date checked
- [x] Keep facts in tables and plain text, with a link to the official source
- [x] Publish how we check data (on /about). Who runs the site: the owner chose to keep "run by the PropFirmMarket team" (2026-12-15)
- [x] Verify the site in Bing Webmaster Tools (meta tag, verified 18 Dec 2026)
- [x] Add `/llms.txt`. It is quick to do, but Google does not use it, so expect little from it
- [ ] Every month, ask 20 fixed questions in each assistant and record whether we are named (questions and log: `docs/ai-answer-check.md`)

### Phase 6: Trust and links (week 3 onwards)
For a new site this is likely to be the slowest part.
- [x] Monthly "Prop firm fees in India" report from our own data, for journalists and bloggers to cite (`/prop-firm-fees-india-report`, CSV at `/data/prop-firm-fees-india.csv`)
- [x] Rule and price change log for each firm (`docs/firm-change-log.md`, first entry 17 Dec 2026)
- [ ] Ask the Indian firms we list to link to their profile (drafts in `docs/outreach-drafts.md`, waiting for the owner's approval)
- [ ] Pitch the data to Indian finance sites (draft in `docs/outreach-drafts.md`, waiting for the owner's approval)
- [ ] Real user reviews with proof of purchase, after the database is connected
- [x] No bought links, fake reviews or paid articles passed off as news (written into the outreach rules)

### Phase 7: Grow beyond India (month 3 onwards)
- [x] Reviews and size-by-size data for the next 20 international firms (20 of 20 done: Maven Trading, FundedSquad, SharkFunded, Funder Pro, Blue Guardian, E8 Markets on 15 Dec 2026; FXIFY, Alpha Capital, Goat Funded Trader, Hola Prime, AquaFunded, QT Funded, Top One Trader, Instant Funding, FTUK, Fintokei, City Traders Imperium, The Trading Pit, Audacity Capital, For Traders on 17 Dec 2026. Fintokei does not serve India, so it is not on the India page)
- [ ] Futures, crypto, instant funding and one-step list pages (one-step live on 16 Dec 2026 at /one-step-prop-firms; instant funding is covered by /instant-funding-prop-firms-india. Futures live on 17 Dec 2026 at /futures-prop-firms with 6 firms checked on their own sites: Topstep, Apex, Bulenox, TradeDay, Tradeify, Alpha Futures. Take Profit Trader, My Funded Futures and Lucid not added: prices hidden, incomplete or blocked. Crypto waits until we list more than 2 crypto firms)
- [ ] Confirmed coupon codes, managed from the backend

### Every week
- [ ] Re-check prices and rules for the top firms (22 Dec 2026: FTMO, FundedNext, The 5%ers, FundingPips and the 8 Indian firms; next on 29 Dec. Log in `docs/firm-change-log.md`)
- [ ] Fix pages shown often but rarely clicked, and those at positions 5 to 20 (19 Dec 2026: the homepage, not the matching pages, ranks for "cheapest prop firm" and "prop firm india", so its generic directory title became an India title. Firm pages get few clicks on brand searches; their new titles went live after the 15 Dec data, so recheck after 25 Dec)
- [x] Check that new pages are indexed (19 Dec 2026: guides of 16-18 Dec, Hindi pages, one-step, futures, fees report, finder and calculators all indexed)

## 5. Targets

| | Today | 30 days | 90 days | 6 months |
|---|---|---|---|---|
| Key pages indexed | 2 of 6 | 6 of 6 | All | All |
| Clicks from Google a month | 4 | 100 | 1,000 | 5,000 |
| "best prop firm in india" | Not in top 10 | Top 20 | Top 10 | Top 3 |
| "prop firm for indian stock market" | Not in top 10 | Top 20 | Top 5 | Top 3 |
| Named in AI answers (20 questions) | Not measured | First measurement | 5 | 10 |

If the 90-day targets are missed, look at links and trust first, not at publishing more pages.

## 6. Who does what

| You | Claude |
|---|---|
| Click "Request indexing" in Search Console for 4 pages | Give you the exact links and check the result |
| Sign in to Bing Webmaster Tools | Everything after sign-in |
| Choose a real person to be named as author or reviewer | Write and source the guides |
| Approve emails to firms and journalists before they go out | Draft them and build the data report |

## 7. Sources

- Google Search Console, 13 November to 13 December 2026
- Live Google results for India and search volumes through OpenSEO, 13 December 2026
- Live checks of propfirmmarket.in, 13 December 2026

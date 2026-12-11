# PropFirmMarket OS: design

Date: 2026-12-11 · Status: draft for approval

## Intent

PropFirmMarket (propfirmmarket.in) keeps all firm, challenge and rule data typed into its frontend code (`artifacts/propfirmmarket/src/data/firms.ts`, `src/lib/challengeService.ts`). Every price or rule change needs a developer and a redeploy, so the data goes stale and cannot grow to the size needed to compete with PropFirmMatch (70+ firms, 1,700+ challenges, 13,000+ reviews in a live database).

PropFirmMarket OS is a private back office where the owner and their team manage all PropFirmMarket data in a database, and the public site reads that data live. It is the "Foundation" phase (months 1 to 2) of the roadmap in the report *PropFirmMarket vs PropFirmMatch: updated gap analysis and roadmap*, built so the later phases (reviews, payouts, loyalty, Hindi) add tables and screens rather than new systems.

## Goals (first release)

1. A separate repository and app, `propfirmmarket-os`, for managing data.
2. All firm, challenge, rule and discount-code data stored in the owner's self-hosted Supabase (Postgres), imported once from the current code: 74 firms (including 9 Indian-market firms) and about 29 challenge rule sets.
3. Team login (owner and team only) with two roles: **owner** (everything, including managing team members) and **editor** (edit data, cannot manage the team).
4. Admin screens to list, search, create, edit, publish/unpublish and archive firms, challenges, rules and discount codes, and to upload firm logos.
5. Every record has a **draft/published** state and a **last checked** date plus who checked it. The public site shows only published records.
6. A change history: who changed which record, when, and the before/after values.
7. The public site (propfirmmarket.in) reads firms, challenges and codes from the database instead of the code, with no visible change to its UI.
8. Server-side click tracking: every "Visit firm" / code copy on the public site is recorded in the database (firm, code, page, UTM tags, time), viewable in the back office as counts per firm and per day.

## Non-goals (first release)

- Reviews, payout proofs, loyalty points, referral and creator programs, price alerts, Hindi pages. The schema leaves room for them; they are later roadmap phases.
- Firm self-service accounts (only the owner and team log in).
- Public visitor accounts (the public site's browser-only login stays as it is for now).
- Any redesign of the public site. Its look stays exactly as it is today.

## Anti-goals (failure even if it "works")

- The public site goes blank or breaks when Supabase is slow or down.
- A draft or half-edited record appears on the live site.
- A database key that can write data ends up in the browser.
- Anything hosted outside the owner's own server: no Supabase cloud, no Railway, no Vercel.
- Data typed twice (once in the code, once in the database) after the switch-over.

## Constraints

- **Database, login and file storage:** the owner's existing **self-hosted Supabase at `supabase.fundedwealth.com`** on their VDS. No Supabase cloud project.
- **Deploys:** **Coolify only** (coolify.fundedwealth.com), from GitHub, auto-deploy on push to `main`, like propfirmmarket.in today.
- **Repository:** a new GitHub repository `Adminfundedwealth/propfirmmarket-os`. Local folder `C:\Users\IN\propfirmmarket-os`.
- **Secrets** live only in Coolify environment variables and a local `.env` file the owner fills in. They are never pasted into chat or committed.
- The public site's existing UI must not change (standing preference: no redesigns without approval).

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **A. One Next.js app** (admin screens + server logic together), Supabase for login, database and logo storage | Different framework from the public site (Vite + Express), but one app to deploy and maintain; login and storage come with Supabase | **Chosen by the owner** |
| B. Vite React admin + separate Express API, same stack as the public site | Consistent with existing code, but two Coolify apps to keep in sync and hand-built login | Not chosen |
| C. Supabase Studio as the admin, plus a small API | Fastest start, but raw tables with no forms, validation or history; one bad edit goes live | Not chosen |

## Architecture

```
 Team (browser) ──login──> propfirmmarket-os (Next.js, Coolify, os.propfirmmarket.in)
                                  │  server-side, service key
                                  ▼
                       Self-hosted Supabase (Postgres + Auth + Storage)
                                  ▲  read published rows, write clicks
                                  │  (server-side, via DATABASE_URL)
 Visitors ──> propfirmmarket.in ──> existing api-server (Express) ──┘
              (Vite frontend)       /api/firms, /api/challenges, /api/clicks
```

- **propfirmmarket-os:** Next.js (App Router, TypeScript), Supabase Auth via `@supabase/ssr`, Tailwind + shadcn/ui for the admin screens only. All writes happen in server actions / route handlers using the Supabase service key, after checking the signed-in user is a team member. Docker image deployed by Coolify. Suggested domain: `os.propfirmmarket.in`.
- **Public site:** its existing `api-server` points its `DATABASE_URL` at the Supabase Postgres database and exposes read-only endpoints for **published** firms, challenges and codes, cached in memory for about 60 seconds, plus `POST /api/clicks`. The frontend loads data from these endpoints at startup. If the request fails, it falls back to a copy of the data bundled at build time, so the site never goes blank.
- **No database keys in the public browser.** The public site only talks to its own api-server.
- **Logos:** a Supabase Storage bucket `firm-logos`, public-read. The public site keeps its existing `/logos/*` files as fallback.

## Data model (first release)

All tables have `id`, `created_at`, `updated_at`. Publishable tables also have `status` (`draft` | `published` | `archived`), `last_checked_at` and `last_checked_by`.

- **firms:** slug, name, logo_abbr, brand_color, logo_path, market (`forex` | `futures` | `crypto` | `india`), founded_year, website_url, affiliate_url, max_allocation, profit_split, payout_days, payment_methods[], platforms[], features[], countries[], tags[], india_status (`open` | `restricted` | `banned` | `unknown`), india_status_source_url, is_own_firm (true for FundedWealth), sort_pin (for pinning), description. Mirrors the current `Firm` type in `firms.ts` so the import is one-to-one.
- **challenges:** firm_id, name, step_type (`1step` | `2step` | `instant` | `24h`), account_size, currency, price_usd, price_inr, profit_target_1, profit_target_2, daily_drawdown, max_drawdown, min_trade_days, max_trade_days, leverage, news_trading, weekend_hold, reset_fee, refundable, activation_fee. One row per account size per step type. Mirrors the current challenge rule profiles.
- **discount_codes:** firm_id, code, discount_text, valid_until, is_exclusive, visibility (`public` | `hidden`). Replaces the current `discounts` table and the `code` field on firms.
- **clicks:** firm_id, challenge_id (nullable), code, kind (`visit` | `copy_code`), page_path, utm_source, utm_medium, utm_campaign, referrer, created_at. Insert-only.
- **team_members:** user_id (Supabase Auth user), role (`owner` | `editor`), name.
- **audit_log:** table_name, record_id, action, changed_by, before (jsonb), after (jsonb), created_at. Filled by database triggers so no write path can skip it.
- **blogs:** moved as-is from the current database (the api-server's AI blog writes here).

Row-level security is on for every table. Only team members can read drafts or write; the public api-server reads through a role limited to published rows and click inserts.

## Admin screens (first release)

1. Sign in (email + password, Supabase Auth). Owner invites team members by email.
2. Firms: table with search and filters (market, status, India status), and an edit form with every field, logo upload, publish/unpublish, "mark as checked today".
3. Challenges: per firm, a table of account sizes with inline editing; add / duplicate a row.
4. Discount codes: per firm.
5. Clicks: counts per firm, per code and per day, last 30 days.
6. Change history: per record and overall.
7. Team (owner only): invite, change role, remove.

## Switch-over plan for the public site

1. Import script reads `firms.ts` and the challenge rule profiles and writes them to Supabase as **published**, so the live site shows the same data on day one.
2. The api-server gets the read endpoints and the click endpoint; the frontend switches from the bundled arrays to the endpoints, with the bundled copy as fallback.
3. After a week with no problems, the bundled arrays become build-time snapshots generated from the database, so nobody edits them by hand again.

## Decisions made after review (builder's calls, owner can override)

- **Editing a published record does not change the live site until "Publish" is pressed again.** Each publishable row keeps its live values plus a `pending_changes` (jsonb) column; saving writes to `pending_changes`, "Publish" copies it over the live values and clears it. The public endpoints never read `pending_changes`. The audit log records both the save and the publish.
- **Challenge import.** The source has one rule profile per firm (28 profiles, 4 of which point to firm ids 2, 17, 22 and 28 that do not exist and are skipped) and no account sizes. The import creates **one challenge row per firm**: step type, prices, split and max account from `firms.ts`, rules from the matching profile where one exists (left empty otherwise). The team then adds the other account sizes in the back office. Each firm has a `headline_challenge_id`; the firm card, filters and comparison show that row's price and step type, so the public site looks the same as today.
- **All display and matching fields move into the database and become editable**, including `profileTags`, `riskProfile`, `strategies`, `experienceLevel`, `freeDemo`, `scalingPlan`, `maxAccount`, `ctype` (via the headline challenge) and prices, so the AI finder and assistant keep working unchanged.
- **Visit-firm clicks go through a server redirect** `GET /go/:firmSlug` on the api-server (records the click, then redirects to the affiliate URL), like today's `/api/deal/:firm`. Code copies are recorded with `POST /api/clicks`. This makes click counts reliable even with ad blockers.
- **Affiliate links** are imported from the production `discounts.affiliateLink` where present, else from `firms.ts` (FundedWealth's plans page); firms with neither stay without a link until the team adds one.
- **Team accounts without email.** Self-hosted Supabase may not have SMTP set up, so the owner creates team members in the back office with a one-time password shown on screen; email invites are added later once SMTP is configured.
- **Production hosting** is Coolify only (confirmed earlier); the leftover `railway.json` is not used and is left alone.

## Left to the builder

- Exact folder structure, component library details, table pagination, form validation library.
- Migration tooling (Supabase CLI migrations or SQL files), as long as migrations are in the repo and repeatable.
- Cache length on the api-server (around 60 s is the target).
- How the bundled fallback snapshot is generated.

## Owner answers (11 Dec 2026)

- **Current database:** the live propfirmmarket app in Coolify has no `DATABASE_URL` set, and `/api/deals` returns 500. There is no production data to migrate; `blogs` and `discounts` start empty in Supabase. Coolify also runs a separate `fundedwealth-postgres` for the FundedWealth apps, which this project does not touch.
- **Discount codes:** each code has a `visibility` setting chosen in the back office: `public` (shown with a copy button) or `hidden` (never sent to the browser; applied only through the `/go/:firmSlug` redirect). The public endpoints never return hidden codes. The old `/api/deals` endpoints are replaced by the new ones.

## Open items needing the owner

- Supabase keys for `supabase.fundedwealth.com` (URL, anon key, service key, database connection string), entered by the owner in `.env` and in Coolify, never in chat.
- A subdomain for the back office (suggested `os.propfirmmarket.in`) pointed at the Coolify server.

# PropFirmMarket OS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A private back office (`propfirmmarket-os`) where the team manages all PropFirmMarket firm, challenge and code data in the self-hosted Supabase, and the public site propfirmmarket.in reads that data live with no visible change.

**Architecture:** One Next.js app (admin screens + server actions) talks to Supabase (Postgres + Auth + Storage) with the service key, server-side only. The public site's existing Express api-server reads published rows through a limited Postgres role and serves `/api/catalog`, `/go/:slug` and `/api/clicks`; the Vite frontend hydrates its existing `firms` array from `/api/catalog` before first render, falling back to the bundled data.

**Tech Stack:** Next.js 15 (App Router, TypeScript), `@supabase/ssr`, `@supabase/supabase-js`, Tailwind + shadcn/ui, zod, vitest, `@electric-sql/pglite` (in-process Postgres for SQL tests; Docker is not installed on this machine), Express 5 + `pg` + supertest in the api-server, Coolify for deploys.

**Spec:** `docs/superpowers/specs/2026-12-11-propfirmmarket-os-design.md`

## Global Constraints

- Database, login and storage: **self-hosted Supabase at `supabase.fundedwealth.com`** only. No Supabase cloud, Railway, Vercel or other hosts.
- Deploys: **Coolify only** (coolify.fundedwealth.com), auto-deploy on push to `main`.
- New repo: GitHub `Adminfundedwealth/propfirmmarket-os`, local folder `C:\Users\IN\propfirmmarket-os`.
- Secrets live only in Coolify env vars and a git-ignored `.env` the owner fills in. Commit only `.env.example`. Never print secret values in logs, chat or commits.
- The service key and any write-capable database URL are used **server-side only**; nothing with write access reaches a browser.
- The public site's look must not change.
- Publishable tables: `status` ∈ `draft | published | archived`, plus `pending_changes jsonb`, `last_checked_at`, `last_checked_by`. Public reads use only `status = 'published'` rows and never read `pending_changes`.
- Discount code `visibility` ∈ `public | hidden`; hidden codes are never returned by any public endpoint.
- Team roles: `owner | editor`. Only `owner` manages team members.
- Import: one challenge row per firm; skip rule profiles whose firm id does not exist (2, 17, 22, 28).
- Public api-server catalog cache: 60 seconds. Frontend hydration timeout: 3 seconds, then bundled fallback.

## Review Focus

1. **Supabase unreachable or slow** → the public site renders the bundled data within ~3 s, and `/go/:slug` still redirects (click insert failure is logged, never blocks the redirect). Tests: Task 9 `catalog returns 503 when repo throws` + `go redirects even if click insert fails`; Task 10 `falls back on timeout`.
2. **Unknown or archived firm slug on `/go/:slug`** → 302 to the firm list (`/#firms`), not a 500 or an open redirect to a user-supplied URL. Test: Task 9 `go unknown slug redirects home`.
3. **Editor saves twice before publishing** → the second save merges into `pending_changes`, and publishing applies both edits; the live row is unchanged until publish. Test: Task 2 `second draft save merges`.
4. **Hidden code leaking** through `/api/catalog`, the firm's `code` field or the click log. Test: Task 9 `catalog never contains hidden codes`.
5. **Editor tries an owner-only action** (team page, role change) by calling the server action directly → rejected server-side. Test: Task 4 `editor cannot manage team`.

---

## File structure

**New repo `C:\Users\IN\propfirmmarket-os`:**
```
supabase/migrations/0001_init.sql     schema, enums, RLS, audit trigger, publish function, reader role, storage bucket
supabase/tests/helpers.ts             PGlite boot + auth/storage stubs + migration loader
supabase/tests/schema.test.ts         SQL behaviour tests
scripts/import-from-code.ts           one-off import from the public repo's firms.ts + challengeService.ts
scripts/import-mapping.ts             pure mapping Firm/Profile -> rows (tested)
src/lib/supabase/server.ts            createServerClient (cookies) + createServiceClient
src/lib/auth.ts                       requireTeamMember(role?)
src/lib/schemas.ts                    zod schemas: firmSchema, challengeSchema, codeSchema
src/lib/records.ts                    saveDraft / publish / archive / markChecked (call SQL functions)
src/app/login/page.tsx
src/app/(admin)/layout.tsx            nav + guard
src/app/(admin)/firms/...             list, [id] edit, new
src/app/(admin)/firms/[id]/challenges/page.tsx
src/app/(admin)/firms/[id]/codes/page.tsx
src/app/(admin)/clicks/page.tsx
src/app/(admin)/history/page.tsx
src/app/(admin)/team/page.tsx
src/app/api/health/route.ts
middleware.ts                         session refresh + redirect to /login
Dockerfile, .env.example, README.md
```
**Existing repo `C:\Users\IN\Propfirmmarket`:**
```
artifacts/api-server/src/lib/catalog-repo.ts        CatalogRepo interface + pg implementation
artifacts/api-server/src/routes/catalog.ts          createCatalogRouter(repo), createGoRouter(repo)
artifacts/api-server/src/routes/deals.ts            delete
artifacts/api-server/src/app.ts                     mount /go before static
artifacts/propfirmmarket/src/data/hydrate.ts        hydrateCatalog()
artifacts/propfirmmarket/src/data/catalogStore.ts   remote rule profiles holder
artifacts/propfirmmarket/src/lib/challengeService.ts  read profiles from store when present
artifacts/propfirmmarket/src/lib/track.ts           goUrl(firm), trackCopy(firm, code)
artifacts/propfirmmarket/src/main.tsx               await hydrate, then import App
```

---

### Task 1: Scaffold the propfirmmarket-os app

**Files:**
- Create: whole Next.js project in `C:\Users\IN\propfirmmarket-os`, `src/app/api/health/route.ts`, `src/app/api/health/route.test.ts`, `Dockerfile`, `.env.example`, `.gitignore`, `README.md`, `vitest.config.ts`

**Interfaces:**
- Produces: `GET /api/health` → `200 {"ok":true}`; npm scripts `dev`, `build`, `start`, `test`, `typecheck`, `db:migrate`, `import`.

- [ ] **Step 1:** `pnpm create next-app@latest propfirmmarket-os --ts --tailwind --app --src-dir --eslint --no-turbopack --import-alias "@/*"` in `C:\Users\IN`; `git init`; add vitest, zod, `@supabase/ssr`, `@supabase/supabase-js`, `@electric-sql/pglite`, `tsx`, `pg`; `pnpm dlx shadcn@latest init` (defaults).
- [ ] **Step 2: Write failing test** `src/app/api/health/route.test.ts`: `const res = await GET(); expect(res.status).toBe(200); expect(await res.json()).toEqual({ ok: true })`.
- [ ] **Step 3:** Run `pnpm test` → FAIL (module missing).
- [ ] **Step 4:** Implement `export async function GET(): Promise<Response>` returning `Response.json({ ok: true })`.
- [ ] **Step 5:** Run `pnpm test` → PASS.
- [ ] **Step 6:** `.env.example` keys (no values): `NEXT_PUBLIC_SUPABASE_URL=https://supabase.fundedwealth.com`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=`, `SUPABASE_SERVICE_ROLE_KEY=`, `DATABASE_URL=` (admin connection, migrations/import only), `PUBLIC_SITE_REPO=C:\Users\IN\Propfirmmarket`. `.gitignore` includes `.env*` except `.env.example`. `next.config.ts` sets `output: "standalone"`. `Dockerfile`: multi-stage node:22-alpine, `pnpm build`, run `node server.js` on port 3000. README: how to fill `.env`, run, migrate, import, deploy on Coolify.
- [ ] **Step 7:** `pnpm build` succeeds; `pnpm typecheck` clean.
- [ ] **Step 8:** Commit `chore: scaffold propfirmmarket-os`.

### Task 2: Database schema, RLS, audit and publish flow

**Files:**
- Create: `supabase/migrations/0001_init.sql`, `supabase/tests/helpers.ts`, `supabase/tests/schema.test.ts`, `scripts/migrate.ts`

**Interfaces:**
- Produces (SQL):
  - Enums `record_status`, `market`, `step_type`, `india_status`, `code_visibility`, `team_role`, `click_kind`.
  - Tables per spec: `firms`, `challenges`, `discount_codes`, `clicks`, `team_members`, `audit_log`, `blogs` (columns identical to `lib/db/src/schema/blogs.ts` in the public repo, snake_case). `firms` adds every display field from the public `Firm` type: `legacy_id int unique` (the old numeric id), `slug text unique`, `name`, `logo_abbr`, `brand_color`, `logo_path`, `market`, `founded_year`, `website_url`, `affiliate_url`, `max_account`, `max_allocation`, `profit_split`, `payout_days`, `payment_methods text[]`, `platforms text[]`, `features text[]`, `countries text[]`, `tags text[]`, `profile_tags text[]`, `strategies text[]`, `risk_profile`, `experience_level`, `free_demo bool`, `scaling_plan`, `india_banned bool`, `india_status`, `india_status_source_url`, `is_own_firm bool`, `sort_pin int`, `description`, `headline_challenge_id uuid` (FK, deferrable). `challenges` columns per spec plus `leverage text`.
  - Common columns on publishable tables (`firms`, `challenges`, `discount_codes`): `id uuid pk default gen_random_uuid()`, `status record_status default 'draft'`, `pending_changes jsonb`, `last_checked_at timestamptz`, `last_checked_by uuid`, `created_at`, `updated_at`.
  - `function is_team_member() returns bool`, `function is_owner() returns bool` (by `auth.uid()`).
  - `function save_draft(tbl text, rec uuid, changes jsonb) returns void` — for `published` rows merges `changes` into `pending_changes` (`coalesce(pending_changes,'{}') || changes`); for `draft` rows applies directly.
  - `function publish_record(tbl text, rec uuid) returns void` — applies `pending_changes` via `jsonb_populate_record`, clears it, sets `status='published'`.
  - `function mark_checked(tbl text, rec uuid) returns void`.
  - Audit trigger on all publishable tables + `team_members`: inserts `audit_log(table_name, record_id, action, changed_by=auth.uid(), before, after)`.
  - RLS on every table: team members full access to data tables; only owners write `team_members`; `audit_log` readable by team, insert only via trigger (security definer).
  - Role `pfm_public_reader` (LOGIN, password set by owner afterwards with `ALTER ROLE`): `SELECT` on views `public_firms`, `public_challenges`, `public_codes` (published only, `pending_changes` excluded, `public_codes` filters `visibility='public'`), `SELECT (id, slug, affiliate_url, status)` on `firms` for redirects, `INSERT` on `clicks`, `INSERT/SELECT/UPDATE` on `blogs`, `USAGE` on the blogs sequence.
  - Storage bucket `firm-logos`, public read, team write (`insert into storage.buckets ... on conflict do nothing` + policies).
- `supabase/tests/helpers.ts`: `bootDb(): Promise<PGlite>` creates stub schemas `auth` (`users` table, `uid()` reading `current_setting('test.uid', true)::uuid`) and `storage` (`buckets`, `objects`), roles `authenticated`, `anon`, then runs the migration. `asUser(db, uid)` sets `test.uid`.
- `scripts/migrate.ts`: runs every file in `supabase/migrations` in order against `DATABASE_URL`, recording applied names in a `_migrations` table; idempotent.

- [ ] **Step 1: Write failing tests** in `schema.test.ts`:
  - `draft save applies directly`: insert draft firm; `save_draft('firms', id, '{"name":"X"}')`; name = `X`, `pending_changes` null.
  - `published edit stays pending`: published firm name `A`; `save_draft(... '{"name":"B"}')` → `name='A'`, `pending_changes->>'name'='B'`; `public_firms` shows `A`.
  - `second draft save merges`: then `save_draft(... '{"payout_days":5}')`; `publish_record` → name `B`, payout_days 5, `pending_changes` null.
  - `audit row per change`: after the above, `audit_log` has rows for the firm with `changed_by` = the test uid.
  - `public_codes hides hidden`: one public, one hidden published code → `public_codes` returns only the public one.
  - `drafts not public`: draft firm absent from `public_firms`.
  - `non-member blocked by RLS`: as a uid not in `team_members`, under role `authenticated`, `select count(*) from firms` = 0 and insert raises.
- [ ] **Step 2:** `pnpm test supabase` → FAIL.
- [ ] **Step 3:** Write `0001_init.sql` and `helpers.ts` to the interfaces above; `scripts/migrate.ts`.
- [ ] **Step 4:** `pnpm test supabase` → all PASS.
- [ ] **Step 5:** Commit `feat(db): schema, RLS, audit and publish flow`.

### Task 3: Import from the public site's code

**Files:**
- Create: `scripts/import-mapping.ts`, `scripts/import-mapping.test.ts`, `scripts/import-from-code.ts`

**Interfaces:**
- Consumes: Task 2 tables. Public repo files `artifacts/propfirmmarket/src/data/firms.ts` (`firms: Firm[]`) and `artifacts/propfirmmarket/src/lib/challengeService.ts` (`challengeRuleProfiles` — export it as `export const` in the public repo as part of this task).
- Produces: `slugify(name: string): string`; `mapFirm(f: Firm): FirmRow`; `mapHeadlineChallenge(f: Firm, p?: Profile): ChallengeRow`; `mapCode(f: Firm): CodeRow | null`; `buildImport(firms: Firm[], profiles: Profile[]): { firms: FirmRow[]; challenges: ChallengeRow[]; codes: CodeRow[]; skippedProfiles: number[] }`. All rows `status: 'published'`.

- [ ] **Step 1: Write failing tests:**
  - `slugify('Bharath Funded Trader') === 'bharath-funded-trader'`, `slugify('FTMO') === 'ftmo'`.
  - `buildImport` on the real arrays: `firms.length === 74`; `challenges.length === 74`; `skippedProfiles` equals `[2, 17, 22, 28]`.
  - FundedWealth row: `is_own_firm === true`, `affiliate_url === 'https://www.fundedwealth.com/plans/'`, `market === 'india'`, `sort_pin === 1`; its challenge `step_type === '24h'`, `price_inr === 1999`, `price_usd === 24`.
  - `aff: '#'` maps to `affiliate_url: null`.
  - `mapCode` returns `null` for `''` and `'MARKET'`; otherwise `{ code, visibility: 'public' }`.
  - India status: `indiaBanned: true` → `'banned'`, else `'unknown'`.
- [ ] **Step 2:** `pnpm test scripts` → FAIL.
- [ ] **Step 3:** Implement mapping; `import-from-code.ts` imports the two modules from `PUBLIC_SITE_REPO` via `tsx`, connects with `DATABASE_URL`, upserts on `firms.legacy_id` / challenge `(firm_id, step_type, account_size)` / code `(firm_id, code)` in one transaction, then sets `headline_challenge_id`, prints counts and skipped ids. `--dry-run` prints counts only.
- [ ] **Step 4:** `pnpm test scripts` → PASS. `pnpm import --dry-run` prints `firms 74, challenges 74, codes N, skipped [2,17,22,28]`.
- [ ] **Step 5:** Commit in both repos (`feat: import firms from code`; public repo: `refactor: export challengeRuleProfiles`).

### Task 4: Login, guard and team management

**Files:**
- Create: `src/lib/supabase/server.ts`, `src/lib/auth.ts`, `src/lib/auth.test.ts`, `middleware.ts`, `src/app/login/page.tsx`, `src/app/login/actions.ts`, `src/app/(admin)/layout.tsx`, `src/app/(admin)/team/page.tsx`, `src/app/(admin)/team/actions.ts`, `scripts/create-owner.ts`

**Interfaces:**
- Produces: `createClient(): SupabaseClient` (cookie session, anon key); `createServiceClient(): SupabaseClient` (service key, server-only — file starts with `import 'server-only'`); `requireTeamMember(min?: 'editor' | 'owner'): Promise<{ userId: string; role: 'owner' | 'editor'; name: string }>` — redirects to `/login` when signed out, throws `ForbiddenError` when not a member or below `min`. Team actions: `createMember(email, name, role) → { tempPassword: string }`, `changeRole(userId, role)`, `removeMember(userId)`; each calls `requireTeamMember('owner')` first. Owner cannot remove or demote themselves.
- `scripts/create-owner.ts <email> <name>`: creates the first owner via service key and prints a one-time password once.

- [ ] **Step 1: Write failing tests** (`auth.test.ts`, with the member lookup injected): `signed out redirects to /login`; `non-member throws ForbiddenError`; `editor cannot manage team` (`requireTeamMember('owner')` with an editor → throws); `owner passes`.
- [ ] **Step 2:** `pnpm test src/lib/auth` → FAIL.
- [ ] **Step 3:** Implement; `middleware.ts` refreshes the session and redirects every path except `/login` and `/api/health` to `/login` when signed out. Admin layout: left nav Firms, Clicks, History, Team (Team only for owners), sign-out.
- [ ] **Step 4:** Tests PASS; `pnpm typecheck` clean.
- [ ] **Step 5:** Commit `feat: team login and roles`.

### Task 5: Firms list and edit screens

**Files:**
- Create: `src/lib/schemas.ts`, `src/lib/schemas.test.ts`, `src/lib/records.ts`, `src/app/(admin)/firms/page.tsx`, `src/app/(admin)/firms/new/page.tsx`, `src/app/(admin)/firms/[id]/page.tsx`, `src/app/(admin)/firms/actions.ts`, `src/components/FirmForm.tsx`, `src/components/StatusBadge.tsx`

**Interfaces:**
- Consumes: `requireTeamMember`, `createClient`, SQL `save_draft`, `publish_record`, `mark_checked`.
- Produces: `firmSchema` (zod; required `name`, `slug` matching `^[a-z0-9-]+$`, `market`; URLs must be `https://`; `profit_split` 0–100; arrays of strings), `challengeSchema`, `codeSchema` (`visibility` enum, `code` uppercase trimmed). `records.ts`: `saveDraft(table: 'firms'|'challenges'|'discount_codes', id: string, changes: Record<string, unknown>)`, `publish(table, id)`, `archive(table, id)`, `markChecked(table, id)` — all via `supabase.rpc` with the signed-in user's session so RLS and audit apply.
- Screens: list with search (name), filters (market, status, India status), columns name, market, status, pending-changes dot, last checked. Edit page shows live values with pending values overlaid and a "Pending changes" banner; buttons Save, Publish, Mark checked today, Archive; logo upload to `firm-logos/<slug>.<ext>` then `saveDraft({ logo_path })`.

- [ ] **Step 1: Write failing tests** (`schemas.test.ts`): rejects `slug: 'Bad Slug'`; rejects `affiliate_url: 'http://x.com'`; rejects `profit_split: 101`; accepts the FundedWealth row from Task 3's mapping; `codeSchema.parse({code:' fw10 ', visibility:'hidden', ...}).code === 'FW10'`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS; `pnpm typecheck`.
- [ ] **Step 5:** Manual check with `pnpm dev` against Supabase: edit a published firm, confirm `public_firms` unchanged until Publish.
- [ ] **Step 6:** Commit `feat: firms screens`.

### Task 6: Challenges and discount codes screens

**Files:**
- Create: `src/app/(admin)/firms/[id]/challenges/page.tsx`, `.../challenges/actions.ts`, `src/app/(admin)/firms/[id]/codes/page.tsx`, `.../codes/actions.ts`

**Interfaces:**
- Consumes: `challengeSchema`, `codeSchema`, `records.ts`.
- Produces: challenges table per firm with inline edit, Add row, Duplicate row, "Set as headline" (updates `firms.headline_challenge_id` via `saveDraft('firms', …)`); codes table with visibility toggle, valid-until, exclusive flag, publish/archive.

- [ ] **Step 1: Write failing test** `src/lib/challenges.test.ts`: `duplicateChallenge(row)` returns a copy with no `id`, `status: 'draft'`, `pending_changes: null`, and same rule values.
- [ ] **Step 2–4:** FAIL → implement `duplicateChallenge(row: ChallengeRow): NewChallengeRow` in `src/lib/challenges.ts` and the screens → PASS.
- [ ] **Step 5:** Commit `feat: challenge and code screens`.

### Task 7: Clicks report and change history

**Files:**
- Create: `supabase/migrations/0002_reports.sql`, test cases in `supabase/tests/schema.test.ts`, `src/app/(admin)/clicks/page.tsx`, `src/app/(admin)/history/page.tsx`, `src/components/AuditDiff.tsx`

**Interfaces:**
- Produces: SQL views `clicks_by_firm_30d (firm_id, name, visits, code_copies)` and `clicks_by_day_30d (day, visits, code_copies)`, readable by team only. History page: last 200 `audit_log` rows, filter by table and record; record edit pages link to their filtered history. `AuditDiff` shows changed keys only (before → after).

- [ ] **Step 1: Write failing tests:** `clicks_by_firm_30d counts visits and copies separately` (3 visits + 1 copy → `3, 1`); `old clicks excluded` (a click 31 days old not counted).
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat: clicks report and change history`.

### Task 8: Deploy propfirmmarket-os on Coolify

**Files:** none new (uses Task 1 Dockerfile and README).

- [ ] **Step 1:** Create GitHub repo `Adminfundedwealth/propfirmmarket-os` (private) and push `main`.
- [ ] **Step 2 (owner):** fill local `.env`; run `pnpm db:migrate` → prints applied `0001_init`, `0002_reports`, `0003_firm_public_id`, `0004_reader_website`. Apply `0004` before Task 11 (api deploy): the api-server's `/go` and catalog selects need the reader's `website_url` grant. Set the reader role password in Supabase Studio SQL editor: `alter role pfm_public_reader password '<owner chooses>'`.
- [ ] **Step 3:** `pnpm import` (the first import needs no `--force`) → `firms 74, challenges 74, codes N, skipped [2,17,22,28]`. **Warning:** never run `pnpm import --force` after the team starts editing in the OS: it overwrites every mapped column with the code values, re-publishes archived rows and resets each firm's headline challenge. `pnpm tsx scripts/create-owner.ts <owner email> <name>` → one-time password shown to the owner only.
- [ ] **Step 4 (owner, in Coolify):** new Application from the GitHub repo, Dockerfile build pack, port 3000, domain `os.propfirmmarket.in`, env vars `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (only these three; do NOT put `DATABASE_URL` in the container — it is the owner's migration/import connection). The public api-server connects as `pfm_public_reader` and must never run `drizzle push` against Supabase. DNS A record for `os` → Coolify server.
- [ ] **Step 5: Verify:** `curl https://os.propfirmmarket.in/api/health` → `{"ok":true}`; `/firms` redirects to `/login`; owner signs in and sees 74 firms.

### Task 9: Public api-server catalog, redirect and click endpoints

**Files (public repo):**
- Create: `artifacts/api-server/src/lib/catalog-repo.ts`, `artifacts/api-server/src/routes/catalog.ts`, `artifacts/api-server/src/routes/catalog.test.ts`, `artifacts/api-server/vitest.config.ts`
- Modify: `artifacts/api-server/src/routes/index.ts` (drop `dealsRouter`, add catalog router), `artifacts/api-server/src/app.ts` (mount `createGoRouter` at `/go` before `express.static`), `artifacts/api-server/package.json` (add `vitest`, `supertest`, `@types/supertest`, script `test`)
- Delete: `artifacts/api-server/src/routes/deals.ts`; `lib/db/src/schema/discounts.ts` (+ its export)

**Interfaces:**
- Produces:
  - `interface CatalogRepo { getCatalog(): Promise<Catalog>; findRedirect(slug: string): Promise<{ firmId: string; url: string } | null>; insertClick(c: ClickInput): Promise<void> }`; `createPgCatalogRepo(pool: Pool): CatalogRepo` reading only `public_firms`, `public_challenges`, `public_codes`.
  - `type Catalog = { firms: PublicFirm[]; profiles: PublicProfile[]; generatedAt: string }` where `PublicFirm` has exactly the fields of the frontend `Firm` type (`id` = `legacy_id`, plus `slug`, `logoUrl`), with `ctype`, `price`, `inrPrice`, `split`, `maxAccount` taken from the headline challenge and `code` from the firm's first public code (else `''`), and `PublicProfile` matches the frontend's `ChallengeRuleProfileSource` keyed by `firmId` = `legacy_id`.
  - `createCatalogRouter(repo, now = Date.now)`: `GET /catalog` → 200 JSON, cached in memory 60 s, header `Cache-Control: public, max-age=60`; repo error → 503 `{error:'catalog_unavailable'}` (serve last good cache if any). `POST /clicks` body `{ slug, kind: 'copy_code', code?, page? }` validated with zod, → 204; rate-limited by the existing `express-rate-limit`.
  - `createGoRouter(repo)`: `GET /:slug` → records `{ kind:'visit', page: referer path, utm_* from query }` then 302 to the affiliate URL with the incoming `utm_*` query appended; unknown slug or no URL → 302 `/#firms`; `insertClick` failure is logged and does not block the redirect.

- [ ] **Step 1: Write failing tests** with a fake repo and supertest:
  - `catalog returns published firms` (200, `firms.length` from fake).
  - `catalog never contains hidden codes` (fake catalog built from a hidden code row → response JSON string does not contain the hidden code).
  - `catalog cached for 60s` (two calls within 60 s → `getCatalog` called once; at 61 s → twice).
  - `catalog returns 503 when repo throws` (no cache) and `serves stale cache when repo throws`.
  - `go redirects to affiliate url with utm` (`/go/ftmo?utm_source=yt` → 302 `https://x.com/?ref=1&utm_source=yt`).
  - `go unknown slug redirects home` → 302 `/#firms`.
  - `go redirects even if click insert fails`.
  - `clicks rejects bad kind` → 400.
- [ ] **Step 2:** `pnpm --filter @workspace/api-server test` → FAIL.
- [ ] **Step 3:** Implement. The pg pool for the repo uses `DATABASE_URL` (the `pfm_public_reader` connection); when unset, `getCatalog` throws so the frontend falls back.
- [ ] **Step 4:** Tests PASS; `pnpm --filter @workspace/api-server typecheck` clean.
- [ ] **Step 5:** Commit `feat(api): catalog, go redirect and click tracking`.

### Task 10: Frontend hydration and click links

**Files (public repo):**
- Create: `artifacts/propfirmmarket/src/data/catalogStore.ts`, `artifacts/propfirmmarket/src/data/hydrate.ts`, `artifacts/propfirmmarket/src/data/hydrate.test.ts`, `artifacts/propfirmmarket/src/lib/track.ts`
- Modify: `src/main.tsx`, `src/lib/challengeService.ts`, the components that open a firm's affiliate link or copy a code (`DualSection.tsx`, `HeroSponsors.tsx`, `SponsoredSection.tsx`, `TopFirmsPreview.tsx`, `pages/ComparePage.tsx`, `pages/FirmDetailPage.tsx` — find with `grep -rn "\.aff\b\|clipboard"`), `package.json` (add `vitest`, script `test`)

**Interfaces:**
- Consumes: `GET /api/catalog` (Task 9 `Catalog`), `POST /api/clicks`, `GET /go/:slug`.
- Produces:
  - `catalogStore.ts`: `let remoteProfiles: ChallengeRuleProfileSource[] | null`; `setRemoteProfiles(p)`, `getRemoteProfiles()`.
  - `hydrateCatalog(fetchImpl = fetch, timeoutMs = 3000): Promise<'remote' | 'fallback'>` — on success replaces the contents of the exported `firms` array in place (`firms.splice(0, firms.length, ...remote)`) so the 19 existing imports keep working, and calls `setRemoteProfiles`; on timeout, non-200, or empty `firms`, leaves bundled data and returns `'fallback'`.
  - `challengeService.ts`: computes `normalizedChallenges` from `getRemoteProfiles() ?? challengeRuleProfiles` (module evaluates after hydration because `main.tsx` imports `App` dynamically).
  - `main.tsx`: `await hydrateCatalog(); const { default: App } = await import('./App'); createRoot(...).render(<App />)`.
  - `track.ts`: `slugify(name: string): string` (same rule as the OS import: lowercase, non-alphanumerics → `-`, trimmed), `goUrl(firm: Firm): string` → `/go/${firm.slug ?? slugify(firm.name)}`; `trackCopy(firm, code): void` → `navigator.sendBeacon('/api/clicks', …)`, never throws. Add optional `slug?: string; logoUrl?: string` to `Firm`.
- Visible output must stay identical: same order, same FundedWealth pin, same text.

- [ ] **Step 1: Write failing tests** (`hydrate.test.ts`): `replaces firms in place` (same array reference, new length); `falls back on timeout` (fetch never resolves, 3000 ms fake timers → `'fallback'`, firms length 74); `falls back on 503`; `falls back on empty firms list`; `sets remote profiles`; `slugify('Bharath Funded Trader') === 'bharath-funded-trader'`.
- [ ] **Step 2–4:** FAIL → implement → PASS. `npx tsc -p tsconfig.json --noEmit` clean (run in background; ~5 min).
- [ ] **Step 5:** Replace affiliate `href`s with `goUrl(firm)` and add `trackCopy` next to each clipboard copy.
- [ ] **Step 6: Visual check** in the local preview (`.claude/launch.json` "propfirmmarket-web"): homepage, Indian Market tab (FundedWealth first), compare page and a firm page look the same as production with the api down (fallback) and up (remote).
- [ ] **Step 7:** Commit `feat(web): load catalog from api with bundled fallback`.

### Task 11: Switch the live site over

- [ ] **Step 1 (owner, Coolify → propfirmmarket app → Environment):** add `DATABASE_URL` = `postgres://pfm_public_reader:<password>@<supabase db host>:<port>/postgres`. Confirm the api-server container can reach it (same server: Supabase's Postgres/pooler service name or the server's internal IP).
- [ ] **Step 2:** Merge Tasks 3/9/10 commits to `main` and push (ask the owner before pushing — it changes the live site).
- [ ] **Step 3: Verify live:** `curl -s https://propfirmmarket.in/api/catalog | head -c 200` shows `"firms":[`; firm count 74; `curl -sI https://propfirmmarket.in/go/fundedwealth` → `302` to `https://www.fundedwealth.com/plans/`; a click row appears on the OS Clicks page; `/api/healthz` 200; homepage bundle unchanged in look.
- [ ] **Step 4:** Edit a test firm's payout days in the OS, publish, and see it on propfirmmarket.in within ~60 s; revert.

### Task 12 (one week after Task 11): Bundled data becomes a generated snapshot

**Files (public repo):**
- Create: `artifacts/propfirmmarket/scripts/snapshot-catalog.mjs`
- Modify: `artifacts/propfirmmarket/package.json` (`prebuild` runs the snapshot when `CATALOG_URL` is set), `src/data/firms.ts` (header comment: generated, do not edit by hand)

**Interfaces:**
- Produces: `snapshot-catalog.mjs` fetches `${CATALOG_URL}/api/catalog`, writes `src/data/catalog.snapshot.json`; `firms.ts` builds `firms` from the snapshot. If the fetch fails the existing snapshot is kept and the build continues.

- [ ] **Step 1:** Test: running the script with an unreachable `CATALOG_URL` exits 0 and leaves the snapshot file unchanged.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `chore(web): generate bundled catalog from database`.

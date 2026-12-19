import type { pool as workspacePool } from "@workspace/db";

/** pg Pool type, taken from @workspace/db so this package needs no pg dependency. */
export type DbPool = NonNullable<typeof workspacePool>;

type Market = "forex" | "futures" | "crypto" | "india";
type StepType = "1step" | "2step" | "instant" | "24h";
type RiskProfile = "conservative" | "moderate" | "aggressive";
type ExperienceLevel = "beginner" | "intermediate" | "expert";

/** pg returns numeric columns as strings. */
type Num = number | string | null;

/** Mirrors the frontend `Firm` (artifacts/propfirmmarket/src/data/firms.ts) plus slug and logoUrl. */
export interface PublicFirm {
  id: number;
  name: string;
  logo: string;
  color: string;
  market: Market;
  ctype: StepType;
  price: number;
  inrPrice: number;
  split: number;
  maxAccount: string;
  code: string;
  aff: string;
  tags: string[];
  features: string[];
  payment: string[];
  indiaBanned: boolean;
  payoutDays: number;
  founded: number;
  profileTags: string[];
  riskProfile: RiskProfile;
  strategies: string[];
  experienceLevel: ExperienceLevel;
  platforms: string[];
  freeDemo: boolean;
  scalingPlan: string;
  countries: string[];
  maxAllocation: string;
  slug: string;
  logoUrl: string | undefined;
  /** In a paid featured period today (public_firms.featured). Never affects order or scores. */
  featured: boolean;
}

/** Mirrors the frontend `ChallengeRuleProfileSource` (src/lib/challengeService.ts). */
export interface PublicProfile {
  firmId: number;
  profitTarget1: number;
  profitTarget2: number | null;
  dailyDrawdown: number;
  maxDrawdown: number;
  minTradeDays: number | null;
  maxTradeDays: number | null;
  leverageFx: string;
  newsTrading: boolean;
  weekendHold: boolean;
  resetFee: number | null;
  refundable: boolean;
  activationFee: number;
}

export type Catalog = {
  firms: PublicFirm[];
  profiles: PublicProfile[];
  generatedAt: string;
};

export type ClickInput = {
  slug: string;
  kind: "visit" | "copy_code";
  /** Set when already known (the /go redirect); otherwise resolved from slug. */
  firmId?: string;
  code?: string;
  pagePath?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  referrer?: string;
};

export interface CatalogRepo {
  getCatalog(): Promise<Catalog>;
  /** null when no published firm has this slug; url is null when the firm has no usable link. */
  findRedirect(slug: string): Promise<{ firmId: string; url: string | null } | null>;
  insertClick(c: ClickInput): Promise<void>;
}

/** Row of the `public_firms` view (columns used here). */
export interface FirmRow {
  id: string;
  legacy_id: number | null;
  slug: string;
  name: string;
  logo_abbr: string | null;
  brand_color: string | null;
  logo_path: string | null;
  market: Market;
  founded_year: number | null;
  max_account: string | null;
  max_allocation: string | null;
  profit_split: Num;
  payout_days: number | null;
  payment_methods: string[] | null;
  platforms: string[] | null;
  features: string[] | null;
  countries: string[] | null;
  tags: string[] | null;
  profile_tags: string[] | null;
  strategies: string[] | null;
  risk_profile: RiskProfile | null;
  experience_level: ExperienceLevel | null;
  free_demo: boolean | null;
  scaling_plan: string | null;
  india_banned: boolean | null;
  step_type: StepType | null;
  price_usd: Num;
  price_inr: Num;
  account_size: string | null;
  featured: boolean | null;
}

/** Row of the `public_challenges` view (columns used here). */
export interface ChallengeRow {
  firm_legacy_id: number | null;
  profit_target_1: Num;
  profit_target_2: Num;
  daily_drawdown: Num;
  max_drawdown: Num;
  min_trade_days: number | null;
  max_trade_days: number | null;
  leverage: string | null;
  news_trading: boolean | null;
  weekend_hold: boolean | null;
  reset_fee: Num;
  refundable: boolean | null;
  activation_fee: Num;
  is_headline: boolean | null;
}

/** Row of the `public_codes` view. `visibility` is not in the view; checked defensively. */
export interface CodeRow {
  firm_legacy_id: number | null;
  code: string;
  visibility?: "public" | "hidden";
}

/** Outbound links of a published firm (column-granted on `firms`); never sent to the client. */
export interface LinkRow {
  slug: string;
  affiliate_url: string | null;
  website_url: string | null;
}

export type CatalogRows = {
  firms: FirmRow[];
  challenges: ChallengeRow[];
  codes: CodeRow[];
  /**
   * When given, a firm whose slug has no usable http(s) affiliate or website URL here gets
   * `aff: ''` (no Visit link). When omitted, every firm gets its /go link.
   */
  links?: LinkRow[];
};

export type SkippedFirms = {
  /** Slugs of published firms with no legacy_id. */
  missingLegacyId: string[];
  /** Slugs of published firms with no published headline challenge (or no USD price). */
  missingHeadline: string[];
};

export type BuildCatalogOptions = {
  supabaseUrl?: string;
  now?: () => Date;
  /** Called once per build, only when at least one firm was skipped. */
  onSkip?: (skipped: SkippedFirms) => void;
};

function num(v: Num | undefined, fallback: number): number {
  if (v === null || v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function numOrNull(v: Num | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function logoUrlFor(logoPath: string | null, supabaseUrl?: string): string | undefined {
  if (!logoPath || !supabaseUrl) return undefined;
  const base = supabaseUrl.replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/firm-logos/${logoPath.replace(/^\/+/, "")}`;
}

function toProfile(firmId: number, c: ChallengeRow): PublicProfile {
  return {
    firmId,
    profitTarget1: num(c.profit_target_1, 0),
    profitTarget2: numOrNull(c.profit_target_2),
    dailyDrawdown: num(c.daily_drawdown, 0),
    maxDrawdown: num(c.max_drawdown, 0),
    minTradeDays: c.min_trade_days ?? null,
    maxTradeDays: c.max_trade_days ?? null,
    leverageFx: c.leverage ?? "",
    newsTrading: c.news_trading ?? false,
    weekendHold: c.weekend_hold ?? false,
    resetFee: numOrNull(c.reset_fee),
    refundable: c.refundable ?? false,
    activationFee: num(c.activation_fee, 0),
  };
}

/**
 * Pure mapping from view rows to the public catalog. Firms without a legacy_id
 * (the frontend keys everything by the numeric id) or without a published
 * headline challenge with a USD price are skipped and reported via onSkip. The raw
 * affiliate URL is never copied: `aff` points at the /go redirect, or is '' when the firm
 * has no usable affiliate or website URL (see CatalogRows.links).
 */
export function buildCatalog(rows: CatalogRows, opts: BuildCatalogOptions = {}): Catalog {
  const now = opts.now ?? (() => new Date());

  const firstCode = new Map<number, string>();
  for (const c of rows.codes) {
    if (c.visibility === "hidden" || c.firm_legacy_id === null) continue;
    if (!firstCode.has(c.firm_legacy_id)) firstCode.set(c.firm_legacy_id, c.code);
  }

  const linkable = rows.links
    ? new Set(rows.links.filter((l) => pickRedirectUrl(l) !== null).map((l) => l.slug))
    : null;

  const skipped: SkippedFirms = { missingLegacyId: [], missingHeadline: [] };
  const firms: PublicFirm[] = [];
  for (const f of rows.firms) {
    if (f.legacy_id === null || f.legacy_id === undefined) {
      skipped.missingLegacyId.push(f.slug);
      continue;
    }
    if (!f.step_type || numOrNull(f.price_usd) === null) {
      skipped.missingHeadline.push(f.slug);
      continue;
    }
    firms.push({
      id: f.legacy_id,
      name: f.name,
      logo: f.logo_abbr ?? f.name.slice(0, 2).toUpperCase(),
      color: f.brand_color ?? "#1a3c5e",
      market: f.market,
      ctype: f.step_type,
      price: num(f.price_usd, 0),
      inrPrice: num(f.price_inr, 0),
      split: num(f.profit_split, 0),
      maxAccount: f.account_size ?? f.max_account ?? "",
      code: firstCode.get(f.legacy_id) ?? "",
      aff: !linkable || linkable.has(f.slug) ? `/go/${f.slug}` : "",
      tags: f.tags ?? [],
      features: f.features ?? [],
      payment: f.payment_methods ?? [],
      indiaBanned: f.india_banned ?? false,
      payoutDays: f.payout_days ?? 0,
      founded: f.founded_year ?? 0,
      profileTags: f.profile_tags ?? [],
      riskProfile: f.risk_profile ?? "moderate",
      strategies: f.strategies ?? [],
      experienceLevel: f.experience_level ?? "intermediate",
      platforms: f.platforms ?? [],
      freeDemo: f.free_demo ?? false,
      scalingPlan: f.scaling_plan ?? "",
      countries: f.countries ?? [],
      maxAllocation: f.max_allocation ?? "",
      slug: f.slug,
      logoUrl: logoUrlFor(f.logo_path, opts.supabaseUrl),
      featured: f.featured === true,
    });
  }

  // One rule profile per firm: the headline challenge, else the first published one.
  // Rows without a maximum loss are placeholders with no rules recorded: no profile, so the
  // site never links to a rules page it cannot fill (or one the server would 404).
  const chosen = new Map<number, ChallengeRow>();
  for (const c of rows.challenges) {
    if (c.firm_legacy_id === null) continue;
    if (!(num(c.max_drawdown, 0) > 0)) continue;
    const prev = chosen.get(c.firm_legacy_id);
    if (!prev || (c.is_headline && !prev.is_headline)) chosen.set(c.firm_legacy_id, c);
  }
  const firmIds = new Set(firms.map((f) => f.id));
  const profiles: PublicProfile[] = [];
  for (const [firmId, c] of chosen) {
    if (firmIds.has(firmId)) profiles.push(toProfile(firmId, c));
  }

  if (opts.onSkip && (skipped.missingLegacyId.length || skipped.missingHeadline.length)) {
    opts.onSkip(skipped);
  }

  return { firms, profiles, generatedAt: now().toISOString() };
}

function httpUrl(v: string | null | undefined): string | null {
  if (!v) return null;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:" ? v : null;
  } catch {
    return null;
  }
}

/** Redirect target: the affiliate URL if it is http(s), else the website URL, else null. */
export function pickRedirectUrl(row: {
  affiliate_url: string | null;
  website_url: string | null;
}): string | null {
  return httpUrl(row.affiliate_url) ?? httpUrl(row.website_url);
}

function unavailable(): never {
  throw new Error("catalog database not configured (DATABASE_URL unset)");
}

/**
 * Postgres-backed repo. Reads only the public_* views, plus the column-granted
 * (id, slug, affiliate_url, website_url, status) on firms for the redirect, and inserts clicks.
 * With no pool every method throws so callers fall back.
 */
export function createPgCatalogRepo(
  pool: DbPool | null,
  opts: { supabaseUrl?: string; onSkip?: (skipped: SkippedFirms) => void } = {},
): CatalogRepo {
  return {
    async getCatalog() {
      if (!pool) unavailable();
      const [firms, challenges, codes, links] = await Promise.all([
        pool.query<FirmRow>(
          `select id, legacy_id, slug, name, logo_abbr, brand_color, logo_path, market,
                  founded_year, max_account, max_allocation, profit_split, payout_days,
                  payment_methods, platforms, features, countries, tags, profile_tags,
                  strategies, risk_profile, experience_level, free_demo, scaling_plan,
                  india_banned, step_type, price_usd, price_inr, account_size, featured
             from public.public_firms
            order by sort_pin asc nulls last, legacy_id asc nulls last, name asc`,
        ),
        pool.query<ChallengeRow>(
          `select firm_legacy_id, profit_target_1, profit_target_2, daily_drawdown,
                  max_drawdown, min_trade_days, max_trade_days, leverage, news_trading,
                  weekend_hold, reset_fee, refundable, activation_fee, is_headline
             from public.public_challenges
            order by firm_legacy_id, is_headline desc nulls last, price_usd asc nulls last`,
        ),
        pool.query<CodeRow>(
          `select firm_legacy_id, code
             from public.public_codes
            where valid_until is null or valid_until >= current_date
            order by firm_legacy_id, is_exclusive desc, code`,
        ),
        pool.query<LinkRow>(
          `select slug, affiliate_url, website_url from public.firms
            where status = 'published'`,
        ),
      ]);
      return buildCatalog(
        { firms: firms.rows, challenges: challenges.rows, codes: codes.rows, links: links.rows },
        { supabaseUrl: opts.supabaseUrl, onSkip: opts.onSkip },
      );
    },

    async findRedirect(slug) {
      if (!pool) unavailable();
      const { rows } = await pool.query<{
        id: string;
        affiliate_url: string | null;
        website_url: string | null;
      }>(
        `select id, affiliate_url, website_url from public.firms
          where slug = $1 and status = 'published'
          limit 1`,
        [slug],
      );
      const row = rows[0];
      if (!row) return null;
      return { firmId: row.id, url: pickRedirectUrl(row) };
    },

    async insertClick(c) {
      if (!pool) unavailable();
      const values = [
        c.kind,
        c.code ?? null,
        c.pagePath ?? null,
        c.utmSource ?? null,
        c.utmMedium ?? null,
        c.utmCampaign ?? null,
        c.referrer ?? null,
      ];
      if (c.firmId) {
        await pool.query(
          `insert into public.clicks
             (firm_id, kind, code, page_path, utm_source, utm_medium, utm_campaign, referrer)
           values ($8, $1::public.click_kind, $2, $3, $4, $5, $6, $7)`,
          [...values, c.firmId],
        );
        return;
      }
      await pool.query(
        `insert into public.clicks
           (firm_id, kind, code, page_path, utm_source, utm_medium, utm_campaign, referrer)
         select f.id, $1::public.click_kind, $2::text, $3::text, $4::text, $5::text, $6::text, $7::text
           from public.firms f
          where f.slug = $8 and f.status = 'published'`,
        [...values, c.slug],
      );
    },
  };
}

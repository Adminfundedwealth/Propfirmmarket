import type { DbPool } from "./catalog-repo";

export const AD_SLOTS = [
  "home_top",
  "directory_top",
  "sidebar",
  "in_content_1",
  "in_content_2",
] as const;
export type AdSlot = (typeof AD_SLOTS)[number];

/** A banner as served by GET /api/ads. */
export interface PublicBanner {
  id: string;
  slot: AdSlot;
  advertiser: string;
  imageUrl: string;
  linkUrl: string;
  alt: string;
  width: number;
  height: number;
}

export type AdEventInput = {
  bannerId: string;
  kind: "impression" | "click";
  page?: string;
};

export interface AdsRepo {
  /** Banners running today (public_ad_banners). */
  listBanners(): Promise<PublicBanner[]>;
  /** The running banner with this id, or null when it is unknown, inactive or out of dates. */
  findBanner(id: string): Promise<PublicBanner | null>;
  /** Records an event. A banner that is not running today records nothing. */
  insertEvent(e: AdEventInput): Promise<void>;
}

/** Row of the `public_ad_banners` view. */
export interface BannerRow {
  id: string;
  slot: string;
  advertiser: string;
  image_url: string;
  link_url: string;
  alt: string;
  width: number | string;
  height: number | string;
}

export function isHttpUrl(v: string | null | undefined): v is string {
  if (!v) return false;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/** Maps a view row; null when it could not be rendered safely (unknown slot, non-http URL, bad size). */
export function toPublicBanner(r: BannerRow): PublicBanner | null {
  const width = Number(r.width);
  const height = Number(r.height);
  if (!(AD_SLOTS as readonly string[]).includes(r.slot)) return null;
  if (!isHttpUrl(r.image_url) || !isHttpUrl(r.link_url)) return null;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    return null;
  }
  return {
    id: r.id,
    slot: r.slot as AdSlot,
    advertiser: r.advertiser,
    imageUrl: r.image_url,
    linkUrl: r.link_url,
    alt: r.alt,
    width,
    height,
  };
}

function unavailable(): never {
  throw new Error("ads database not configured (DATABASE_URL unset)");
}

const BANNER_COLUMNS = "id, slot, advertiser, image_url, link_url, alt, width, height";

/**
 * Postgres-backed repo. Reads only public.public_ad_banners (which already applies active and
 * the date range) and inserts into public.ad_events. With no pool every method throws.
 */
export function createPgAdsRepo(pool: DbPool | null): AdsRepo {
  return {
    async listBanners() {
      if (!pool) unavailable();
      const { rows } = await pool.query<BannerRow>(
        `select ${BANNER_COLUMNS} from public.public_ad_banners order by slot, id`,
      );
      return rows.map(toPublicBanner).filter((b): b is PublicBanner => b !== null);
    },

    async findBanner(id) {
      if (!pool) unavailable();
      const { rows } = await pool.query<BannerRow>(
        `select ${BANNER_COLUMNS} from public.public_ad_banners where id = $1 limit 1`,
        [id],
      );
      return rows[0] ? toPublicBanner(rows[0]) : null;
    },

    async insertEvent(e) {
      if (!pool) unavailable();
      // Only for a banner that is running today; anything else inserts zero rows.
      await pool.query(
        `insert into public.ad_events (banner_id, kind, page)
         select b.id, $2::text, $3::text
           from public.public_ad_banners b
          where b.id = $1::uuid`,
        [e.bannerId, e.kind, e.page ?? null],
      );
    },
  };
}

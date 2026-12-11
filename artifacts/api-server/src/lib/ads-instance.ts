import { pool } from "@workspace/db";
import { createPgAdsRepo } from "./ads-repo";

/** Single repo shared by /api/ads, /api/ad-events and the /ad redirect. */
export const adsRepo = createPgAdsRepo(pool);

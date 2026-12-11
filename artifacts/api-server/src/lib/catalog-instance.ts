import { pool } from "@workspace/db";
import { createPgCatalogRepo } from "./catalog-repo";
import { logger } from "./logger";

/** Single repo shared by the /api catalog routes and the /go redirect. */
export const catalogRepo = createPgCatalogRepo(pool, {
  supabaseUrl: process.env.SUPABASE_URL,
  onSkip: (skipped) =>
    logger.warn(
      {
        count: skipped.missingLegacyId.length + skipped.missingHeadline.length,
        missingLegacyId: skipped.missingLegacyId,
        missingHeadline: skipped.missingHeadline,
      },
      "catalog: published firms skipped",
    ),
});

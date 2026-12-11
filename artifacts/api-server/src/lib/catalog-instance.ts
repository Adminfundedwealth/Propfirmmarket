import { pool } from "@workspace/db";
import { createPgCatalogRepo } from "./catalog-repo";

/** Single repo shared by the /api catalog routes and the /go redirect. */
export const catalogRepo = createPgCatalogRepo(pool, {
  supabaseUrl: process.env.SUPABASE_URL,
});

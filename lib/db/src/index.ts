import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

export const isDbConfigured = Boolean(process.env.DATABASE_URL);

/**
 * Bounded timeouts: a hung connect or query rejects instead of hanging, so callers that
 * share one in-flight promise (the /api/catalog refresh) always settle.
 */
export function poolOptions(connectionString: string): pg.PoolConfig {
  return {
    connectionString,
    connectionTimeoutMillis: 5000,
    statement_timeout: 5000,
    query_timeout: 6000,
  };
}

export const pool = isDbConfigured
  ? new Pool(poolOptions(process.env.DATABASE_URL!))
  : null;

export const db = isDbConfigured
  ? drizzle(pool!, { schema })
  : ({
      select: () => Promise.resolve([]),
      insert: () => ({ values: () => ({ returning: () => Promise.resolve([]) }) }),
      update: () => ({ set: () => ({ where: () => Promise.resolve([]) }) }),
      delete: () => ({ where: () => Promise.resolve([]) }),
    } as any);

export * from "./schema";

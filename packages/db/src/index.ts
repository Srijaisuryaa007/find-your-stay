import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://civic:civic@localhost:5432/stayfinder";

const globalForDb = globalThis as unknown as {
  pgClient: ReturnType<typeof postgres> | undefined;
};

export const pgClient =
  globalForDb.pgClient ??
  postgres(connectionString, {
    max: Number(process.env.PG_POOL_MAX ?? 20),
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false,
    ssl: connectionString.includes("supabase.com")
      ? { rejectUnauthorized: false }
      : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgClient = pgClient;
}

export const db = drizzle(pgClient, { schema });
export { and, desc, eq, gte, ilike, inArray, lte, ne, or, sql } from "drizzle-orm";
export * from "./schema";
export * from "./seed-catalog";

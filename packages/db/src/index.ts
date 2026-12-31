import { createDatabaseConnector } from "@aws-amplifygen3/db-js";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pgClient: ReturnType<typeof postgres> | undefined;
};

function createPgClient(): ReturnType<typeof postgres> {
  // Primary: AWS Amplify Gen 3 managed Postgres (passwordless IAM token auth)
  if (process.env.AMPLIFY_DATABASE_HOST && !process.env.DATABASE_URL) {
    const connector = createDatabaseConnector();
    return postgres({
      host: process.env.AMPLIFY_DATABASE_HOST,
      port: Number(process.env.AMPLIFY_DATABASE_PORT ?? 5432),
      database: process.env.AMPLIFY_DATABASE_NAME ?? "amplify",
      username: "amplify_admin",
      pass: async () => {
        const opts = (await connector.postgresJsOptions()) as unknown as Record<string, unknown>;
        const p =
          typeof opts.pass === "function"
            ? await (opts.pass as () => Promise<string>)()
            : typeof opts.password === "function"
              ? await (opts.password as () => Promise<string>)()
              : opts.pass ?? opts.password;
        return String(p ?? "");
      },
      ssl: "require",
      max: Number(process.env.PG_POOL_MAX ?? 10),
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
    });
  }

  // Local / CLI fallback
  const connectionString =
    process.env.DATABASE_URL ??
    "postgresql://civic:civic@localhost:5432/stayfinder";

  return postgres(connectionString, {
    max: Number(process.env.PG_POOL_MAX ?? 20),
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false,
    ssl:
      connectionString.includes("supabase.com") ||
      connectionString.includes("amplify.app")
        ? { rejectUnauthorized: false }
        : undefined,
  });
}

export const pgClient = globalForDb.pgClient ?? createPgClient();

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgClient = pgClient;
}

export const db = drizzle(pgClient, { schema });
export { and, desc, eq, gte, ilike, inArray, lte, ne, or, sql } from "drizzle-orm";
export * from "./schema";
export * from "./seed-catalog";

import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  tablesFilter: ["!spatial_ref_sys", "!geography_columns", "!geometry_columns", "!stay finder"],
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://civic:civic@localhost:5432/stayfinder?schema=public",
  },
  verbose: true,
  strict: true,
});

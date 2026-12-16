// Applies pending database migrations. See src/db/migrate.ts.
//
// Usage: bun run db:migrate   (reads DATABASE_URL; Bun loads .env.local automatically)

import { runMigrations } from "../src/db/migrate";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

await runMigrations(databaseUrl);
console.log("migrations applied");

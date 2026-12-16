// Applies pending Drizzle migrations from ./drizzle.
//
// Drizzle records applied migrations and runs them in a transaction. This script
// adds a Postgres advisory lock around the run, so it is safe to start from several
// replicas or pipeline jobs at once: one applies, the others wait and find nothing to do.
//
// Usage: bun run db:migrate   (reads DATABASE_URL; Bun loads .env.local automatically)

import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

const LOCK_ID = 7_436_311; // Arbitrary constant identifying the migration lock.

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

// One client for both the lock and the migration: advisory locks belong to a session.
const client = new Client({ connectionString: databaseUrl, application_name: "quill-migrate" });
await client.connect();

try {
  await client.query("SELECT pg_advisory_lock($1)", [LOCK_ID]);
  await migrate(drizzle(client), { migrationsFolder: new URL("../drizzle", import.meta.url).pathname });
  console.log("migrations applied");
} finally {
  await client.query("SELECT pg_advisory_unlock($1)", [LOCK_ID]).catch(() => {});
  await client.end();
}

import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

const LOCK_ID = 7_436_311; // Arbitrary constant identifying the migration lock.

export const MIGRATIONS_FOLDER = path.resolve(import.meta.dirname, "../../drizzle");

/**
 * Applies pending Drizzle migrations.
 *
 * Drizzle records applied migrations and runs them in a transaction. A Postgres
 * advisory lock around the run makes it safe to start from several replicas or
 * pipeline jobs at once: one applies, the others wait and then find nothing to do.
 */
export async function runMigrations(databaseUrl: string): Promise<void> {
  // One client for both the lock and the migration: advisory locks belong to a session.
  const client = new Client({ connectionString: databaseUrl, application_name: "quill-migrate" });
  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [LOCK_ID]);
    await migrate(drizzle(client), { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    await client.query("SELECT pg_advisory_unlock($1)", [LOCK_ID]).catch(() => {});
    await client.end();
  }
}

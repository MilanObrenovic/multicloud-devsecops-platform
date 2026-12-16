import { connection } from "next/server";
import { Pool, type QueryResultRow } from "pg";

// Reuse one pool per process. In development, hot reloads re-evaluate modules,
// so the pool is cached on globalThis to avoid leaking connections.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

function getPool(): Pool {
  if (!globalForDb.pgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set");
    }
    globalForDb.pgPool = new Pool({
      connectionString,
      max: Number(process.env.DATABASE_POOL_MAX ?? 10),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      application_name: "quill-monolith",
    });
    // Idle clients emit "error" when the server drops them (restart, failover).
    // Without a listener, Node.js treats it as an uncaught exception. The pool
    // discards the broken client, so logging is enough; never log the client itself.
    globalForDb.pgPool.on("error", (error: Error & { code?: string }) => {
      console.error(
        JSON.stringify({ level: "error", msg: "idle database client error", code: error.code, error: error.message }),
      );
    });
  }
  return globalForDb.pgPool;
}

/**
 * Runs a parameterised query. Always pass user input through `params`,
 * never by string concatenation.
 */
export async function query<T extends QueryResultRow>(text: string, params: unknown[] = []) {
  // Database reads must happen at request time, never during prerendering.
  await connection();
  return getPool().query<T>(text, params);
}

import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { connection } from "next/server";
import { Pool } from "pg";
import * as schema from "./schema";

type Database = NodePgDatabase<typeof schema>;

// One pool per process. In development, hot reloads re-evaluate modules,
// so the instances are cached on globalThis to avoid leaking connections.
const globalForDb = globalThis as unknown as { pgPool?: Pool; db?: Database };

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }
  const pool = new Pool({
    connectionString,
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    application_name: "quill-monolith",
  });
  // Idle clients emit "error" when the server drops them (restart, failover).
  // Without a listener, Node.js treats it as an uncaught exception. The pool
  // discards the broken client, so logging is enough; never log the client itself.
  pool.on("error", (error: Error & { code?: string }) => {
    console.error(
      JSON.stringify({ level: "error", msg: "idle database client error", code: error.code, error: error.message }),
    );
  });
  return pool;
}

/**
 * Returns the Drizzle client. Awaiting `connection()` first guarantees database
 * access happens at request time, never while Next.js prerenders at build time.
 */
export async function getDb(): Promise<Database> {
  await connection();
  globalForDb.pgPool ??= createPool();
  globalForDb.db ??= drizzle(globalForDb.pgPool, { schema });
  return globalForDb.db;
}

/** Closes the connection pool (graceful shutdown and tests). */
export async function closeDb(): Promise<void> {
  const pool = globalForDb.pgPool;
  globalForDb.pgPool = undefined;
  globalForDb.db = undefined;
  await pool?.end();
}

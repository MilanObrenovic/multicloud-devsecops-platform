import { sql } from "drizzle-orm";
import { afterAll, beforeEach, inject, vi } from "vitest";
import { closeDb, getDb } from "@/db";

process.env.DATABASE_URL = inject("databaseUrl");

// connection() only works inside a Next.js request; outside one it is a no-op here.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

// Every test starts from an empty table.
beforeEach(async () => {
  const db = await getDb();
  await db.execute(sql`TRUNCATE notes`);
});

afterAll(async () => {
  await closeDb();
});

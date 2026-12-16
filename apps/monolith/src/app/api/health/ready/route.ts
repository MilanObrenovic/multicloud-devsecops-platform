import { sql } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import { getDb } from "@/db";

/** Readiness probe: the database is reachable, so the instance can receive traffic. */
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const db = await getDb();
    await db.execute(sql`SELECT 1`);
    return Response.json({ status: "ok", checks: { database: "ok" } }, { headers });
  } catch (error) {
    // Let Next.js control-flow errors propagate; anything else means the check failed.
    unstable_rethrow(error);
    return Response.json({ status: "unavailable", checks: { database: "unavailable" } }, { status: 503, headers });
  }
}

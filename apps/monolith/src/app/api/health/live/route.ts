import { connection } from "next/server";

/** Liveness probe: the process is running and can serve requests. No dependencies are checked. */
export async function GET() {
  // Answer at request time; a prerendered response would not prove the process is alive.
  await connection();
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}

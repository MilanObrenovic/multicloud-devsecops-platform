import { z } from "zod";

/**
 * Keyset pagination cursor: the (created_at, id) of the last note on a page.
 *
 * `createdAt` keeps Postgres' full microsecond precision as text; converting it
 * to a JS Date (millisecond precision) would skip or repeat notes created
 * within the same millisecond.
 */
export type Cursor = { createdAt: string; id: string };

const cursorSchema = z.object({
  createdAt: z.string().min(1).max(64),
  id: z.uuid(),
});

export function encodeCursor(cursor: Cursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

/** Returns null for anything that is not a cursor produced by encodeCursor. */
export function decodeCursor(value: string): Cursor | null {
  try {
    const json: unknown = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    const result = cursorSchema.safeParse(json);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

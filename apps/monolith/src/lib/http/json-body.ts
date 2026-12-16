import type { ZodType } from "zod";
import { problem, validationProblem } from "./problem";

// Largest note (100,000 characters) plus JSON overhead, with margin for multi-byte text.
export const MAX_BODY_BYTES = 512 * 1024;

type ParseResult<T> = { ok: true; data: T } | { ok: false; response: Response };

/**
 * Reads a JSON request body, enforcing content type and size limits,
 * and validates it against a schema.
 */
export async function parseJsonBody<T>(request: Request, schema: ZodType<T>): Promise<ParseResult<T>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return { ok: false, response: problem(415, "Unsupported Media Type", { detail: "Send the body as application/json." }) };
  }

  const tooLarge = () => ({
    ok: false as const,
    response: problem(413, "Content Too Large", { detail: `The body must not exceed ${MAX_BODY_BYTES} bytes.` }),
  });

  // Reject early when the client declares a large body.
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return tooLarge();
  }

  // Bodies without Content-Length (chunked) are read incrementally and cut off at the limit.
  const text = await readTextWithLimit(request, MAX_BODY_BYTES);
  if (text === null) {
    return tooLarge();
  }

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, response: problem(400, "Invalid request", { detail: "The body is not valid JSON." }) };
  }

  const result = schema.safeParse(json);
  if (!result.success) {
    return { ok: false, response: validationProblem(result.error) };
  }
  return { ok: true, data: result.data };
}

/** Returns the body as text, or null if it exceeds `limit` bytes. */
async function readTextWithLimit(request: Request, limit: number): Promise<string | null> {
  if (!request.body) {
    return "";
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

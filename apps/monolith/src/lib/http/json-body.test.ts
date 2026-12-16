import { describe, expect, it } from "vitest";
import { z } from "zod";
import { MAX_BODY_BYTES, parseJsonBody } from "./json-body";

const schema = z.strictObject({ title: z.string().min(1) });

function jsonRequest(body: BodyInit, headers: Record<string, string> = {}) {
  return new Request("http://localhost/test", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });
}

async function problemOf(result: Awaited<ReturnType<typeof parseJsonBody>>) {
  if (result.ok) throw new Error("expected a failed parse");
  expect(result.response.headers.get("content-type")).toBe("application/problem+json");
  return { status: result.response.status, body: await result.response.json() };
}

describe("parseJsonBody", () => {
  it("returns parsed data for a valid body", async () => {
    const result = await parseJsonBody(jsonRequest('{"title":"hello"}'), schema);
    expect(result).toEqual({ ok: true, data: { title: "hello" } });
  });

  it("rejects a non-JSON content type with 415", async () => {
    const request = new Request("http://localhost/test", { method: "POST", body: "title=x" });
    expect((await problemOf(await parseJsonBody(request, schema))).status).toBe(415);
  });

  it("rejects malformed JSON with 400", async () => {
    expect((await problemOf(await parseJsonBody(jsonRequest("{not json"), schema))).status).toBe(400);
  });

  it("reports field-level validation errors", async () => {
    const { status, body } = await problemOf(await parseJsonBody(jsonRequest('{"title":""}'), schema));
    expect(status).toBe(400);
    expect(body.errors).toEqual([expect.objectContaining({ path: "title" })]);
  });

  it("rejects a body whose declared length is too large with 413", async () => {
    const request = jsonRequest("{}", { "Content-Length": String(MAX_BODY_BYTES + 1) });
    expect((await problemOf(await parseJsonBody(request, schema))).status).toBe(413);
  });

  it("rejects an oversized streamed body without Content-Length with 413", async () => {
    const chunk = new Uint8Array(64 * 1024).fill(97);
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent > MAX_BODY_BYTES * 2) return controller.close();
        sent += chunk.byteLength;
        controller.enqueue(chunk);
      },
    });
    const request = new Request("http://localhost/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: stream,
      duplex: "half",
    } as RequestInit);

    expect((await problemOf(await parseJsonBody(request, schema))).status).toBe(413);
    expect(sent).toBeLessThan(MAX_BODY_BYTES * 2);
  });
});

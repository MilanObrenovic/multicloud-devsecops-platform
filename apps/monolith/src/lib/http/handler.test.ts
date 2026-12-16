import { notFound } from "next/navigation";
import { afterEach, describe, expect, it, vi } from "vitest";
import { withErrorHandling } from "./handler";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("withErrorHandling", () => {
  it("passes successful responses through unchanged", async () => {
    const response = new Response("ok");
    const handler = withErrorHandling(async () => response);

    expect(await handler()).toBe(response);
  });

  it("forwards handler arguments", async () => {
    const inner = vi.fn(async (a: string, b: number) => Response.json({ a, b }));

    await withErrorHandling(inner)("x", 1);

    expect(inner).toHaveBeenCalledWith("x", 1);
  });

  it("turns unexpected errors into a generic 500 without leaking details", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const handler = withErrorHandling(async () => {
      throw new Error("password authentication failed for user quill");
    });

    const response = await handler();
    const body = await response.text();

    expect(response.status).toBe(500);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
    expect(body).not.toContain("password");
    expect(log).toHaveBeenCalledOnce();
  });

  it("logs non-Error throwables as strings", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    await withErrorHandling(async () => {
      throw "boom";
    })();

    expect(JSON.parse(log.mock.calls[0][0] as string).error).toBe("boom");
  });

  it("rethrows Next.js control-flow errors such as notFound()", async () => {
    const handler = withErrorHandling(async () => notFound());

    await expect(handler()).rejects.toThrow();
  });
});
